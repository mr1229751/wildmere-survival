// shots.js — the four staged screenshot scenes behind ?shot=cover|craft|night|beacon.
// Each sets a real game state programmatically (positions, inventory, clock, structures,
// creatures) and lets the normal renderer draw it, so a screenshot can never show
// anything the game itself cannot do.
import { addStructure } from './building.js';
import { addCreature } from './creatures.js';
import { darknessAt } from './survival.js';

function setClock(g, day, t) {
  g.survival.day = day;
  g.survival.t = t;
  g.survival.darkness = darknessAt(t);
  g.survival.isNight = t >= 148;
  g.survival.phase = t < 132 ? 'day' : t < 152 ? 'dusk' : t < 205 ? 'night' : 'dawn';
}

function setNeeds(g, health, hunger, warmth) {
  g.survival.health = health;
  g.survival.hunger = hunger;
  g.survival.warmth = warmth;
}

function fellTreeNear(g, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const n of g.world.nodes) {
    if (n.type !== 'tree' || n.dead) continue;
    const d = Math.hypot(n.x - x, n.y - y);
    if (d < bestD) { bestD = d; best = n; }
  }
  if (best) { best.dead = true; best.hp = 0; }
  return best;
}

function frameOn(g, x, y) {
  g.player.x = x;
  g.player.y = y;
  g.cam.x = Math.max(0, Math.min(3200 - g.view.w, x - g.view.w / 2 + 60));
  g.cam.y = Math.max(0, Math.min(2400 - g.view.h, y - g.view.h / 2));
}

/** 1-cover: mid-island at midday on day 2 — fire lit, wall up, stores gathered, a boar watching. */
function stageCover(g) {
  g.structures = [];
  g.mode = 'play';
  setClock(g, 2, 64);
  setNeeds(g, 100, 84, 96);
  g.inv = { wood: 18, stone: 12, berry: 4, rawMeat: 2, cookedMeat: 1, glow: 1 };
  g.stats = { gathered: 31, crafted: 2, fought: 1 };
  const px = 1700;
  const py = 1240;
  addStructure(g, 'campfire', px + 64, py - 26);
  addStructure(g, 'wall', px + 138, py + 74);
  addStructure(g, 'wall', px + 180, py + 74);
  fellTreeNear(g, px - 150, py + 60);
  fellTreeNear(g, px + 210, py - 130);
  const boar = addCreature(g, 'boar', px + 215, py + 105);
  boar.dirX = -1;
  boar.state = 'aim';
  g.player.faceX = 0.7;
  g.player.faceY = 0.4;
  frameOn(g, px, py);
  g.banner = null;
}

/** 2-craft: the crafting panel open over the camp, recipes priced in real resources. */
function stageCraft(g) {
  stageCover(g);
  g.mode = 'craft';
  g.craftSel = 4; // the Spear row is highlighted: the next thing this survivor needs
  g.inv = { wood: 24, stone: 14, berry: 3, rawMeat: 1, cookedMeat: 1, glow: 1 };
  setClock(g, 2, 58);
}

/** 3-night: the second night — firelight, a carried torch, and two wolves at the light's edge. */
function stageNight(g) {
  g.structures = [];
  g.mode = 'play';
  setClock(g, 2, 182);
  setNeeds(g, 92, 68, 46);
  g.inv = { wood: 9, stone: 6, berry: 2, rawMeat: 0, cookedMeat: 2, glow: 1 };
  g.hasTorch = true;
  g.torchOn = true;
  g.hasSpear = true;
  g.tool = 'spear';
  g.stats = { gathered: 38, crafted: 4, fought: 2 };
  const px = 1560;
  const py = 1330;
  addStructure(g, 'campfire', px + 58, py - 18);
  addStructure(g, 'wall', px - 84, py - 64);
  // Both wolves prowl exactly at the firelight's edge: close enough to catch the light
  // on their backs and show their eyes, far enough to obey the rule that fire holds them.
  const w1 = addCreature(g, 'wolf', px + 58 + 216, py - 18 - 62);
  w1.dirX = -1;
  const w2 = addCreature(g, 'wolf', px + 58 - 204, py - 18 + 98);
  w2.dirX = 1;
  g.player.faceX = 0.85;
  g.player.faceY = -0.3;
  frameOn(g, px, py);
  g.banner = null;
}

/** 4-beacon: dawn of day 4, the beacon lit and burning, and the rescue panel over it. */
function stageBeacon(g) {
  g.structures = [];
  setClock(g, 4, 152);
  setNeeds(g, 88, 61, 72);
  g.inv = { wood: 6, stone: 3, berry: 1, rawMeat: 0, cookedMeat: 2, glow: 0 };
  g.stats = { gathered: 132, crafted: 9, fought: 7 };
  g.records = { bestDays: 4, rescues: 1, bestGathered: 132 };
  const beacon = addStructure(g, 'beacon', g.world.beacon.x, g.world.beacon.y);
  beacon.lit = true;
  beacon.litT = 1.4;
  addStructure(g, 'campfire', g.world.beacon.x - 120, g.world.beacon.y + 96);
  g.player.faceX = 0.3;
  g.player.faceY = -1;
  frameOn(g, g.world.beacon.x + 36, g.world.beacon.y + 88);
  g.mode = 'victory';
  g.banner = null;
}

export function stageShot(name, g) {
  if (name === 'craft') stageCraft(g);
  else if (name === 'night') stageNight(g);
  else if (name === 'beacon') stageBeacon(g);
  else stageCover(g);
}
