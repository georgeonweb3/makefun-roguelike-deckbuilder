// audio.js — synthesized WebAudio feedback for EMBERFALL.
// No audio files: every sound is a tiny oscillator envelope, so the game
// stays fully offline. Sounds fire on card plays, hits, blocks, kindle
// chains, coins, drafts, wins and losses — feedback on every action.

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function ensureCtx() {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, dur, type = "sine", gain = 0.12, slideTo = null, delay = 0) {
  const ac = ensureCtx();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  play() { tone(520, 0.08, "triangle", 0.1, 760); },
  hit() { tone(180, 0.12, "square", 0.1, 70); },
  block() { tone(320, 0.1, "sine", 0.12, 240); },
  kindle(chain) { tone(440 + chain * 90, 0.14, "triangle", 0.12, 660 + chain * 90); },
  hurt() { tone(140, 0.18, "sawtooth", 0.1, 60); },
  coin() { tone(980, 0.07, "sine", 0.1); tone(1320, 0.1, "sine", 0.09, null, 0.06); },
  draft() { tone(660, 0.1, "triangle", 0.1); tone(880, 0.12, "triangle", 0.1, null, 0.07); },
  heal() { tone(392, 0.16, "sine", 0.1, 587); },
  down() { tone(300, 0.25, "square", 0.09, 50); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, "triangle", 0.11, null, i * 0.11)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.26, "sine", 0.1, null, i * 0.13)); },
  click() { tone(700, 0.05, "sine", 0.07); },
};
