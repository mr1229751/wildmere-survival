// building.js — everything the survivor builds: campfires, walls, spike traps and the Signal
// Beacon. Owns placement rules (grid-snapped ghost, green/red validity), structure collision,
// firelight queries that survival and the wolves both obey, and the beacon's road to rescue.
// The beacon is never crafted in a menu and never placed from a bag: it is BUILT at the high
// point by depositing materials (E beside the site). Deposited counts live in g.dep, only ever
// rise, and drive both the objective banner and the half-built beacon the renderer draws — so
// the goal's progress can never appear to run backwards.
import { isLand, shoreDepth } from './world.js';
import { recordRun } from './save.js';

export const BEACON_COST = { wood: 30, stone: 20, glow: 3 };
export const BEACON_TOTAL = BEACON_COST.wood + BEACON_COST.stone + BEACON_COST.glow;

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

/** Deposited fraction of the beacon, 0..1: how much of it physically stands at the site. */
export function beaconFraction(g) {
  const d = g.dep || { wood: 0, stone: 0, glow: 0 };
  return (d.wood + d.stone + d.glow) / BEACON_TOTAL;
}

export function beaconDepComplete(g) {
  const d = g.dep || { wood: 0, stone: 0, glow: 0 };
  return d.wood >= BEACON_COST.wood && d.stone >= BEACON_COST.stone && d.glow >= BEACON_COST.glow;
}

export function nearBeaconSite(g, r = 150) {
  return Math.hypot(g.player.x - g.world.beacon.x, g.player.y - g.world.beacon.y) < r;
}

/** The build site itself: created by the first deposit, and always mirrors g.dep for the renderer. */
export function ensureBeaconSite(g) {
  let b = beaconStructure(g);
  if (!b) b = addStructure(g, 'beacon', g.world.beacon.x, g.world.beacon.y);
  b.dep = g.dep;
  return b;
}

/**
 * E beside the high point: carry materials out of the pack and into the beacon.
 * Wood goes in first, then stone, then glowshards; deposited counts never decrease.
 * Returns true when the press was spent here (so E does not fall through to lighting).
 */
export function depositAtBeacon(g) {
  if (!nearBeaconSite(g)) return false;
  if (beaconDepComplete(g)) return false; // a finished beacon: E means "light it"
  ensureBeaconSite(g);
  const names = { wood: 'wood', stone: 'stone', glow: 'glowshards' };
  const moved = [];
  for (const item of ['wood', 'stone', 'glow']) {
    const take = Math.min(g.inv[item], BEACON_COST[item] - g.dep[item]);
    if (take > 0) {
      g.inv[item] -= take;
      g.dep[item] += take;
      moved.push(`${take} ${names[item]}`);
      g.floaters.push({ x: g.world.beacon.x, y: g.world.beacon.y - 64 - moved.length * 16, text: `+${take} ${names[item]}`, color: '#ffe9a8', t: 0, life: 1.1 });
    }
  }
  if (moved.length > 0) {
    g.audio.place();
    if (beaconDepComplete(g)) {
      g.banner = { text: 'THE BEACON STANDS COMPLETE', sub: 'Light it at night — stand beside it and press E', until: g.time + 3 };
    } else {
      const raised = g.dep.wood + g.dep.stone + g.dep.glow;
      g.banner = { text: 'Deposited at the beacon', sub: `${moved.join(' · ')} — ${raised}/${BEACON_TOTAL} raised`, until: g.time + 2.4 };
    }
  } else {
    const need = ['wood', 'stone', 'glow']
      .filter((item) => g.dep[item] < BEACON_COST[item])
      .map((item) => `${BEACON_COST[item] - g.dep[item]} ${names[item]}`);
    g.banner = { text: 'Nothing to deposit', sub: `The beacon still needs: ${need.join(' · ')}`, until: g.time + 2.4 };
  }
  return true;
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
  if (!beaconDepComplete(g)) {
    g.banner = { text: 'The beacon is unfinished', sub: 'Deposit more wood, stone and glowshards here (E) before it can burn', until: g.time + 2.6 };
    return false;
  }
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
