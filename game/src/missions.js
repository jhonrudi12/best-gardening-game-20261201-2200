// Verdant Hollow — missions: one daily and one seasonal mission are always
// active, plus a standing "first harvest" tutorial mission. Completing one
// pays coins and XP; a new one is drawn the next morning.

import { CROPS } from './crops.js';

const DAILY_POOL = [
  { kind: 'harvest', target: 5, text: 'Harvest 5 crops', reward: 30, xp: 20 },
  { kind: 'plant', target: 6, text: 'Plant 6 seeds', reward: 20, xp: 15 },
  { kind: 'water', target: 10, text: 'Water 10 plots', reward: 20, xp: 15 },
  { kind: 'earn', target: 60, text: 'Earn 60 coins at the market', reward: 25, xp: 20 },
  { kind: 'pest', target: 2, text: 'Catch 2 aphids with the bug net', reward: 35, xp: 25 },
  { kind: 'fertilize', target: 3, text: 'Fertilize 3 plots', reward: 25, xp: 20 },
];

const SEASONAL_POOL = [
  { kind: 'harvestCrop', crop: 'tomato', target: 6, text: 'Harvest 6 Tomatoes this season', reward: 60, xp: 40 },
  { kind: 'harvestCrop', crop: 'pumpkin', target: 2, text: 'Harvest 2 Pumpkins this season', reward: 80, xp: 50 },
  { kind: 'harvestCrop', crop: 'corn', target: 6, text: 'Harvest 6 Corn this season', reward: 60, xp: 40 },
  { kind: 'harvestCrop', crop: 'watermelon', target: 2, text: 'Harvest 2 Watermelons this season', reward: 90, xp: 50 },
  { kind: 'harvestCrop', crop: 'strawberry', target: 8, text: 'Harvest 8 Strawberries this season', reward: 70, xp: 45 },
  { kind: 'earn', target: 200, text: 'Earn 200 coins this season', reward: 50, xp: 40 },
];

export function makeMission(def, scope) {
  return {
    id: `${scope}-${def.kind}-${def.crop || 'any'}-${Date.now() % 100000}`,
    kind: def.kind, crop: def.crop || null, target: def.target,
    text: def.text, reward: def.reward, xp: def.xp,
    progress: 0, done: false, scope,
  };
}

export function rollMissions(state, rng) {
  const daily = DAILY_POOL[Math.floor(rng() * DAILY_POOL.length)];
  const seasonal = SEASONAL_POOL[Math.floor(rng() * SEASONAL_POOL.length)];
  state.missions = [
    makeMission(daily, 'daily'),
    makeMission(seasonal, 'seasonal'),
  ];
  if (state.harvestedTotal === 0) {
    state.missions.unshift({
      id: 'tutorial-first-harvest', kind: 'harvest', target: 1,
      text: 'First harvest: pick 1 ripe crop', reward: 15, xp: 10,
      progress: 0, done: false, scope: 'tutorial',
    });
  }
}

export function bumpMission(state, kind, amount, cropId) {
  for (const m of state.missions) {
    if (m.done) continue;
    if (m.kind === kind && (!m.crop || m.crop === cropId)) {
      m.progress = Math.min(m.target, m.progress + amount);
    } else if (m.kind === 'harvestCrop' && kind === 'harvest' && m.crop === cropId) {
      m.progress = Math.min(m.target, m.progress + amount);
    }
  }
}

export function claimDoneMissions(state) {
  const done = state.missions.filter((m) => !m.done && m.progress >= m.target);
  let coins = 0, xp = 0;
  for (const m of done) {
    m.done = true;
    coins += m.reward;
    xp += m.xp;
  }
  return { coins, xp, missions: done };
}
