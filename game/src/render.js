// Verdant Hollow — canvas renderer: draws the four beds, every plot's soil
// and crop at its growth stage, water, weeds, aphids, the watering can in
// hand, and the day's weather over the garden.

import { cropById, growthStage, STAGE_NAMES } from './crops.js';
import { seasonOfDay } from './weather.js';
import { BED_COLS, BED_COUNT, BED_ROWS } from './state.js';

export const PLOT = 54;
export const GAP = 10;
const BED_W = BED_COLS * PLOT + (BED_COLS - 1) * 4;
const BED_H = BED_ROWS * PLOT + (BED_ROWS - 1) * 4;
const ORIGIN_X = 129;
const ORIGIN_Y = 40;

export function plotRect(bed, row, col) {
  const bedX = ORIGIN_X + (bed % 2) * (BED_W + 26);
  const bedY = ORIGIN_Y + Math.floor(bed / 2) * (BED_H + 34);
  return {
    x: bedX + col * (PLOT + 4),
    y: bedY + row * (PLOT + 4),
    w: PLOT, h: PLOT,
  };
}

export function plotAt(x, y) {
  for (let bed = 0; bed < BED_COUNT; bed++) {
    for (let row = 0; row < BED_ROWS; row++) {
      for (let col = 0; col < BED_COLS; col++) {
        const r = plotRect(bed, row, col);
        if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
          return { bed, row, col, index: bed * BED_ROWS * BED_COLS + row * BED_COLS + col, rect: r };
        }
      }
    }
  }
  return null;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCrop(ctx, cx, cy, crop, stage, age, wiggle) {
  const s = stage;
  ctx.save();
  ctx.translate(cx, cy + Math.sin(wiggle + cx * 0.05) * 1.2);
  if (s === 0) {
    // seed: three dots in the soil
    ctx.fillStyle = '#5d4037';
    ctx.beginPath(); ctx.arc(-8, 4, 3, 0, Math.PI * 2); ctx.arc(0, 6, 3, 0, Math.PI * 2); ctx.arc(8, 4, 3, 0, Math.PI * 2); ctx.fill();
  } else if (s === 1) {
    ctx.strokeStyle = '#558b2f'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 8); ctx.quadraticCurveTo(0, -6, 0, -12); ctx.stroke();
    ctx.fillStyle = '#7cb342';
    ctx.beginPath(); ctx.ellipse(-7, -10, 7, 4, -0.6, 0, Math.PI * 2); ctx.ellipse(7, -10, 7, 4, 0.6, 0, Math.PI * 2); ctx.fill();
  } else if (s === 2) {
    ctx.strokeStyle = '#33691e'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(0, -14); ctx.stroke();
    ctx.fillStyle = crop.leaf;
    for (const a of [-0.9, -0.3, 0.3, 0.9]) {
      ctx.beginPath(); ctx.ellipse(Math.sin(a) * 12, -8 - Math.abs(a) * 4, 9, 4.5, a, 0, Math.PI * 2); ctx.fill();
    }
  } else if (s === 3) {
    ctx.strokeStyle = '#33691e'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, 12); ctx.lineTo(0, -18); ctx.stroke();
    ctx.fillStyle = crop.leaf;
    for (const a of [-1.1, -0.55, 0, 0.55, 1.1]) {
      ctx.beginPath(); ctx.ellipse(Math.sin(a) * 14, -10 - Math.abs(a) * 5, 11, 5.5, a, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = crop.color;
    ctx.beginPath(); ctx.arc(-6, -2, 4, 0, Math.PI * 2); ctx.arc(7, 2, 4, 0, Math.PI * 2); ctx.fill();
  } else {
    // ripe: full bush + glowing fruit
    ctx.strokeStyle = '#33691e'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, 14); ctx.lineTo(0, -20); ctx.stroke();
    ctx.fillStyle = crop.leaf;
    for (const a of [-1.2, -0.7, -0.2, 0.3, 0.8, 1.2]) {
      ctx.beginPath(); ctx.ellipse(Math.sin(a) * 16, -12 - Math.abs(a) * 5, 12, 6, a, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = crop.color;
    ctx.beginPath(); ctx.arc(-9, -4, 7, 0, Math.PI * 2); ctx.arc(8, 0, 7, 0, Math.PI * 2); ctx.arc(0, -14, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.arc(-11, -6, 2, 0, Math.PI * 2); ctx.arc(6, -2, 2, 0, Math.PI * 2); ctx.fill();
    // ripe glow ring
    ctx.strokeStyle = 'rgba(255,235,59,0.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, -4, 24, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

export function renderGarden(ctx, state, weather, hover, now) {
  const season = seasonOfDay(state.day);
  const W = 740, H = 560;
  // grass
  ctx.fillStyle = season.ground;
  ctx.fillRect(0, 0, W, H);
  // grass tufts
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  for (let i = 0; i < 40; i++) {
    const gx = (i * 173) % W, gy = (i * 97) % H;
    ctx.fillRect(gx, gy, 3, 8);
  }
  // bed labels + wooden frames
  const bedNames = ['🌷 Rose Bed', '🥕 Root Bed', '🍓 Berry Bed', '🎃 Autumn Bed'];
  for (let bed = 0; bed < BED_COUNT; bed++) {
    const bedX = ORIGIN_X + (bed % 2) * (BED_W + 26) - 8;
    const bedY = ORIGIN_Y + Math.floor(bed / 2) * (BED_H + 34) - 26;
    ctx.fillStyle = '#6d4c41';
    roundRect(ctx, bedX, bedY, BED_W + 16, BED_H + 16, 10);
    ctx.fill();
    ctx.fillStyle = '#fff8e1';
    ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(bedNames[bed], bedX + 6, bedY + 15);
  }
  // plots
  state.plots.forEach((plot, i) => {
    const perBed = BED_ROWS * BED_COLS;
    const bed = Math.floor(i / perBed);
    const row = Math.floor((i % perBed) / BED_COLS);
    const col = i % BED_COLS;
    const r = plotRect(bed, row, col);
    const wet = plot.water >= 2;
    ctx.fillStyle = plot.dead ? '#5d4037' : wet ? '#4e342e' : '#795548';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    // soil furrows
    ctx.strokeStyle = 'rgba(0,0,0,0.15)'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(r.x + 6, r.y + 16); ctx.lineTo(r.x + r.w - 6, r.y + 16);
    ctx.moveTo(r.x + 6, r.y + 32); ctx.lineTo(r.x + r.w - 6, r.y + 32);
    ctx.moveTo(r.x + 6, r.y + 48); ctx.lineTo(r.x + r.w - 6, r.y + 48);
    ctx.stroke();
    if (plot.crop) {
      const crop = cropById(plot.crop);
      const stage = growthStage(crop, plot.age);
      drawCrop(ctx, r.x + r.w / 2, r.y + r.h / 2 + 8, crop, stage, plot.age, now / 600);
      if (stage === 4) {
        ctx.fillStyle = 'rgba(62,39,35,0.85)';
        roundRect(ctx, r.x + r.w / 2 - 20, r.y + 3, 40, 14, 7);
        ctx.fill();
        ctx.fillStyle = '#ffeb3b';
        ctx.font = 'bold 11px "Trebuchet MS", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('RIPE!', r.x + r.w / 2, r.y + 14);
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.font = '10px "Trebuchet MS", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(STAGE_NAMES[stage], r.x + r.w / 2, r.y + 12);
      }
    }
    if (plot.fertilizer) {
      ctx.fillStyle = '#ffeb3b';
      ctx.font = '13px sans-serif'; ctx.textAlign = 'left';
      ctx.fillText('✨', r.x + 3, r.y + 15);
    }
    if (plot.weed) {
      ctx.fillStyle = '#33691e';
      ctx.font = '15px sans-serif'; ctx.textAlign = 'right';
      ctx.fillText('🌿', r.x + r.w - 2, r.y + 16);
    }
    if (plot.pest) {
      ctx.fillStyle = '#d32f2f';
      ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'right';
      ctx.fillText('🐛', r.x + r.w - 2, r.y + r.h - 4);
    }
    if (plot.dead) {
      ctx.fillStyle = '#bcaaa4';
      ctx.font = 'bold 12px "Trebuchet MS", sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('wilted', r.x + r.w / 2, r.y + r.h / 2);
    }
    // water level dots
    ctx.fillStyle = '#4fc3f7';
    for (let d = 0; d < plot.water; d++) {
      ctx.beginPath(); ctx.arc(r.x + 10 + d * 9, r.y + r.h - 8, 3, 0, Math.PI * 2); ctx.fill();
    }
  });
  // hover highlight + tool cursor
  if (hover) {
    const r = hover.rect;
    ctx.strokeStyle = '#ffeb3b'; ctx.lineWidth = 3;
    roundRect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 9);
    ctx.stroke();
    const toolEmoji = { plant: '🌱', water: '💧', fertilize: '✨', hoe: '🪓', net: '🕸️', harvest: '🧺' }[state.tool];
    ctx.font = '26px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(toolEmoji, hover.mouseX + 10, hover.mouseY - 8);
    // watering can in hand: draw a can when the water tool is active
    if (state.tool === 'water') {
      drawWateringCan(ctx, hover.mouseX + 26, hover.mouseY - 6);
    }
  }
  // weather overlay
  if (weather.id === 'rainy' || weather.id === 'storm') {
    ctx.strokeStyle = 'rgba(179,229,252,0.7)'; ctx.lineWidth = 2;
    for (let i = 0; i < 24; i++) {
      const rx = (i * 137 + (now / 12) % 140) % W;
      const ry = (i * 89 + (now / 6) % 120) % H;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 5, ry + 14); ctx.stroke();
    }
  }
  if (weather.id === 'snow') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 30; i++) {
      const sx = (i * 211 + (now / 30) % 200) % W;
      const sy = (i * 131 + (now / 18) % 160) % H;
      ctx.beginPath(); ctx.arc(sx, sy, 3, 0, Math.PI * 2); ctx.fill();
    }
  }
  // season tint
  ctx.fillStyle = season.id === 'winter' ? 'rgba(179,229,252,0.10)' : 'rgba(255,213,79,0.04)';
  ctx.fillRect(0, 0, W, H);
}

export function drawWateringCan(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#78909c';
  ctx.fillRect(0, 0, 34, 22);
  ctx.fillStyle = '#546e7a';
  ctx.fillRect(0, 0, 34, 5);
  ctx.strokeStyle = '#546e7a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(34, 6); ctx.lineTo(52, -6); ctx.stroke();
  ctx.fillStyle = '#4fc3f7';
  ctx.beginPath(); ctx.arc(54, -8, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4fc3f7';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.arc(58 + i * 3, 2 + i * 6, 2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
