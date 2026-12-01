// player.js — the castaway: movement with collision, tool swings, eating, taking damage.
// The survivor is quick and fragile; every system that hurts or feeds them routes through here.
import { isLand, shoreDepth, nodeBlocks } from './world.js';
import { hitNodes } from './gathering.js';
import { hitCreatures } from './creatures.js';
import { structureBlocks } from './building.js';

export const TOOLS = [
  { id: 'axe', name: 'Axe', key: '1' },
  { id: 'pick', name: 'Pick', key: '2' },
  { id: 'spear', name: 'Spear', key: '3' },
];
const SPEED = 172;
const SWING_CD = 0.38;

export function createPlayer(spawn) {
  return {
    x: spawn.x, y: spawn.y, vx: 0, vy: 0, r: 14,
    faceX: 0, faceY: 1, swingT: 0, swingCd: 0, hurtT: 0, walk: 0, moving: false,
  };
}

/** Can the survivor's circle stand at (x, y)? Checks shore, nodes and built structures. */
function freeAt(g, x, y, r) {
  if (!isLand(x, y) || shoreDepth(x, y) > 0.985) return false;
  for (const n of g.world.nodes) {
    if (nodeBlocks(n) && Math.hypot(n.x - x, n.y - y) < n.r + r - 4) return false;
  }
  return !structureBlocks(g, x, y, r);
}

export function updatePlayer(g, dt) {
  const p = g.player;
  const { x: ax, y: ay } = g.input.axes();
  const len = Math.hypot(ax, ay) || 1;
  const mx = (ax / len) * (ax !== 0 || ay !== 0 ? 1 : 0);
  const my = (ay / len) * (ax !== 0 || ay !== 0 ? 1 : 0);
  p.moving = ax !== 0 || ay !== 0;
  if (p.moving) { p.faceX = mx; p.faceY = my; p.walk += dt * 11; }
  const nx = p.x + mx * SPEED * dt;
  const ny = p.y + my * SPEED * dt;
  if (freeAt(g, nx, p.y, p.r)) p.x = nx;
  if (freeAt(g, p.x, ny, p.r)) p.y = ny;

  p.swingCd = Math.max(0, p.swingCd - dt);
  p.swingT = Math.max(0, p.swingT - dt * 3.4);
  p.hurtT = Math.max(0, p.hurtT - dt);

  // Tool selection: number keys, and the spear slot only exists once one is crafted.
  for (let i = 0; i < TOOLS.length; i += 1) {
    if (g.input.hit(`Digit${i + 1}`)) {
      if (TOOLS[i].id === 'spear' && !g.hasSpear) {
        g.banner = { text: 'No spear yet', sub: 'Craft one: 2 wood + 2 stone (C)', until: g.time + 2.2 };
      } else {
        g.tool = TOOLS[i].id;
      }
    }
  }

  // Swing: Space, or a mouse click the HUD did not claim.
  const wantSwing = g.input.hit('Space') || (g.input.mouse.clicked && !g.uiConsumedClick);
  if (wantSwing && p.swingCd <= 0 && g.mode === 'play') {
    p.swingCd = SWING_CD;
    p.swingT = 1;
    // Aim at the mouse when it is out in the world; otherwise swing the way we face.
    const wx = g.cam.x + g.input.mouse.x;
    const wy = g.cam.y + g.input.mouse.y;
    if (g.input.mouse.clicked && Math.hypot(wx - p.x, wy - p.y) > 26) {
      const d = Math.hypot(wx - p.x, wy - p.y);
      p.faceX = (wx - p.x) / d;
      p.faceY = (wy - p.y) / d;
    }
    g.audio.swing();
    hitNodes(g, p.x, p.y, p.faceX, p.faceY, g.tool);
    hitCreatures(g, p.x, p.y, p.faceX, p.faceY, g.tool);
  }

  // Eat the best food carried: cooked meat, then berries, then (risky) raw meat.
  if (g.input.hit('KeyF')) eatBest(g);
}

function eatBest(g) {
  const s = g.survival;
  const eat = (item, hungerGain, hpGain, label) => {
    g.inv[item] -= 1;
    s.hunger = Math.min(100, s.hunger + hungerGain);
    s.health = Math.min(100, Math.max(1, s.health + hpGain));
    g.audio.eat();
    g.floaters.push({ x: g.player.x, y: g.player.y - 34, text: label, color: '#ffd97a', t: 0, life: 1.1 });
  };
  if (g.inv.cookedMeat > 0) eat('cookedMeat', 52, 6, '+52 Hunger — cooked meat');
  else if (g.inv.berry > 0) eat('berry', 16, 2, '+16 Hunger — berries');
  else if (g.inv.rawMeat > 0) {
    const dodgy = g.rng() < 0.3;
    eat('rawMeat', 22, dodgy ? -5 : 0, dodgy ? 'Raw meat… that was dodgy' : '+22 Hunger — raw meat');
  } else {
    g.banner = { text: 'Nothing to eat', sub: 'Pick berries, or hunt a boar and cook its meat', until: g.time + 2.2 };
  }
}

/** Apply a creature's blow: brief invulnerability, a knockback shove and the red edge pulse. */
export function damagePlayer(g, amount, fromX, fromY) {
  const p = g.player;
  if (p.hurtT > 0 || g.mode !== 'play') return;
  p.hurtT = 0.55;
  g.survival.health = Math.max(0, g.survival.health - amount);
  g.damageFlash = 1;
  const d = Math.hypot(p.x - fromX, p.y - fromY) || 1;
  const kx = p.x + ((p.x - fromX) / d) * 26;
  const ky = p.y + ((p.y - fromY) / d) * 26;
  if (freeAt(g, kx, p.y, p.r)) p.x = kx;
  if (freeAt(g, p.x, ky, p.r)) p.y = ky;
  g.audio.hurt();
}
