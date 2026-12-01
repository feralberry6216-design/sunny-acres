// Sunny Acres — configuration: the garden's crops, seasons, tools and layout.
// Every number the rules use lives here, so tuning the game never touches the
// simulation or the drawing code.

export const VIEW_W = 1280;
export const VIEW_H = 720;

// The garden sits between the two side panels; four beds in a 2x2 grid, each
// bed holding four plots in a row under its name strip.
export const GARDEN = { x: 214, y: 96, bedW: 400, bedH: 140, gapX: 24, gapY: 64 };
export const PLOT = 84; // a plot's square side, in pixels
export const PLOT_GAP = 12;
export const PLOT_TOP = 40; // plots start this far below a bed's top edge
export const BEDS = 4;
export const PLOTS_PER_BED = 4;

export const DAYS_PER_SEASON = 7;
export const SEASONS = [
  { id: 'spring', name: 'Spring', color: '#7ec850', light: '#ffe9a8', sky: '#bfe8a8' },
  { id: 'summer', name: 'Summer', color: '#f2b705', light: '#fff3b0', sky: '#ffe9a8' },
  { id: 'autumn', name: 'Autumn', color: '#e07b39', light: '#ffd9a8', sky: '#f7c98b' },
  { id: 'winter', name: 'Winter', color: '#7fb3d5', light: '#dfeef7', sky: '#cfe0ea' },
];

// One crop per row of the seed pouch. `days` is how many watered days it takes to
// ripen; `season` is where it grows fastest (half speed anywhere else); `thirst`
// is how much moisture a day of growth drinks; `yield` is how many fruits one
// plot gives at harvest.
export const CROPS = [
  {
    id: 'sunpetal', name: 'Sunpetal', seed: 1, sell: 4, days: 2, thirst: 25, yield: 2,
    season: 'summer', leaf: '#4f9e3a', fruit: '#ffd23f', blurb: 'Fast and sunny',
  },
  {
    id: 'moonberry', name: 'Moonberry', seed: 2, sell: 6, days: 3, thirst: 30, yield: 3,
    season: 'spring', leaf: '#3e8e41', fruit: '#e75480', blurb: 'Sweet spring berries',
  },
  {
    id: 'starcarrot', name: 'Star Carrot', seed: 2, sell: 7, days: 3, thirst: 20, yield: 2,
    season: 'autumn', leaf: '#5da244', fruit: '#ff8c42', blurb: 'Grows underground',
  },
  {
    id: 'embertomato', name: 'Ember Tomato', seed: 3, sell: 9, days: 4, thirst: 35, yield: 3,
    season: 'summer', leaf: '#2f7d32', fruit: '#e63946', blurb: 'Loves the hot sun',
  },
  {
    id: 'goldcorn', name: 'Gold Corn', seed: 3, sell: 11, days: 5, thirst: 30, yield: 2,
    season: 'summer', leaf: '#6aab3f', fruit: '#ffcf3f', blurb: 'Tall golden stalks',
  },
  {
    id: 'moonpumpkin', name: 'Moon Pumpkin', seed: 4, sell: 18, days: 7, thirst: 40, yield: 1,
    season: 'autumn', leaf: '#3c7a34', fruit: '#ff7b00', blurb: 'Slow, huge, autumn gold',
  },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

export const TOOLS = [
  { id: 'hoe', key: '1', name: 'Hoe', verb: 'Till soil' },
  { id: 'seed', key: '2', name: 'Seeds', verb: 'Plant a seed' },
  { id: 'water', key: '3', name: 'Watering Can', verb: 'Water the soil' },
  { id: 'basket', key: '4', name: 'Basket', verb: 'Harvest ripe crops' },
];

export const START_COINS = 24;
export const START_SEEDS = { sunpetal: 4, moonberry: 3, starcarrot: 2, embertomato: 2, goldcorn: 1, moonpumpkin: 1 };
export const SEASON_GOAL = 10; // crops to harvest in one season to earn the bonus
export const SEASON_BONUS = 15;

// Growth stages, as fractions of the crop's days. Each stage draws differently,
// so a bed shows the whole story at a glance.
export function growthStage(crop, growth) {
  const f = growth / crop.days;
  if (f < 0.2) return 0; // seed, just sown
  if (f < 0.45) return 1; // sprout
  if (f < 0.75) return 2; // growing
  if (f < 1) return 3; // bushy, nearly ripe
  return 4; // ripe
}

export function seasonOf(day) {
  return SEASONS[Math.floor((day - 1) / DAYS_PER_SEASON) % SEASONS.length];
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function seasonDayCount(day) {
  return dayInSeason(day);
}
