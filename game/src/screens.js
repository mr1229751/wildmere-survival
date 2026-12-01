// screens.js — the non-gameplay faces of Wildmere: the title (over a living view of the island),
// pause, the rescue, and the defeat. Each states the fantasy, the record, and how to go again.
import { roundRect } from './crafting.js';

function scrim(ctx, W, H, alpha) {
  ctx.fillStyle = `rgba(8,12,10,${alpha})`;
  ctx.fillRect(0, 0, W, H);
}

function statsRows(g, ctx, cx, y) {
  const rows = [
    ['Days survived', g.survival.day],
    ['Resources gathered', g.stats.gathered],
    ['Things crafted', g.stats.crafted],
    ['Creatures fought off', g.stats.fought],
  ];
  ctx.font = '17px Georgia, serif';
  rows.forEach(([label, value], i) => {
    ctx.fillStyle = '#cdbf9d';
    ctx.textAlign = 'right';
    ctx.fillText(label, cx - 14, y + i * 27);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(String(value), cx + 14, y + i * 27);
    ctx.font = '17px Georgia, serif';
  });
  ctx.textAlign = 'center';
}

export function drawTitle(g, ctx) {
  const { w: W, h: H } = g.view;
  scrim(ctx, W, H, 0.34);
  ctx.textAlign = 'center';
  ctx.font = 'bold 92px Georgia, serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.strokeStyle = 'rgba(30,22,6,0.9)';
  ctx.lineWidth = 10;
  ctx.strokeText('W I L D M E R E', W / 2, 168);
  ctx.fillText('W I L D M E R E', W / 2, 168);
  ctx.font = 'italic 21px Georgia, serif';
  ctx.fillStyle = '#f2ead2';
  ctx.fillText('Washed ashore on a wildwood island. Gather. Craft. Endure the night.', W / 2, 208);
  ctx.fillText('Light the Signal Beacon on the high point — and go home.', W / 2, 236);

  const pw = 620;
  const ph = 218;
  const px = (W - pw) / 2;
  const py = 268;
  ctx.fillStyle = 'rgba(24,26,18,0.82)';
  ctx.strokeStyle = '#d8c690';
  ctx.lineWidth = 2;
  roundRect(ctx, px, py, pw, ph, 12);
  ctx.fill(); ctx.stroke();
  ctx.font = '16.5px Georgia, serif';
  ctx.fillStyle = '#f2ead2';
  const lines = [
    ['WASD / arrows', 'move'],
    ['Space or click', 'swing your tool — 1 Axe · 2 Pick · 3 Spear'],
    ['F', 'eat the best food you carry'],
    ['C', 'craft: campfire, torch, walls, traps, spear'],
    ['B', 'build what you crafted, where the ghost glows green'],
    ['E', 'at the high point: deposit materials into the Beacon — light it at night'],
    ['M / P', 'sound on/off · pause'],
  ];
  lines.forEach(([key, what], i) => {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd97a';
    ctx.font = 'bold 15.5px Georgia, serif';
    ctx.fillText(key, px + 168, py + 36 + i * 25);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f2ead2';
    ctx.font = '15.5px Georgia, serif';
    ctx.fillText(what, px + 182, py + 36 + i * 25);
  });
  ctx.textAlign = 'center';
  if (g.records.bestDays > 0) {
    ctx.font = '16px Georgia, serif';
    ctx.fillStyle = '#a8d68f';
    ctx.fillText(`Best record: survived ${g.records.bestDays} day${g.records.bestDays === 1 ? '' : 's'} · rescued ${g.records.rescues} time${g.records.rescues === 1 ? '' : 's'}`, W / 2, py + ph + 34);
  }
  const pulse = 0.72 + 0.28 * Math.sin(g.time * 3.2);
  ctx.globalAlpha = pulse;
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('Click or press Enter to survive', W / 2, py + ph + 82);
  ctx.globalAlpha = 1;
}

export function drawPause(g, ctx) {
  const { w: W, h: H } = g.view;
  scrim(ctx, W, H, 0.55);
  ctx.textAlign = 'center';
  ctx.font = 'bold 46px Georgia, serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('PAUSED', W / 2, H / 2 - 12);
  ctx.font = '17px Georgia, serif';
  ctx.fillStyle = '#f2ead2';
  ctx.fillText('P or Esc to return to the island', W / 2, H / 2 + 24);
}

export function drawVictory(g, ctx) {
  const { w: W, h: H } = g.view;
  scrim(ctx, W, H, 0.45);
  const pw = 560;
  const ph = 360;
  const px = (W - pw) / 2;
  const py = (H - ph) / 2 - 20;
  ctx.fillStyle = 'rgba(22,30,20,0.92)';
  ctx.strokeStyle = '#ffd23c';
  ctx.lineWidth = 3;
  roundRect(ctx, px, py, pw, ph, 16);
  ctx.fill(); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = 'bold 54px Georgia, serif';
  ctx.fillStyle = '#ffd23c';
  ctx.fillText('RESCUED!', W / 2, py + 72);
  ctx.font = 'italic 20px Georgia, serif';
  ctx.fillStyle = '#f2ead2';
  ctx.fillText(`The ships saw your beacon. You survived ${g.survival.day} day${g.survival.day === 1 ? '' : 's'} on Wildmere.`, W / 2, py + 108);
  statsRows(g, ctx, W / 2, py + 152);
  ctx.font = '15.5px Georgia, serif';
  ctx.fillStyle = '#a8d68f';
  ctx.fillText(`Best: ${g.records.bestDays} days · ${g.records.rescues} rescue${g.records.rescues === 1 ? '' : 's'} on record`, W / 2, py + ph - 58);
  const pulse = 0.72 + 0.28 * Math.sin(g.time * 3.2);
  ctx.globalAlpha = pulse;
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('Press Enter to wash ashore again', W / 2, py + ph - 24);
  ctx.globalAlpha = 1;
}

export function drawDefeat(g, ctx) {
  const { w: W, h: H } = g.view;
  scrim(ctx, W, H, 0.62);
  const pw = 560;
  const ph = 340;
  const px = (W - pw) / 2;
  const py = (H - ph) / 2 - 10;
  ctx.fillStyle = 'rgba(26,18,16,0.93)';
  ctx.strokeStyle = '#b03a2a';
  ctx.lineWidth = 3;
  roundRect(ctx, px, py, pw, ph, 16);
  ctx.fill(); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = 'bold 42px Georgia, serif';
  ctx.fillStyle = '#e86a52';
  ctx.fillText('THE WILD TOOK YOU', W / 2, py + 66);
  ctx.font = 'italic 20px Georgia, serif';
  ctx.fillStyle = '#f2ead2';
  ctx.fillText(`…on day ${g.survival.day}. The island keeps its secrets a little longer.`, W / 2, py + 100);
  statsRows(g, ctx, W / 2, py + 144);
  ctx.font = '15.5px Georgia, serif';
  ctx.fillStyle = '#cdbf9d';
  ctx.fillText(`Best so far: ${g.records.bestDays} day${g.records.bestDays === 1 ? '' : 's'} survived`, W / 2, py + ph - 54);
  const pulse = 0.72 + 0.28 * Math.sin(g.time * 3.2);
  ctx.globalAlpha = pulse;
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('Press Enter to try again', W / 2, py + ph - 22);
  ctx.globalAlpha = 1;
}
