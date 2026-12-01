// Sunny Acres — keyboard and mouse: tool selection, plot clicks, the seed
// pouch, and the buttons. Hit-testing lives here so render.js only draws.

import { GARDEN, PLOT, PLOT_GAP, PLOT_TOP, TOOLS, VIEW_H, VIEW_W } from './config.js';
import { buySeed, sellBasket } from './world.js';

// Layout mirrors render.js: keep these numbers in step with the drawing code.
export const PANELS = {
  seeds: { x: 10, y: 84, w: 194, h: 556 },
  basket: { x: 1076, y: 84, w: 194, h: 556 },
  toolbar: { x: 214, y: 652, w: 852, h: 58 },
  endDay: { x: 1130, y: 10, w: 140, h: 40 },
  sell: { x: 1092, y: 560, w: 162, h: 34 },
  mute: { x: 1092, y: 10, w: 34, h: 34 },
};

function inRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

/** Which bed and plot a point in the garden falls on, or null. */
export function plotHit(x, y) {
  const g = GARDEN;
  for (let b = 0; b < 4; b++) {
    const bedX = g.x + (b % 2) * (g.bedW + g.gapX);
    const bedY = g.y + Math.floor(b / 2) * (g.bedH + g.gapY);
    for (let p = 0; p < 4; p++) {
      const px = bedX + 16 + p * (PLOT + PLOT_GAP);
      const py = bedY + PLOT_TOP;
      if (x >= px && x <= px + PLOT && y >= py && y <= py + PLOT) return { bed: b, plot: p, x: px + PLOT / 2, y: py + PLOT / 2 };
    }
  }
  return null;
}

/** Which seed row a point falls on in the pouch, or null. */
export function seedRowHit(game, x, y, crops) {
  const p = PANELS.seeds;
  for (let i = 0; i < crops.length; i++) {
    const row = { x: p.x + 8, y: p.y + 46 + i * 74, w: p.w - 16, h: 66 };
    if (inRect(x, y, row)) return { crop: crops[i], row, buy: x > row.x + row.w - 52 };
  }
  return null;
}

/** Which toolbar tool a point falls on, or null. */
export function toolHit(x, y) {
  const t = PANELS.toolbar;
  const w = 200;
  for (let i = 0; i < TOOLS.length; i++) {
    const r = { x: t.x + 8 + i * (w + 8), y: t.y + 6, w, h: 46 };
    if (inRect(x, y, r)) return TOOLS[i].id;
  }
  return null;
}

/**
 * Wire the canvas up. `api` is the small set of actions main.js provides:
 * clickPlot, selectSeed, selectTool, endDay, dismissDay, startGame, restart,
 * toggleMute — input.js never touches the simulation directly.
 */
export function bindInput(canvas, game, api) {
  const toLocal = (e) => {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * VIEW_W,
      y: ((e.clientY - r.top) / r.height) * VIEW_H,
    };
  };

  canvas.addEventListener('mousemove', (e) => {
    const p = toLocal(e);
    game.cursor = p;
    game.hover = game.screen === 'play' ? plotHit(p.x, p.y) : null;
  });

  canvas.addEventListener('mousedown', (e) => {
    const p = toLocal(e);
    game.cursor = p;
    api.click(p.x, p.y);
  });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    if (k === 'm') { api.toggleMute(); return; }
    if (game.screen === 'title' && (k === 'enter' || k === ' ')) { api.startGame(); return; }
    if (game.screen === 'dayend' && (k === 'enter' || k === ' ')) { api.dismissDay(); return; }
    if (game.screen !== 'play') return;
    if (k === ' ') { e.preventDefault(); api.endDay(); return; }
    if (k === 'r') { api.restart(); return; }
    const tool = TOOLS.find((t) => t.key === k);
    if (tool) api.selectTool(tool.id);
  });
}

/**
 * Decide what a click does. Kept apart from the listener so the staged
 * screenshots can drive the same clicks without a mouse.
 */
export function handleClick(game, x, y, api, crops) {
  if (game.screen === 'title') { api.startGame(); return; }
  if (game.screen === 'dayend') { api.dismissDay(); return; }
  if (inRect(x, y, PANELS.endDay)) { api.endDay(); return; }
  if (inRect(x, y, PANELS.mute)) { api.toggleMute(); return; }
  if (inRect(x, y, PANELS.sell)) { api.sell(); return; }
  const tool = toolHit(x, y);
  if (tool) { api.selectTool(tool); return; }
  const row = seedRowHit(game, x, y, crops);
  if (row) {
    if (row.buy) { if (buySeed(game, row.crop.id)) api.onBuy(row.crop.id); }
    else api.selectSeed(row.crop.id);
    return;
  }
  const hit = plotHit(x, y);
  if (hit) api.clickPlot(hit.bed, hit.plot, hit.x, hit.y);
}

export { sellBasket };
