// building.js — everything the survivor builds: campfires, walls, spike traps and the Signal
// Beacon. Owns placement rules (grid-snapped ghost, green/red validity), structure collision,
// firelight queries that survival and the wolves both obey, and the beacon's road to rescue.
import { isLand, shoreDepth } from './world.js';
import { recordRun } from './save.js';

export const GRID = 40;
export const STRUCTURE_INFO = {
  campfire: { name: 'Campfire', blockR: 15 },
  wall: { name: 'Wooden Wall', blockR: 19 },
  trap: { name: 'Spike Trap', blockR: 0 },
  beacon: { name: 'Signal Beacon', blockR: 26 },
};

export function addStructure(g, type, x, y) {
  const s = { type, x, y, lit: type === 'campfire', cd: 0, litT: 0, seed: g.rng() * 10 };
  g.structures.push(s);
  return s;
}

export const snap = (v) => Math.round(v / GRID) * GRID;

/** Where the build ghost currently points: mouse position, snapped to the building grid. */
export function ghostPosition(g) {
  return { x: snap(g.cam.x + g.input.mouse.x), y: snap(g.cam.y + g.input.mouse.y) };
}

export function canPlace(g, type, x, y) {
  if (!isLand(x, y) || shoreDepth(x, y) > 0.94) return false;
  if (Math.hypot(g.player.x - x, g.player.y - y) < 44) return false;
  if (Math.hypot(g.player.x - x, g.player.y - y) > 320) return false; // build within reach
  for (const n of g.world.nodes) {
    if (!n.dead && Math.hypot(n.x - x, n.y - y) < n.r + 20) return false;
  }
  for (const s of g.structures) {
    if (Math.hypot(s.x - x, s.y - y) < 42) return false;
  }
  if (type === 'beacon') {
    // The beacon only stands on the marked high point.
    return Math.hypot(g.world.beacon.x - x, g.world.beacon.y - y) < 130;
  }
  return Math.hypot(g.world.beacon.x - x, g.world.beacon.y - y) > 70;
}

/** True when a circle at (x, y) overlaps a solid structure (walls, campfire stones, the beacon). */
export function structureBlocks(g, x, y, r) {
  for (const s of g.structures) {
    const br = STRUCTURE_INFO[s.type].blockR;
    if (br > 0 && Math.hypot(s.x - x, s.y - y) < br + r - 3) return true;
  }
  return false;
}

/** Distance to the nearest campfire; Infinity when the island has none. */
export function fireDistance(g, x, y) {
  let best = Infinity;
  for (const s of g.structures) {
    if (s.type === 'campfire') best = Math.min(best, Math.hypot(s.x - x, s.y - y));
  }
  return best;
}

export function beaconStructure(g) {
  return g.structures.find((s) => s.type === 'beacon') || null;
}

/** How lit a point is, 0..1: campfire glow, the carried torch, a burning beacon. Wolves respect it. */
export function lightAt(g, x, y) {
  let light = 0;
  for (const s of g.structures) {
    if (s.type === 'campfire') light = Math.max(light, 1 - Math.hypot(s.x - x, s.y - y) / 200);
    if (s.type === 'beacon' && s.lit) light = Math.max(light, 1 - Math.hypot(s.x - x, s.y - y) / 340);
  }
  if (g.hasTorch && g.torchOn) light = Math.max(light, 1 - Math.hypot(g.player.x - x, g.player.y - y) / 145);
  return Math.max(0, light);
}

export function updateBuilding(g, dt) {
  for (const s of g.structures) {
    s.cd = Math.max(0, s.cd - dt);
    if (s.type === 'beacon' && s.lit) {
      s.litT += dt;
      if (s.litT > 2.6 && g.mode === 'play') {
        g.mode = 'victory';
        g.audio.chime();
        recordRun(g.records, g.stats, g.survival.day, true);
      }
    }
  }
}

/** E at the beacon, at night: light the signal fire and start the rescue. */
export function tryLightBeacon(g) {
  const b = beaconStructure(g);
  if (!b || b.lit) return false;
  if (Math.hypot(g.player.x - b.x, g.player.y - b.y) > 110) return false;
  if (!g.survival.isNight) {
    g.banner = { text: 'The beacon needs darkness', sub: 'Its flame must be seen from the sea — light it at night (E)', until: g.time + 2.6 };
    return false;
  }
  b.lit = true;
  b.litT = 0;
  g.audio.beaconHum();
  g.banner = { text: 'THE BEACON BURNS!', sub: 'Hold on — the ships have seen you…', until: g.time + 2.6 };
  return true;
}
