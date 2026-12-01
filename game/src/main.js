// Sunny Acres — boot and the game loop: one animation frame, one state
// update, one draw. The canvas is scaled to the window; the game itself
// always thinks in 1280x720.

import { CROPS, VIEW_H, VIEW_W } from './config.js';
import { createGame } from './state.js';
import { drawGame } from './render.js';
import { bindInput, handleClick } from './input.js';
import {
  beginDay, endDay, harvestPlot, plantSeed, sellBasket, tillPlot, waterPlot,
} from './world.js';
import { sounds } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

let game = createGame();
let shotMode = null;

function resize() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.width = Math.round(VIEW_W * scale * window.devicePixelRatio);
  canvas.height = Math.round(VIEW_H * scale * window.devicePixelRatio);
  canvas.style.width = `${Math.round(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.round(VIEW_H * scale)}px`;
}

function setStatus() {
  const s = game.screen === 'title'
    ? 'Sunny Acres. Press Enter to start gardening.'
    : game.screen === 'dayend'
      ? `Night over. Day ${game.day} begins. Press Enter to continue.`
      : `Day ${game.day}. ${game.coins} coins. Tool: ${game.tool}.`;
  if (status.textContent !== s) status.textContent = s;
}

function clickPlot(bed, plot, x, y) {
  let ok = false;
  if (game.tool === 'hoe') ok = tillPlot(game, bed, plot, x, y);
  else if (game.tool === 'seed') ok = plantSeed(game, bed, plot, x, y);
  else if (game.tool === 'water') ok = waterPlot(game, bed, plot, x, y);
  else if (game.tool === 'basket') ok = harvestPlot(game, bed, plot, x, y);
  if (ok) {
    if (game.tool === 'hoe') sounds.till(game.muted);
    else if (game.tool === 'seed') sounds.plant(game.muted);
    else if (game.tool === 'water') sounds.water(game.muted);
    else sounds.harvest(game.muted);
  } else {
    sounds.error(game.muted);
  }
}

const api = {
  click(x, y) { handleClick(game, x, y, api, CROPS); },
  clickPlot,
  selectSeed(id) { game.selectedSeed = id; game.tool = 'seed'; },
  onBuy() { sounds.coin(game.muted); },
  selectTool(id) { game.tool = id; },
  endDay() {
    if (game.screen !== 'play') return;
    endDay(game);
    sounds.day(game.muted);
  },
  dismissDay() { beginDay(game); },
  startGame() {
    if (game.screen !== 'title') return;
    game.screen = 'play';
    game.startedAt = performance.now();
    sounds.day(game.muted);
  },
  restart() { Object.assign(game, createGame()); game.screen = 'play'; },
  toggleMute() { game.muted = !game.muted; },
  sell() {
    if (sellBasket(game) > 0) sounds.coin(game.muted);
    else sounds.error(game.muted);
  },
};

bindInput(canvas, game, api);
window.addEventListener('resize', resize);
resize();

// A staged scene (?shot=cover|plant|water|harvest) plays the real rules forward
// from a fresh garden so the screenshots show a real game at its best.
const params = new URLSearchParams(window.location.search);
if (params.has('shot')) {
  shotMode = params.get('shot');
  applyShot(game, shotMode, Number(params.get('seed') ?? 1));
  game.screen = 'play';
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  game.time += dt;
  for (const p of game.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += p.kind === 'water' ? 160 * dt : 40 * dt;
  }
  game.particles = game.particles.filter((p) => p.life > 0);
  for (const f of game.floats) { f.life -= dt; f.y -= 24 * dt; }
  game.floats = game.floats.filter((f) => f.life > 0);
  for (const bed of game.beds) {
    for (const plot of bed.plots) if (plot.sparkle > 0) plot.sparkle = Math.max(0, plot.sparkle - dt);
  }
  ctx.setTransform(canvas.width / VIEW_W, 0, 0, canvas.height / VIEW_H, 0, 0);
  drawGame(ctx, game);
  setStatus();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// The screenshot harness waits for this: two painted frames, then ready.
let painted = 0;
function markReady() {
  painted += 1;
  if (painted >= 2) window.__shotReady = true;
  else requestAnimationFrame(markReady);
}
if (shotMode) requestAnimationFrame(markReady);
