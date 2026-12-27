// Kleine Klänge, direkt im Browser erzeugt.
const Sound = (() => {
  let on = true, ctx;
  function tone(f, at = 0, len = .16, vol = .09, type = 'sine', to = f) {
    if (!on) return;
    try {
      ctx ??= new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
      const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + len);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len + .02);
    } catch { /* kein Ton möglich */ }
  }
  return {
    tap: () => tone(520, 0, .1, .08, 'triangle', 700),
    pop: () => tone(380 + Math.random() * 240, 0, .12, .06, 'sine', 900),
    yes: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .11, .28, .08, 'triangle')),
    hm: () => [392, 330].forEach((f, i) => tone(f, i * .18, .24, .07, 'triangle')),
    baby: n => tone(330 * 2 ** (n / 12), 0, .2, .1, 'triangle', 495 * 2 ** (n / 12)),
    whoosh: () => { tone(240, 0, .35, .1, 'triangle', 1100); tone(480, .05, .3, .05, 'sine', 1600); },
    puff: () => tone(260, 0, .3, .07, 'sawtooth', 90),
    event: () => [440, 330, 440].forEach((f, i) => tone(f, i * .12, .16, .09, 'square')),
    boing: () => tone(160, 0, .3, .12, 'square', 520),
    get on() { return on; }, set on(v) { on = v; },
  };
})();
