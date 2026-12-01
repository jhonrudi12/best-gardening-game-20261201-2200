// Verdant Hollow — main entry: wires the HUD panels, the canvas garden,
// keyboard and mouse, the day cycle, and the save file. Loads a screenshot
// preset when the page is opened with ?shot=1..4.

import { CROPS, cropById } from './crops.js';
import { SEASONS, seasonOfDay, dayInSeason, weatherForDay, weatherById } from './weather.js';
import { TOOLS, newGameState, loadState, saveState, addXp } from './state.js';
import { rollMissions, claimDoneMissions } from './missions.js';
import { rollMarket, sellAllHarvest, buySeeds } from './market.js';
import { renderGarden, plotAt } from './render.js';
import { applyTool, endDay, upgradeCan, currentWeather } from './input.js';
import { shotState } from './shots.js';
import {
  setSoundEnabled, isSoundEnabled, playCoin, playError, playPlant,
} from './audio.js';

const $ = (id) => document.getElementById(id);
const canvas = $('garden');
const ctx = canvas.getContext('2d');

function seededRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
const rng = seededRng(Date.now() % 2147483647);

// ---- state ----
const params = new URLSearchParams(location.search);
const shot = Number(params.get('shot') || 0);
let state;
if (shot >= 1 && shot <= 4) {
  state = shotState(shot);
} else {
  state = loadState() || newGameState();
}
if (!state.weatherId) {
  state.weatherId = weatherForDay(state.day, seasonOfDay(state.day).id, rng).id;
}
if (!state.missions || state.missions.length === 0) rollMissions(state, rng);
if (!state.market || Object.keys(state.market).length === 0) {
  rollMarket(state, seasonOfDay(state.day).id, rng);
}
if (shot >= 1 && shot <= 4) {
  rollMissions(state, rng);
  rollMarket(state, seasonOfDay(state.day).id, rng);
}

let hover = null;
let toastTimer = null;

function log(msg) {
  $('log').textContent = msg;
  state.log.unshift(msg);
  state.log = state.log.slice(0, 20);
}

function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

// ---- HUD ----
function renderTools() {
  const list = $('tool-list');
  list.innerHTML = '';
  for (const tool of TOOLS) {
    const b = document.createElement('button');
    b.className = 'tool-btn' + (state.tool === tool.id ? ' selected' : '');
    b.innerHTML = `<span class="t-emoji">${tool.emoji}</span><span>${tool.name}</span><span class="t-key">${tool.key}</span>`;
    b.title = tool.tip;
    b.addEventListener('click', () => {
      state.tool = tool.id;
      $('tool-tip').textContent = tool.tip;
      renderTools();
      saveState(state);
    });
    list.appendChild(b);
  }
  const can = document.createElement('button');
  can.className = 'tool-btn';
  can.innerHTML = `<span class="t-emoji">💧</span><span>Can Lv ${state.canLevel}</span><span class="t-key">${state.canLevel >= 3 ? 'MAX' : [null, '40', '90'][state.canLevel] + '🪙'}</span>`;
  can.disabled = state.canLevel >= 3;
  can.addEventListener('click', () => {
    const r = upgradeCan(state, log);
    if (r.ok) { toast(r.msg); renderAll(); } else { toast(r.msg); playError(); }
    saveState(state);
  });
  list.appendChild(can);
  $('tool-tip').textContent = (TOOLS.find((t) => t.id === state.tool) || TOOLS[0]).tip;
}

function renderSeeds() {
  const list = $('seed-list');
  list.innerHTML = '';
  for (const crop of CROPS) {
    const div = document.createElement('div');
    div.className = 'seed-item' + (state.selectedSeed === crop.id ? ' selected' : '');
    const inSeason = crop.seasons.includes(seasonOfDay(state.day).id);
    div.innerHTML = `<span class="s-emoji">${crop.emoji}</span>
      <span><span class="s-name">${crop.name}</span><br>
      <span class="s-meta">${crop.growDays}d · ${inSeason ? '✅ in season' : '❄️ off-season'} · ${crop.sellPrice}🪙 · have ${state.seeds[crop.id] || 0}</span></span>
      <button class="s-buy" title="Buy 1 seed for ${crop.seedPrice} coins">+${crop.seedPrice}🪙</button>`;
    div.addEventListener('click', (e) => {
      if (e.target.classList.contains('s-buy')) return;
      state.selectedSeed = crop.id;
      state.tool = 'plant';
      renderAll();
      saveState(state);
    });
    div.querySelector('.s-buy').addEventListener('click', (e) => {
      e.stopPropagation();
      if (buySeeds(state, crop.id, 1)) {
        log(`Bought 1 ${crop.name} seed for ${crop.seedPrice} coins.`);
        playPlant();
      } else {
        toast('Not enough coins for that seed!');
        playError();
      }
      renderAll();
      saveState(state);
    });
    list.appendChild(div);
  }
  const sel = cropById(state.selectedSeed);
  $('seed-emoji').textContent = sel.emoji;
  $('seed-name').textContent = sel.name;
  $('seed-info').textContent = `${sel.growDays} days · ${sel.seasons.map((s) => s[0].toUpperCase() + s.slice(1)).join('/')} · sells ${state.market[sel.id] || sel.sellPrice}🪙`;
  $('seed-count').textContent = state.seeds[sel.id] || 0;
}

function renderMarket() {
  const list = $('market-list');
  list.innerHTML = '';
  for (const crop of CROPS) {
    const held = state.harvest[crop.id] || 0;
    const price = state.market[crop.id] || crop.sellPrice;
    const trend = price >= crop.sellPrice ? '📈' : '📉';
    const row = document.createElement('div');
    row.className = 'market-row';
    row.innerHTML = `<span class="m-emoji">${crop.emoji}</span><span>${crop.name}</span>
      <span class="m-held">have ${held}</span>
      <span class="m-trend">${trend}</span>
      <span class="m-price">${price}🪙</span>`;
    list.appendChild(row);
  }
}

function renderMissions() {
  const list = $('mission-list');
  list.innerHTML = '';
  for (const m of state.missions) {
    const div = document.createElement('div');
    div.className = 'mission' + (m.done ? ' done' : '');
    div.innerHTML = `<span class="m-kind">${m.scope}</span>
      <span class="m-prog">${Math.min(m.progress, m.target)}/${m.target}</span>
      <div class="m-title">${m.done ? '✅ ' : ''}${m.text}</div>
      <div class="m-reward">Reward: ${m.reward}🪙 + ${m.xp} XP</div>`;
    list.appendChild(div);
  }
}

function renderCalendar() {
  const cal = $('calendar');
  cal.innerHTML = '';
  const dayInYear = ((state.day - 1) % 28) + 1;
  for (let d = 1; d <= 28; d++) {
    const season = SEASONS[Math.floor((d - 1) / 7)];
    const cell = document.createElement('div');
    cell.className = 'cal-day' + (d === dayInYear ? ' today' : d < dayInYear ? ' past' : '') + ' ' + season.id;
    cell.textContent = d;
    cell.title = `${season.name} day ${((d - 1) % 7) + 1}`;
    cal.appendChild(cell);
  }
  const season = seasonOfDay(state.day);
  $('season-label').textContent = `${season.emoji} ${season.name} · Day ${state.day} of ${Math.ceil(state.day / 28) * 28} · day ${dayInSeason(state.day)} of season`;
  const weather = currentWeather(state);
  $('weather-label').textContent = `${weather.emoji} ${weather.name} — ${weather.text}`;
  $('year-label').textContent = `Year ${Math.floor((state.day - 1) / 28) + 1} · 28-day year · 4 seasons`;
}

function renderTop() {
  $('coins').textContent = state.coins;
  $('level').textContent = state.level;
  $('xp').textContent = state.xp;
  const totalHarvest = Object.values(state.harvest).reduce((a, b) => a + b, 0);
  $('harvest-count').textContent = totalHarvest;
  const pests = state.plots.filter((p) => p.pest).length;
  $('pest-alert').textContent = pests > 0 ? `🐛 ${pests} aphid${pests > 1 ? 's' : ''} — grab the bug net!` : '';
}

function renderAll() {
  renderTop();
  renderTools();
  renderSeeds();
  renderMarket();
  renderMissions();
  renderCalendar();
}

// ---- garden interaction ----
function canvasPos(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - rect.left) * (canvas.width / rect.width),
    y: (e.clientY - rect.top) * (canvas.height / rect.height),
  };
}

canvas.addEventListener('mousemove', (e) => {
  const p = canvasPos(e);
  const hit = plotAt(p.x, p.y);
  hover = hit ? { ...hit, mouseX: p.x, mouseY: p.y } : null;
});

canvas.addEventListener('mouseleave', () => { hover = null; });

canvas.addEventListener('click', (e) => {
  const p = canvasPos(e);
  const hit = plotAt(p.x, p.y);
  if (!hit) return;
  const r = applyTool(state, hit.index, log);
  if (!r.ok) { toast(r.msg); if (r.sound === 'error') playError(); }
  else if (r.msg) toast(r.msg);
  const claimed = claimDoneMissions(state);
  if (claimed.coins > 0) {
    state.coins += claimed.coins;
    addXp(state, claimed.xp);
    log(`🎉 Mission complete: ${claimed.missions.map((m) => m.text).join(' · ')} — +${claimed.coins} coins, +${claimed.xp} XP`);
    playCoin();
  }
  renderAll();
  saveState(state);
});

$('btn-endday').addEventListener('click', () => {
  endDay(state, rng, log);
  renderAll();
  saveState(state);
});

$('btn-sell-all').addEventListener('click', () => {
  const { total, sold } = sellAllHarvest(state);
  if (sold === 0) { toast('Basket is empty — harvest ripe crops first!'); playError(); return; }
  playCoin();
  toast(`Sold ${sold} crops for ${total} coins!`);
  log(`Sold ${sold} crops at the market for ${total} coins.`);
  const claimed = claimDoneMissions(state);
  if (claimed.coins > 0) {
    state.coins += claimed.coins;
    addXp(state, claimed.xp);
    log(`🎉 Mission complete: ${claimed.missions.map((m) => m.text).join(' · ')} — +${claimed.coins} coins, +${claimed.xp} XP`);
  }
  renderAll();
  saveState(state);
});

$('btn-sound').addEventListener('click', () => {
  setSoundEnabled(!isSoundEnabled());
  $('btn-sound').textContent = isSoundEnabled() ? '🔊 Sound: on' : '🔇 Sound: off';
});

document.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    e.preventDefault();
    endDay(state, rng, log);
    renderAll();
    saveState(state);
    return;
  }
  const tool = TOOLS.find((t) => t.key === e.key);
  if (tool) {
    state.tool = tool.id;
    renderTools();
    saveState(state);
  }
  if (e.key === 'b' || e.key === 'B') {
    const crop = cropById(state.selectedSeed);
    if (buySeeds(state, crop.id, 1)) log(`Bought 1 ${crop.name} seed for ${crop.seedPrice} coins.`);
    else { toast('Not enough coins for that seed!'); playError(); }
    renderAll();
    saveState(state);
  }
  if (e.key === 'm' || e.key === 'M') {
    const { total, sold } = sellAllHarvest(state);
    if (sold > 0) { toast(`Sold ${sold} crops for ${total} coins!`); playCoin(); }
    renderAll();
    saveState(state);
  }
});

// ---- game loop: redraw the garden every frame for weather + sway ----
function frame(now) {
  renderGarden(ctx, state, currentWeather(state), hover, now);
  requestAnimationFrame(frame);
}

renderAll();
log(state.log[0] || 'Welcome to Verdant Hollow! Plant your first seeds, water them, and watch them grow.');
requestAnimationFrame(frame);
