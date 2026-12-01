// render.js — everything the eye sees: island, nodes, structures, creatures, the castaway,
// day-night lighting with real light holes around fires, weather, and the build ghost.
// The world is drawn in its own painterly palette; the HUD (hud.js) borrows the same colours.
import { WORLD_W, WORLD_H, isLand } from './world.js';
import { canPlace, ghostPosition, beaconStructure } from './building.js';

/** Item icons shared by the HUD, pickups and panels: little canvas paintings, no image files. */
export function drawItemIcon(ctx, item, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  if (item === 'wood') {
    ctx.fillStyle = '#8a6b42';
    ctx.beginPath(); ctx.ellipse(0, 0, s * 0.5, s * 0.3, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c9a05e';
    ctx.beginPath(); ctx.ellipse(s * 0.18, -s * 0.1, s * 0.2, s * 0.16, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8a6b42'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(s * 0.18, -s * 0.1, s * 0.1, s * 0.08, 0.5, 0, Math.PI * 2); ctx.stroke();
  } else if (item === 'stone') {
    ctx.fillStyle = '#9aa0ad';
    ctx.beginPath();
    ctx.moveTo(-s * 0.45, s * 0.25); ctx.lineTo(-s * 0.2, -s * 0.3); ctx.lineTo(s * 0.3, -s * 0.38); ctx.lineTo(s * 0.48, s * 0.1); ctx.lineTo(s * 0.15, s * 0.32);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c3c9d4';
    ctx.beginPath(); ctx.moveTo(-s * 0.2, -s * 0.3); ctx.lineTo(s * 0.3, -s * 0.38); ctx.lineTo(s * 0.1, 0); ctx.closePath(); ctx.fill();
  } else if (item === 'berry') {
    ctx.fillStyle = '#4c7a3f';
    ctx.beginPath(); ctx.ellipse(s * 0.14, -s * 0.3, s * 0.22, s * 0.12, 0.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c63b57';
    for (const [bx, by] of [[-0.22, 0.05], [0.16, 0.12], [0, -0.14]]) {
      ctx.beginPath(); ctx.arc(bx * s, by * s, s * 0.19, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath(); ctx.arc(-s * 0.27, 0, s * 0.06, 0, Math.PI * 2); ctx.fill();
  } else if (item === 'rawMeat' || item === 'cookedMeat') {
    ctx.fillStyle = item === 'rawMeat' ? '#c0453e' : '#9c5a30';
    ctx.beginPath(); ctx.ellipse(-s * 0.08, 0, s * 0.36, s * 0.3, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#efe6d0'; ctx.lineWidth = s * 0.13; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(s * 0.14, s * 0.12); ctx.lineTo(s * 0.42, s * 0.36); ctx.stroke();
    ctx.fillStyle = '#efe6d0';
    ctx.beginPath(); ctx.arc(s * 0.46, s * 0.4, s * 0.11, 0, Math.PI * 2); ctx.fill();
  } else if (item === 'glow') {
    ctx.fillStyle = '#7ee2ff';
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.5); ctx.lineTo(s * 0.3, -s * 0.05); ctx.lineTo(s * 0.16, s * 0.45); ctx.lineTo(-s * 0.16, s * 0.45); ctx.lineTo(-s * 0.3, -s * 0.05);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d8f7ff';
    ctx.beginPath(); ctx.moveTo(0, -s * 0.5); ctx.lineTo(s * 0.3, -s * 0.05); ctx.lineTo(0, s * 0.1); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

const STARS = [];
{
  let seed = 1234567;
  const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  for (let i = 0; i < 150; i += 1) STARS.push({ x: rnd(), y: rnd() * 0.72, r: 0.6 + rnd() * 1.5, tw: rnd() * 6 });
}

let lightCanvas = null;

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}

export function renderWorld(g, ctx) {
  const { w: W, h: H } = g.view;
  const cam = g.cam;
  const t = g.time;

  // Sea, then island: sand rim, grass heart, the pale high point.
  ctx.fillStyle = '#274b63';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(255,255,255,0.10)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 5; i += 1) {
    const wy = ((i * 173 + t * 12) % (H + 80)) - 40;
    ctx.moveTo(0, wy);
    for (let x = 0; x <= W; x += 64) ctx.lineTo(x, wy + Math.sin(x * 0.02 + t + i) * 3);
  }
  ctx.stroke();

  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  ellipse(ctx, WORLD_W / 2, WORLD_H / 2, 1560, 1160);
  ctx.fillStyle = '#d9c08a';
  ctx.fill();
  const grassGrad = ctx.createRadialGradient(WORLD_W / 2, WORLD_H / 2, 200, WORLD_W / 2, WORLD_H / 2, 1500);
  grassGrad.addColorStop(0, '#79a84e');
  grassGrad.addColorStop(0.75, '#679a44');
  grassGrad.addColorStop(1, '#59853a');
  ellipse(ctx, WORLD_W / 2, WORLD_H / 2, 1505, 1105);
  ctx.fillStyle = grassGrad;
  ctx.fill();
  // The high point: pale, stony ground under the standing stones.
  ellipse(ctx, g.world.beacon.x, g.world.beacon.y, 175, 138);
  ctx.fillStyle = '#a8a58e';
  ctx.fill();
  ellipse(ctx, g.world.beacon.x, g.world.beacon.y, 130, 100);
  ctx.fillStyle = '#b5b198';
  ctx.fill();

  drawDecor(g, ctx);
  for (const st of g.world.stones) {
    ctx.fillStyle = '#8f8c7c';
    ctx.beginPath();
    ctx.ellipse(st.x, st.y, 13 * st.s, 20 * st.s, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath(); ctx.ellipse(st.x + 3, st.y + 16 * st.s, 12 * st.s, 4, 0, 0, Math.PI * 2); ctx.fill();
  }
  if (!beaconStructure(g)) {
    // An unbuilt beacon site breathes: a dashed gold ring says "the goal is here".
    ctx.strokeStyle = `rgba(255,210,90,${0.55 + Math.sin(t * 2.2) * 0.25})`;
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 8]);
    ctx.beginPath(); ctx.arc(g.world.beacon.x, g.world.beacon.y, 44, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }

  // Flat things first: traps, stumps, rubble, pickups.
  for (const s of g.structures) if (s.type === 'trap') drawTrap(ctx, s, t);
  for (const n of g.world.nodes) if (n.dead && n.type !== 'bush') drawNodeRemains(ctx, n);
  for (const pk of g.pickups) {
    const bob = Math.sin(t * 5 + pk.x) * 2.5;
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ellipse(ctx, pk.x, pk.y + 8, 8, 3); ctx.fill();
    drawItemIcon(ctx, pk.item, pk.x, pk.y + bob - 4, 21);
  }

  // Then everything with height, sorted by foot position so bodies overlap honestly.
  const tall = [];
  for (const n of g.world.nodes) if (!n.dead) tall.push({ y: n.y, draw: () => drawNode(ctx, n, t) });
  for (const s of g.structures) if (s.type !== 'trap') tall.push({ y: s.y, draw: () => drawStructure(ctx, s, t) });
  for (const c of g.creatures) tall.push({ y: c.y, draw: () => drawCreature(ctx, c, t, g.survival.darkness) });
  tall.push({ y: g.player.y, draw: () => drawPlayer(ctx, g, t) });
  tall.sort((a, b) => a.y - b.y);
  for (const d of tall) d.draw();

  // Particles and floaters ride above the world.
  for (const pt of g.particles) {
    ctx.globalAlpha = 1 - pt.t / pt.life;
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'center';
  for (const f of g.floaters) {
    ctx.globalAlpha = Math.min(1, (f.life - f.t) * 2);
    ctx.fillStyle = f.color;
    ctx.strokeStyle = 'rgba(30,20,8,0.8)';
    ctx.lineWidth = 3;
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;

  // Cook ring over the survivor's head while meat is on the fire.
  if (g.survival.cookProgress > 0) {
    const p = g.player;
    ctx.strokeStyle = 'rgba(0,0,0,0.4)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(p.x, p.y - 40, 10, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#ffb35c';
    ctx.beginPath(); ctx.arc(p.x, p.y - 40, 10, -Math.PI / 2, -Math.PI / 2 + g.survival.cookProgress * Math.PI * 2); ctx.stroke();
  }

  if (g.mode === 'build') drawGhost(g, ctx);
  ctx.restore();

  drawLighting(g, ctx);
  drawWeatherFx(g, ctx);
}

function drawDecor(g, ctx) {
  const cam = g.cam;
  const { w: W, h: H } = g.view;
  for (const d of g.world.decor) {
    if (d.x < cam.x - 30 || d.x > cam.x + W + 30 || d.y < cam.y - 30 || d.y > cam.y + H + 30) continue;
    if (d.kind === 'patch') {
      ctx.fillStyle = 'rgba(70,110,50,0.35)';
      ellipse(ctx, d.x, d.y, 46 * d.s, 20 * d.s); ctx.fill();
    } else if (d.kind === 'tuft') {
      ctx.strokeStyle = '#557f36';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let b = -1; b <= 1; b += 1) {
        ctx.moveTo(d.x + b * 3, d.y);
        ctx.quadraticCurveTo(d.x + b * 5, d.y - 7 * d.s, d.x + b * 7, d.y - 11 * d.s);
      }
      ctx.stroke();
    } else if (d.kind === 'flower') {
      ctx.fillStyle = d.hue < 0.5 ? '#e8e4f2' : '#f2d06b';
      for (let pt = 0; pt < 4; pt += 1) {
        const a = (pt / 4) * Math.PI * 2;
        ctx.beginPath(); ctx.arc(d.x + Math.cos(a) * 3.4, d.y + Math.sin(a) * 3.4, 2.4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#e8973c';
      ctx.beginPath(); ctx.arc(d.x, d.y, 2, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = '#8f9299';
      ellipse(ctx, d.x, d.y, 5 * d.s, 3.4 * d.s); ctx.fill();
    }
  }
}

function drawNode(ctx, n, t) {
  const shakeX = n.shake > 0 ? Math.sin(t * 55 + n.id) * n.shake * 3.2 : 0;
  ctx.save();
  ctx.translate(n.x + shakeX, n.y);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ellipse(ctx, 0, 6, n.r + 5, 6); ctx.fill();
  if (n.type === 'tree') {
    ctx.fillStyle = '#7a5a36';
    ctx.fillRect(-4, -16, 8, 20);
    const sway = Math.sin(t * 1.3 + n.sway) * 2.4;
    const greens = ['#3f7031', '#4c8140', '#5b914a'];
    const blobs = [[0, -34, 24], [-17, -22, 17], [17, -23, 18]];
    blobs.forEach(([bx, by, br], i) => {
      ctx.fillStyle = greens[i];
      ctx.beginPath(); ctx.arc(bx + sway, by, br, 0, Math.PI * 2); ctx.fill();
    });
    ctx.fillStyle = 'rgba(255,255,200,0.13)';
    ctx.beginPath(); ctx.arc(-7 + sway, -40, 10, 0, Math.PI * 2); ctx.fill();
  } else if (n.type === 'rock') {
    ctx.fillStyle = '#878d99';
    ctx.beginPath();
    ctx.moveTo(-20, 6); ctx.lineTo(-13, -14); ctx.lineTo(2, -22); ctx.lineTo(17, -10); ctx.lineTo(20, 6);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#a6adb9';
    ctx.beginPath();
    ctx.moveTo(-13, -14); ctx.lineTo(2, -22); ctx.lineTo(6, -2); ctx.lineTo(-6, 2);
    ctx.closePath(); ctx.fill();
    if (n.hp < n.maxHp) {
      ctx.strokeStyle = 'rgba(40,42,48,0.65)';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-4, -16); ctx.lineTo(1, -6); ctx.lineTo(-3, 2); ctx.stroke();
    }
    if (n.id % 5 === 0) { // a whisper of glowshard in some rocks
      ctx.fillStyle = '#7ee2ff';
      ctx.beginPath(); ctx.moveTo(9, -12); ctx.lineTo(13, -6); ctx.lineTo(9, -1); ctx.lineTo(6, -7); ctx.closePath(); ctx.fill();
    }
  } else { // bush
    const greens = ['#477a38', '#548c42'];
    [[-10, -6, 12], [10, -6, 12], [0, -13, 13]].forEach(([bx, by, br], i) => {
      ctx.fillStyle = greens[i % 2];
      ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
    });
    ctx.fillStyle = '#c63b57';
    for (let i = 0; i < 6; i += 1) {
      const a = i * 2.4 + n.sway;
      ctx.beginPath(); ctx.arc(Math.cos(a) * 11, -9 + Math.sin(a) * 6, 3, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (n.flash > 0) {
    ctx.globalAlpha = n.flash * 0.55;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(0, n.type === 'tree' ? -26 : -8, n.r + 8, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawNodeRemains(ctx, n) {
  ctx.save();
  ctx.translate(n.x, n.y);
  if (n.type === 'tree') {
    ctx.fillStyle = '#8a6b42';
    ctx.fillRect(-8, -7, 16, 11);
    ctx.fillStyle = '#c9a05e';
    ellipse(ctx, 0, -7, 8, 3.4); ctx.fill();
    ctx.strokeStyle = '#8a6b42'; ctx.lineWidth = 1.4;
    ellipse(ctx, 0, -7, 4.6, 1.9); ctx.stroke();
    ctx.fillStyle = '#7a5a36';
    ctx.fillRect(10, 2, 15, 5); // one felled log, left where it fell
  } else if (n.type === 'rock') {
    ctx.fillStyle = '#7d838f';
    for (const [rx, ry, rr] of [[-9, 2, 6], [7, 4, 5], [0, -3, 4]]) {
      ctx.beginPath(); ctx.arc(rx, ry, rr, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

function drawTrap(ctx, s) {
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.fillStyle = '#6e5133';
  ctx.fillRect(-17, -6, 34, 12);
  ctx.fillStyle = '#d7dce6';
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(i * 11 - 4.5, 0); ctx.lineTo(i * 11, -13); ctx.lineTo(i * 11 + 4.5, 0);
    ctx.fill();
  }
  ctx.restore();
}

function drawStructure(ctx, s, t) {
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ellipse(ctx, 0, 8, 26, 7); ctx.fill();
  if (s.type === 'campfire') {
    ctx.fillStyle = '#8f9299';
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2;
      ctx.beginPath(); ctx.arc(Math.cos(a) * 15, Math.sin(a) * 8 + 3, 4.4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = '#7a5a36'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-11, 5); ctx.lineTo(10, -1); ctx.moveTo(-10, -1); ctx.lineTo(11, 5); ctx.stroke();
    const flick = 1 + Math.sin(t * 11 + s.seed) * 0.16 + Math.sin(t * 23 + s.seed * 2) * 0.08;
    ctx.fillStyle = '#ff9a3c';
    ctx.beginPath();
    ctx.moveTo(0, -24 * flick);
    ctx.quadraticCurveTo(10, -4, 0, 2);
    ctx.quadraticCurveTo(-10, -4, 0, -24 * flick);
    ctx.fill();
    ctx.fillStyle = '#ffd23c';
    ctx.beginPath();
    ctx.moveTo(0, -15 * flick);
    ctx.quadraticCurveTo(6, -3, 0, 1);
    ctx.quadraticCurveTo(-6, -3, 0, -15 * flick);
    ctx.fill();
  } else if (s.type === 'wall') {
    ctx.fillStyle = '#a87f4e';
    ctx.fillRect(-22, -30, 9, 38);
    ctx.fillRect(13, -30, 9, 38);
    ctx.fillStyle = '#bb9059';
    ctx.fillRect(-24, -24, 48, 9);
    ctx.fillStyle = '#9c7443';
    ctx.fillRect(-24, -11, 48, 9);
    ctx.fillStyle = '#8a6535';
    ctx.fillRect(-24, 2, 48, 7);
    ctx.fillStyle = '#5d4525';
    for (const [nx, ny] of [[-19, -20], [17, -20], [-19, -7], [17, -7]]) {
      ctx.beginPath(); ctx.arc(nx, ny, 1.7, 0, Math.PI * 2); ctx.fill();
    }
  } else if (s.type === 'beacon') {
    const dep = s.dep || null; // structures raised before the deposit system count as complete
    const frac = dep ? (dep.wood + dep.stone + dep.glow) / 53 : 1;
    if (frac < 1) { ctx.save(); ctx.scale(1.32, 1.32); drawBeaconConstruction(ctx, dep, frac, t); ctx.restore(); }
    else drawBeaconComplete(ctx, s, t);
  }
  ctx.restore();
}

/**
 * The beacon going up, drawn from what has actually been deposited: a stone base that grows
 * with the stone banked, a log pile that grows with the wood, a frame that rises with the
 * total, scaffold once the work is well begun, and the glowshard socket waiting at the top.
 */
function drawBeaconConstruction(ctx, dep, frac, t) {
  const d = dep || { wood: 0, stone: 0, glow: 0 };
  // Stone base: grey boulders heaped in a rough mound, more as stone is deposited.
  const stones = Math.round((d.stone / 20) * 8);
  ctx.fillStyle = '#8f9299';
  for (let i = 0; i < stones; i += 1) {
    const a = (i / Math.max(1, stones)) * Math.PI - Math.PI;
    const bx = Math.cos(a) * 20;
    const by = 6 + Math.sin(a) * 5 - Math.floor(i / 4) * 7;
    ctx.beginPath(); ctx.arc(bx, by, 6.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#a6adb9';
  ctx.beginPath(); ctx.ellipse(0, 7, 26, 6, 0, 0, Math.PI * 2); ctx.fill();
  // The deposited log pile beside the site: the wood the survivor has hauled up the hill.
  const logs = Math.round((d.wood / 30) * 5);
  for (let i = 0; i < logs; i += 1) {
    const ly = 8 - Math.floor(i / 2) * 7;
    const lx = 44 + (i % 2) * 4;
    ctx.fillStyle = i % 2 ? '#8a6b42' : '#7a5a36';
    ctx.beginPath(); ctx.ellipse(lx, ly, 15, 4.6, 0.12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c9a05e';
    ctx.beginPath(); ctx.ellipse(lx + 13, ly - 1, 3.4, 3.4, 0, 0, Math.PI * 2); ctx.fill();
  }
  // The frame rises with the whole deposit: two legs and a crossbar, taller every trip.
  const h = 16 + frac * 36;
  const spread = 26 - frac * 8;
  ctx.strokeStyle = '#7a5a36'; ctx.lineWidth = 6.5; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-spread, 8); ctx.lineTo(-5, -h);
  ctx.moveTo(spread, 8); ctx.lineTo(5, -h);
  ctx.moveTo(-spread * 0.62, -h * 0.52); ctx.lineTo(spread * 0.62, -h * 0.52);
  ctx.stroke();
  // Scaffold once the work is well begun: a pole, a plank to stand on, a diagonal brace.
  if (frac >= 0.4) {
    ctx.strokeStyle = '#a87f4e'; ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(30, 10); ctx.lineTo(30, -h - 12);
    ctx.moveTo(-spread * 0.62, -h * 0.52); ctx.lineTo(31, -h * 0.52);
    ctx.moveTo(30, 6); ctx.lineTo(8, -h * 0.45);
    ctx.stroke();
    ctx.fillStyle = '#bb9059';
    ctx.fillRect(-spread * 0.62, -h * 0.52 - 4, spread * 0.62 + 31, 4);
  }
  // The socket at the top: an iron bowl on a short post, its glowshards banked one by one.
  ctx.fillStyle = '#5d4525';
  ellipse(ctx, 0, -h - 4, 15, 5); ctx.fill();
  ctx.fillStyle = '#3c3f45';
  ctx.beginPath(); ctx.arc(0, -h - 6, 9, Math.PI, 0); ctx.fill();
  if (d.glow > 0) {
    ctx.fillStyle = '#7ee2ff';
    for (let i = 0; i < d.glow; i += 1) {
      ctx.beginPath(); ctx.arc(-5 + i * 5, -h - 7, 2.8, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    // The empty socket breathes faintly, asking for its glowshards.
    ctx.strokeStyle = `rgba(126,226,255,${0.35 + Math.sin(t * 2.4) * 0.2})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, -h - 6, 9, Math.PI, 0); ctx.stroke();
  }
}

/** The finished beacon: tripod, bowl, and — once lit — the beam the ships cannot miss. */
function drawBeaconComplete(ctx, s, t) {
    ctx.strokeStyle = '#7a5a36'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-24, 8); ctx.lineTo(-7, -44);
    ctx.moveTo(24, 8); ctx.lineTo(7, -44);
    ctx.moveTo(-17, -16); ctx.lineTo(17, -16);
    ctx.stroke();
    ctx.fillStyle = '#5d4525';
    ellipse(ctx, 0, -48, 17, 6); ctx.fill();
    ctx.fillStyle = '#3c3f45';
    ctx.beginPath(); ctx.arc(0, -50, 10, Math.PI, 0); ctx.fill();
    if (s.lit) {
      const flick = 1 + Math.sin(t * 9 + s.seed) * 0.15;
      ctx.fillStyle = '#7ee2ff';
      ctx.beginPath();
      ctx.moveTo(0, -78 * flick);
      ctx.quadraticCurveTo(11, -52, 0, -44);
      ctx.quadraticCurveTo(-11, -52, 0, -78 * flick);
      ctx.fill();
      ctx.fillStyle = '#eafcff';
      ctx.beginPath(); ctx.arc(0, -52, 4.6, 0, Math.PI * 2); ctx.fill();
      // The beam: a pillar of light the ships cannot miss.
      const beam = ctx.createLinearGradient(0, -60, 0, -760);
      beam.addColorStop(0, 'rgba(160,235,255,0.5)');
      beam.addColorStop(1, 'rgba(160,235,255,0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(-13, -58); ctx.lineTo(13, -58); ctx.lineTo(30, -760); ctx.lineTo(-30, -760);
      ctx.closePath(); ctx.fill();
    } else {
      ctx.fillStyle = '#7ee2ff';
      ctx.beginPath(); ctx.arc(0, -52, 3.4, 0, Math.PI * 2); ctx.fill(); // one unlit glowshard waits in the bowl
    }
}

function drawCreature(ctx, c, t, darkness) {
  ctx.save();
  ctx.translate(c.x, c.y);
  const flip = c.dirX < 0 ? -1 : 1;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ellipse(ctx, 0, 8, c.r + 4, 5.5); ctx.fill();
  const bob = Math.sin(c.walk) * 1.6;
  ctx.translate(0, bob * 0.3);
  if (c.kind === 'boar') {
    ctx.fillStyle = '#6d4c33';
    ellipse(ctx, 0, -4, 19, 12.5); ctx.fill();
    ctx.fillStyle = '#7d5a3d';
    ellipse(ctx, 13 * flip, -6, 10, 8.6); ctx.fill();
    ctx.fillStyle = '#c99a86';
    ellipse(ctx, 20 * flip, -4, 4.6, 3.6); ctx.fill();
    ctx.strokeStyle = '#efe6d0'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(16 * flip, 0); ctx.quadraticCurveTo(20 * flip, 3, 21 * flip, -1); ctx.stroke();
    ctx.fillStyle = '#5d3f2a';
    ctx.beginPath(); ctx.moveTo(6 * flip, -15); ctx.lineTo(11 * flip, -20); ctx.lineTo(13 * flip, -14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#241a12';
    ctx.beginPath(); ctx.arc(14 * flip, -9, 2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#6d4c33'; ctx.lineWidth = 3;
    for (const lx of [-11, 9]) {
      ctx.beginPath(); ctx.moveTo(lx, 4); ctx.lineTo(lx + Math.sin(c.walk + lx) * 3, 10); ctx.stroke();
    }
    if (c.state === 'aim') {
      ctx.fillStyle = '#ffd23c';
      ctx.font = 'bold 17px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', 0, -30);
    }
  } else { // wolf
    ctx.fillStyle = '#5c6470';
    ellipse(ctx, 0, -5, 18, 9.6); ctx.fill();
    ctx.fillStyle = '#6a7482';
    ellipse(ctx, 14 * flip, -8, 8.6, 6.8); ctx.fill();
    ctx.fillStyle = '#4a515c';
    ctx.beginPath(); ctx.moveTo(19 * flip, -6); ctx.lineTo(26 * flip, -4); ctx.lineTo(19 * flip, -2); ctx.closePath(); ctx.fill();
    for (const ex of [9, 17]) {
      ctx.fillStyle = '#5c6470';
      ctx.beginPath();
      ctx.moveTo(ex * flip - 3, -13); ctx.lineTo(ex * flip, -20); ctx.lineTo(ex * flip + 3.4, -13);
      ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = '#5c6470'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-16 * flip, -8); ctx.quadraticCurveTo(-24 * flip, -12 + Math.sin(c.walk) * 2, -27 * flip, -6); ctx.stroke();
    ctx.strokeStyle = '#454c57'; ctx.lineWidth = 3;
    for (const lx of [-10, 9]) {
      ctx.beginPath(); ctx.moveTo(lx, 2); ctx.lineTo(lx + Math.sin(c.walk + lx) * 3, 9); ctx.stroke();
    }
    if (darkness > 0.2) {
      // Moonlight catches the wolf's back: a cool rim so the shape reads against the dark
      // ground long before it reaches the firelight.
      ctx.strokeStyle = 'rgba(168,198,255,0.75)';
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.ellipse(0, -5, 18, 9.6, 0, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(14 * flip, -8, 8.6, 6.8, 0, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    }
    // Amber eyes that shine out of the dark — the night shot's whole threat in two dots.
    ctx.fillStyle = darkness > 0.15 ? '#ffd75e' : '#2c2c20';
    ctx.beginPath(); ctx.arc(15.5 * flip, -9.5, 3, 0, Math.PI * 2); ctx.fill();
    if (darkness > 0.15) {
      ctx.fillStyle = 'rgba(255,207,77,0.7)';
      ctx.beginPath(); ctx.arc(15.5 * flip, -9.5, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,215,94,0.95)';
      ctx.beginPath(); ctx.arc(10.5 * flip, -10.5, 2.4, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (c.flash > 0) {
    ctx.globalAlpha = c.flash * 0.6;
    ctx.fillStyle = '#e33b26';
    ellipse(ctx, 0, -5, c.r + 5, c.r); ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  if (c.hp < c.maxHp) {
    ctx.fillStyle = 'rgba(20,16,10,0.65)';
    ctx.fillRect(c.x - 15, c.y - 34, 30, 5);
    ctx.fillStyle = '#d84b38';
    ctx.fillRect(c.x - 14, c.y - 33, 28 * (c.hp / c.maxHp), 3);
  }
}

function drawPlayer(ctx, g, t) {
  const p = g.player;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ellipse(ctx, 0, 10, 13, 4.6); ctx.fill();
  const bob = p.moving ? Math.abs(Math.sin(p.walk)) * 2 : Math.sin(t * 2.2) * 0.7;
  ctx.translate(0, -bob);
  const flip = p.faceX < -0.2 ? -1 : 1;
  // Legs and shorts.
  ctx.strokeStyle = '#8a5a3b'; ctx.lineWidth = 4.6; ctx.lineCap = 'round';
  const stride = p.moving ? Math.sin(p.walk) * 5 : 0;
  ctx.beginPath();
  ctx.moveTo(-3, 2); ctx.lineTo(-3 + stride, 10);
  ctx.moveTo(3, 2); ctx.lineTo(3 - stride, 10);
  ctx.stroke();
  ctx.fillStyle = '#7a4a2e';
  ctx.fillRect(-6.4, -2, 12.8, 6);
  // Torso: a torn teal shirt — the one bright thing on the island.
  ctx.fillStyle = '#2e8f86';
  ctx.beginPath(); ctx.ellipse(0, -8, 8.4, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#267a72';
  ctx.fillRect(-8.4, -6, 16.8, 3);
  // Head: skin, dark hair, a determined face.
  ctx.fillStyle = '#e8b58a';
  ctx.beginPath(); ctx.arc(0, -20, 6.8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a2a1c';
  ctx.beginPath(); ctx.arc(0, -22.4, 6.8, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(-6.8, -22.6, 13.6, 2.6);
  ctx.fillStyle = '#2c1c10';
  ctx.beginPath(); ctx.arc(2.6 * flip, -19.6, 1.1, 0, Math.PI * 2); ctx.fill();
  // Swinging arm + tool.
  const swingA = Math.atan2(p.faceY, p.faceX);
  const progress = 1 - p.swingT;
  const arc = p.swingT > 0 ? swingA - 1.15 + progress * 1.9 : swingA + 0.5;
  const hx = Math.cos(arc) * 13;
  const hy = -6 + Math.sin(arc) * 13;
  ctx.strokeStyle = '#e8b58a'; ctx.lineWidth = 4.2;
  ctx.beginPath(); ctx.moveTo(3 * flip, -9); ctx.lineTo(hx, hy); ctx.stroke();
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(arc + Math.PI / 2);
  drawTool(ctx, g.tool);
  ctx.restore();
  if (p.swingT > 0.55) { // the whoosh arc
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, -6, 30, swingA - 0.9, swingA + 0.7); ctx.stroke();
  }
  // Carried torch in the off hand.
  if (g.hasTorch && g.torchOn) {
    const tx = -11 * flip;
    ctx.strokeStyle = '#8a6b42'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(-4 * flip, -8); ctx.lineTo(tx, -13); ctx.stroke();
    const flick = 1 + Math.sin(t * 13) * 0.18;
    ctx.fillStyle = '#ff9a3c';
    ctx.beginPath(); ctx.arc(tx, -19 * flick, 5.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd23c';
    ctx.beginPath(); ctx.arc(tx, -19 * flick, 2.7, 0, Math.PI * 2); ctx.fill();
  }
  if (p.hurtT > 0.25) {
    ctx.globalAlpha = (p.hurtT - 0.25) * 1.4;
    ctx.fillStyle = '#e33b26';
    ctx.beginPath(); ctx.arc(0, -9, 17, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawTool(ctx, tool) {
  ctx.lineCap = 'round';
  if (tool === 'axe') {
    ctx.strokeStyle = '#8a6b42'; ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(0, -9); ctx.stroke();
    ctx.fillStyle = '#b9bec9';
    ctx.beginPath();
    ctx.moveTo(0, -11); ctx.quadraticCurveTo(9, -9, 8, -2); ctx.quadraticCurveTo(4, -4, 0, -4);
    ctx.closePath(); ctx.fill();
  } else if (tool === 'pick') {
    ctx.strokeStyle = '#8a6b42'; ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.moveTo(0, 9); ctx.lineTo(0, -8); ctx.stroke();
    ctx.strokeStyle = '#b9bec9'; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(-9, -6); ctx.quadraticCurveTo(0, -12, 9, -6); ctx.stroke();
  } else {
    ctx.strokeStyle = '#8a6b42'; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(0, 11); ctx.lineTo(0, -12); ctx.stroke();
    ctx.fillStyle = '#d7dce6';
    ctx.beginPath();
    ctx.moveTo(-3.4, -12); ctx.lineTo(0, -22); ctx.lineTo(3.4, -12);
    ctx.closePath(); ctx.fill();
  }
}

function drawGhost(g, ctx) {
  const pos = ghostPosition(g);
  const ok = canPlace(g, g.buildType, pos.x, pos.y);
  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = ok ? '#7ee787' : '#e33b26';
  ctx.strokeStyle = ok ? '#2f7a3d' : '#8c2318';
  ctx.lineWidth = 2;
  if (g.buildType === 'wall') { ctx.fillRect(-24, -28, 48, 36); ctx.strokeRect(-24, -28, 48, 36); }
  else if (g.buildType === 'beacon') {
    ctx.beginPath(); ctx.moveTo(-24, 10); ctx.lineTo(0, -52); ctx.lineTo(24, 10); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.strokeStyle = 'rgba(20,16,8,0.85)';
  ctx.lineWidth = 3.4;
  const label = ok ? 'Click to build here' : g.buildType === 'beacon' ? 'The beacon must stand on the high point' : 'Cannot build here';
  ctx.strokeText(label, 0, 34);
  ctx.fillText(label, 0, 34);
  ctx.restore();
}

/** Night itself: a dark veil with holes punched where firelight lives, plus stars, a blue
 * moonlight tint and the slow shadows of clouds crossing the moon. There is no moon disc:
 * in a top-down world the moon is a light, not an object. */
function drawLighting(g, ctx) {
  const { w: W, h: H } = g.view;
  const dark = g.survival.darkness;
  const t = g.time;
  if (dark > 0.02) {
    ctx.save();
    ctx.globalAlpha = dark;
    ctx.fillStyle = '#7a86c9';
    for (const s of STARS) {
      ctx.globalAlpha = dark * (0.55 + 0.45 * Math.sin(t * 1.7 + s.tw));
      ctx.beginPath(); ctx.arc(s.x * W, s.y * H, s.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  if (dark <= 0.02 && !beaconStructure(g)?.lit) return;
  if (!lightCanvas) lightCanvas = document.createElement('canvas');
  if (lightCanvas.width !== W || lightCanvas.height !== H) { lightCanvas.width = W; lightCanvas.height = H; }
  const lc = lightCanvas.getContext('2d');
  lc.clearRect(0, 0, W, H);
  lc.fillStyle = `rgba(9,13,38,${dark})`;
  lc.fillRect(0, 0, W, H);
  lc.globalCompositeOperation = 'destination-out';
  const hole = (x, y, r, strength) => {
    const grad = lc.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, `rgba(0,0,0,${strength})`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    lc.fillStyle = grad;
    lc.beginPath(); lc.arc(x, y, r, 0, Math.PI * 2); lc.fill();
  };
  const cam = g.cam;
  for (const s of g.structures) {
    if (s.type === 'campfire') {
      // Two passes: a bright heart and a wide, weak feather, so the light's edge breathes
      // instead of ending in a hard circle.
      hole(s.x - cam.x, s.y - cam.y, 335 + Math.sin(t * 9 + s.seed) * 10, 0.42);
      hole(s.x - cam.x, s.y - cam.y, 218 + Math.sin(t * 9 + s.seed) * 8, 0.88);
    }
    if (s.type === 'beacon' && s.lit) hole(s.x - cam.x, s.y - cam.y, 350, 0.97);
  }
  if (g.hasTorch && g.torchOn) {
    hole(g.player.x - cam.x, g.player.y - cam.y, 230, 0.35);
    hole(g.player.x - cam.x, g.player.y - cam.y, 152, 0.82);
  }
  hole(g.player.x - cam.x, g.player.y - cam.y, 56, 0.35); // you can always just see yourself
  lc.globalCompositeOperation = 'source-over';
  ctx.drawImage(lightCanvas, 0, 0);
  if (dark > 0.02) {
    // Moonlight itself: a cool blue wash over everything the fires do not warm.
    ctx.fillStyle = `rgba(86,116,214,${0.07 * dark})`;
    ctx.fillRect(0, 0, W, H);
    // Cloud shadows: three broad, soft ellipses drifting slowly across the whole scene.
    ctx.save();
    for (let i = 0; i < 3; i += 1) {
      const shx = ((i * 560 + t * 17) % (W + 720)) - 360;
      const shy = 130 + i * 235;
      ctx.save();
      ctx.translate(shx, shy);
      ctx.scale(1, 0.36);
      const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 320);
      grad.addColorStop(0, `rgba(3,5,18,${0.34 * dark})`);
      grad.addColorStop(1, 'rgba(3,5,18,0)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(0, 0, 320, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
  // Warm tint inside firelight.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const s of g.structures) {
    if (s.type !== 'campfire') continue;
    const x = s.x - cam.x;
    const y = s.y - cam.y;
    const grad = ctx.createRadialGradient(x, y, 0, x, y, 120);
    grad.addColorStop(0, 'rgba(255,150,50,0.13)');
    grad.addColorStop(1, 'rgba(255,150,50,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(x, y, 120, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawWeatherFx(g, ctx) {
  const { w: W, h: H } = g.view;
  const w = g.weather;
  const t = g.time;
  if (w.rain > 0.03) {
    ctx.strokeStyle = `rgba(190,215,240,${0.5 * w.rain})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 90 * w.rain; i += 1) {
      const rx = ((i * 197.3 + t * 620) % (W + 60)) - 30;
      const ry = ((i * 131.7 + t * 880) % (H + 40)) - 20;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 5, ry + 15);
    }
    ctx.stroke();
    // Puddle sheen on the ground.
    ctx.fillStyle = `rgba(200,225,250,${0.10 * w.rain})`;
    for (let i = 0; i < 7; i += 1) {
      const px = ((i * 331 + 90) % W);
      const py = ((i * 211 + 140) % H);
      ellipse(ctx, px, py, 44 + (i % 3) * 18, 9);
      ctx.fill();
    }
  }
  if (w.fog > 0.03) {
    ctx.fillStyle = `rgba(232,238,244,${0.34 * w.fog})`;
    for (let i = 0; i < 6; i += 1) {
      const fx = ((i * 290 + t * 14) % (W + 300)) - 150;
      const fy = 90 + ((i * 149) % (H - 160));
      ellipse(ctx, fx, fy, 190, 44);
      ctx.fill();
    }
  }
  if (w.flash > 0) {
    ctx.fillStyle = `rgba(240,246,255,${w.flash * 0.45})`;
    ctx.fillRect(0, 0, W, H);
  }
  // Dusk and dawn gild the world.
  const phase = g.survival.phase;
  if (phase === 'dusk' || phase === 'dawn') {
    ctx.fillStyle = 'rgba(255,140,60,0.07)';
    ctx.fillRect(0, 0, W, H);
  }
}
