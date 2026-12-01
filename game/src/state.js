// Verdant Hollow — game state: plots, inventory, coins, tools, day counter.
// 4 beds x 8 plots = 32 plots. Each plot holds a crop, its age in days,
// water level (0-3), fertilizer, weeds and pests. State is plain JSON so it
// can be saved to localStorage and restored.

import { CROPS } from './crops.js';

export const BED_ROWS = 4;
export const BED_COLS = 4;
export const BED_COUNT = 4;
export const PLOT_COUNT = BED_COUNT * BED_COLS * BED_ROWS;

export const TOOLS = [
  { id: 'plant',    name: 'Plant seeds',  emoji: '🌱', key: '1', tip: 'Click an empty plot to plant the selected seed.' },
  { id: 'water',    name: 'Watering can', emoji: '💧', key: '2', tip: 'Click a plot to water it. Crops only grow when watered.' },
  { id: 'fertilize',name: 'Fertilizer',   emoji: '✨', key: '3', tip: 'Fertilizer makes a crop grow a full day faster.' },
  { id: 'hoe',      name: 'Hoe',          emoji: '🪓', key: '4', tip: 'Clear weeds and dig out dead crops.' },
  { id: 'net',      name: 'Bug net',      emoji: '🕸️', key: '5', tip: 'Catch the aphids before they eat your crops!' },
  { id: 'harvest',  name: 'Harvest basket', emoji: '🧺', key: '6', tip: 'Click a ripe crop to harvest it into your basket.' },
];

export function newPlot() {
  return { crop: null, age: 0, water: 1, fertilizer: false, weed: false, pest: false, dead: false };
}

export function newGameState() {
  const seeds = {};
  for (const c of CROPS) seeds[c.id] = 0;
  seeds.tomato = 5; seeds.lettuce = 5; seeds.carrot = 4; seeds.strawberry = 2;
  return {
    day: 1,
    coins: 120,
    xp: 0,
    level: 1,
    harvestedTotal: 0,
    earnedTotal: 0,
    tool: 'plant',
    selectedSeed: 'tomato',
    canLevel: 1,       // watering can level 1-3: waters 1 / 3 / 5 plots
    plots: Array.from({ length: PLOT_COUNT }, () => newPlot()),
    seeds,
    harvest: {},
    missions: [],
    market: {},
    log: [],
  };
}

export function addXp(state, amount) {
  state.xp += amount;
  while (state.xp >= 100) {
    state.xp -= 100;
    state.level += 1;
    state.coins += 25;
  }
}

export function saveState(state) {
  try { localStorage.setItem('verdant-hollow-save', JSON.stringify(state)); } catch { /* storage unavailable */ }
}

export function loadState() {
  try {
    const raw = localStorage.getItem('verdant-hollow-save');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.plots) || parsed.plots.length !== PLOT_COUNT) return null;
    return parsed;
  } catch { return null; }
}

export function clearSave() {
  try { localStorage.removeItem('verdant-hollow-save'); } catch { /* ignore */ }
}
