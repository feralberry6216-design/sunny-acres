// Sunny Acres — the staged scenes behind ?shot=cover|plant|water|harvest.
// Each one plays the real rules forward from a fresh garden (till, plant,
// water, end days) instead of painting a fake frame, so the screenshots are
// what a short game really looks like — and the same seed always gives the
// same frame. The cover also stages the cursor with the watering can in hand.

import { GARDEN, PLOT, PLOT_GAP, PLOT_TOP } from './config.js';
import { addFloat, addParticles } from './state.js';
import { endDay, harvestPlot, plantSeed, tillPlot, waterPlot } from './world.js';

/** Centre of a plot, in game coordinates, for staged clicks and effects. */
function plotXY(bed, plot) {
  const bedX = GARDEN.x + (bed % 2) * (GARDEN.bedW + GARDEN.gapX);
  const bedY = GARDEN.y + Math.floor(bed / 2) * (GARDEN.bedH + GARDEN.gapY);
  const px = bedX + 16 + plot * (PLOT + PLOT_GAP);
  const py = bedY + PLOT_TOP;
  return { x: px + PLOT / 2, y: py + PLOT / 2 };
}

function tillAll(game) {
  for (let b = 0; b < 4; b++) {
    for (let p = 0; p < 4; p++) {
      const { x, y } = plotXY(b, p);
      tillPlot(game, b, p, x, y);
    }
  }
}

function plant(game, bed, plot, seed) {
  game.selectedSeed = seed;
  const { x, y } = plotXY(bed, plot);
  plantSeed(game, bed, plot, x, y);
}

function waterAll(game) {
  for (let b = 0; b < 4; b++) {
    for (let p = 0; p < 4; p++) {
      const { x, y } = plotXY(b, p);
      waterPlot(game, b, p, x, y);
    }
  }
}

/** Run N days of watering every morning, then stop on the morning of day N+1. */
function growDays(game, n) {
  for (let i = 0; i < n; i++) {
    waterAll(game);
    endDay(game);
    game.screen = 'play';
    game.dayReport = null;
  }
}

/** Bed 0: one crop at every stage, left to right. */
function stageRow(game, bed) {
  plant(game, bed, 0, 'sunpetal'); // 2 days: ripe fast
  plant(game, bed, 1, 'moonberry');
  plant(game, bed, 2, 'embertomato');
  plant(game, bed, 3, 'moonpumpkin'); // 7 days: still a sprout
}

export function applyShot(game, shot, seed) {
  game.seeds = { sunpetal: 9, moonberry: 8, starcarrot: 6, embertomato: 6, goldcorn: 5, moonpumpkin: 4 };
  if (shot === 'plant') {
    // Spring, day 2: freshly tilled beds, first sprouts, pouch full.
    game.day = 2;
    game.tool = 'seed';
    game.selectedSeed = 'sunpetal';
    tillAll(game);
    plant(game, 0, 0, 'sunpetal');
    plant(game, 0, 1, 'moonberry');
    plant(game, 1, 0, 'starcarrot');
    waterAll(game);
    const { x, y } = plotXY(0, 2);
    game.cursor = { x, y };
    game.hover = { bed: 0, plot: 2 };
  } else if (shot === 'water') {
    // Summer, day 12: beds mid-growth, the can mid-spray over a thirsty plot.
    game.day = 9;
    game.tool = 'water';
    tillAll(game);
    stageRow(game, 0);
    plant(game, 1, 0, 'goldcorn');
    plant(game, 1, 1, 'embertomato');
    plant(game, 1, 2, 'moonberry');
    plant(game, 2, 0, 'starcarrot');
    plant(game, 2, 1, 'sunpetal');
    plant(game, 2, 2, 'moonberry');
    plant(game, 2, 3, 'goldcorn');
    plant(game, 3, 0, 'starcarrot');
    plant(game, 3, 1, 'moonpumpkin');
    growDays(game, 3);
    // One more morning's watering, caught mid-spray on bed 1.
    waterAll(game);
    const { x, y } = plotXY(1, 1);
    game.cursor = { x: x + 10, y: y - 6 };
    game.hover = { bed: 1, plot: 1 };
    addParticles(game, x + 26, y - 10, 'water', 14);
    addFloat(game, x, y - 30, 'Watered!', '#bfe3ff');
  } else if (shot === 'harvest') {
    // Autumn, day 20: pumpkins ripe, the basket full, coins to count.
    game.day = 13;
    game.tool = 'basket';
    game.coins = 86;
    tillAll(game);
    stageRow(game, 0);
    plant(game, 1, 0, 'moonpumpkin');
    plant(game, 1, 1, 'moonpumpkin');
    plant(game, 1, 2, 'goldcorn');
    plant(game, 1, 3, 'starcarrot');
    plant(game, 2, 0, 'embertomato');
    plant(game, 2, 1, 'moonberry');
    plant(game, 2, 2, 'goldcorn');
    plant(game, 2, 3, 'sunpetal');
    plant(game, 3, 0, 'starcarrot');
    plant(game, 3, 1, 'moonpumpkin');
    plant(game, 3, 2, 'goldcorn');
    plant(game, 3, 3, 'embertomato');
    growDays(game, 7);
    waterAll(game);
    // Pick three ripe plots into the basket for the shot.
    const h1 = plotXY(0, 0);
    harvestPlot(game, 0, 0, h1.x, h1.y);
    const h2 = plotXY(2, 1);
    harvestPlot(game, 2, 1, h2.x, h2.y);
    const h3 = plotXY(3, 0);
    harvestPlot(game, 3, 0, h3.x, h3.y);
    const { x, y } = plotXY(1, 0);
    game.cursor = { x, y };
    game.hover = { bed: 1, plot: 0 };
    game.seasonHarvested = 9;
  } else {
    // Cover: summer, day 12, everything at once — beds at several stages,
    // the watering can in hand, full inventories, the calendar on screen.
    game.day = 9;
    game.tool = 'water';
    game.coins = 47;
    tillAll(game);
    stageRow(game, 0);
    plant(game, 1, 0, 'goldcorn');
    plant(game, 1, 1, 'embertomato');
    plant(game, 1, 2, 'moonberry');
    plant(game, 1, 3, 'sunpetal');
    plant(game, 2, 0, 'starcarrot');
    plant(game, 2, 1, 'sunpetal');
    plant(game, 2, 2, 'moonberry');
    plant(game, 2, 3, 'goldcorn');
    plant(game, 3, 0, 'moonpumpkin');
    plant(game, 3, 1, 'goldcorn');
    plant(game, 3, 2, 'starcarrot');
    plant(game, 3, 3, 'embertomato');
    growDays(game, 3);
    waterAll(game);
    const h = plotXY(0, 0);
    harvestPlot(game, 0, 0, h.x, h.y);
    plant(game, 0, 0, 'moonberry'); // freshly sown again: the earliest stage
    const { x, y } = plotXY(0, 1);
    game.cursor = { x: x + 8, y: y - 4 };
    game.hover = { bed: 0, plot: 1 };
    addParticles(game, x + 26, y - 12, 'water', 12);
    game.seasonHarvested = 6;
    game.earned = 23;
  }
  void seed;
}
