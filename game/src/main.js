// main.js — Wildmere's boot and heartbeat: builds the run state, runs the frame loop,
// routes input between playing, crafting, building, pause and the end screens, and stages
// the ?shot= screenshot scenes. Every rule lives in the module named for it; this file only wires.
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { loadRecords } from './save.js';
import { generateWorld, mulberry32, WORLD_W, WORLD_H } from './world.js';
import { createPlayer, updatePlayer, TOOLS } from './player.js';
import { createSurvival, updateSurvival } from './survival.js';
import { createWeather, planDay, updateWeather } from './weather.js';
import { maintainCreatures, updateCreatures } from './creatures.js';
import { updateGathering } from './gathering.js';
import { updateBuilding, ghostPosition, canPlace, addStructure, tryLightBeacon, depositAtBeacon } from './building.js';
import { updateCrafting, drawCraftPanel } from './crafting.js';
import { renderWorld } from './render.js';
import { drawHUD } from './hud.js';
import { drawTitle, drawPause, drawVictory, drawDefeat } from './screens.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const baseSeed = Number(params.get('seed')) || 20261130;

function fitCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

let runIndex = 0;

function newGame(forTitle = false) {
  const seed = baseSeed + runIndex * 131;
  const world = generateWorld(seed);
  const g = {
    mode: 'title',
    time: 0,
    seed,
    rng: mulberry32(seed ^ 0x9e3779b9),
    world,
    input: null, // wired below (shared across runs)
    audio: null,
    records: loadRecords(),
    player: createPlayer(world.spawn),
    survival: createSurvival(),
    weather: createWeather(),
    inv: { wood: 0, stone: 0, berry: 0, rawMeat: 0, cookedMeat: 0, glow: 0 },
    dep: { wood: 0, stone: 0, glow: 0 }, // materials banked into the Signal Beacon: only ever rises
    stored: {},
    tool: 'axe',
    hasSpear: false,
    hasTorch: false,
    torchOn: false,
    structures: [],
    creatures: [],
    pickups: [],
    particles: [],
    floaters: [],
    cam: { x: 0, y: 0 },
    banner: null,
    damageFlash: 0,
    spawnT: 1,
    lastHowlDay: 0,
    craftSel: 0,
    craftRects: null,
    storedRects: [],
    craftBtnRect: null,
    buildType: null,
    uiConsumedClick: false,
    stats: { gathered: 0, crafted: 0, fought: 0 },
    view: { w: canvas.width, h: canvas.height },
  };
  planDay(g);
  if (forTitle) {
    // The title screen looks over a survivor's first camp: fire lit, one wall up, tools ready.
    // A real run starts with nothing — the fire has to be earned.
    addStructure(g, 'campfire', world.spawn.x + 74, world.spawn.y - 30);
    addStructure(g, 'wall', world.spawn.x + 10, world.spawn.y - 96);
    g.player.x = world.spawn.x + 30;
    g.player.y = world.spawn.y + 6;
  }
  centreCamera(g, true);
  return g;
}

function centreCamera(g, snapTo = false) {
  const lead = 52;
  const tx = g.player.x + g.player.faceX * lead - g.view.w / 2;
  const ty = g.player.y + g.player.faceY * lead - g.view.h / 2;
  const cx = Math.max(0, Math.min(WORLD_W - g.view.w, tx));
  const cy = Math.max(0, Math.min(WORLD_H - g.view.h, ty));
  if (snapTo) { g.cam.x = cx; g.cam.y = cy; } else {
    g.cam.x += (cx - g.cam.x) * 0.12;
    g.cam.y += (cy - g.cam.y) * 0.12;
  }
}

const input = createInput(canvas);
const audio = createAudio();
let g = newGame(true);
g.input = input;
g.audio = audio;

function startRun() {
  runIndex += 1;
  const fresh = newGame();
  fresh.mode = 'play';
  fresh.input = input;
  fresh.audio = audio;
  fresh.records = g.records;
  fresh.banner = { text: 'DAY 1 — Washed ashore', sub: 'Chop wood, chip stone, pick berries. Dark comes fast.', until: 4.5 };
  g = fresh;
  audio.unlock();
}

/** Clicks the HUD claims (craft button, build chips, tool slots, torch chip) never swing a tool. */
function routeClicks() {
  if (!input.mouse.clicked) return;
  const { x, y } = input.mouse;
  if (g.mode === 'play') {
    const r = g.craftBtnRect;
    if (r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
      g.mode = 'craft';
      g.uiConsumedClick = true;
      return;
    }
    for (const chip of g.storedRects || []) {
      if (x >= chip.x && x <= chip.x + chip.w && y >= chip.y && y <= chip.y + chip.h) {
        g.buildType = chip.id;
        g.mode = 'build';
        g.uiConsumedClick = true;
        return;
      }
    }
    for (let i = 0; i < TOOLS.length; i += 1) {
      const tx = 16 + i * 62;
      const ty = g.view.h - 70;
      if (x >= tx && x <= tx + 56 && y >= ty && y <= ty + 56) {
        if (TOOLS[i].id !== 'spear' || g.hasSpear) g.tool = TOOLS[i].id;
        g.uiConsumedClick = true;
        return;
      }
    }
    if (g.hasTorch && x >= 16 && x <= 134 && y >= g.view.h - 104 && y <= g.view.h - 78) {
      g.torchOn = !g.torchOn;
      g.uiConsumedClick = true;
    }
  }
}

function updatePlay(dt) {
  updateWeather(g, dt);
  updatePlayer(g, dt);
  if (g.mode !== 'play') return; // a swing may have ended the run via damage taken mid-frame
  updateSurvival(g, dt);
  maintainCreatures(g, dt);
  updateCreatures(g, dt);
  updateGathering(g, dt);
  updateBuilding(g, dt);
  centreCamera(g);

  if (input.hit('KeyC')) g.mode = 'craft';
  else if (input.hit('KeyB')) {
    const first = Object.keys(g.stored).find((id) => g.stored[id] > 0);
    if (first) { g.buildType = first; g.mode = 'build'; }
    else g.banner = { text: 'Nothing to build', sub: 'Craft a campfire, wall or trap first (C) — the beacon is built at the high point (E)', until: g.time + 2.2 };
  } else if (input.hit('KeyE')) { if (!depositAtBeacon(g)) tryLightBeacon(g); }
  else if (input.hit('KeyT') && g.hasTorch) g.torchOn = !g.torchOn;
  else if (input.hit('KeyP') || input.hit('Escape')) g.mode = 'pause';
}

function updateBuild(dt) {
  updateWeather(g, dt);
  updatePlayer(g, dt);
  updateSurvival(g, dt);
  maintainCreatures(g, dt);
  updateCreatures(g, dt);
  updateGathering(g, dt);
  updateBuilding(g, dt);
  centreCamera(g);
  if (g.mode !== 'build') return;
  if (input.mouse.rightClicked || input.hit('Escape')) { g.mode = 'play'; return; }
  if (input.mouse.clicked && !g.uiConsumedClick) {
    const pos = ghostPosition(g);
    if (canPlace(g, g.buildType, pos.x, pos.y)) {
      addStructure(g, g.buildType, pos.x, pos.y);
      g.stored[g.buildType] -= 1;
      g.audio.place();
      g.banner = { text: `${g.buildType === 'beacon' ? 'Signal Beacon raised!' : 'Built!'}`, sub: g.buildType === 'beacon' ? 'Light it at night (E) and hold on' : '', until: g.time + 2 };
      if (g.stored[g.buildType] <= 0) g.mode = 'play';
    } else {
      g.audio.hurt();
    }
  }
}

function update(dt) {
  g.time += dt;
  g.view.w = canvas.width;
  g.view.h = canvas.height;
  g.damageFlash = Math.max(0, g.damageFlash - dt * 2.4);
  g.uiConsumedClick = false;

  if (input.hit('KeyM')) audio.toggleMute();

  routeClicks();

  if (g.mode === 'title') {
    centreCamera(g);
    if (input.hit('Enter') || input.mouse.clicked) startRun();
  } else if (g.mode === 'play') {
    updatePlay(dt);
  } else if (g.mode === 'build') {
    updateBuild(dt);
  } else if (g.mode === 'craft') {
    updateCrafting(g);
    if (input.hit('KeyC') || input.hit('Escape')) g.mode = 'play';
  } else if (g.mode === 'pause') {
    if (input.hit('KeyP') || input.hit('Escape') || input.hit('Enter')) g.mode = 'play';
  } else if (g.mode === 'victory' || g.mode === 'defeat') {
    updateGathering(g, dt);
    if (input.hit('Enter') || input.mouse.clicked) startRun();
  }
  input.endFrame();
}

function render() {
  renderWorld(g, ctx);
  if (g.mode === 'title') drawTitle(g, ctx);
  else if (g.mode === 'victory') drawVictory(g, ctx);
  else if (g.mode === 'defeat') drawDefeat(g, ctx);
  else {
    drawHUD(g, ctx);
    if (g.mode === 'craft') drawCraftPanel(g, ctx);
    if (g.mode === 'pause') drawPause(g, ctx);
    if (g.mode === 'build') {
      ctx.fillStyle = 'rgba(24,26,18,0.8)';
      ctx.strokeStyle = '#d8c690';
      ctx.lineWidth = 1.4;
      const label = `BUILDING — click to place · right-click or Esc to stop`;
      ctx.font = 'bold 15px Georgia, serif';
      const w = ctx.measureText(label).width + 30;
      ctx.beginPath();
      ctx.roundRect((g.view.w - w) / 2, g.view.h - 108, w, 30);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffe9a8';
      ctx.textAlign = 'center';
      ctx.fillText(label, g.view.w / 2, g.view.h - 88);
      ctx.textAlign = 'left';
    }
  }
}

// Screenshot staging (?shot=cover|craft|night|beacon): set the scene, draw it, signal readiness.
const shotName = params.get('shot');
if (shotName) {
  g.mode = 'play';
  stageShot(shotName, g);
  render();
  render();
  window.__shotReady = true;
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    render();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

// Handles for the headless playtest driver.
window.WILDMERE = { get game() { return g; }, startRun, stageShot };
