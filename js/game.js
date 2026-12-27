// Die Spielrunde für ein oder zwei Spieler. Jeder führt eine Familie, frisst Futter und meidet den Fressfeind.
// Die gewählte Eigenschaft ist am Körper zu sehen und hat eine eigene Aktion auf der Kraft-Taste.
const GOAL = 10, PCOL = ['#ff9f1c', '#c04dff'];
// Tasten nach ihrer Lage, damit sie auf jeder Tastatur gleich liegen
const KEYS_A = { KeyA: 'l', KeyD: 'r', KeyW: 'u', KeyS: 'd', Space: 'go' }, KEYS_B = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd', Enter: 'go', NumpadEnter: 'go' };
const keyFor = (code, two) => KEYS_A[code] ? [0, KEYS_A[code]] : KEYS_B[code] ? [two ? 1 : 0, KEYS_B[code]] : null;

const picCache = {};
const pic = (key, draw) => picCache[key] ??= new Promise(ok => {
  const im = new Image(); im.onload = im.onerror = () => ok(im);
  im.src = 'data:image/svg+xml,' + encodeURIComponent(draw());
});
const px = 'width="320" height="320"', pxw = 'width="420" height="420"';

// opts: eine Auswahl je Spieler. ui.count(größen, andere), ui.time(0…1), ui.charge(i, 0…1), ui.power[i] = Knopf
// Ergebnis: Größe jeder Familie am Ende
async function runGame(cv, from, opts, ui, alive, easy) {
  const node = TREE[from], fx = node.fx, mode = node.mode, plant = mode === 'grow', two = opts.length > 1, [eatRef, foeRef] = CHAIN[from];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const load = async o => {
    const g = gearOf(from, o.i), [main, back, tool] = await Promise.all([
      pic('m' + from + o.i, () => wide(sized(g, ART[from]() + (g.f || '')), pxw)), g.b && pic('b' + from + o.i, () => wide(sized(g, g.b), pxw)), pic('i' + o.i, () => svg(ICON[o.i](), px))]);
    return { main, back, tool };
  };
  const [gear, plain, prey, foePic] = await Promise.all([Promise.all(opts.map(load)), pic('a' + from, () => svg(ART[from](), px)), pic('e' + from, () => svg(beast(eatRef), px)), pic('f' + from, () => svg(beast(foeRef), px + ' overflow="visible"'))]);
  if (!alive()) return [];
  const g = cv.getContext('2d'), R = Math.random, anyGood = opts.some(o => o.to), LEN = anyGood ? (two ? 32 : 26) : 15, dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  let W, H, S, T, B, V, T0;
  const fit = () => {
    const d = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
    T = cv.parentElement.querySelector('.tally').getBoundingClientRect().bottom + 8; B = H - 8;
    if (mode === 'walk' || plant) T = Math.max(T, H * .36);
    T0 = T; V = Math.sqrt(W * (B - T)); S = Math.max(46, Math.min(112, V * (two ? .118 : .135)));
  };
  fit();
  const clampX = x => Math.max(S * .45, Math.min(W - S * .45, x)), clampY = (y, top = T) => Math.max(top + S * .4, Math.min(B - S * .45, y));
  const corner = q => q.y > H - 165 && (q.x > W - 150 || two && q.x < 150); // dort liegen die Kraft-Knöpfe
  const spot = (list, x0 = .08, x1 = .92) => {
    let best, far = -1e12;
    for (let i = 0; i < 20; i++) { const q = { x: clampX(W * (x0 + R() * (x1 - x0))), y: clampY(T + R() * (B - T)) }, d = Math.min(1e9, ...list.map(a => dist(a, q))) - (corner(q) ? 1e10 : 0); if (d > far) { far = d; best = q; } }
    return best;
  };
  const riv = [], gone = [], food = [], bits = [], rocks = [], bugs = [], shots = [], webs = [];
  let t = 0, shake = 0, spawn = 0, rockT = 2, bugT = 2.6, rivT = 0, ended = 0, foe = null;
  const being = (q, x) => ({ x: q.x, y: q.y, vx: 0, vy: 0, born: t, w: R() * 9, dir: 1, ...x });
  const P = opts.map((o, i) => {
    const x = W * (two ? (i ? .68 : .32) : .5), y = (T + B) / 2;
    return { i, o, good: !!o.to, act: o.to ? ACT[o.i] : o.i === 'dunkel' ? 'sleep' : 'flop', fam: [], cur: { x, y }, target: { x, y }, keys: {}, eaten: 0, boost: 0, charge: 1, safe: 0, moved: false, used: false, land: o.i === 'lunge', ...gear[i] };
  });
  const everyone = () => [...P.flatMap(p => p.fam), ...riv];
  P.forEach(p => { for (let i = 0; i < 2; i++) p.fam.push(being(plant ? spot(everyone(), two ? .1 + p.i * .45 : .25, two ? .45 + p.i * .45 : .75) : { x: p.cur.x + (i - .5) * S, y: p.cur.y })); });
  for (let i = 0; i < (two ? 3 : 5); i++) riv.push(being(spot(everyone())));
  const count = () => ui.count(P.map(p => p.fam.length), riv.length); count();
  const lead = p => plant ? p.cur : p.fam[0];
  const burst = (x, y, f, n = 6) => { for (let i = 0; i < n; i++) bits.push({ x, y, vx: (R() - .5) * 220, vy: -60 - R() * 160, t: 0, f }); };
  function baby(p, at) {
    // Die Kinder erben die Eigenschaft
    const q = plant ? spot(everyone()) : { x: at.x + (R() - .5) * S, y: at.y + (R() - .5) * S * .5 };
    p.fam.push(being(q)); burst(q.x, q.y, 'h', 4); Sound.baby(p.fam.length); count();
    if (p.fam.length >= GOAL && !ended) { ended = t; Sound.yes(); p.fam.forEach(a => burst(a.x, a.y, 'h', 3)); }
  }
  function eat(p, f) {
    if (f.dead || ended) return;
    f.dead = true; burst(f.x, f.y, 's', f.gold ? 10 : 4); Sound.pop();
    p.eaten += f.gold ? 3 : 1; const cost = p.good ? 2 : 3;
    while (p.eaten >= cost && !ended) { p.eaten -= cost; baby(p, lead(p)); }
  }
  const lose = (p, a) => { p.fam.splice(p.fam.indexOf(a), 1); a.gone = t; a.p = p; gone.push(a); count(); };
  function hurt(p, a) {
    if (p.safe > t || ended) return;
    p.safe = t + 1.6; shake = calm ? 0 : .3; Sound.hm(); burst(a.x, a.y, 's', 8); if (p.fam.length > 1) lose(p, a);
  }
  const stun = (f, s) => { if (f.stun < s) { f.stun = s; Sound.boing(); burst(f.x, f.y, 's', 12); } };
  const threats = () => foe ? [foe] : bugs.filter(b => !b.off);
  const scare = (f, s) => { if (plant) { f.off = true; Sound.boing(); burst(f.x, f.y, 's', 8); } else stun(f, s); };
  const newFood = (q, x) => { const f = { x: q.x, y: q.y, end: q.y, gold: false, born: t, w: R() * 9, life: 8, ...x }; food.push(f); return f; };

  // ---- Aktion der Eigenschaft
  function fire(p) {
    if (p.charge < 1 || ended) return;
    p.moved = p.used = true; p.charge = 0; const L = lead(p), act = p.act;
    p.boost = { dash: 2, grab: 1.6, make: 1, guard: 3.2, air: 2.6, snap: .7, stone: .6, web: .6, big: 3, sleep: 1.6, flop: 1 }[act]; p.len = p.boost;
    if (act === 'flop' || act === 'sleep') { Sound.puff(); p.fam.forEach(a => burst(a.x, a.y, 's', 2)); return; }
    Sound.whoosh();
    // Greifen und Schnappen erreicht nur die zwei nächsten Futterstücke. Hinlaufen lohnt sich also weiter.
    const near = k => food.filter(f => !f.dead).map(f => [f, plant ? Math.min(...p.fam.map(a => dist(a, f))) : dist(f, L)]).filter(q => q[1] < S * k).sort((a, b) => a[1] - b[1]).slice(0, 2).map(q => q[0]);
    if (act === 'grab') p.pull = near(3);
    if (act === 'make') for (let i = 0; i < 4; i++) { const w = i * 1.57 + R(), q = { x: clampX(L.x + Math.cos(w) * S * 1.8), y: clampY(L.y + Math.sin(w) * S * 1.6) }; newFood(q, { life: 5, gold: p.o.i === 'nacht' && i === 0 }); burst(q.x, q.y, 's', 4); }
    if (act === 'snap') {
      near(2).forEach(f => eat(p, f)); threats().filter(f => dist(f, L) < S * 2.6).forEach(f => scare(f, 2.4));
    }
    if (act === 'stone' && foe) shots.push({ x: L.x, y: L.y, t: 0, p });
    if (act === 'web') webs.push({ x: L.x, y: L.y, t: 0, p });
  }

  // ---- Eingabe: Tasten, Finger, Maus
  const held = new Map(), at = ev => { const r = cv.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; };
  const steer = (p, q) => { p.moved = true; p.byKey = false; p.target.x = q.x; p.target.y = q.y; };
  const down = ev => {
    ev.preventDefault(); const q = at(ev), free = P.filter(p => ![...held.values()].includes(p)), p = free.sort((a, b) => dist(lead(a), q) - dist(lead(b), q))[0];
    if (!p) return; held.set(ev.pointerId, p); steer(p, q);
  };
  const move = ev => { const p = held.get(ev.pointerId) || (!two && ev.pointerType === 'mouse' && P[0]); if (p) steer(p, at(ev)); };
  const up = ev => held.delete(ev.pointerId);
  const key = ev => {
    const k = keyFor(ev.code, two); if (!k) return; ev.preventDefault(); const p = P[k[0]], on = ev.type === 'keydown';
    if (k[1] === 'go') { if (on && !ev.repeat) fire(p); } else { p.keys[k[1]] = on; if (on) p.moved = p.byKey = true; }
  };
  const blur = () => P.forEach(p => { p.keys = {}; });
  cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  ui.power.forEach((b, i) => { b.onpointerdown = ev => { ev.preventDefault(); fire(P[i]); }; });
  addEventListener('keydown', key); addEventListener('keyup', key); addEventListener('blur', blur); addEventListener('resize', fit);
  const off = () => { for (const [n, f] of [['keydown', key], ['keyup', key], ['blur', blur], ['resize', fit], ['pointerup', up], ['pointercancel', up]]) removeEventListener(n, f); };
  cv.game = { P, riv, food, bugs, rocks, fire, eat, steer, lead, get foe() { return foe; }, get S() { return S; } }; // für Tests

  const falls = fx === 'dry' || fx === 'wind' || plant, drift = from === 'kugel' || fx === 'wave', animal = eatRef[0] === 'A';
  // Treibendes und fallendes Futter kommt nie direkt auf eine Familie zu, sonst müsste man nichts tun
  function addFood() {
    const L = lead(P[R() * P.length | 0]);
    let q = drift ? { x: W + 20, y: clampY(T + ((L.y - T) / (B - T) + .28 + R() * .44) % 1 * (B - T)) } : spot([...food, ...(plant ? P.map(p => p.cur) : P.flatMap(p => p.fam))]);
    if (falls && !plant && Math.abs(q.x - L.x) < W * .25) q.x = clampX((q.x + W * .45) % W);
    const shore = fx === 'drain' && P.some(p => p.land) && T > T0 + S && R() < .45; if (shore) q = { x: q.x, y: clampY(T0 + R() * (T - T0 - S * .5), T0) };
    newFood(q, { y: falls ? -30 : q.y, shore, gold: R() < .12, life: (falls ? 6 : 9) * (anyGood ? 1 : .6), vx: animal ? (R() - .5) * V * .09 : 0 });
  }

  function updatePlayer(p, dt) {
    p.boost = Math.max(0, p.boost - dt); if (!p.boost) p.charge = Math.min(1, p.charge + dt / 4); ui.charge(p.i, p.boost ? 0 : p.charge);
    const top = p.land ? T0 : T, L = lead(p), on = a => p.boost > 0 && p.act === a;
    let speed = V * (p.good ? .55 : .24) * (on('dash') ? 2 : on('air') ? 1.35 : on('sleep') ? 0 : 1);
    if (!p.good && (p.o.i === 'schnecke' || p.o.i === 'riesig')) speed *= .8;
    const dx = (p.keys.r ? 1 : 0) - (p.keys.l ? 1 : 0), dy = (p.keys.d ? 1 : 0) - (p.keys.u ? 1 : 0);
    if (dx || dy) { const n = Math.hypot(dx, dy); p.target.x = L.x + dx / n * S * 1.6; p.target.y = L.y + dy / n * S * 1.6; p.glide = true; }
    else if (p.byKey && p.glide) { p.glide = false; p.target.x = L.x; p.target.y = L.y; } // Taste losgelassen: stehen bleiben
    p.target.x = clampX(p.target.x); p.target.y = clampY(p.target.y, top);
    if (plant) {
      const ex = p.target.x - p.cur.x, ey = p.target.y - p.cur.y, d = Math.hypot(ex, ey) || 1, v = Math.min(speed * 1.7 * dt, d); p.cur.x += ex / d * v; p.cur.y += ey / d * v;
      for (const b of bugs) if (!b.off && dist(b, p.cur) < S * .75) { b.off = true; Sound.tap(); burst(b.x, b.y, 's', 6); }
    } else p.fam.forEach((a, i) => {
      const n = i ? .6 * Math.sqrt(i) : 0, k = on('guard') ? .55 : 1, gx = p.target.x + Math.cos(i * 2.4) * n * S * k, gy = p.target.y + Math.sin(i * 2.4) * n * S * .8 * k, ex = gx - a.x, ey = gy - a.y, d = Math.hypot(ex, ey) || 1;
      const v = Math.min(speed * (1 - i * .025), d * 7); a.vx += (ex / d * v - a.vx) * Math.min(1, dt * 9); a.vy += (ey / d * v - a.vy) * Math.min(1, dt * 9);
      if (fx === 'wave') a.vx += Math.sin(t * 1.6) * V * (p.good ? .5 : 2) * dt;
      a.x = clampX(a.x + a.vx * dt); a.y = clampY(a.y + a.vy * dt, top); if (Math.abs(a.vx) > 18) a.dir = a.vx > 0 ? 1 : -1;
    });
    const reach = S * (p.good ? .55 : .36) * (on('big') ? 1.5 : 1);
    for (const f of food) {
      if (f.dead) continue;
      if (on('grab') && p.pull.includes(f)) { const a = p.fam.reduce((m, q) => dist(q, f) < dist(m, f) ? q : m), d = dist(a, f) || 1; f.pull = a; f.pullP = p; f.pullT = t; const v = Math.min(d, V * 1.1 * dt); f.x += (a.x - f.x) / d * v; f.y += (a.y - f.y) / d * v; if (d < S * .6) { eat(p, f); continue; } }
      if (plant ? dist(p.cur, f) < S * (p.good ? .62 : .42) : p.fam.some(a => dist(a, f) < reach)) eat(p, f);
    }
    if (on('guard')) for (const f of threats()) if (p.fam.some(a => dist(a, f) < S * 1.1)) scare(f, 1.8);
  }

  function updateFoe(dt) {
    foe ??= { x: R() < .5 ? -S * 1.4 : W + S * 1.4, y: (T + B) / 2, vx: 0, vy: 0, stun: 0, chew: 0 };
    const h = foe, hard = fx === 'hunter' || fx === 'night'; h.stun -= dt; h.chew -= dt;
    // Der Fressfeind jagt, wer am nächsten ist. Wer sich mit seiner Eigenschaft schützt, ist schwer zu fangen.
    let prey1, best = 1e9; const see = (a, p, k) => { const d = dist(a, h) * k; if (d < best) { best = d; prey1 = { a, p }; } };
    P.forEach(p => { if (p.boost > 0 && p.act === 'air' || p.safe > t) return; p.fam.forEach(a => { if (a.y > T) see(a, p, hard ? .75 : 1.2); }); }); riv.forEach(a => see(a, null, 1));
    const big = P.find(p => p.boost > 0 && p.act === 'big' && dist(lead(p), h) < S * 4);
    let v = V * (hard ? .19 : .14) * (easy ? .7 : 1) * (anyGood ? 1 : 1.3), tx = W / 2, ty = B;
    if (prey1) { tx = prey1.a.x; ty = prey1.a.y; } if (big) { tx = 2 * h.x - lead(big).x; ty = 2 * h.y - lead(big).y; v *= 2; }
    if (h.stun > 0 || h.chew > 0) v = 0; else if (Math.sin(t * .9) < -.6) v *= .35;
    const d = Math.hypot(tx - h.x, ty - h.y) || 1; h.vx += ((tx - h.x) / d * v - h.vx) * dt * 2.6; h.vy += ((ty - h.y) / d * v - h.vy) * dt * 2.6;
    h.x += h.vx * dt; if (h.x > S * .8 && h.x < W - S * .8) h.in = true; if (h.in) h.x = Math.max(S * .75, Math.min(W - S * .75, h.x)); h.y = clampY(h.y + h.vy * dt); if (Math.abs(h.vx) > 8) h.dir = h.vx > 0 ? 1 : -1;
    if (h.stun > 0 || h.chew > 0 || !prey1 || dist(prey1.a, h) > S * .8) return;
    const { a, p } = prey1;
    if (!p) { riv.splice(riv.indexOf(a), 1); a.gone = t; gone.push(a); h.chew = 1.8; Sound.puff(); burst(a.x, a.y, 's', 6); count(); }
    else if (p.boost > 0 && (p.act === 'guard' || p.act === 'big')) stun(h, 2); else { hurt(p, a); h.chew = 1.5; }
  }

  function update(dt) {
    t += dt; shake = Math.max(0, shake - dt); ui.time(Math.min(1, t / LEN));
    if (fx === 'drain') T = T0 + (B - T0) * .5 * Math.min(1, t / LEN); // der Wasserspiegel sinkt
    spawn -= dt; if (spawn < 0 && food.length < (two ? 16 : 12)) { addFood(); spawn = (anyGood ? .42 : .7) * (easy ? .6 : 1) * (two ? .62 : 1); }
    for (const p of P) updatePlayer(p, dt);
    for (const a of plant ? [] : riv) {
      a.vx += (R() - .5) * 260 * dt; a.vy += (R() - .5) * 180 * dt; const v = Math.hypot(a.vx, a.vy); if (v > 55) { a.vx *= 55 / v; a.vy *= 55 / v; }
      for (const b of riv) if (a !== b && dist(a, b) < S) { a.vx += (a.x - b.x) * dt * 2; a.vy += (a.y - b.y) * dt * 2; }
      const x = a.x + a.vx * dt, y = a.y + a.vy * dt; a.x = clampX(x); a.y = clampY(y); if (a.x !== x) a.vx *= -1; if (a.y !== y) a.vy *= -1;
      if (Math.abs(a.vx) > 8) a.dir = a.vx > 0 ? 1 : -1;
      const f = food.find(f => !f.dead && dist(f, a) < S * .35); if (f) f.dead = true;
    }
    // Hilft die Eigenschaft nicht, vermehren sich die anderen
    rivT += dt; if (!anyGood && rivT > 4 && !ended) { rivT = 0; riv.push(being(spot(everyone()))); count(); }
    if (plant && anyGood && rivT > 5 && riv.length && !ended) { rivT = 0; const a = riv.pop(); a.gone = t; gone.push(a); count(); }
    for (const f of food) {
      if (falls && f.y < f.end) f.y += V * .3 * dt * (fx === 'wind' ? .8 : 1); if (fx === 'wind' && f.y < f.end) f.x = clampX(f.x + Math.sin(t * 2 + f.w) * 60 * dt);
      if (f.vx) { f.x += f.vx * dt; if (f.x < S * .4 || f.x > W - S * .4) f.vx *= -1; f.x = clampX(f.x); }
      if (fx === 'drain' && !f.shore) f.y = Math.max(f.y, T + S * .3); if (drift) f.x -= V * .2 * dt;
      if (t - f.born > f.life || f.x < -30) f.dead = true;
    }
    for (let i = food.length; i--;) if (food[i].dead) food.splice(i, 1);
    if (!plant && t > 2.4 && !ended) updateFoe(dt);
    for (const s of shots) { s.t += dt; const d = dist(s, foe) || 1, v = V * 1.5 * dt; if (d < Math.max(v, S * .5)) { s.dead = true; stun(foe, 3); } else { s.x += (foe.x - s.x) / d * v; s.y += (foe.y - s.y) / d * v; } }
    for (let i = shots.length; i--;) if (shots[i].dead) shots.splice(i, 1);
    for (const w of webs) { w.t += dt; food.forEach(f => { if (!f.dead && dist(f, w) < S * 1.5) { w.n = (w.n || 0) + dt; if (w.n > .35) { w.n = 0; eat(w.p, f); } } }); if (foe && dist(foe, w) < S * 1.5) stun(foe, 1); }
    for (let i = webs.length; i--;) if (webs[i].t > 4.5) webs.splice(i, 1);
    if (fx === 'comet') {
      rockT -= dt; if (rockT < 0) { rockT = easy ? 2.4 : 1.7; const L = lead(P[R() * P.length | 0]), q = R() < .5 ? L : spot(rocks); rocks.push({ x: q.x, y: q.y, t: 0 }); }
      for (const r of rocks) { r.t += dt; if (r.t > 1.3 && !r.hit) { r.hit = true; for (const p of P) if (!(p.boost > 0 && p.act === 'air')) { const a = p.fam.find(a => dist(a, r) < S * .6); if (a) hurt(p, a); } burst(r.x, r.y, 'r', 8); } }
      for (let i = rocks.length; i--;) if (rocks[i].t > 1.6) rocks.splice(i, 1);
    }
    if (plant && !ended) {
      bugT -= dt; if (bugT < 0 && bugs.length < (two ? 3 : 2)) { bugT = easy ? 6 : two ? 3 : 4; const l = R() < .5; bugs.push({ x: l ? -S : W + S, y: clampY(T + R() * (B - T)), dir: l ? 1 : -1 }); }
      for (const b of bugs) {
        if (b.off) { b.y -= V * 1.4 * dt; b.spin = (b.spin || 0) + dt * 12; continue; }
        let m, best = 1e9; for (const p of [...P, null]) for (const a of p ? p.fam : riv) { const d = dist(a, b); if (d < best) { best = d; m = { a, p }; } }
        const d = best || 1; b.x += (m.a.x - b.x) / d * V * .13 * dt; b.y += (m.a.y - b.y) / d * V * .13 * dt; b.dir = m.a.x > b.x ? 1 : -1;
        if (d < S * .5) { b.off = true; if (m.p) hurt(m.p, m.a); else { riv.splice(riv.indexOf(m.a), 1); m.a.gone = t; gone.push(m.a); count(); } }
      }
      for (let i = bugs.length; i--;) if (bugs[i].y < -S * 2) bugs.splice(i, 1);
    }
  }

  // ---- Zeichnen
  const disc = (x, y, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const loop = (x, y, r, s, w) => { g.strokeStyle = s; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); };
  const img = (im, x, y, z, rot = 0) => { g.save(); g.translate(x, y); g.rotate(rot); g.drawImage(im, -z / 2, -z / 2, z, z); g.restore(); };
  const line = (a, b, s, w, bend = 0) => { g.strokeStyle = s; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(a.x, a.y); g.quadraticCurveTo((a.x + b.x) / 2 + bend, (a.y + b.y) / 2 - bend, b.x, b.y); g.stroke(); };
  const heart = (x, y, s) => { g.fillStyle = '#ff4d67'; g.beginPath(); g.moveTo(x, y + s * .5); g.bezierCurveTo(x - s * 1.1, y - s * .2, x - s * .5, y - s * .9, x, y - s * .3); g.bezierCurveTo(x + s * .5, y - s * .9, x + s * 1.1, y - s * .2, x, y + s * .5); g.fill(); };
  const GRAB = { arme: '#ff7a5c', hand: '#a5764d', ruessel: '#4a2d4f', leitung: '#8fd6ff', bluete: '#ffd23f' };
  const HIDE = { panzer: 1, haus: 1, ei: 1 };
  function drawFood(f) {
    const r = S * (f.gold ? .36 : .26) * Math.min(1, .3 + (t - f.born) * 3), left = f.life - (t - f.born), y = f.y + (calm ? 0 : Math.sin(t * 4 + f.w) * 3);
    if (f.pullT > t - .1) line(f.pull, { x: f.x, y }, GRAB[f.pullP.o.i], S * .13, S * .25);
    g.globalAlpha = left < 1 ? Math.max(0, left) : 1; disc(f.x, y, r * (f.gold ? 1.35 : 1.15), f.gold ? 'rgba(255,240,120,.85)' : 'rgba(255,255,255,.4)');
    g.save(); g.translate(f.x, y); if (f.vx < 0) g.scale(-1, 1); g.drawImage(prey, -r, -r, r * 2, r * 2); g.restore(); g.globalAlpha = 1;
  }
  function drawBeing(a, p) {
    const grow = Math.min(1, .3 + (t - a.born) / .7), fade = a.gone ? Math.max(0, 1 - (t - a.gone) / .8) : 1, z = S * grow * (p ? 1.08 : .88); if (!fade) return;
    const on = x => p && p.boost > 0 && p.act === x, u = p?.boost > 0 ? 1 - p.boost / p.len : 0, wob = calm ? 0 : 1;
    const lift = on('air') ? Math.sin(Math.min(1, u * 1.02) * Math.PI) ** .5 * S * .75 : 0, act = p?.boost > 0;
    if (lift) { g.fillStyle = 'rgba(20,30,60,.3)'; g.beginPath(); g.ellipse(a.x, a.y + S * .42, z * .34, z * .12, 0, 0, 7); g.fill(); }
    if (p) { g.fillStyle = PCOL[p.i] + '55'; g.strokeStyle = PCOL[p.i]; g.lineWidth = 3; g.beginPath(); g.ellipse(a.x, a.y + S * .4, z * .44, z * .16, 0, 0, 7); g.fill(); g.stroke(); }
    g.save(); g.globalAlpha = fade * (p ? (p.safe > t && t % .24 < .12 ? .45 : 1) : .72);
    g.translate(a.x, a.y - lift + (wob && !plant ? Math.sin(t * 6 + a.w) * 3 : 0)); if (a.dir < 0) g.scale(-1, 1); g.rotate(wob * Math.sin(t * 5 + a.w) * .06);
    if (!p) g.drawImage(plain, -z / 2, -z / 2, z, z);
    else if (on('guard') && HIDE[p.o.i]) { g.rotate(wob * Math.sin(t * 16) * .05); g.drawImage(p.tool, -z * .62, -z * .62, z * 1.24, z * 1.24); }
    else {
      const k = on('big') ? 1.55 : act && p.o.i === 'riesig' ? 1.35 : act && p.o.i === 'winzig' ? .6 : on('snap') ? 1.25 : 1, w = z * 1.5 * k, beat = act ? 1 : .35;
      if (p.back) { g.save(); if (p.act === 'air') g.scale(1, 1 + wob * Math.sin(t * (act ? 26 : 7)) * .22 * beat); else g.rotate(wob * Math.sin(t * (act ? 22 : 7) + a.w) * .16 * beat); g.drawImage(p.back, -w / 2, -w / 2, w, w); g.restore(); }
      g.drawImage(p.main, -w / 2, -w / 2, w, w);
    }
    g.restore();
  }
  // Was man von der Aktion rund um die Familie sieht
  function drawAct(p) {
    if (!(p.boost > 0)) return; const u = 1 - p.boost / p.len, L = lead(p), n = p.fam.length;
    const mid = plant ? p.cur : { x: p.fam.reduce((s, a) => s + a.x, 0) / n, y: p.fam.reduce((s, a) => s + a.y, 0) / n };
    if (p.act === 'dash') for (const a of plant ? [] : p.fam) for (const q of [-.22, .12]) line({ x: a.x - a.vx * .08, y: a.y + q * S }, { x: a.x - a.vx * .2, y: a.y + q * S }, 'rgba(255,255,255,.8)', 5);
    if (p.act === 'guard' && !HIDE[p.o.i]) for (const a of p.fam) { g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.arc(a.x, a.y, S * .66, 0, 7); g.fill(); loop(a.x, a.y, S * .66, p.o.i === 'fell' ? '#a5826c' : p.o.i === 'team' ? '#ffd23f' : '#8ff0ff', 6); img(p.tool, a.x + Math.cos(t * 5) * S * .66, a.y + Math.sin(t * 5) * S * .66, S * .36); }
    if (p.act === 'make') { g.fillStyle = `rgba(255,236,130,${.55 * (1 - u)})`; if (p.o.i === 'sonne') { g.beginPath(); g.moveTo(mid.x - S * .5, 0); g.lineTo(mid.x + S * .5, 0); g.lineTo(mid.x + S * 2.2, mid.y + S); g.lineTo(mid.x - S * 2.2, mid.y + S); g.fill(); } else for (let i = 0; i < 6; i++) img(p.tool, mid.x + Math.cos(i * 1.05) * S * 2 * u, mid.y + Math.sin(i * 1.05) * S * 1.7 * u - Math.sin(u * 3.1) * S * .5, S * .5 * (1 - u * .4), u * 4); }
    if (p.act === 'snap') { g.globalAlpha = 1 - u; img(p.o.i === 'kopf' ? p.tool : p.tool, L.x, L.y, S * (1.2 + u * 2.8)); g.globalAlpha = 1; }
    if (p.act === 'sleep') { g.fillStyle = '#fff'; g.font = `800 ${S * .4}px Grandstander,sans-serif`; for (let i = 0; i < 3; i++) g.fillText('Z', mid.x + S * (.4 + i * .3 + u * .3), mid.y - S * (.5 + i * .3 + u * .4)); }
    if (p.act === 'flop') { g.globalAlpha = 1 - u; for (let i = 0; i < 5; i++) img(p.tool, mid.x + Math.cos(i * 1.257) * S * (.6 + u), mid.y + Math.sin(i * 1.257) * S * (.6 + u) + u * u * S, S * .34, u * 3); g.globalAlpha = 1; }
  }
  function drawCursor(p) {
    const { x, y } = p.cur, r = S * .44 + (calm ? 0 : Math.sin(t * 6) * 2); disc(x, y, r + 6, PCOL[p.i]); disc(x, y, r, '#fff'); img(p.tool, x, y, r * 1.5);
  }
  function drawThreat(h, z) {
    const s = h.stun > 0, y = h.y + (calm ? 0 : Math.sin(t * 7) * 3), x = h.x + (s && !calm ? Math.sin(t * 40) * 4 : 0);
    disc(x, y, z * .52, s ? 'rgba(255,255,255,.35)' : 'rgba(255,70,70,.3)');
    g.save(); g.translate(x, y); if (h.dir < 0) g.scale(-1, 1); g.rotate(h.spin || (calm ? 0 : Math.sin(t * (h.chew > 0 ? 18 : 6)) * .06)); g.drawImage(foePic, -z / 2, -z / 2, z, z); g.restore();
    if (s) for (let i = 0; i < 3; i++) { const w = t * 5 + i * 2.1; disc(x + Math.cos(w) * z * .4, y - z * .5 + Math.sin(w) * z * .1, 6, '#ffe45c'); }
  }
  function draw() {
    g.clearRect(0, 0, W, H); g.save(); if (shake) g.translate((R() - .5) * 14, (R() - .5) * 14);
    const wash = f => { g.fillStyle = f; g.fillRect(-20, -20, W + 40, H + 40); };
    if (fx === 'drain') { // trockenes Ufer oberhalb des Wassers
      g.fillStyle = '#ecc98a'; g.beginPath(); g.moveTo(-20, -20); for (let x = -20; x <= W + 40; x += 20) g.lineTo(x, T + (calm ? 0 : Math.sin(x / 45 + t * 2) * 6)); g.lineTo(W + 40, -20); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 5; g.stroke();
      for (let i = 0; i < 9; i++) { const y = T0 - S * .2 + i * 53 % Math.max(40, (B - T0) * .5); if (y < T - 16) { g.fillStyle = '#d3a963'; g.beginPath(); g.ellipse((i * 211 + 60) % W, y, 17, 7, 0, 0, 7); g.fill(); } }
    }
    if (fx === 'dry') wash(`rgba(255,150,40,${Math.min(.22, t / 60)})`); if (fx === 'night') wash('rgba(20,28,80,.42)'); if (fx === 'comet') wash('rgba(60,66,100,.35)');
    if (fx === 'wave') { g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 7; for (let i = 0; i < 5; i++) { g.beginPath(); for (let x = -40; x <= W + 40; x += 30) g.lineTo(x + Math.cos(t * 1.6) * -60, T + (B - T) * (i + .5) / 5 + Math.sin(x / 60 + i) * 12); g.stroke(); } }
    P.forEach(p => { if (p.boost > 0 && p.o.i === 'nacht') wash(`rgba(16,22,70,${.55 * Math.sin((1 - p.boost / p.len) * Math.PI)})`); });
    for (const w of webs) { g.globalAlpha = Math.min(1, (4.5 - w.t) * 2); img(w.p.tool, w.x, w.y, S * 3 * Math.min(1, w.t * 5)); g.globalAlpha = 1; }
    for (const r of rocks) { const u = Math.min(1, r.t / 1.3); g.fillStyle = `rgba(20,20,50,${.2 + .35 * u})`; g.beginPath(); g.ellipse(r.x, r.y + S * .3, S * .6 * (.5 + u * .5), S * .24 * (.5 + u * .5), 0, 0, 7); g.fill(); }
    food.forEach(drawFood); P.forEach(p => { if (p.act === 'make') drawAct(p); });
    gone.forEach(a => drawBeing(a, a.p)); [...riv.map(a => [a]), ...P.flatMap(p => p.fam.map(a => [a, p]))].sort((a, b) => a[0].y - b[0].y).forEach(([a, p]) => drawBeing(a, p));
    P.forEach(p => { if (p.act !== 'make') drawAct(p); }); for (const b of bugs) drawThreat(b, S * 1.05);
    if (foe) drawThreat(foe, S * 1.75);
    for (const s of shots) { disc(s.x, s.y, S * .2, '#6f7a8c'); disc(s.x - 4, s.y - 5, S * .07, '#c9d2de'); }
    if (plant) P.forEach(drawCursor);
    for (const r of rocks) if (r.t < 1.3) { const u = 1 - r.t / 1.3, x = r.x - u * W * .3, y = r.y - u * H; line({ x: x - S * .5, y: y - S * 1.1 }, { x, y }, '#ffb52e', S * .3); disc(x, y, S * .27, '#6d5145'); disc(x - 5, y - 6, S * .08, '#8f6f5f'); }
    for (const b of bits) { g.globalAlpha = Math.max(0, 1 - b.t / .8); if (b.f === 'h') heart(b.x, b.y, 12); else disc(b.x, b.y, b.f === 'r' ? 7 : 4, b.f === 'r' ? '#6d5145' : '#fff6b8'); } g.globalAlpha = 1;
    if (two) for (const p of P) { const L = lead(p), y = L.y - S * .95; disc(L.x, y, 15, PCOL[p.i]); g.fillStyle = '#fff'; g.font = '800 19px Grandstander,sans-serif'; g.textAlign = 'center'; g.fillText(p.i + 1, L.x, y + 7); g.textAlign = 'start'; }
    g.restore();
  }
  return new Promise(done => {
    let last;
    const frame = ts => {
      if (!alive()) return off();
      const dt = Math.min(.05, (ts - (last ?? ts)) / 1000); last = ts;
      update(dt); for (const b of bits) { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 260 * dt; } for (let i = bits.length; i--;) if (bits[i].t > .8) bits.splice(i, 1);
      draw();
      if (ended ? t - ended > 1.1 : t >= LEN) { off(); done(P.map(p => p.fam.length)); } else requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
}
