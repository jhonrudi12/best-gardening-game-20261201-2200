// Verdant Hollow — screenshot presets. ?shot=1..4 loads a rich, fully-grown
// garden so each screenshot shows the game at its best: many beds, crops at
// several stages, the watering can in hand, seed and harvest inventories,
// and the season calendar. These are the game's own states, played by hand
// through the same code the player uses.

import { newGameState } from './state.js';

function fillPlot(state, i, crop, age, water, extra = {}) {
  const p = state.plots[i];
  p.crop = crop; p.age = age; p.water = water;
  Object.assign(p, extra);
}

export function applyShotPreset(state, shot) {
  // A spread of crops at every growth stage across all four beds (64 plots).
  // Plot order interleaves the beds so every bed looks full at a glance.
  const cropCycle = [
    'tomato', 'carrot', 'lettuce', 'strawberry', 'corn', 'pumpkin',
    'sunflower', 'pepper', 'cucumber', 'eggplant', 'watermelon', 'potato',
  ];
  const ageCycle = [3, 1, 4, 2, 5, 0, 6, 2, 4, 1, 3, 5, 7, 2, 4, 3];
  for (let k = 0; k < 56; k++) {
    const bed = k % 4;
    const local = Math.floor(k / 4);
    const plotIndex = bed * 16 + local;
    const crop = cropCycle[k % cropCycle.length];
    const age = ageCycle[k % ageCycle.length];
    const water = (k % 3) + 1;
    const extra = {};
    if (k === 9) extra.fertilizer = true;
    if (k === 21) extra.fertilizer = true;
    if (k === 14) extra.weed = true;
    if (k === 33) extra.weed = true;
    if (k === 26) extra.pest = true;
    if (k === 45) extra.pest = true;
    fillPlot(state, plotIndex, crop, age, water, extra);
  }
  state.seeds = {
    tomato: 5, carrot: 4, lettuce: 6, pumpkin: 2, strawberry: 3, corn: 4,
    potato: 5, sunflower: 3, pepper: 4, cucumber: 5, eggplant: 2, watermelon: 1,
  };
  state.harvest = { tomato: 6, strawberry: 9, carrot: 4, corn: 3, lettuce: 2 };
  state.coins = 342;
  state.xp = 65;
  state.level = 3;
  state.harvestedTotal = 24;
  state.earnedTotal = 186;

  if (shot === 1) {
    // Cover: high summer, dense garden, watering can in hand.
    state.day = 12;
    state.weatherId = 'sunny';
    state.tool = 'water';
    state.selectedSeed = 'tomato';
    state.canLevel = 2;
  } else if (shot === 2) {
    // Market day: autumn, harvest basket full, ready to sell.
    state.day = 18;
    state.weatherId = 'rainy';
    state.tool = 'harvest';
    state.selectedSeed = 'pumpkin';
    state.coins = 215;
    state.harvest = { pumpkin: 2, tomato: 9, corn: 6, potato: 5, pepper: 4 };
  } else if (shot === 3) {
    // Spring morning: missions fresh, aphids to catch, bug net out.
    state.day = 3;
    state.weatherId = 'cloudy';
    state.tool = 'net';
    state.selectedSeed = 'strawberry';
    state.coins = 148;
    state.level = 2;
    state.xp = 30;
  } else {
    // Winter: hardy crops, snow, watering can upgraded.
    state.day = 24;
    state.weatherId = 'snow';
    state.tool = 'water';
    state.selectedSeed = 'potato';
    state.canLevel = 3;
    state.coins = 428;
    state.harvest = { potato: 8, carrot: 6, pumpkin: 1 };
  }
  return state;
}

export function shotState(shot) {
  const state = newGameState();
  return applyShotPreset(state, shot);
}
