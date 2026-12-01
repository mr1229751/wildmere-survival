// shots.js — the four staged screenshot scenes behind ?shot=cover|craft|night|beacon.
// Each sets a real game state programmatically (positions, inventory, clock, structures,
// creatures, and the beacon's deposited materials) and lets the normal renderer draw it,
// so a screenshot can never show anything the game itself cannot do. The four scenes tell
// ONE Day-2 story and the beacon's deposited counts only ever rise through it:
// cover 12/30 · 8/20 · 0/3 at the beach camp, the same again under the crafting panel,
// then 27/30 · 18/20 · 2/3 banked through the night at that camp — and the last trip up
// the hill: 30/30 · 20/20 · 3/3, the beacon complete and LIT, rescue on its way.
// Progress never runs backwards.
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
 * The beach camp in the grove on the island's south shore, shared by the cover, craft
 * and night scenes: fire, wall and trap in one tight cluster the survivor can defend,
 * two trees felled to clear it — the stumps stay as part of the camp. The grove stays
 * standing on every other side, so the camp sits IN the world, not on an empty lawn.
 * Returns the camp anchor.
 */
function stageCamp(g) {
  const px = 1800;
  const py = 2020;
  addStructure(g, 'campfire', px + 25, py - 55);
  addStructure(g, 'wall', px + 117, py + 13);
  addStructure(g, 'trap', px - 55, py + 33);
  fellTreeNear(g, px - 70, py - 35); // the gather tree, just west of the survivor
  fellTreeNear(g, px + 16, py + 37); // felled to clear the camp's south ground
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
  const boar = addCreature(g, 'boar', px + 250, py - 30);
  boar.dirX = -1;
  boar.state = 'aim';
  // A second boar grazes the far shore at the frame's right edge: the island is alive.
  addCreature(g, 'boar', px + 480, py + 120);
  // The moment of the gather: a felled tree behind, its wood still in the air, the "+1" rising.
  g.pickups.push({ x: px - 42, y: py - 48, vx: 0, vy: 0, item: 'wood', t: 0, delay: 99 });
  g.floaters.push({ x: px - 60, y: py - 80, text: '+1 Wood', color: '#ffe9a8', t: 0.2, life: 0.9 });
  g.player.faceX = -0.9;
  g.player.faceY = 0.15;
  g.player.swingT = 0.7;
  frameOn(g, px - 30, py - 30);
  g.banner = null;
}

/** 2-craft: the same midday moment, the crafting panel open over the camp in full
 * daylight — the Spear row is selected: crafting as the answer to the boar outside. */
function stageCraft(g) {
  stageCover(g);
  g.mode = 'craft';
  g.craftSel = 4; // the Spear row is highlighted: the next thing this survivor needs
  g.inv = { wood: 24, stone: 14, berry: 3, rawMeat: 1, cookedMeat: 1, glow: 2 };
  g.player.swingT = 0;
}

/** 3-night: the second night at the same camp — firelight and torchlight merged into one
 * generous pool, two wolves readable at its edge, and one still coming. */
function stageNight(g) {
  g.structures = [];
  g.creatures = [];
  g.mode = 'play';
  setClock(g, 2, 182);
  setNeeds(g, 92, 52, 30);
  g.inv = { wood: 5, stone: 3, berry: 2, rawMeat: 0, cookedMeat: 2, glow: 1 };
  g.dep = { wood: 27, stone: 18, glow: 2 }; // banked since the cover scene, only risen
  g.hasTorch = true;
  g.torchOn = true;
  g.hasSpear = true;
  g.tool = 'spear';
  g.stats = { gathered: 101, crafted: 7, fought: 4 };
  const { px, py } = stageCamp(g);
  // The survivor stands close beside the fire, torch lit, so the two lights merge into
  // one wide pool the frame can live in. One wolf sits ON the light's boundary, nose
  // turned away — the fire holds it there, and the frame proves the rule. A second
  // waits farther out in the feather of the light, eyes and rim-lit back readable.
  // A third is still off-screen to the north — the red threat arrow speaks for it.
  const w1 = addCreature(g, 'wolf', px + 240, py - 115);
  w1.dirX = 1; // recoiling: facing away from the fire it will not cross
  const w2 = addCreature(g, 'wolf', px - 180, py + 10);
  w2.dirX = 1;
  addCreature(g, 'wolf', px - 650, py - 520);
  g.player.faceX = 0.85;
  g.player.faceY = -0.3;
  frameOn(g, px - 5, py - 10);
  g.banner = null;
}

/** 4-beacon: night of day 2 at the high point — the beacon COMPLETE and LIT in live
 * play: the deposit full, the beam up, the survivor standing beside the fire they
 * built, and a wolf's eyes watching from the dark beyond the light. No end screen:
 * this is the game itself, at the moment it is won. */
function stageBeacon(g) {
  g.structures = [];
  g.creatures = [];
  g.mode = 'play';
  setClock(g, 2, 182);
  setNeeds(g, 95, 58, 64);
  g.inv = { wood: 3, stone: 2, berry: 1, rawMeat: 0, cookedMeat: 1, glow: 1 };
  g.dep = { wood: 30, stone: 20, glow: 3 }; // the full deposit: nothing left to haul
  g.hasTorch = true;
  g.torchOn = true;
  g.hasSpear = true;
  g.tool = 'spear';
  g.stats = { gathered: 128, crafted: 8, fought: 5 };
  const beacon = addStructure(g, 'beacon', g.world.beacon.x, g.world.beacon.y);
  beacon.dep = g.dep; // full: the renderer draws the finished tripod, not the scaffold
  beacon.lit = true; // burning — shot mode renders a still frame, so no victory flip
  beacon.litT = 0;
  // Danger shares the frame: a wolf watches from the shore east of the point, beyond
  // the beacon's light — two amber eyes and a rim-lit back in the dark.
  const wolf = addCreature(g, 'wolf', g.world.beacon.x + 340, g.world.beacon.y + 100);
  wolf.dirX = -1; // facing the beacon — and the survivor beside it
  g.player.faceX = 0.8;
  g.player.faceY = -0.6;
  frameOn(g, g.world.beacon.x - 50, g.world.beacon.y + 40);
  g.banner = { text: 'THE BEACON BURNS!', sub: 'Hold on — the ships have seen you…', until: 1e9 };
}

export function stageShot(name, g) {
  if (name === 'craft') stageCraft(g);
  else if (name === 'night') stageNight(g);
  else if (name === 'beacon') stageBeacon(g);
  else stageCover(g);
}
