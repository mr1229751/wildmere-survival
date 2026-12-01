// crafting.js — the recipes that turn gathered junk into survival: fire, light, walls, traps,
// and a spear. The panel pauses the world; every cost is a choice — wood spent on a wall is
// wood the beacon will not get. The Signal Beacon itself is NOT crafted here: it is built by
// depositing its materials at the high point (building.js), and its row says so, showing what
// has been banked so far.
import { ITEM_NAMES } from './gathering.js';

export const RECIPES = [
  { id: 'campfire', name: 'Campfire', cost: { wood: 5, stone: 3 }, kind: 'place', blurb: 'Warmth, cooking, and a ring of light wolves will not cross.' },
  { id: 'torch', name: 'Torch', cost: { wood: 3 }, kind: 'equip', blurb: 'A carried flame: slows the cold and keeps wolves at bay.' },
  { id: 'wall', name: 'Wooden Wall', cost: { wood: 4 }, kind: 'place', blurb: 'Solid timber. Blocks charging boars and hunting wolves.' },
  { id: 'trap', name: 'Spike Trap', cost: { wood: 3, stone: 2 }, kind: 'place', blurb: 'Sharpened stakes that wound anything that crosses them.' },
  { id: 'spear', name: 'Spear', cost: { wood: 2, stone: 2 }, kind: 'equip', blurb: 'The real weapon: triple damage against creatures.' },
  { id: 'beacon', name: 'Signal Beacon', cost: { wood: 30, stone: 20, glow: 3 }, kind: 'site', blurb: 'Not crafted here: carry materials to the high point and press E to deposit them.' },
];

export function recipeById(id) {
  return RECIPES.find((r) => r.id === id);
}

export function canAfford(g, recipe) {
  return Object.entries(recipe.cost).every(([item, n]) => g.inv[item] >= n);
}

export function alreadyOwned(g, recipe) {
  if (recipe.id === 'spear') return g.hasSpear;
  if (recipe.id === 'torch') return g.hasTorch;
  return false;
}

export function costText(recipe) {
  return Object.entries(recipe.cost).map(([item, n]) => `${n} ${ITEM_NAMES[item]}`).join(' · ');
}

/** Craft one recipe: pay the cost, then equip it or store it ready to place with B. */
export function craft(g, recipe) {
  if (recipe.kind === 'site') {
    // The beacon row never takes payment: it points the survivor at the high point instead.
    const d = g.dep || { wood: 0, stone: 0, glow: 0 };
    g.banner = { text: 'The beacon is built at the high point', sub: `Deposited so far: ${d.wood}/30 wood · ${d.stone}/20 stone · ${d.glow}/3 glowshards — press E there`, until: g.time + 3 };
    return false;
  }
  if (!canAfford(g, recipe) || alreadyOwned(g, recipe)) { g.audio.hurt(); return false; }
  for (const [item, n] of Object.entries(recipe.cost)) g.inv[item] -= n;
  g.stats.crafted += 1;
  g.audio.craft();
  if (recipe.kind === 'equip') {
    if (recipe.id === 'spear') { g.hasSpear = true; g.tool = 'spear'; }
    if (recipe.id === 'torch') { g.hasTorch = true; g.torchOn = true; }
    g.banner = { text: `${recipe.name} crafted!`, sub: recipe.id === 'spear' ? 'Press 3 to wield it' : 'Your flame travels with you', until: g.time + 2.4 };
  } else {
    g.stored[recipe.id] = (g.stored[recipe.id] || 0) + 1;
    g.banner = { text: `${recipe.name} ready to build`, sub: 'Press B, aim the ghost, click to place it', until: g.time + 2.6 };
  }
  return true;
}

/** Mouse + number-key handling while the panel is open; rects come from the last drawn frame. */
export function updateCrafting(g) {
  for (let i = 0; i < RECIPES.length; i += 1) {
    if (g.input.hit(`Digit${i + 1}`)) { craft(g, RECIPES[i]); return; }
  }
  if (g.input.mouse.clicked && g.craftRects) {
    const { x, y } = g.input.mouse;
    for (const r of g.craftRects) {
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        g.craftSel = r.index;
        craft(g, RECIPES[r.index]);
        return;
      }
    }
  }
  if (g.input.mouse.x && g.craftRects) {
    const { x, y } = g.input.mouse;
    for (const r of g.craftRects) {
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) g.craftSel = r.index;
    }
  }
}

/** Small canvas icons for each recipe, drawn in the world's palette. */
export function drawRecipeIcon(ctx, id, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineWidth = 2.4;
  if (id === 'campfire') {
    ctx.strokeStyle = '#8a6b42';
    ctx.beginPath(); ctx.moveTo(-s * 0.5, s * 0.32); ctx.lineTo(s * 0.5, s * 0.1); ctx.moveTo(-s * 0.5, s * 0.1); ctx.lineTo(s * 0.5, s * 0.32); ctx.stroke();
    ctx.fillStyle = '#ff9a3c';
    ctx.beginPath(); ctx.moveTo(0, -s * 0.55); ctx.quadraticCurveTo(s * 0.3, 0, 0, s * 0.22); ctx.quadraticCurveTo(-s * 0.3, 0, 0, -s * 0.55); ctx.fill();
    ctx.fillStyle = '#ffd23c';
    ctx.beginPath(); ctx.arc(0, s * 0.08, s * 0.13, 0, Math.PI * 2); ctx.fill();
  } else if (id === 'torch') {
    ctx.strokeStyle = '#8a6b42';
    ctx.beginPath(); ctx.moveTo(-s * 0.12, s * 0.5); ctx.lineTo(s * 0.1, -s * 0.12); ctx.stroke();
    ctx.fillStyle = '#ff9a3c';
    ctx.beginPath(); ctx.arc(s * 0.12, -s * 0.28, s * 0.26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd23c';
    ctx.beginPath(); ctx.arc(s * 0.12, -s * 0.28, s * 0.12, 0, Math.PI * 2); ctx.fill();
  } else if (id === 'wall') {
    ctx.fillStyle = '#a87f4e';
    for (let i = -1; i <= 1; i += 1) ctx.fillRect(i * s * 0.3 - s * 0.12, -s * 0.42, s * 0.24, s * 0.84);
    ctx.fillStyle = '#8a6b42';
    ctx.fillRect(-s * 0.52, -s * 0.12, s * 1.04, s * 0.16);
  } else if (id === 'trap') {
    ctx.fillStyle = '#6e5133';
    ctx.fillRect(-s * 0.52, s * 0.3, s * 1.04, s * 0.18);
    ctx.fillStyle = '#d7dce6';
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(i * s * 0.32 - s * 0.1, s * 0.3); ctx.lineTo(i * s * 0.32, -s * 0.42); ctx.lineTo(i * s * 0.32 + s * 0.1, s * 0.3);
      ctx.fill();
    }
  } else if (id === 'spear') {
    ctx.strokeStyle = '#8a6b42';
    ctx.beginPath(); ctx.moveTo(-s * 0.42, s * 0.46); ctx.lineTo(s * 0.22, -s * 0.18); ctx.stroke();
    ctx.fillStyle = '#d7dce6';
    ctx.beginPath();
    ctx.moveTo(s * 0.14, -s * 0.1); ctx.lineTo(s * 0.48, -s * 0.5); ctx.lineTo(s * 0.3, -s * 0.02);
    ctx.fill();
  } else if (id === 'beacon') {
    ctx.strokeStyle = '#8a6b42';
    ctx.beginPath();
    ctx.moveTo(-s * 0.4, s * 0.5); ctx.lineTo(-s * 0.1, -s * 0.3); ctx.moveTo(s * 0.4, s * 0.5); ctx.lineTo(s * 0.1, -s * 0.3);
    ctx.moveTo(-s * 0.28, s * 0.14); ctx.lineTo(s * 0.28, s * 0.14); ctx.stroke();
    ctx.fillStyle = '#7ee2ff';
    ctx.beginPath(); ctx.arc(0, -s * 0.4, s * 0.15, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(126,226,255,0.7)';
    ctx.beginPath(); ctx.moveTo(0, -s * 0.55); ctx.lineTo(0, -s * 0.85); ctx.stroke();
  }
  ctx.restore();
}

/** The crafting panel: a parchment board over the paused world, one row per recipe. */
export function drawCraftPanel(g, ctx) {
  const W = g.view.w;
  const H = g.view.h;
  ctx.fillStyle = 'rgba(10,14,10,0.55)';
  ctx.fillRect(0, 0, W, H);
  const pw = 680;
  const ph = 512;
  const px = (W - pw) / 2;
  const py = (H - ph) / 2;
  ctx.fillStyle = '#efe3c2';
  ctx.strokeStyle = '#8a6b42';
  ctx.lineWidth = 4;
  roundRect(ctx, px, py, pw, ph, 14);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#43331d';
  ctx.font = 'bold 27px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('CRAFTING', px + 26, py + 42);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = '#6d5836';
  const invLine = Object.entries(g.inv).map(([k, v]) => `${ITEM_NAMES[k]} ${v}`).join('   ');
  ctx.fillText(invLine, px + 26, py + 68);
  ctx.textAlign = 'right';
  ctx.fillText('keys 1–6 or click', px + pw - 26, py + 42);
  ctx.textAlign = 'left';

  g.craftRects = [];
  RECIPES.forEach((r, i) => {
    const ry = py + 84 + i * 62;
    const afford = canAfford(g, r);
    const owned = alreadyOwned(g, r);
    const selected = g.craftSel === i;
    ctx.fillStyle = selected ? '#e2d09a' : '#e7dcc0';
    ctx.strokeStyle = selected ? '#b3541e' : '#b8a678';
    ctx.lineWidth = selected ? 3 : 1.5;
    roundRect(ctx, px + 18, ry, pw - 36, 54, 9);
    ctx.fill(); ctx.stroke();
    drawRecipeIcon(ctx, r.id, px + 52, ry + 27, 30);
    ctx.fillStyle = '#43331d';
    ctx.font = 'bold 18px Georgia, serif';
    ctx.fillText(r.name, px + 82, ry + 24);
    ctx.font = '13.5px Georgia, serif';
    ctx.fillStyle = '#6d5836';
    ctx.fillText(r.blurb, px + 82, ry + 43);
    ctx.textAlign = 'right';
    ctx.font = 'bold 15px Georgia, serif';
    if (owned) { ctx.fillStyle = '#4c7a3f'; ctx.fillText('EQUIPPED', px + pw - 34, ry + 32); }
    else if (r.kind === 'site') {
      const d = g.dep || { wood: 0, stone: 0, glow: 0 };
      ctx.fillStyle = '#7a5a1e';
      ctx.fillText(`DEPOSITED ${d.wood}/30 · ${d.stone}/20 · ${d.glow}/3`, px + pw - 34, ry + 32);
    }
    else {
      ctx.fillStyle = afford ? '#4c7a3f' : '#b03a2a';
      ctx.fillText(costText(r), px + pw - 34, ry + 32);
    }
    ctx.textAlign = 'left';
    g.craftRects.push({ x: px + 18, y: ry, w: pw - 36, h: 54, index: i });
  });
  ctx.fillStyle = '#6d5836';
  ctx.font = '14px Georgia, serif';
  ctx.fillText('Placeables are stored when crafted — press B in the world to build them.  C / Esc closes.', px + 26, py + ph - 16);
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
