// Tiny WebAudio synth: no audio files, every sound is a few oscillators.
// A soft gamelan-ish pentatonic pluck for cards, thuds for hits, chimes
// for rewards. Muted until the first user gesture, toggleable in the HUD.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, when = 0, slide = 0) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

const PENTA = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

export const sfx = {
  card() { tone(PENTA[Math.floor(Math.random() * 4)], 0.18, 'triangle', 0.10); },
  hit() { tone(140, 0.16, 'square', 0.10, 0, -70); tone(90, 0.2, 'sine', 0.14); },
  block() { tone(330, 0.12, 'triangle', 0.10); tone(440, 0.14, 'triangle', 0.08, 0.05); },
  hurt() { tone(220, 0.25, 'sawtooth', 0.08, 0, -110); },
  heal() { tone(659.25, 0.3, 'sine', 0.09); tone(987.77, 0.4, 'sine', 0.08, 0.1); },
  coin() { tone(1318.5, 0.12, 'square', 0.05); tone(1760, 0.2, 'square', 0.05, 0.07); },
  reward() { PENTA.forEach((f, i) => tone(f, 0.35, 'triangle', 0.09, i * 0.09)); },
  death() { tone(392, 0.5, 'triangle', 0.12, 0, -200); },
  turn() { tone(440, 0.12, 'sine', 0.06); },
  select() { tone(783.99, 0.08, 'sine', 0.05); },
  boss() { tone(98, 0.9, 'sawtooth', 0.12); tone(146.83, 0.9, 'sawtooth', 0.09, 0.15); },
};
