// Verdant Hollow — seasons, weather and the 28-day calendar.
// A year is 4 seasons x 7 days. Weather is rolled each morning and drives
// watering: rain waters every plot, storms can damage ripe crops, sunshine
// dries soil faster.

export const SEASONS = [
  { id: 'spring', name: 'Spring', emoji: '🌸', tint: '#a5d6a7', ground: '#7a9a5b' },
  { id: 'summer', name: 'Summer', emoji: '☀️', tint: '#ffe082', ground: '#8a9a4b' },
  { id: 'autumn', name: 'Autumn', emoji: '🍂', tint: '#ffcc80', ground: '#9a7b4f' },
  { id: 'winter', name: 'Winter', emoji: '❄️', tint: '#b3e5fc', ground: '#a8b8c8' },
];

export const WEATHERS = [
  { id: 'sunny',  emoji: '☀️', name: 'Sunny',  water: 0, dry: 1, text: 'Bright sun — soil dries fast.' },
  { id: 'cloudy', emoji: '☁️', name: 'Cloudy', water: 0, dry: 0, text: 'Soft clouds — a gentle day.' },
  { id: 'rainy',  emoji: '🌧️', name: 'Rainy',  water: 1, dry: 0, text: 'Rain waters every plot for free!' },
  { id: 'storm',  emoji: '⛈️', name: 'Storm',  water: 2, dry: 0, text: 'A storm! Plots soaked, ripe crops may bruise.' },
  { id: 'snow',   emoji: '🌨️', name: 'Snow',   water: 0, dry: 0, text: 'Snow dusts the beds. Only hardy crops grow.' },
];

export function seasonOfDay(day) {
  return SEASONS[Math.floor(((day - 1) % 28) / 7)];
}

export function dayInSeason(day) {
  return ((day - 1) % 7) + 1;
}

export function weatherForDay(day, seasonId, rng) {
  const roll = rng();
  if (seasonId === 'winter') {
    if (roll < 0.35) return WEATHERS[4];
    if (roll < 0.6) return WEATHERS[1];
    return WEATHERS[0];
  }
  if (seasonId === 'summer') {
    if (roll < 0.55) return WEATHERS[0];
    if (roll < 0.75) return WEATHERS[1];
    if (roll < 0.9) return WEATHERS[2];
    return WEATHERS[3];
  }
  if (roll < 0.4) return WEATHERS[0];
  if (roll < 0.65) return WEATHERS[1];
  if (roll < 0.9) return WEATHERS[2];
  return WEATHERS[3];
}

export function weatherById(id) {
  return WEATHERS.find((w) => w.id === id) || WEATHERS[0];
}
