// shots.js — the four staged screenshot scenes behind ?shot=cover|craft|night|beacon.
// Each sets a real game state programmatically (positions, inventory, clock, structures,
// creatures, and the beacon's deposited materials) and lets the normal renderer draw it,
// so a screenshot can never show anything the game itself cannot do. The four scenes tell
// ONE Day-2 story and the beacon's deposited counts only ever rise through it:
// cover 12/30 · 8/20 · 0/3 at the beach camp, the same again under the crafting panel,
// then 27/30 · 18/20 · 2/3 banked — at the half-built beacon by dusk, and unchanged
// through the night that follows. Progress never runs backwards.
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

/**
 * The beach camp on the island's south shore, shared by the cover and night scenes:
 * fire, wall and trap within sight of the sand and the sea. Returns the camp anchor.
 */
function stageCamp(g) {
  const px = 1640;
  const py = 2130;
  addStructure(g, 'campfire', px + 70, py - 30);
  addStructure(g, 'wall', px + 150, py + 60);
  addStructure(g, 'trap', px - 90, py + 80);
  fellTreeNear(g, px - 170, py - 60);
  fellTreeNear(g, px + 260, py + 130);
  return { px, py };
}

/** 1-cover: the beach camp at midday on day 2 — sea behind, dinner approaching, work under way. */
function stageCover(g) {
  g.structures = [];
  g.creatures = [];
  g.mode = 'play';
  setClock(g, 2, 64);
  setNeeds(g, 100, 35, 92);
  g.inv = { wood: 14, stone: 9, berry: 3, rawMeat: 1, cookedMeat: 1, glow: 1 };
  g.dep = { wood: 12, stone: 8, glow: 0 };
  g.stats = { gathered: 44, crafted: 3, fought: 1 };
  const { px, py } = stageCamp(g);
  // A boar comes down the shore in the open, already lining up its charge — threat on screen.
  const boar = addCreature(g, 'boar', px + 235, py - 55);
  boar.dirX = -1;
  boar.state = 'aim';
  // The moment of the gather: a felled tree behind, its wood still in the air, the "+1" rising.
  g.pickups.push({ x: px - 96, y: py - 16, vx: 0, vy: 0, item: 'wood', t: 0, delay: 99 });
  g.floaters.push({ x: px - 118, y: py - 64, text: '+1 Wood', color: '#ffe9a8', t: 0.2, life: 0.9 });
  g.player.faceX = 0.8;
  g.player.faceY = -0.2;
  g.player.swingT = 0.7;
  frameOn(g, px - 120, py - 30);
  g.banner = null;
}

/** 2-craft: dusk, the crafting panel open over the camp — wolf eyes shine in the darkened
 * margins behind it, the Spear row is selected: crafting as an answer to a danger. */
function stageCraft(g) {
  stageCover(g);
  g.mode = 'craft';
  g.craftSel = 4; // the Spear row is highlighted: the next thing this survivor needs
  g.inv = { wood: 24, stone: 14, berry: 3, rawMeat: 1, cookedMeat: 1, glow: 2 };
  g.player.swingT = 0;
  setClock(g, 2, 138); // dusk: the world behind the panel darkens, and the eyes come out
  const e1 = addCreature(g, 'wolf', 1110, 1920); // left margin of the frame
  e1.dirX = 1;
  const e2 = addCreature(g, 'wolf', 2070, 1860); // right margin of the frame
  e2.dirX = -1;
}

/** 3-night: the second night at the same camp — firelight, a torch, wolves, and one still coming. */
function stageNight(g) {
  g.structures = [];
  g.creatures = [];
  g.mode = 'play';
  setClock(g, 2, 182);
  setNeeds(g, 92, 52, 30);
  g.inv = { wood: 5, stone: 3, berry: 2, rawMeat: 0, cookedMeat: 2, glow: 1 };
  g.dep = { wood: 27, stone: 18, glow: 2 }; // exactly what the dusk deposit left banked
  g.hasTorch = true;
  g.torchOn = true;
  g.hasSpear = true;
  g.tool = 'spear';
  g.stats = { gathered: 101, crafted: 7, fought: 4 };
  const { px, py } = stageCamp(g);
  // One wolf sits exactly ON the campfire's light boundary, nose turned away — the fire
  // holds it there, and the frame proves the rule. A second waits farther out in the
  // dark, eyes and rim-lit back only. A third is still off-screen to the north-west —
  // the red threat arrow speaks for it.
  const w1 = addCreature(g, 'wolf', px + 70 + 196, py - 30 - 48);
  w1.dirX = 1; // recoiling: facing away from the fire it will not cross
  const w2 = addCreature(g, 'wolf', px + 70 - 330, py - 30 + 150);
  w2.dirX = 1;
  addCreature(g, 'wolf', px - 430, py - 620);
  g.player.faceX = 0.85;
  g.player.faceY = -0.3;
  frameOn(g, px + 20, py + 6);
  g.banner = null;
}

/** 4-beacon: dusk of day 2 at the high point — the beacon half-built, the survivor depositing. */
function stageBeacon(g) {
  g.structures = [];
  g.creatures = [];
  g.mode = 'play';
  setClock(g, 2, 138);
  setNeeds(g, 95, 58, 88);
  g.inv = { wood: 3, stone: 2, berry: 1, rawMeat: 0, cookedMeat: 1, glow: 1 };
  g.dep = { wood: 27, stone: 18, glow: 2 };
  g.stats = { gathered: 96, crafted: 6, fought: 3 };
  const beacon = addStructure(g, 'beacon', g.world.beacon.x, g.world.beacon.y);
  beacon.dep = g.dep; // the renderer draws the construction from what has been deposited
  // Danger shares the frame: a wolf works the shore east of the point, still off-screen —
  // the red threat arrow at the frame's edge says the building is not done in safety.
  addCreature(g, 'wolf', g.world.beacon.x + 700, g.world.beacon.y + 120);
  g.player.faceX = 0.75;
  g.player.faceY = -0.65;
  frameOn(g, g.world.beacon.x - 78, g.world.beacon.y + 58);
  g.banner = null;
}

export function stageShot(name, g) {
  if (name === 'craft') stageCraft(g);
  else if (name === 'night') stageNight(g);
  else if (name === 'beacon') stageBeacon(g);
  else stageCover(g);
}
