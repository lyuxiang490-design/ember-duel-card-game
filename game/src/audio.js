// Ember Duel — tiny synthesized sounds, no audio files needed.
let ctx = null;
let enabled = true;

export function setSound(on) { enabled = on; }
export function soundOn() { return enabled; }

function tone(freq, dur, type = "sine", gain = 0.12, slideTo = null, delay = 0) {
  if (!enabled) return;
  try {
    ctx = ctx ?? new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume();
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  } catch { /* sound is decoration; never break the duel */ }
}

export const sfx = {
  play() { tone(392, 0.14, "triangle", 0.10); tone(587, 0.18, "triangle", 0.08, null, 0.06); },
  kindle() { tone(523, 0.16, "triangle", 0.11); tone(784, 0.2, "triangle", 0.11, null, 0.07); tone(1046, 0.26, "sine", 0.10, null, 0.14); },
  summon() { tone(196, 0.22, "sawtooth", 0.05, 294); },
  attack() { tone(880, 0.16, "sawtooth", 0.06, 220); },
  hit() { tone(140, 0.2, "square", 0.09, 70); },
  death() { tone(330, 0.34, "triangle", 0.10, 82); },
  heal() { tone(659, 0.2, "sine", 0.09); tone(988, 0.28, "sine", 0.08, null, 0.09); },
  freeze() { tone(1568, 0.3, "sine", 0.07, 1046); },
  turn() { tone(440, 0.12, "triangle", 0.08); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.34, "triangle", 0.11, null, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.38, "triangle", 0.10, null, i * 0.15)); },
};
