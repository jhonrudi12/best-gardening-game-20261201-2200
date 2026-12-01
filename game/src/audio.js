// Verdant Hollow — tiny WebAudio synth: no audio files, every sound is
// generated in the browser. A soft pluck for planting, a splash for water,
// a chime for harvest, a coin arpeggio for sales.

let audioCtx = null;
let enabled = true;

export function setSoundEnabled(v) { enabled = v; }
export function isSoundEnabled() { return enabled; }

function ctx() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

function tone(freq, dur, type, vol, when = 0) {
  if (!enabled) return;
  const ac = ctx();
  if (!ac) return;
  const t = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

export function playPlant() { tone(520, 0.12, 'triangle', 0.15); tone(780, 0.15, 'triangle', 0.1, 0.06); }
export function playWater() {
  tone(300, 0.2, 'sine', 0.12);
  tone(240, 0.25, 'sine', 0.1, 0.08);
  tone(360, 0.18, 'sine', 0.08, 0.16);
}
export function playHarvest() { tone(660, 0.12, 'triangle', 0.15); tone(880, 0.2, 'triangle', 0.15, 0.08); }
export function playCoin() { tone(988, 0.1, 'square', 0.06); tone(1319, 0.18, 'square', 0.06, 0.08); }
export function playError() { tone(180, 0.18, 'sawtooth', 0.08); }
export function playDay() { tone(392, 0.15, 'triangle', 0.12); tone(523, 0.15, 'triangle', 0.12, 0.12); tone(659, 0.25, 'triangle', 0.12, 0.24); }
export function playPest() { tone(220, 0.1, 'square', 0.08); tone(160, 0.15, 'square', 0.08, 0.09); }
