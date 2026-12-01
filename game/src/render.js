// Sunny Acres — every pixel the player sees: the sky, the season calendar,
// the seed pouch, the harvest basket, the beds and their crops at every stage
// of growth, the tool belt, the watering can in hand, and the overnight
// summary. All art is drawn with canvas shapes; there are no image files.

import {
  BEDS, CROPS, CROP_BY_ID, GARDEN, PLOT, PLOT_GAP, PLOT_TOP, SEASONS, TOOLS,
  VIEW_H, VIEW_W, dayInSeason, growthStage, seasonOf,
} from './config.js';
import { basketValue, seasonInfo } from './state.js';
import { toolAction } from './world.js';
import { scatter } from './random.js';
import { PANELS } from './input.js';

const BED_NAMES = ['Sunny Row', 'Berry Patch', 'Corn Corner', 'Pumpkin Hill'];
const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, weight = 600, align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

function soilColor(moisture) {
  // Dry soil is pale and dusty; wet soil is dark and rich.
  const f = moisture / 100;
  const r = Math.round(176 - 96 * f);
  const g = Math.round(137 - 72 * f);
  const b = Math.round(84 - 43 * f);
  return `rgb(${r},${g},${b})`;
}

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Draw one crop at the centre (cx, cy) — the plot's centre is the soil line —
 * at `scale` (1 is a full plot) and growth `stage` 0..4. `wilt` droops the
 * leaves; `time` sways them gently.
 */
export function drawCrop(ctx, crop, stage, cx, cy, scale, wilt, time) {
  const s = scale;
  const sway = Math.sin(time * 1.4 + cx * 0.05) * (wilt ? 0.5 : 2) * s;
  const droop = wilt ? 0.5 : 0;
  ctx.save();
  ctx.translate(cx + sway * 0.3, cy);
  ctx.scale(s, s);
  if (stage === 0) {
    // Just sown: three seeds on the soil.
    ctx.fillStyle = '#5d3a1a';
    for (const dx of [-8, 0, 8]) ellipse(ctx, dx, -2, 3.4, 2.4, '#5d3a1a');
    ctx.restore();
    return;
  }
  // Stem.
  ctx.strokeStyle = wilt ? '#7a8a4a' : crop.leaf;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(sway * 0.4, -18 - stage * 7, sway * 0.6, -26 - stage * 8);
  ctx.stroke();
  const topY = -26 - stage * 8;
  if (stage === 1) {
    leaf(ctx, 0, -12, 16, -0.7 - droop, crop.leaf);
    leaf(ctx, 0, -12, 16, Math.PI + 0.7 + droop, crop.leaf);
  } else if (stage === 2) {
    leaf(ctx, 0, -14, 22, -0.6 - droop, crop.leaf);
    leaf(ctx, 0, -14, 22, Math.PI + 0.6 + droop, crop.leaf);
    leaf(ctx, 0, -26, 18, -1.2 - droop, crop.leaf);
    leaf(ctx, 0, -26, 18, Math.PI + 1.2 + droop, crop.leaf);
  } else {
    leaf(ctx, 0, -16, 26, -0.5 - droop, crop.leaf);
    leaf(ctx, 0, -16, 26, Math.PI + 0.5 + droop, crop.leaf);
    leaf(ctx, 0, -30, 24, -1.1 - droop, crop.leaf);
    leaf(ctx, 0, -30, 24, Math.PI + 1.1 + droop, crop.leaf);
    leaf(ctx, 0, topY + 8, 18, -1.9 - droop, crop.leaf);
    if (stage === 3) {
      // Buds: small pale dots, nearly ripe.
      ctx.fillStyle = '#f7e8c9';
      ellipse(ctx, -6, topY - 2, 3.5, 3.5, '#f7e8c9');
      ellipse(ctx, 6, topY - 6, 3.5, 3.5, '#f7e8c9');
    }
  }
  if (stage === 4) drawFruit(ctx, crop, topY, time);
  ctx.restore();
}

/** The ripe fruit or flower that makes each crop recognisable at a glance. */
function drawFruit(ctx, crop, topY, time) {
  const bob = Math.sin(time * 2 + topY) * 1.5;
  if (crop.id === 'sunpetal') {
    ctx.fillStyle = '#ffb703';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ellipse(ctx, Math.cos(a) * 13, topY - 8 + Math.sin(a) * 13 + bob, 6, 3.4, '#ffb703');
    }
    ellipse(ctx, 0, topY - 8 + bob, 9, 9, '#7a4a12');
    ctx.fillStyle = '#3d2606';
    for (const [dx, dy] of [[-3, -10], [3, -10], [0, -6], [-4, -6], [4, -6]]) ellipse(ctx, dx, topY + dy + bob, 1.2, 1.2, '#3d2606');
  } else if (crop.id === 'moonberry') {
    for (const [dx, dy] of [[-10, -6], [8, -10], [0, -16], [-4, -2]]) {
      ellipse(ctx, dx, topY + dy + bob, 6, 7, crop.fruit);
      ellipse(ctx, dx - 2, topY + dy - 2 + bob, 1.6, 1.6, '#ffd6e0');
    }
  } else if (crop.id === 'starcarrot') {
    ellipse(ctx, 0, 2, 12, 7, '#ff8c42');
    ctx.fillStyle = '#e56b1f';
    ctx.beginPath();
    ctx.moveTo(-10, 2);
    ctx.lineTo(10, 2);
    ctx.lineTo(0, 12);
    ctx.closePath();
    ctx.fill();
    leaf(ctx, 0, -4, 14, -0.4, crop.leaf);
    leaf(ctx, 0, -4, 14, Math.PI + 0.4, crop.leaf);
  } else if (crop.id === 'embertomato') {
    for (const [dx, dy] of [[-11, -4], [9, -10], [0, -18]]) {
      ellipse(ctx, dx, topY + dy + bob, 8, 8, crop.fruit);
      ellipse(ctx, dx - 2.5, topY + dy - 2.5 + bob, 2.4, 2.4, '#ff8a80');
    }
  } else if (crop.id === 'goldcorn') {
    ctx.fillStyle = '#2f7d32';
    ctx.beginPath();
    ctx.moveTo(-8, topY + 6);
    ctx.quadraticCurveTo(-14, topY - 14, -4, topY - 26);
    ctx.quadraticCurveTo(2, topY - 12, 0, topY + 6);
    ctx.closePath();
    ctx.fill();
    ellipse(ctx, 0, topY - 14 + bob, 7, 13, crop.fruit);
    ctx.fillStyle = '#fff176';
    for (let i = 0; i < 4; i++) ellipse(ctx, -3 + i * 2, topY - 20 + i * 4 + bob, 1.1, 1.1, '#fff176');
  } else if (crop.id === 'moonpumpkin') {
    ellipse(ctx, 0, -4 + bob, 20, 15, crop.fruit);
    ctx.strokeStyle = '#d35400';
    ctx.lineWidth = 2;
    for (const dx of [-9, 0, 9]) {
      ctx.beginPath();
      ctx.moveTo(dx, -18 + bob);
      ctx.quadraticCurveTo(dx * 1.2, -4 + bob, dx, 10 + bob);
      ctx.stroke();
    }
    ctx.strokeStyle = '#3c7a34';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -18 + bob);
    ctx.quadraticCurveTo(2, -26 + bob, 8, -26 + bob);
    ctx.stroke();
  }
}

function drawWateringCan(ctx, x, y, scale, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt ?? -0.25);
  ctx.scale(scale, scale);
  // Body.
  ctx.fillStyle = '#4a90d9';
  rr(ctx, -16, -12, 30, 24, 7);
  ctx.fill();
  ctx.fillStyle = '#3574b8';
  rr(ctx, -16, 6, 30, 6, 3);
  ctx.fill();
  // Spout.
  ctx.strokeStyle = '#3574b8';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(13, -4);
  ctx.lineTo(28, -14);
  ctx.stroke();
  ctx.fillStyle = '#2f6aa8';
  ellipse(ctx, 30, -15, 5, 4, '#2f6aa8');
  // Handle.
  ctx.strokeStyle = '#2f6aa8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(-16, 0, 10, Math.PI * 0.6, Math.PI * 1.5);
  ctx.stroke();
  ctx.restore();
}

function drawCoin(ctx, x, y, r) {
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#d9a400';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'C', x, y + r * 0.45, r * 1.1, '#a87800', 800, 'center');
}

const GRASS_DOTS = scatter(7, 90, 214, 470, 840, 160);
const FLOWERS = scatter(21, 14, 230, 486, 800, 130);

export function drawGame(ctx, game) {
  const { season } = seasonInfo(game);
  // Sky and grass.
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, season.sky);
  sky.addColorStop(0.55, '#cfe8b0');
  sky.addColorStop(1, '#a8d08a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Sun.
  ctx.fillStyle = season.light;
  ctx.beginPath();
  ctx.arc(1180, 52, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath();
  ctx.arc(1180, 52, 34, 0, Math.PI * 2);
  ctx.fill();

  if (game.screen === 'title') { drawTitle(ctx, game); return; }
  drawTopBar(ctx, game, season);
  drawSeedPouch(ctx, game);
  drawBasket(ctx, game);
  drawGarden(ctx, game);
  drawToolbar(ctx, game);
  drawParticles(ctx, game);
  drawFloats(ctx, game);
  drawCursorTool(ctx, game);
  if (game.screen === 'dayend') drawDayEnd(ctx, game);
}

function drawTopBar(ctx, game, season) {
  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  rr(ctx, 10, 8, 1260, 56, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,120,60,0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'Sunny Acres', 26, 44, 26, '#3d6b1f', 800);
  text(ctx, 'a little garden game', 224, 44, 13, '#7a8a6a', 500);

  // Season calendar: four seasons, seven day-dots each, today filled in.
  const cx = 430;
  SEASONS.forEach((s, i) => {
    const x = cx + i * 118;
    const isCurrent = s.id === season.id;
    ctx.fillStyle = isCurrent ? s.color : 'rgba(0,0,0,0.08)';
    rr(ctx, x - 52, 14, 106, 42, 9);
    ctx.fill();
    if (isCurrent) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); }
    text(ctx, s.name, x, 30, 12, isCurrent ? '#fff' : '#5a6a4a', 700, 'center');
    for (let d = 0; d < 7; d++) {
      const dx = x - 42 + d * 14;
      ctx.fillStyle = isCurrent && d < dayInSeason(game.day) ? '#fff' : 'rgba(255,255,255,0.55)';
      ctx.beginPath();
      ctx.arc(dx, 44, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  text(ctx, `Day ${game.day}`, 920, 44, 20, '#3d6b1f', 800);
  drawCoin(ctx, 1010, 36, 13);
  text(ctx, `${game.coins}`, 1030, 44, 22, '#8a6d00', 800);
  // Mute.
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  rr(ctx, PANELS.mute.x, PANELS.mute.y, 34, 34, 8);
  ctx.fill();
  text(ctx, game.muted ? '✕' : '♪', PANELS.mute.x + 17, PANELS.mute.y + 24, 18, '#5a6a4a', 700, 'center');
  // End Day button.
  ctx.fillStyle = '#e07b39';
  rr(ctx, PANELS.endDay.x, PANELS.endDay.y, 140, 40, 10);
  ctx.fill();
  text(ctx, 'End Day  →', PANELS.endDay.x + 70, PANELS.endDay.y + 27, 17, '#fff', 700, 'center');
}

function drawSeedPouch(ctx, game) {
  const p = PANELS.seeds;
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  rr(ctx, p.x, p.y, p.w, p.h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,120,60,0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'Seed Pouch', p.x + 14, p.y + 28, 17, '#3d6b1f', 800);
  text(ctx, 'click a row to pick it · + to buy', p.x + 14, p.y + 44, 11, '#7a8a6a', 500);
  CROPS.forEach((crop, i) => {
    const y = p.y + 46 + i * 74;
    const selected = game.selectedSeed === crop.id;
    const owned = game.seeds[crop.id] ?? 0;
    ctx.fillStyle = selected ? '#eaf5d8' : 'rgba(0,0,0,0.04)';
    rr(ctx, p.x + 8, y, p.w - 16, 66, 9);
    ctx.fill();
    if (selected) { ctx.strokeStyle = '#7ec850'; ctx.lineWidth = 2; ctx.stroke(); }
    drawCrop(ctx, crop, 4, p.x + 32, y + 50, 0.55, false, game.time);
    text(ctx, crop.name, p.x + 58, y + 24, 12, '#33471f', 700);
    text(ctx, `× ${owned} seeds`, p.x + 58, y + 42, 11, '#5a6a4a', 600);
    text(ctx, `${crop.days} days · sells ${crop.sell} coins`, p.x + 58, y + 57, 10.5, '#7a8a6a', 500);
    ctx.fillStyle = game.coins >= crop.seed ? '#4a90d9' : '#b9c4b0';
    rr(ctx, p.x + p.w - 52, y + 8, 40, 24, 7);
    ctx.fill();
    text(ctx, `+ ${crop.seed}C`, p.x + p.w - 32, y + 25, 11, '#fff', 700, 'center');
  });
  const hintY = p.y + 46 + CROPS.length * 74 + 8;
  text(ctx, 'Favourites grow 1.5× in', p.x + 14, hintY, 11, '#7a8a6a', 500);
  text(ctx, 'their season, half speed out of it.', p.x + 14, hintY + 15, 11, '#7a8a6a', 500);
}

function drawBasket(ctx, game) {
  const p = PANELS.basket;
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  rr(ctx, p.x, p.y, p.w, p.h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,120,60,0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'Harvest Basket', p.x + 14, p.y + 28, 17, '#3d6b1f', 800);
  let y = p.y + 52;
  let any = false;
  for (const crop of CROPS) {
    const n = game.harvest[crop.id];
    if (n <= 0) continue;
    any = true;
    drawCrop(ctx, crop, 4, p.x + 30, y + 16, 0.42, false, game.time);
    text(ctx, `${crop.name} × ${n} · ${n * crop.sell}C`, p.x + 56, y + 16, 12, '#33471f', 700);
    y += 30;
  }
  if (!any) {
    text(ctx, 'Nothing harvested yet.', p.x + 14, y + 10, 13, '#7a8a6a', 500);
    text(ctx, 'Ripe crops sparkle —', p.x + 14, y + 28, 12, '#7a8a6a', 500);
    text(ctx, 'pick them with the basket.', p.x + 14, y + 44, 12, '#7a8a6a', 500);
    y += 56;
  }
  const value = basketValue(game);
  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  rr(ctx, p.x + 10, y + 8, p.w - 20, 34, 8);
  ctx.fill();
  text(ctx, `Basket value: ${value} coins`, p.x + 20, y + 30, 14, '#33471f', 700);

  // Season goal.
  const gy = y + 64;
  text(ctx, 'Season goal', p.x + 14, gy, 13, '#3d6b1f', 700);
  text(ctx, `Harvest ${game.seasonGoal} crops: ${game.seasonHarvested}/${game.seasonGoal}  (+${game.seasonBonus}C)`, p.x + 14, gy + 18, 12, '#5a6a4a', 600);
  ctx.fillStyle = 'rgba(0,0,0,0.1)';
  rr(ctx, p.x + 14, gy + 26, p.w - 28, 10, 5);
  ctx.fill();
  ctx.fillStyle = '#7ec850';
  rr(ctx, p.x + 14, gy + 26, (p.w - 28) * Math.min(1, game.seasonHarvested / game.seasonGoal), 10, 5);
  ctx.fill();

  // Event feed.
  let ly = gy + 62;
  text(ctx, 'Garden notes', p.x + 14, ly, 13, '#3d6b1f', 700);
  ly += 18;
  for (const line of game.log) {
    text(ctx, `· ${line}`, p.x + 14, ly, 11.5, '#5a6a4a', 500);
    ly += 17;
  }

  // Sell button, at the panel's foot.
  ctx.fillStyle = value > 0 ? '#2f9e44' : '#b9c4b0';
  rr(ctx, PANELS.sell.x, PANELS.sell.y, PANELS.sell.w, PANELS.sell.h, 8);
  ctx.fill();
  text(ctx, 'Sell Harvest', PANELS.sell.x + 81, PANELS.sell.y + 23, 15, '#fff', 700, 'center');
}

function drawGarden(ctx, game) {
  // Grass tufts and flowers along the bottom strip.
  for (const d of GRASS_DOTS) {
    ctx.fillStyle = `rgba(80,140,60,${d.a})`;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const f of FLOWERS) {
    ellipse(ctx, f.x, f.y, 4, 4, ['#ff8fb3', '#ffd23f', '#c084fc'][Math.floor(f.x) % 3]);
    ellipse(ctx, f.x, f.y, 1.6, 1.6, '#fff');
  }
  // Butterflies.
  const bt = game.time;
  for (let i = 0; i < 3; i++) {
    const bx = 300 + i * 260 + Math.sin(bt * 0.7 + i * 2) * 40;
    const by = 490 + Math.cos(bt * 0.9 + i) * 14;
    const flap = Math.sin(bt * 12 + i * 3) * 0.5;
    ctx.fillStyle = ['#ff9ecf', '#ffd23f', '#b79cff'][i];
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(flap * 0.2);
    ellipse(ctx, -4, 0, 5, 3.4, ctx.fillStyle);
    ellipse(ctx, 4, 0, 5, 3.4, ctx.fillStyle);
    ctx.restore();
  }

  game.beds.forEach((bed, b) => {
    const bedX = GARDEN.x + (b % 2) * (GARDEN.bedW + GARDEN.gapX);
    const bedY = GARDEN.y + Math.floor(b / 2) * (GARDEN.bedH + GARDEN.gapY);
    // Wooden frame.
    ctx.fillStyle = '#8a5a2b';
    rr(ctx, bedX - 4, bedY - 4, GARDEN.bedW + 8, GARDEN.bedH + 8, 12);
    ctx.fill();
    ctx.fillStyle = '#a9743f';
    rr(ctx, bedX, bedY, GARDEN.bedW, GARDEN.bedH, 9);
    ctx.fill();
    text(ctx, BED_NAMES[b], bedX + 16, bedY + 26, 15, '#fff', 700);
    text(ctx, 'water lasts between days', bedX + 150, bedY + 25, 11.5, 'rgba(255,255,255,0.85)', 500);
    bed.plots.forEach((plot, pi) => {
      const px = bedX + 16 + pi * (PLOT + PLOT_GAP);
      const py = bedY + PLOT_TOP;
      const cx = px + PLOT / 2;
      const cy = py + PLOT - 8;
      ctx.fillStyle = plot.tilled ? soilColor(plot.moisture) : '#7fae62';
      rr(ctx, px, py, PLOT, PLOT, 8);
      ctx.fill();
      if (!plot.tilled) {
        // Untilled grass with tufts.
        ctx.strokeStyle = 'rgba(60,110,40,0.5)';
        ctx.lineWidth = 2;
        for (const dx of [-22, 0, 22]) {
          ctx.beginPath();
          ctx.moveTo(cx + dx, py + PLOT - 14);
          ctx.lineTo(cx + dx - 3, py + PLOT - 26);
          ctx.moveTo(cx + dx, py + PLOT - 14);
          ctx.lineTo(cx + dx + 3, py + PLOT - 26);
          ctx.stroke();
        }
      } else {
        // Furrows.
        ctx.strokeStyle = 'rgba(0,0,0,0.12)';
        ctx.lineWidth = 2;
        for (let fy = py + 16; fy < py + PLOT - 8; fy += 18) {
          ctx.beginPath();
          ctx.moveTo(px + 8, fy);
          ctx.lineTo(px + PLOT - 8, fy);
          ctx.stroke();
        }
        // Moisture bar.
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        rr(ctx, px + 8, py + PLOT - 12, PLOT - 16, 5, 2.5);
        ctx.fill();
        ctx.fillStyle = '#4a90d9';
        rr(ctx, px + 8, py + PLOT - 12, (PLOT - 16) * (plot.moisture / 100), 5, 2.5);
        ctx.fill();
      }
      if (plot.crop) {
        const crop = CROP_BY_ID[plot.crop];
        const stage = growthStage(crop, plot.growth);
        const wilt = plot.dryDays >= 2;
        drawCrop(ctx, crop, stage, cx, cy, 0.9, wilt, game.time);
        if (plot.ready) {
          const tw = Math.sin(game.time * 4) * 0.5 + 0.5;
          ctx.fillStyle = `rgba(255,215,0,${0.5 + tw * 0.5})`;
          for (const [sx, sy] of [[-26, -56], [24, -62], [2, -72]]) {
            ctx.beginPath();
            ctx.arc(cx + sx, cy + sy, 3.2, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = '#7a4a12';
          rr(ctx, px + 6, py + 5, 36, 15, 7);
          ctx.fill();
          text(ctx, 'RIPE', px + 24, py + 16, 10, '#fff', 800, 'center');
        }
      }
      // Hover highlight and hint, shown above the bed so it never covers a crop.
      if (game.hover && game.hover.bed === b && game.hover.plot === pi) {
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 3;
        rr(ctx, px - 2, py - 2, PLOT + 4, PLOT + 4, 10);
        ctx.stroke();
        const hint = toolAction(game, b, pi);
        const hw = ctx.measureText(hint).width + 20;
        const hx = Math.min(Math.max(cx - hw / 2, 210), 1060 - hw);
        ctx.fillStyle = 'rgba(40,60,30,0.92)';
        rr(ctx, hx, bedY - 28, hw, 22, 6);
        ctx.fill();
        text(ctx, hint, hx + hw / 2, bedY - 12, 12, '#fff', 600, 'center');
      }
    });
  });
}

function drawToolbar(ctx, game) {
  const t = PANELS.toolbar;
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  rr(ctx, t.x, t.y, t.w, t.h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,120,60,0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
  TOOLS.forEach((tool, i) => {
    const x = t.x + 8 + i * 208;
    const selected = game.tool === tool.id;
    ctx.fillStyle = selected ? '#3d6b1f' : 'rgba(0,0,0,0.06)';
    rr(ctx, x, t.y + 6, 200, 46, 9);
    ctx.fill();
    if (selected) { ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 2; ctx.stroke(); }
    if (tool.id === 'hoe') {
      ctx.strokeStyle = selected ? '#fff' : '#5a6a4a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + 22, t.y + 42);
      ctx.lineTo(x + 34, t.y + 16);
      ctx.stroke();
      ctx.fillStyle = selected ? '#ffe066' : '#8a8a7a';
      ctx.beginPath();
      ctx.moveTo(x + 34, t.y + 12);
      ctx.lineTo(x + 46, t.y + 20);
      ctx.lineTo(x + 38, t.y + 28);
      ctx.closePath();
      ctx.fill();
    } else if (tool.id === 'seed') {
      ctx.fillStyle = selected ? '#ffe066' : '#8a6d3b';
      for (const dx of [22, 30, 38]) ellipse(ctx, x + dx, t.y + 30, 4, 5.4, ctx.fillStyle);
      leaf(ctx, x + 30, t.y + 20, 12, -0.8, '#7ec850');
    } else if (tool.id === 'water') {
      drawWateringCan(ctx, x + 30, t.y + 30, 0.85, -0.2);
    } else {
      ctx.strokeStyle = selected ? '#ffe066' : '#8a6d3b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + 18, t.y + 18);
      ctx.lineTo(x + 24, t.y + 40);
      ctx.lineTo(x + 40, t.y + 40);
      ctx.lineTo(x + 46, t.y + 18);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + 24, t.y + 18);
      ctx.quadraticCurveTo(x + 32, t.y + 8, x + 40, t.y + 18);
      ctx.stroke();
    }
    text(ctx, `${tool.key} · ${tool.name}`, x + 56, t.y + 25, 15, selected ? '#fff' : '#33471f', 700);
    text(ctx, tool.verb, x + 56, t.y + 42, 11.5, selected ? '#d8ecc0' : '#7a8a6a', 500);
  });
}

function drawParticles(ctx, game) {
  for (const p of game.particles) {
    const a = Math.max(0, p.life / p.max);
    if (p.kind === 'water') ctx.fillStyle = `rgba(74,144,217,${a})`;
    else if (p.kind === 'leaf') ctx.fillStyle = `rgba(90,160,70,${a})`;
    else if (p.kind === 'dirt') ctx.fillStyle = `rgba(120,80,40,${a})`;
    else ctx.fillStyle = `rgba(255,215,0,${a})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFloats(ctx, game) {
  for (const f of game.floats) {
    ctx.globalAlpha = Math.min(1, f.life);
    text(ctx, f.text, f.x, f.y, 16, f.color, 800, 'center');
    ctx.globalAlpha = 1;
  }
}

/** The watering can in hand: drawn at the cursor while the can is selected. */
function drawCursorTool(ctx, game) {
  if (game.tool !== 'water' || game.screen !== 'play') return;
  const { x, y } = game.cursor;
  drawWateringCan(ctx, x + 18, y + 6, 0.9, -0.2);
  ctx.fillStyle = 'rgba(74,144,217,0.8)';
  for (let i = 0; i < 3; i++) {
    const dy = ((game.time * 60 + i * 12) % 36);
    ellipse(ctx, x + 44, y + 8 + dy, 2.4, 3.4, 'rgba(74,144,217,0.8)');
  }
}

function drawDayEnd(ctx, game) {
  ctx.fillStyle = 'rgba(30,45,25,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const r = game.dayReport;
  const w = 520;
  const h = 330;
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2;
  ctx.fillStyle = '#fffdf4';
  rr(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = '#7ec850';
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, `Night ${r.day - 1} → Morning of Day ${r.day}`, x + 30, y + 44, 20, '#3d6b1f', 800);
  text(ctx, `${r.season.name} · day ${dayInSeason(r.day)} of ${7}`, x + 30, y + 70, 14, '#7a8a6a', 600);
  const lines = [
    `${r.grew} crops drank and grew overnight`,
    `${r.ripened} crops ripened — pick them with the basket`,
  ];
  if (r.wilted > 0) lines.push(`${r.wilted} crops went thirsty two days running and wilted`);
  if (r.bonus > 0) lines.push(`Season goal met! Bonus +${r.bonus} coins`);
  if (r.seasonChanged) lines.push(`A new season begins: ${r.season.name}`);
  lines.forEach((line, i) => text(ctx, `· ${line}`, x + 30, y + 106 + i * 26, 15, '#33471f', 500));
  text(ctx, `Coins: ${r.coins}`, x + 30, y + 106 + lines.length * 26 + 8, 16, '#8a6d00', 700);
  ctx.fillStyle = '#2f9e44';
  rr(ctx, x + 30, y + h - 64, w - 60, 44, 10);
  ctx.fill();
  text(ctx, `Start Day ${r.day}`, x + w / 2, y + h - 35, 18, '#fff', 700, 'center');
}

function drawTitle(ctx, game) {
  // A sleepy garden behind the title: reuse the beds with a demo state.
  drawGarden(ctx, game);
  ctx.fillStyle = 'rgba(30,45,25,0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, 'Sunny Acres', VIEW_W / 2, 190, 72, '#fff', 800, 'center');
  text(ctx, 'Plant it. Water it. Watch it grow. Sell the harvest.', VIEW_W / 2, 232, 22, '#ffe9a8', 600, 'center');
  ctx.fillStyle = '#ffd23f';
  rr(ctx, VIEW_W / 2 - 150, 280, 300, 58, 14);
  ctx.fill();
  text(ctx, 'Start Gardening', VIEW_W / 2, 317, 22, '#5a3d00', 800, 'center');
  text(ctx, 'Mouse to till, plant, water and harvest  ·  1–4 switch tools  ·  Space ends the day', VIEW_W / 2, 380, 15, '#fff', 500, 'center');
  text(ctx, 'Six original crops on different schedules — quick Sunpetals pay today,', VIEW_W / 2, 408, 15, '#e8f5d8', 500, 'center');
  text(ctx, 'slow Moon Pumpkins pay big in autumn. Water carries between days.', VIEW_W / 2, 430, 15, '#e8f5d8', 500, 'center');
  text(ctx, 'An original game: its art, names and music are drawn and written for it.', VIEW_W / 2, 668, 13, 'rgba(255,255,255,0.75)', 500, 'center');
}

export { drawWateringCan };
