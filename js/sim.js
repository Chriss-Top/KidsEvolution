// Die Zuschau-Runde: Wer die passende Eigenschaft hat, bekommt mehr Kinder, und die Kinder erben sie.
// Dauer 9 Sekunden, darin drei Generationen.
const SIM_MS = 9000;
const spriteCache = {};
function sprite(kind, k) {
  return spriteCache[kind + k] ??= new Promise(ok => {
    const im = new Image(); im.onload = im.onerror = () => ok(im);
    im.src = 'data:image/svg+xml,' + encodeURIComponent(svg((kind === 'art' ? ART : ICON)[k](), 'width="320" height="320"'));
  });
}
// onCount(mit, ohne) nach jeder Änderung; das Ergebnis löst sich nach Ablauf auf
async function runSim(cv, from, opt, onCount, alive) {
  const node = TREE[from], good = !!opt.to, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [old, icon, neu] = await Promise.all([sprite('art', from), sprite('icon', opt.i), good ? sprite('art', opt.to) : null]);
  const g = cv.getContext('2d'); let W, H, S, T, B;
  const fit = () => {
    const d = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
    // Freie Fläche zwischen Überschrift und Zähler
    const box = cv.parentElement;
    T = Math.max(0, box.querySelector('h2').getBoundingClientRect().bottom); B = box.querySelector('.tally').getBoundingClientRect().top;
    S = Math.max(46, Math.min(132, Math.sqrt(W * (B - T)) * .155));
  };
  fit(); addEventListener('resize', fit);
  const mode = node.mode, R = Math.random;
  const bottom = () => B - S * .55, top = () => Math.min(bottom() - S * .5, Math.max(T + S * .65, mode === 'walk' || mode === 'grow' ? H * .48 : 0));
  const spot = () => {
    let best, far = -1;
    for (let i = 0; i < 24; i++) {
      const x = S * .6 + R() * (W - S * 1.2), y = top() + R() * (bottom() - top());
      const d = Math.min(1e9, ...herd.map(a => Math.hypot(a.x - x, a.y - y)));
      if (d > far) { far = d; best = { x, y }; }
    }
    return best;
  };
  const herd = [], bits = [], food = [];
  const add = (type, at, now) => {
    const q = at && mode !== 'grow' ? { x: at.x + (R() - .5) * S, y: at.y + (R() - .5) * S * .6 } : spot();
    herd.push({ type, ...q, vx: (R() - .5) * 60, vy: (R() - .5) * 30, born: now, w: R() * 9, dir: R() < .5 ? -1 : 1, gone: 0 });
  };
  for (let i = 0; i < 10; i++) add(i < 2 ? 'trait' : 'old', null, -999);
  const live = f => herd.filter(a => !a.gone && f(a)), has = a => a.type !== 'old';
  const count = () => onCount(live(has).length, live(a => !has(a)).length);
  count();
  const leave = (list, n, now) => list.sort(() => R() - .5).slice(0, n).forEach(a => { a.gone = now; });
  const GEN = good ? [[2, 3], [4, 3], [5, 2]] : [[0, 0], [0, 0], [0, 0]];
  const step = (i, now) => {
    if (good) {
      live(has).slice(0, GEN[i][0]).forEach(a => { add(i ? 'neu' : 'trait', a, now); hearts(a); });
      leave(live(a => !has(a)), GEN[i][1], now);
      if (i === 2) live(a => a.type === 'trait').slice(0, 3).forEach(a => { a.gone = now; add('neu', a, now); });
    } else {
      live(a => !has(a)).slice(0, 1 + i % 2).forEach(a => { add('old', a, now); hearts(a); });
      if (i > 0) leave(live(has), i === 1 ? 1 : 0, now);
    }
    Sound.pop(); count();
  };
  const hearts = a => { for (let i = 0; i < 3; i++) bits.push({ x: a.x + (R() - .5) * S * .6, y: a.y - S * .3, t: 0, d: i * .15 }); };
  const heart = (x, y, s, al) => {
    g.globalAlpha = al; g.fillStyle = '#ff4d67'; g.beginPath(); g.moveTo(x, y + s * .5);
    g.bezierCurveTo(x - s * 1.1, y - s * .2, x - s * .5, y - s * .9, x, y - s * .3);
    g.bezierCurveTo(x + s * .5, y - s * .9, x + s * 1.1, y - s * .2, x, y + s * .5); g.fill(); g.globalAlpha = 1;
  };
  const fx = node.fx, flake = Array.from({ length: 40 }, () => ({ x: R(), y: R(), s: .5 + R() }));
  const under = t => {
    if (fx === 'sun') { g.fillStyle = 'rgba(255,236,130,.22)'; for (let i = 0; i < 5; i++) { const x = W * (i / 4) + Math.sin(t + i) * 30; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + W * .09, 0); g.lineTo(x - W * .1, H); g.lineTo(x - W * .28, H); g.fill(); } }
    if (fx === 'dry') { g.fillStyle = `rgba(255,150,40,${.08 + .2 * Math.min(1, t / 6)})`; g.fillRect(0, 0, W, H); }
    if (fx === 'night') { g.fillStyle = `rgba(20,28,80,${.5 * Math.min(1, t / 2)})`; g.fillRect(0, 0, W, H); }
    if (fx === 'comet') {
      g.fillStyle = `rgba(60,66,100,${.5 * Math.min(1, Math.max(0, t - 1.4) / 1.5)})`; g.fillRect(0, 0, W, H);
      if (t < 1.6) { const x = W * (.05 + t * .55), y = H * (.02 + t * .24); g.strokeStyle = '#ffb52e'; g.lineCap = 'round'; g.lineWidth = 26; g.beginPath(); g.moveTo(x - 130, y - 60); g.lineTo(x, y); g.stroke(); g.fillStyle = '#7a5a4a'; g.beginPath(); g.arc(x, y, 24, 0, 7); g.fill(); }
    }
  };
  const over = (t, dt) => {
    if (fx === 'hunter') {
      const u = (t % 4.5) / 4.5, x = -S * 2.4 + u * (W + S * 5), y = (T + B) / 2 + (B - T) * .22 * Math.sin(t), s = S * 1.15;
      g.fillStyle = 'rgba(24,30,66,.88)'; g.beginPath(); g.ellipse(x, y, s * 1.2, s * .72, 0, 0, 7); g.fill();
      g.beginPath(); g.moveTo(x - s, y); g.lineTo(x - s * 1.9, y - s * .6); g.lineTo(x - s * 1.9, y + s * .6); g.fill();
      const m = .25 + .2 * Math.sin(t * 7); g.fillStyle = '#ff6b7d'; g.beginPath(); g.moveTo(x + s * .35, y + s * .1); g.arc(x + s * .35, y + s * .1, s * .8, -m, m + .2); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(x + s * .45, y - s * .3, s * .17, 0, 7); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(x + s * .5, y - s * .3, s * .1, 0, 7); g.fill();
    }
    if (fx === 'comet' && t > 1.6 || fx === 'wind') for (const f of flake) {
      f.y += dt * .09 * f.s; f.x += dt * (fx === 'wind' ? .22 : .03) * f.s; f.x %= 1; f.y %= 1;
      g.fillStyle = fx === 'wind' ? '#a8682f' : 'rgba(235,240,255,.85)'; g.beginPath(); g.ellipse(f.x * W, f.y * H, 4 * f.s + 2, fx === 'wind' ? 3 : 4 * f.s + 2, f.x * 9, 0, 7); g.fill();
    }
  };
  const feeds = fx === 'food' || fx === 'flowers' || fx === 'night';
  const drawFood = f => {
    if (fx === 'flowers') { g.fillStyle = '#ff86ab'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(f.x + 9 * Math.cos(i * 1.257), f.y + 9 * Math.sin(i * 1.257), 7, 0, 7); g.fill(); } }
    g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(f.x, f.y, 7, 0, 7); g.fill(); g.fillStyle = '#fff6cf'; g.beginPath(); g.arc(f.x - 2, f.y - 2, 2.4, 0, 7); g.fill();
  };
  return new Promise(done => {
    let start, last, gen = 0;
    const frame = ts => {
      if (!alive()) { removeEventListener('resize', fit); return; }
      start ??= ts; const now = ts - start, t = now / 1000, dt = Math.min(.05, (ts - (last ?? ts)) / 1000); last = ts;
      while (gen < 3 && now > [2300, 4500, 6600][gen]) step(gen++, now);
      if (feeds && food.length < 9 && R() < dt * 5) food.push({ x: S * .4 + R() * (W - S * .8), y: top() + R() * (bottom() - top()) });
      g.clearRect(0, 0, W, H); under(t);
      food.forEach(drawFood);
      const sp = calm ? .35 : 1;
      for (const a of herd) {
        if (mode !== 'grow') {
          // Wer die passende Eigenschaft hat, findet gezielt Futter
          if (good && has(a) && food.length) { const f = food.reduce((m, q) => Math.hypot(q.x - a.x, q.y - a.y) < Math.hypot(m.x - a.x, m.y - a.y) ? q : m), d = Math.hypot(f.x - a.x, f.y - a.y) || 1; a.vx += (f.x - a.x) / d * 170 * dt; a.vy += (f.y - a.y) / d * 130 * dt; }
          else { a.vx += (R() - .5) * 220 * dt; a.vy += (R() - .5) * 140 * dt; }
          for (const b of herd) if (b !== a && !b.gone) { const dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy) || 1; if (d < S * .95) { a.vx += dx / d * 150 * dt; a.vy += dy / d * 150 * dt; } }
          const v = Math.hypot(a.vx, a.vy), mx = good && has(a) ? 95 : 48; if (v > mx) { a.vx *= mx / v; a.vy *= mx / v; }
          a.x += a.vx * dt * sp; a.y += a.vy * dt * sp;
          if (a.x < S * .5) a.vx = Math.abs(a.vx) + 6; if (a.x > W - S * .5) a.vx = -Math.abs(a.vx) - 6;
          if (a.y < top()) a.vy = Math.abs(a.vy) + 6; if (a.y > bottom()) a.vy = -Math.abs(a.vy) - 6;
          if (Math.abs(a.vx) > 14) a.dir = a.vx > 0 ? 1 : -1;
          const i = food.findIndex(f => Math.hypot(f.x - a.x, f.y - a.y) < S * .4); if (i >= 0 && !a.gone) food.splice(i, 1);
        }
        a.x = Math.max(S * .5, Math.min(W - S * .5, a.x)); a.y = Math.max(top(), Math.min(bottom(), a.y));
      }
      for (const a of [...herd].sort((x, y) => x.y - y.y)) {
        const grow = Math.min(1, .35 + (now - a.born) / 1400), fade = a.gone ? Math.max(0, 1 - (now - a.gone) / 900) : 1;
        if (!fade) continue;
        const im = a.type === 'neu' ? neu : old, z = S * grow * (.7 + .3 * fade);
        g.save(); g.globalAlpha = fade * Math.min(1, (now - a.born) / 250); g.translate(a.x, a.y + (calm ? 0 : Math.sin(t * 4 + a.w) * (mode === 'grow' ? 0 : 4)));
        if (mode !== 'grow' && a.dir < 0) g.scale(-1, 1);
        g.rotate(calm ? 0 : Math.sin(t * 3 + a.w) * .06); g.drawImage(im, -z / 2, -z / 2, z, z); g.restore();
        if (a.type === 'trait' && fade === 1) {
          const r = S * .2 * grow, x = a.x + z * .36, y = a.y - z * .36;
          g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r + 3, 0, 7); g.fill(); g.lineWidth = 3; g.strokeStyle = '#ffb300'; g.stroke(); g.drawImage(icon, x - r * .8, y - r * .8, r * 1.6, r * 1.6);
        }
      }
      over(t, dt);
      for (const b of bits) { b.t += dt; const u = b.t - b.d; if (u > 0 && u < 1.1) heart(b.x, b.y - u * 46, 11, 1 - u / 1.1); }
      if (now < SIM_MS) requestAnimationFrame(frame); else { removeEventListener('resize', fit); done(); }
    };
    requestAnimationFrame(frame);
  });
}
