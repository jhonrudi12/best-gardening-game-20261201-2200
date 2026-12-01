// Verdant Hollow — market: daily prices drift around each crop's base sell
// price, in-season crops fetch more, out-of-season less. Prices are rolled
// each morning and shown in the market panel.

import { CROPS, isInSeason } from './crops.js';

export function rollMarket(state, seasonId, rng) {
  const market = {};
  for (const c of CROPS) {
    const drift = 0.8 + rng() * 0.5; // 0.8x - 1.3x
    const seasonBoost = isInSeason(c, seasonId) ? 1.2 : 0.85;
    market[c.id] = Math.max(1, Math.round(c.sellPrice * drift * seasonBoost));
  }
  state.market = market;
}

export function sellHarvest(state, cropId, count) {
  const held = state.harvest[cropId] || 0;
  const n = Math.min(held, count);
  if (n <= 0) return 0;
  const price = state.market[cropId] || 1;
  const coins = n * price;
  state.harvest[cropId] = held - n;
  state.coins += coins;
  state.earnedTotal += coins;
  return coins;
}

export function sellAllHarvest(state) {
  let total = 0;
  let sold = 0;
  for (const c of CROPS) {
    const held = state.harvest[c.id] || 0;
    if (held > 0) {
      total += sellHarvest(state, c.id, held);
      sold += held;
    }
  }
  return { total, sold };
}

export function buySeeds(state, cropId, count) {
  const crop = CROPS.find((c) => c.id === cropId);
  if (!crop) return false;
  const cost = crop.seedPrice * count;
  if (state.coins < cost) return false;
  state.coins -= cost;
  state.seeds[cropId] = (state.seeds[cropId] || 0) + count;
  return true;
}
