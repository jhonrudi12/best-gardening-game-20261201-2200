// Verdant Hollow — tool actions and the day cycle. One function per tool so
// each click does exactly one clear thing, and endDay() grows every crop,
// rolls weather and prices, spawns weeds and aphids, and hands out missions.

import { cropById, growthStage, isInSeason, seasonPenalty } from './crops.js';
import { seasonOfDay, weatherForDay, weatherById } from './weather.js';
import { rollMissions, bumpMission, claimDoneMissions } from './missions.js';
import { rollMarket } from './market.js';
import { addXp, BED_COLS } from './state.js';
import { playPlant, playWater, playHarvest, playError, playDay, playPest } from './audio.js';

export function currentWeather(state) {
  return weatherById(state.weatherId || 'sunny');
}

export function applyTool(state, plotIndex, log) {
  const plot = state.plots[plotIndex];
  if (!plot) return { ok: false, msg: 'No plot there.' };
  const tool = state.tool;
  if (tool === 'plant') return plantSeed(state, plot, log);
  if (tool === 'water') return waterPlot(state, plotIndex, plot, log);
  if (tool === 'fertilize') return fertilizePlot(state, plot, log);
  if (tool === 'hoe') return hoePlot(state, plot, log);
  if (tool === 'net') return netPlot(state, plot, log);
  if (tool === 'harvest') return harvestPlot(state, plot, log);
  return { ok: false, msg: '' };
}

function plantSeed(state, plot, log) {
  if (plot.crop) return { ok: false, msg: 'That plot is already planted.' };
  if (plot.dead) return { ok: false, msg: 'Hoe the wilted plant out first.' };
  const crop = cropById(state.selectedSeed);
  if ((state.seeds[crop.id] || 0) <= 0) return { ok: false, msg: `No ${crop.name} seeds left — buy more (B).`, sound: 'error' };
  state.seeds[crop.id] -= 1;
  plot.crop = crop.id;
  plot.age = 0;
  plot.water = 2;
  plot.fertilizer = false;
  bumpMission(state, 'plant', 1);
  addXp(state, 2);
  playPlant();
  const season = seasonOfDay(state.day);
  const warn = isInSeason(crop, season.id) ? '' : ' (out of season — grows half speed!)';
  log(`Planted ${crop.emoji} ${crop.name}${warn}`);
  return { ok: true, msg: `${crop.name} planted!` };
}

function waterPlot(state, plotIndex, plot, log) {
  const level = state.canLevel;
  let watered = 0;
  const targets = [plotIndex];
  if (level >= 2) {
    const left = plotIndex - 1, right = plotIndex + 1;
    if (plotIndex % BED_COLS !== 0) targets.push(left);
    if (plotIndex % BED_COLS !== BED_COLS - 1) targets.push(right);
  }
  if (level >= 3) {
    targets.push(plotIndex - BED_COLS, plotIndex + BED_COLS);
  }
  for (const i of targets) {
    const p = state.plots[i];
    if (!p) continue;
    if (p.water < 3) { p.water = 3; watered += 1; }
  }
  if (watered === 0) return { ok: false, msg: 'Soil is already soaked.', sound: 'error' };
  bumpMission(state, 'water', watered);
  addXp(state, 1);
  playWater();
  log(`Watered ${watered} plot${watered > 1 ? 's' : ''} 💧`);
  return { ok: true, msg: 'Watered!' };
}

function fertilizePlot(state, plot, log) {
  if (!plot.crop) return { ok: false, msg: 'Nothing to fertilize here.', sound: 'error' };
  if (plot.fertilizer) return { ok: false, msg: 'Already fertilized.', sound: 'error' };
  if (state.coins < 4) return { ok: false, msg: 'Fertilizer costs 4 coins.', sound: 'error' };
  state.coins -= 4;
  plot.fertilizer = true;
  plot.age += 1;
  bumpMission(state, 'fertilize', 1);
  addXp(state, 2);
  playPlant();
  log('Fertilizer sparkles — the crop jumps a day ahead ✨');
  return { ok: true, msg: 'Fertilized!' };
}

function hoePlot(state, plot, log) {
  if (plot.weed) {
    plot.weed = false;
    addXp(state, 1);
    log('Weed cleared 🪓');
    return { ok: true, msg: 'Weed cleared!' };
  }
  if (plot.dead) {
    plot.dead = false; plot.crop = null; plot.age = 0;
    log('Wilted plant dug out.');
    return { ok: true, msg: 'Cleared!' };
  }
  if (plot.crop) return { ok: false, msg: 'A growing crop — no need to hoe.', sound: 'error' };
  return { ok: false, msg: 'Nothing to hoe here.', sound: 'error' };
}

function netPlot(state, plot, log) {
  if (!plot.pest) return { ok: false, msg: 'No aphids on this plot.', sound: 'error' };
  plot.pest = false;
  bumpMission(state, 'pest', 1);
  addXp(state, 5);
  playPest();
  log('Caught an aphid! The crop is safe 🕸️');
  return { ok: true, msg: 'Aphid caught!' };
}

function harvestPlot(state, plot, log) {
  if (!plot.crop) return { ok: false, msg: 'Nothing to harvest here.', sound: 'error' };
  const crop = cropById(plot.crop);
  if (growthStage(crop, plot.age) < 4) return { ok: false, msg: `${crop.name} is not ripe yet.`, sound: 'error' };
  const season = seasonOfDay(state.day);
  const y = crop.yield;
  state.harvest[crop.id] = (state.harvest[crop.id] || 0) + y;
  state.harvestedTotal += y;
  bumpMission(state, 'harvest', y, crop.id);
  addXp(state, 5);
  playHarvest();
  const note = isInSeason(crop, season.id) ? '' : ' (out-of-season harvest)';
  log(`Harvested ${y}× ${crop.emoji} ${crop.name}${note} — sell them at the market!`);
  plot.crop = null; plot.age = 0; plot.water = 1; plot.fertilizer = false; plot.pest = false;
  return { ok: true, msg: `+${y} ${crop.name}!` };
}

// ---- the day cycle ----
export function endDay(state, rng, log) {
  const season = seasonOfDay(state.day);
  const weather = currentWeather(state);
  let grown = 0, wilted = 0, pests = 0, weeds = 0;
  for (const plot of state.plots) {
    if (!plot.crop || plot.dead) continue;
    const crop = cropById(plot.crop);
    if (plot.pest) {
      // aphids eat a day of growth; two days of aphids kills the crop
      plot.age = Math.max(0, plot.age - 1);
      if (rng() < 0.25) { plot.dead = true; wilted += 1; }
      continue;
    }
    if (plot.water <= 0) {
      if (rng() < 0.3) { plot.dead = true; wilted += 1; }
      continue;
    }
    let growth = 1;
    if (plot.water < crop.water) growth = 0.5;
    if (!isInSeason(crop, season.id)) growth *= seasonPenalty(crop, season.id);
    if (plot.fertilizer) { growth += 0.5; plot.fertilizer = false; }
    if (plot.weed) growth *= 0.5;
    plot.age += growth;
    if (growth > 0) grown += 1;
    plot.water = Math.max(0, plot.water - 1 - weather.dry);
  }
  // weather waters the soil
  if (weather.water > 0) {
    for (const plot of state.plots) plot.water = Math.min(3, plot.water + weather.water);
  }
  // storm bruises ripe crops
  if (weather.id === 'storm') {
    for (const plot of state.plots) {
      if (plot.crop && growthStage(cropById(plot.crop), plot.age) >= 4 && rng() < 0.2) {
        plot.age = Math.max(0, plot.age - 1);
      }
    }
  }
  // new weeds and aphids
  for (const plot of state.plots) {
    if (plot.crop && !plot.weed && rng() < 0.06) { plot.weed = true; weeds += 1; }
    if (plot.crop && !plot.pest && rng() < 0.07) { plot.pest = true; pests += 1; }
  }
  state.day += 1;
  const newSeason = seasonOfDay(state.day);
  const newWeather = weatherForDay(state.day, newSeason.id, rng);
  state.weatherId = newWeather.id;
  rollMarket(state, newSeason.id, rng);
  // missions refresh
  const seasonChanged = newSeason.id !== season.id;
  if (seasonChanged || state.day % 7 === 1) rollMissions(state, rng);
  const claimed = claimDoneMissions(state);
  if (claimed.coins > 0) {
    state.coins += claimed.coins;
    addXp(state, claimed.xp);
    log(`🎉 Mission complete: ${claimed.missions.map((m) => m.text).join(' · ')} — +${claimed.coins} coins, +${claimed.xp} XP`);
  }
  playDay();
  log(`Day ${state.day} — ${newSeason.emoji} ${newSeason.name}, ${newWeather.emoji} ${newWeather.name}. ${grown} crops grew${wilted ? `, ${wilted} wilted` : ''}${pests ? `, ${pests} aphid${pests > 1 ? 's' : ''} appeared!` : ''}${weeds ? `, ${weeds} weed${weeds > 1 ? 's' : ''} sprouted` : ''}. ${newWeather.text}`);
  return { grown, wilted, pests, weeds, weather: newWeather, season: newSeason };
}

export function upgradeCan(state, log) {
  const cost = [0, 40, 90][state.canLevel] || null;
  if (cost === null) return { ok: false, msg: 'Watering can is already max level!' };
  if (state.coins < cost) return { ok: false, msg: `Can upgrade costs ${cost} coins.`, sound: 'error' };
  state.coins -= cost;
  state.canLevel += 1;
  log(`💧 Watering can upgraded to level ${state.canLevel} — waters ${state.canLevel === 2 ? '3 plots' : '5 plots'} at once!`);
  return { ok: true, msg: `Can level ${state.canLevel}!` };
}
