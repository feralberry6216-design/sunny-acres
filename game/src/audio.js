// Sunny Acres — synthesised sounds: no audio files, just the WebAudio API.
// A soft pluck for planting, a splash of noise for watering, a chime for
// harvest, and a gentle two-note bell for the new day.

let ctx = null;

function audio() {
  if (ctx === null) {
    const AC = window.AudioContext ?? window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gain, when = 0) {
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  const t = ac.currentTime + when;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

function noise(dur, gain, filterFreq) {
  const ac = audio();
  if (!ac) return;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const g = ac.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(ac.destination);
  src.start();
}

export const sounds = {
  till(muted) { if (!muted) noise(0.12, 0.25, 900); },
  plant(muted) { if (!muted) { tone(520, 0.12, 'triangle', 0.2); tone(780, 0.16, 'triangle', 0.15, 0.07); } },
  water(muted) { if (!muted) noise(0.35, 0.18, 2400); },
  harvest(muted) {
    if (muted) return;
    tone(660, 0.14, 'sine', 0.22);
    tone(880, 0.14, 'sine', 0.22, 0.08);
    tone(1320, 0.22, 'sine', 0.18, 0.16);
  },
  coin(muted) { if (!muted) { tone(988, 0.1, 'square', 0.08); tone(1319, 0.18, 'square', 0.08, 0.06); } },
  day(muted) { if (!muted) { tone(392, 0.3, 'sine', 0.16); tone(523, 0.4, 'sine', 0.16, 0.14); } },
  error(muted) { if (!muted) tone(180, 0.15, 'sawtooth', 0.08); },
};
