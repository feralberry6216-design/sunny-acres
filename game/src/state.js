// Sunny Acres — the game state: coins, day and season, the seed pouch, the
// harvest basket, the plots, and the season goal. Nothing here draws or reads
// input; world.js changes it, render.js reads it.

import {
  BEDS, CROPS, PLOTS_PER_BED, SEASON_BONUS, SEASON_GOAL, START_COINS,
  START_SEEDS, dayInSeason, seasonOf,
} from './config.js';

export function newPlot() {
  return {
    tilled: false,
    crop: null, // crop id, once planted
    growth: 0, // watered days of growth so far
    moisture: 0, // 0..100, water in the soil
    dryDays: 0, // consecutive days the plant went thirsty
    ready: false,
    sparkle: 0, // harvest sparkle animation timer
  };
}

export function createGame() {
  const beds = [];
  for (let b = 0; b < BEDS; b++) {
    const plots = [];
    for (let p = 0; p < PLOTS_PER_BED; p++) plots.push(newPlot());
    beds.push({ plots });
  }
  return {
    screen: 'title', // title | play | dayend
    day: 1,
    coins: START_COINS,
    seeds: { ...START_SEEDS },
    harvest: Object.fromEntries(CROPS.map((c) => [c.id, 0])),
    earned: 0, // coins earned from selling harvests, all season
    beds,
    tool: 'water',
    selectedSeed: 'sunpetal',
    hover: null, // {bed, plot} under the mouse, or null
    cursor: { x: 640, y: 360 },
    particles: [],
    floats: [], // floating "+3" texts
    dayReport: null, // what the overnight summary shows
    seasonHarvested: 0,
    seasonGoal: SEASON_GOAL,
    seasonBonus: SEASON_BONUS,
    bonusPaid: false,
    muted: false,
    time: 0, // seconds since boot, drives idle animation
    startedAt: 0,
    log: [], // short event feed, newest first
  };
}

/** The season this day belongs to, and the day number inside it. */
export function seasonInfo(game) {
  return { season: seasonOf(game.day), dayInSeason: dayInSeason(game.day) };
}

/** Coins the player would have after selling everything in the basket. */
export function basketValue(game) {
  let total = 0;
  for (const crop of CROPS) total += game.harvest[crop.id] * crop.sell;
  return total;
}

export function addLog(game, text) {
  game.log.unshift(text);
  if (game.log.length > 5) game.log.length = 5;
}

export function addFloat(game, x, y, text, color) {
  game.floats.push({ x, y, text, color: color ?? '#fff7d6', life: 1.4 });
}

export function addParticles(game, x, y, kind, n) {
  for (let i = 0; i < n; i++) {
    game.particles.push({
      x, y, kind,
      vx: (Math.random() - 0.5) * 90,
      vy: kind === 'water' ? 60 + Math.random() * 60 : -30 - Math.random() * 50,
      life: 0.5 + Math.random() * 0.5,
      max: 1,
      size: 2 + Math.random() * 3,
    });
  }
}
