// Verdant Hollow — crop catalogue: 12 original crops, each with its own
// season affinity, growth time, thirst and market value, so planting is a
// real choice between what pays now and what the season rewards.

export const CROPS = [
  { id: 'tomato',    name: 'Tomato',    emoji: '🍅', seasons: ['spring', 'summer'], growDays: 3, water: 2, seedPrice: 6,  sellPrice: 14, yield: 3, color: '#e53935', leaf: '#43a047' },
  { id: 'carrot',    name: 'Carrot',    emoji: '🥕', seasons: ['spring', 'autumn'], growDays: 4, water: 1, seedPrice: 4,  sellPrice: 9,  yield: 2, color: '#fb8c00', leaf: '#66bb6a' },
  { id: 'lettuce',   name: 'Lettuce',   emoji: '🥬', seasons: ['spring', 'autumn'], growDays: 2, water: 2, seedPrice: 3,  sellPrice: 7,  yield: 2, color: '#7cb342', leaf: '#9ccc65' },
  { id: 'pumpkin',   name: 'Pumpkin',   emoji: '🎃', seasons: ['autumn'],           growDays: 6, water: 2, seedPrice: 12, sellPrice: 34, yield: 1, color: '#ef6c00', leaf: '#558b2f' },
  { id: 'strawberry',name: 'Strawberry',emoji: '🍓', seasons: ['spring', 'summer'], growDays: 4, water: 2, seedPrice: 9,  sellPrice: 20, yield: 3, color: '#ec407a', leaf: '#43a047' },
  { id: 'corn',      name: 'Corn',      emoji: '🌽', seasons: ['summer'],           growDays: 5, water: 2, seedPrice: 8,  sellPrice: 18, yield: 3, color: '#fdd835', leaf: '#689f38' },
  { id: 'potato',    name: 'Potato',    emoji: '🥔', seasons: ['autumn', 'winter'], growDays: 4, water: 1, seedPrice: 5,  sellPrice: 11, yield: 3, color: '#a1887f', leaf: '#8d6e63' },
  { id: 'sunflower', name: 'Sunflower', emoji: '🌻', seasons: ['summer'],           growDays: 5, water: 1, seedPrice: 7,  sellPrice: 16, yield: 2, color: '#ffeb3b', leaf: '#558b2f' },
  { id: 'pepper',    name: 'Pepper',    emoji: '🫑', seasons: ['summer', 'autumn'], growDays: 4, water: 2, seedPrice: 8,  sellPrice: 17, yield: 2, color: '#66bb6a', leaf: '#33691e' },
  { id: 'cucumber',  name: 'Cucumber',  emoji: '🥒', seasons: ['summer'],           growDays: 3, water: 3, seedPrice: 6,  sellPrice: 13, yield: 3, color: '#7cb342', leaf: '#558b2f' },
  { id: 'eggplant',  name: 'Eggplant',  emoji: '🍆', seasons: ['summer', 'autumn'], growDays: 5, water: 2, seedPrice: 10, sellPrice: 22, yield: 2, color: '#7e57c2', leaf: '#43a047' },
  { id: 'watermelon',name: 'Watermelon',emoji: '🍉', seasons: ['summer'],           growDays: 7, water: 3, seedPrice: 15, sellPrice: 42, yield: 1, color: '#43a047', leaf: '#2e7d32' },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id) || CROPS[0];
}

// Growth stages 0..4: seed, sprout, young, bushy, ripe. Returns 0-4.
export function growthStage(crop, ageDays) {
  const ratio = Math.min(1, ageDays / crop.growDays);
  if (ratio <= 0) return 0;
  if (ratio < 0.3) return 1;
  if (ratio < 0.6) return 2;
  if (ratio < 1) return 3;
  return 4;
}

export function isInSeason(crop, season) {
  return crop.seasons.includes(season);
}

// Out-of-season crops grow half speed and are worth less at market.
export function seasonPenalty(crop, season) {
  return isInSeason(crop, season) ? 1 : 0.5;
}

export const STAGE_NAMES = ['Seed', 'Sprout', 'Young', 'Bushy', 'Ripe!'];
