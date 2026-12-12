// Every sound is made here with Web Audio. There are no audio files.
let ctx, out, sea, seaGain, on = true;

export function setSound(v) { on = v; if (out) out.gain.setTargetAtTime(v ? 0.8 : 0, ctx.currentTime, 0.05); }

export function wake() { // browsers only allow sound after a key press or a tap
  if (ctx) { if (ctx.state === 'suspended' && !document.hidden) ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  out = ctx.createGain(); out.gain.value = on ? 0.8 : 0; out.connect(ctx.destination);
  const buf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate), d = buf.getChannelData(0);
  let b = 0; for (let i = 0; i < d.length; i++) { b = (b + 0.03 * (Math.random() * 2 - 1)) / 1.03; d[i] = b * 4; }
  const fade = ctx.sampleRate / 4; // cross-fade the ends so the loop has no click
  for (let i = 0; i < fade; i++) { const k = i / fade; d[i] = d[i] * k + d[d.length - fade + i] * (1 - k); }
  sea = ctx.createBufferSource(); sea.buffer = buf; sea.loop = true; sea.loopEnd = 4 - 0.25;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 620;
  seaGain = ctx.createGain(); seaGain.gain.value = 0.05;
  const lfo = ctx.createOscillator(), depth = ctx.createGain(); lfo.frequency.value = 0.13; depth.gain.value = 0.02;
  lfo.connect(depth).connect(seaGain.gain); lfo.start();
  sea.connect(lp).connect(seaGain).connect(out); sea.start();
  sea.noise = buf;
}
document.addEventListener('visibilitychange', () => ctx && (document.hidden ? ctx.suspend() : ctx.resume()));

function tone(f0, f1, len, vol, type = 'sine', at = 0) {
  if (!ctx || !on) return;
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02);
}
function hiss(freq, len, vol, at = 0, q = 0.8) {
  if (!ctx || !on) return;
  const t = ctx.currentTime + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = sea.noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + len * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 2); s.stop(t + len + 0.02);
}
export const play = {
  step: () => hiss(1900 + Math.random() * 500, 0.07, 0.5),
  tide: (level, rising) => { if (seaGain) seaGain.gain.setTargetAtTime(0.04 + level * 0.025, ctx.currentTime, 0.4); if (rising) hiss(700, 0.45, 0.5, 0.08); else hiss(1100, 0.35, 0.22, 0.08); },
  no: () => tone(190, 140, 0.12, 0.12, 'triangle'),
  rock: () => { hiss(260, 0.22, 1.4); tone(90, 60, 0.16, 0.25); },
  drop: () => { tone(120, 45, 0.3, 0.5, 'sine', 0.1); hiss(500, 0.35, 1.2, 0.12); },
  cockle: (n) => { const f = [523, 587, 659, 784, 880][n % 5]; tone(f, f, 0.35, 0.16, 'triangle'); tone(f * 2, f * 2, 0.25, 0.05, 'sine', 0.06); },
  win: () => { [0, 0.13, 0.26, 0.36, 0.45].forEach((t, i) => tone(2100 + i * 60, 2750 + i * 40, 0.09, 0.1, 'sine', t)); [392, 494, 587, 784].forEach((f, i) => tone(f, f, 0.9, 0.08, 'triangle', 0.5 + i * 0.09)); },
};
