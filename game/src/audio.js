// Tiny WebAudio synth: no audio assets, everything is oscillators.
let ctx = null;
export function ensureAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}
function tone(freq, dur, type = "sine", gain = 0.08, slide = 0) {
  const ac = ensureAudio();
  if (!ac) return;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.value = freq;
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), ac.currentTime + dur);
  g.gain.setValueAtTime(gain, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  o.connect(g).connect(ac.destination);
  o.start(); o.stop(ac.currentTime + dur);
}
export const sfx = {
  select: () => tone(660, 0.07, "triangle", 0.05),
  move: () => tone(300, 0.12, "sine", 0.05, 120),
  hit: () => { tone(180, 0.16, "sawtooth", 0.09, -90); tone(90, 0.2, "square", 0.05, -30); },
  miss: () => tone(520, 0.14, "sine", 0.05, -260),
  heal: () => { tone(523, 0.16, "sine", 0.06); setTimeout(() => tone(784, 0.22, "sine", 0.06), 90); },
  nova: () => tone(140, 0.4, "sawtooth", 0.11, 420),
  death: () => tone(240, 0.45, "triangle", 0.09, -180),
  turn: () => tone(440, 0.12, "triangle", 0.06),
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.3, "triangle", 0.07), i * 130)),
  lose: () => [392, 330, 262].forEach((f, i) => setTimeout(() => tone(f, 0.35, "triangle", 0.07), i * 170)),
};
