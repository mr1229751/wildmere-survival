// world.js — the island of Wildmere: seeded generation of land, resource nodes and the high point.
// Everything the other modules need to know about *where things are* lives here; nothing is drawn here.

/** Deterministic RNG (mulberry32): the same seed always grows the same island. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const WORLD_W = 3200;
export const WORLD_H = 2400;
const CENTRE_X = WORLD_W / 2;
const CENTRE_Y = WORLD_H / 2;
const RADIUS_X = 1500;
const RADIUS_Y = 1100;

/** The island is an ellipse of wildwood in a cold sea; the beacon high point sits on its NE shoulder. */
export const BEACON_SITE = { x: 2480, y: 560 };
export const SPAWN = { x: 1560, y: 1420 };

/** True when (x, y) is dry land (inside the island ellipse, with a soft shore margin). */
export function isLand(x, y) {
  const dx = (x - CENTRE_X) / RADIUS_X;
  const dy = (y - CENTRE_Y) / RADIUS_Y;
  return dx * dx + dy * dy < 1;
}

/** Distance out of the island: 0 at the centre, 1 at the waterline. Used for shore shading. */
export function shoreDepth(x, y) {
  const dx = (x - CENTRE_X) / RADIUS_X;
  const dy = (y - CENTRE_Y) / RADIUS_Y;
  return Math.sqrt(dx * dx + dy * dy);
}

let nextNodeId = 1;

function scatter(rng, count, minGap, avoid) {
  const points = [];
  let guard = 0;
  while (points.length < count && guard < count * 60) {
    guard += 1;
    const x = 200 + rng() * (WORLD_W - 400);
    const y = 200 + rng() * (WORLD_H - 400);
    if (!isLand(x, y) || shoreDepth(x, y) > 0.93) continue;
    if (avoid.some((a) => Math.hypot(a.x - x, a.y - y) < a.r)) continue;
    if (points.some((p) => Math.hypot(p.x - x, p.y - y) < minGap)) continue;
    points.push({ x, y });
  }
  return points;
}

/**
 * Grow a fresh island from `seed`: harvestable nodes (trees, rocks, berry bushes), ground
 * decoration (tufts, flowers, pebbles, grass patches) and driftwood near the spawn beach.
 */
export function generateWorld(seed) {
  const rng = mulberry32(seed);
  const avoid = [
    { x: SPAWN.x, y: SPAWN.y, r: 170 },
    { x: BEACON_SITE.x, y: BEACON_SITE.y, r: 190 },
  ];
  const nodes = [];
  const addNodes = (type, points, hp, radius) => {
    for (const p of points) {
      nodes.push({
        id: nextNodeId++, type, x: p.x, y: p.y, r: radius, hp, maxHp: hp,
        sway: rng() * Math.PI * 2, flash: 0, shake: 0, regrow: 0, dead: false,
      });
    }
  };
  addNodes('tree', scatter(rng, 110, 95, avoid), 4, 17);
  addNodes('rock', scatter(rng, 52, 120, avoid), 5, 20);
  addNodes('bush', scatter(rng, 40, 110, avoid), 1, 16);

  const decor = [];
  for (let i = 0; i < 700; i += 1) {
    const x = rng() * WORLD_W;
    const y = rng() * WORLD_H;
    if (!isLand(x, y)) continue;
    const roll = rng();
    decor.push({
      x, y, s: 0.7 + rng() * 0.8,
      kind: roll < 0.55 ? 'tuft' : roll < 0.72 ? 'patch' : roll < 0.86 ? 'flower' : 'pebble',
      hue: rng(),
    });
  }
  // A ring of old standing stones marks the beacon high point.
  const stones = [];
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * Math.PI * 2 + 0.3;
    stones.push({ x: BEACON_SITE.x + Math.cos(a) * 120, y: BEACON_SITE.y + Math.sin(a) * 92, s: 0.8 + rng() * 0.5 });
  }
  return { nodes, decor, stones, beacon: { ...BEACON_SITE }, spawn: { ...SPAWN } };
}

/** Solid world objects the player and creatures cannot walk through. */
export function nodeBlocks(node) {
  return !node.dead && (node.type === 'tree' || node.type === 'rock');
}
