// creatures.js — the island's teeth. Boars graze by day and charge anything that crowds them;
// wolves pour out of the dark at night and hunt the survivor, but firelight and a carried torch
// hold them at the edge of the light. Both are visibly distinct and flash red when struck.
import { isLand } from './world.js';
import { spawnPickup, spawnBurst } from './gathering.js';
import { damagePlayer } from './player.js';
import { structureBlocks, fireDistance } from './building.js';

const SPECIES = {
  boar: { hp: 6, r: 16, speed: 42, name: 'Boar' },
  wolf: { hp: 8, r: 15, speed: 99, name: 'Wolf' },
};

function makeCreature(g, kind, x, y) {
  const base = SPECIES[kind];
  return {
    kind, x, y, hp: base.hp, maxHp: base.hp, r: base.r,
    dirX: 1, dirY: 0, dirT: 0, state: 'wander', stateT: 0,
    atkCd: 0, flash: 0, walk: Math.random() * 6, dead: false,
  };
}

/** Place a creature directly (screenshot staging and tests); returns it. */
export function addCreature(g, kind, x, y) {
  const c = makeCreature(g, kind, x, y);
  g.creatures.push(c);
  return c;
}

function randomLandPoint(g, minDist, maxDist) {
  for (let i = 0; i < 24; i += 1) {
    const a = g.rng() * Math.PI * 2;
    const d = minDist + g.rng() * (maxDist - minDist);
    const x = g.player.x + Math.cos(a) * d;
    const y = g.player.y + Math.sin(a) * d;
    if (isLand(x, y)) return { x, y };
  }
  return null;
}

/** Keep the island populated: boars by day, a growing wolf pack by night. */
export function maintainCreatures(g, dt) {
  g.spawnT -= dt;
  const s = g.survival;
  // Nightfall announcement, once per day: the howl is the warning.
  if (s.isNight && g.lastHowlDay !== s.day) {
    g.lastHowlDay = s.day;
    g.audio.howl();
    g.banner = { text: 'Night falls', sub: 'Wolves hunt in the dark — stay near the fire', until: g.time + 3.4 };
  }
  if (g.spawnT > 0) return;
  g.spawnT = 2.5;
  const boars = g.creatures.filter((c) => c.kind === 'boar').length;
  const wolves = g.creatures.filter((c) => c.kind === 'wolf').length;
  if (!s.isNight && boars < 5) {
    const pt = randomLandPoint(g, 520, 820);
    if (pt) g.creatures.push(makeCreature(g, 'boar', pt.x, pt.y));
  }
  if (s.isNight && wolves < Math.min(1 + s.day, 4)) {
    const pt = randomLandPoint(g, 560, 760);
    if (pt) g.creatures.push(makeCreature(g, 'wolf', pt.x, pt.y));
  }
}

function moveCreature(g, c, dx, dy, speed, dt) {
  const len = Math.hypot(dx, dy) || 1;
  const nx = c.x + (dx / len) * speed * dt;
  const ny = c.y + (dy / len) * speed * dt;
  c.walk += dt * speed * 0.09;
  if (isLand(nx, c.y) && !structureBlocks(g, nx, c.y, c.r)) c.x = nx;
  if (isLand(c.x, ny) && !structureBlocks(g, c.x, ny, c.r)) c.y = ny;
  if (Math.abs(dx) > 0.01 || Math.abs(dy) > 0.01) { c.dirX = dx / len; c.dirY = dy / len; }
}

function updateBoar(g, c, dt) {
  const p = g.player;
  const dist = Math.hypot(p.x - c.x, p.y - c.y);
  c.stateT -= dt;
  if (c.state === 'wander') {
    c.dirT -= dt;
    if (c.dirT <= 0) {
      c.dirT = 2 + g.rng() * 3;
      const a = g.rng() * Math.PI * 2;
      c.dirX = Math.cos(a); c.dirY = Math.sin(a);
    }
    moveCreature(g, c, c.dirX, c.dirY, SPECIES.boar.speed, dt);
    if (dist < 118 && c.atkCd <= 0) { c.state = 'aim'; c.stateT = 0.45; }
  } else if (c.state === 'aim') {
    // Paws the ground, lines up on the survivor — the readable warning before the charge.
    c.dirX = (p.x - c.x) / (dist || 1);
    c.dirY = (p.y - c.y) / (dist || 1);
    if (c.stateT <= 0) { c.state = 'charge'; c.stateT = 0.55; g.audio.thock(); }
  } else if (c.state === 'charge') {
    moveCreature(g, c, c.dirX, c.dirY, 305, dt);
    if (dist < c.r + p.r + 4) {
      damagePlayer(g, 9, c.x, c.y);
      c.state = 'rest'; c.stateT = 1.3; c.atkCd = 2.2;
    }
    if (c.stateT <= 0) { c.state = 'rest'; c.stateT = 0.8; c.atkCd = 1.4; }
  } else if (c.state === 'rest') {
    if (c.stateT <= 0) c.state = 'wander';
  }
}

function updateWolf(g, c, dt) {
  const p = g.player;
  const s = g.survival;
  if (!s.isNight) {
    // Dawn breaks the pack: wolves flee to the treeline and are gone.
    moveCreature(g, c, c.x - p.x, c.y - p.y, 130, dt);
    if (Math.hypot(p.x - c.x, p.y - c.y) > 620) c.dead = true;
    return;
  }
  const dist = Math.hypot(p.x - c.x, p.y - c.y);
  const playerFire = fireDistance(g, p.x, p.y);
  const wolfFire = fireDistance(g, c.x, c.y);
  let dx = p.x - c.x;
  let dy = p.y - c.y;
  let speed = SPECIES.wolf.speed;
  if (playerFire < 190 && wolfFire < 205) {
    // The survivor is fireside: the wolf circles the light's edge, waiting for a mistake.
    const fire = g.structures.find((st) => st.type === 'campfire');
    if (fire) {
      const fx = c.x - fire.x;
      const fy = c.y - fire.y;
      const fl = Math.hypot(fx, fy) || 1;
      dx = (-fy / fl) * 1.4 + (fx / fl) * (fl < 178 ? 1 : -0.4);
      dy = (fx / fl) * 1.4 + (fy / fl) * (fl < 178 ? 1 : -0.4);
      speed = 62;
    }
  } else if (g.hasTorch && g.torchOn && dist < 150) {
    dx = -dx; dy = -dy; speed = 84; // a carried flame keeps them honest
  }
  moveCreature(g, c, dx, dy, speed, dt);
  if (dist < c.r + p.r + 3 && c.atkCd <= 0) {
    damagePlayer(g, 11, c.x, c.y);
    c.atkCd = 1.1;
  }
}

export function updateCreatures(g, dt) {
  for (const c of g.creatures) {
    c.flash = Math.max(0, c.flash - dt * 6);
    c.atkCd = Math.max(0, c.atkCd - dt);
    if (c.kind === 'boar') updateBoar(g, c, dt); else updateWolf(g, c, dt);
    // Spike traps bite anything that crosses them.
    for (const st of g.structures) {
      if (st.type === 'trap' && st.cd <= 0 && Math.hypot(st.x - c.x, st.y - c.y) < 24) {
        st.cd = 1.2;
        hurtCreature(g, c, 3, st.x, st.y);
        break;
      }
    }
  }
  g.creatures = g.creatures.filter((c) => !c.dead);
}

/** Shared wound path for swings and traps: flash, knockback, a damage number, death drops. */
export function hurtCreature(g, c, dmg, fromX, fromY) {
  c.hp -= dmg;
  c.flash = 1;
  g.floaters.push({ x: c.x, y: c.y - 32, text: `-${dmg}`, color: '#ff8a6b', t: 0, life: 0.55 });
  const d = Math.hypot(c.x - fromX, c.y - fromY) || 1;
  const nx = c.x + ((c.x - fromX) / d) * 20;
  const ny = c.y + ((c.y - fromY) / d) * 20;
  if (isLand(nx, ny)) { c.x = nx; c.y = ny; }
  spawnBurst(g, c.x, c.y, '#c8452c', 5);
  if (c.hp <= 0 && !c.dead) {
    c.dead = true;
    g.stats.fought += 1;
    g.audio.crack();
    if (c.kind === 'boar') {
      spawnPickup(g, c.x, c.y, 'rawMeat', 2);
    } else {
      if (g.rng() < 0.45) spawnPickup(g, c.x, c.y, 'rawMeat', 1);
      if (g.rng() < 0.3) spawnPickup(g, c.x, c.y, 'glow', 1);
    }
    g.floaters.push({ x: c.x, y: c.y - 26, text: `${SPECIES[c.kind].name} down!`, color: '#ffd97a', t: 0, life: 1.1 });
  }
}

/** One player swing against creatures in the arc; the spear is the real weapon. */
export function hitCreatures(g, px, py, dx, dy, tool) {
  const dmg = tool === 'spear' ? 3 : tool === 'axe' ? 2 : 1;
  let hit = false;
  for (const c of g.creatures) {
    const d = Math.hypot(c.x - px, c.y - py);
    if (d > 72 + c.r) continue;
    const dot = ((c.x - px) * dx + (c.y - py) * dy) / (d || 1);
    if (dot < 0.1 && d > 30) continue;
    hurtCreature(g, c, dmg, px, py);
    hit = true;
  }
  if (hit) g.audio.hit();
  return hit;
}
