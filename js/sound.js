// Vorlesen (Sprachausgabe des Browsers) und kleine Klänge. Nichts verlässt das Gerät.
const Sound = (() => {
  let on = true, ctx, voice;
  const synth = window.speechSynthesis;
  const pick = () => {
    const v = (synth && synth.getVoices() || []).filter(x => /^de/i.test(x.lang));
    voice = v.find(x => /google|natural|premium|enhanced|anna|petra/i.test(x.name)) || v[0];
  };
  if (synth) { pick(); synth.addEventListener?.('voiceschanged', pick); }
  function say(text) {
    if (!on || !synth) return;
    try {
      synth.cancel();
      // Bindestriche helfen beim Lesen, stören aber beim Vorlesen
      const u = new SpeechSynthesisUtterance(text.replace(/([a-zäöüß])-([A-ZÄÖÜ])/g, (m, a, b) => a + b.toLowerCase()).replace(/Ur-/g, 'Ur '));
      u.lang = 'de-DE'; u.rate = .88; u.pitch = 1.1; if (voice) u.voice = voice;
      synth.speak(u);
    } catch { /* ohne Stimme geht das Spiel weiter */ }
  }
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
    say, stop: () => { try { synth?.cancel(); } catch { } },
    tap: () => tone(520, 0, .1, .08, 'triangle', 700),
    pop: () => tone(380 + Math.random() * 240, 0, .12, .06, 'sine', 900),
    yes: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .11, .28, .08, 'triangle')),
    hm: () => [392, 330].forEach((f, i) => tone(f, i * .18, .24, .07, 'triangle')),
    get on() { return on; }, set on(v) { on = v; if (!v) this.stop(); },
  };
})();
