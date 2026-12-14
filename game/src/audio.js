// Synthesised sound: no audio files, just a few WebAudio voices shaped per
// event — a soft step, a bow twang, a shield clang, a mending chime, and a
// little two-note horn for victory. M toggles mute.

let ctx = null;
let muted = false;

export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }

function ensure() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted || !ensure()) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

function noise(dur, gain = 0.08, delay = 0) {
  if (muted || !ensure()) return;
  const t = ctx.currentTime + delay;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const amp = ctx.createGain(); amp.gain.value = gain;
  src.connect(amp).connect(ctx.destination);
  src.start(t);
}

export const sfx = {
  select() { tone(660, 0.07, 'triangle', 0.05); },
  step() { noise(0.05, 0.03); },
  bow() { tone(900, 0.16, 'sawtooth', 0.04, 240); },
  hit() { noise(0.12, 0.12); tone(140, 0.14, 'square', 0.06, 70); },
  miss() { noise(0.14, 0.05); tone(500, 0.14, 'sine', 0.04, 900); },
  heal() { tone(523, 0.18, 'sine', 0.07); tone(784, 0.24, 'sine', 0.07, null, 0.1); },
  mark() { tone(1175, 0.1, 'triangle', 0.06); tone(1175, 0.1, 'triangle', 0.06, null, 0.13); },
  shove() { noise(0.18, 0.1); tone(90, 0.2, 'square', 0.07, 55); },
  death() { tone(220, 0.4, 'triangle', 0.09, 55); },
  victory() { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.32, 'triangle', 0.09, null, i * 0.14)); },
  defeat() { [330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.09, null, i * 0.18)); },
};
