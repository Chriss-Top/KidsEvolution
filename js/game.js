// Die Simulation. Jedes Tier hat eigene Gene, eigene Energie und vererbt an seine Kinder.
// Es gibt kein vorgegebenes Ergebnis: Futter, Jäger und Wetter entscheiden, welches Gen sich durchsetzt.
const ROUND = 22, CAP = 16, PCOL = ['#ff9f1c', '#c04dff'];
// Tasten nach ihrer Lage, damit sie auf jeder Tastatur gleich liegen
const KEYS_A = { KeyA: 'l', KeyD: 'r', KeyW: 'u', KeyS: 'd', Space: 'go' }, KEYS_B = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd', Enter: 'go', NumpadEnter: 'go' };
const keyFor = (code, two) => KEYS_A[code] ? [0, KEYS_A[code]] : KEYS_B[code] ? [two ? 1 : 0, KEYS_B[code]] : null;

const picCache = {};
const pic = (key, draw) => picCache[key] ??= new Promise(ok => {
  const im = new Image(); im.onload = im.onerror = () => ok(im);
  im.src = 'data:image/svg+xml,' + encodeURIComponent(draw());
});
const px = 'width="320" height="320"', pxw = 'width="420" height="420"';
// Aussehen einer Gen-Mischung. Neue Mischungen entstehen im Spiel und werden nachgeladen.
const looks = {};
function look(kin, genes) {
  const key = [kin.mode, stageOf(kin.age), kin.tint || 0, +!!kin.hunter, ...genes].join();
  return looks[key] ??= (() => {
    const o = { air: has(genes, 'fluegel', 'flughaut') }, g = layers(kin, genes);
    o.ready = Promise.all([pic('m' + key, () => wide(g.main, pxw)).then(im => { o.main = im; }), g.back && pic('b' + key, () => wide(g.back, pxw)).then(im => { o.back = im; })]);
    return o;
  })();
}

// cfg: teams [{ kin, base (Gene, die schon alle haben), genes (neue Gene), hunter, ai }], chain [Futter, Jäger], events ([Name, Beginn]),
//      finds (Zeitpunkte, zu denen ein Gen vorbeitreibt), pool (mögliche Fund-Gene)
// Ein Jäger-Rudel frisst die anderen Familien. Gibt es eins, kommt kein fremder Fressfeind.
// ui: tally(teams), time(0…1), charge(i, 0…1), event(Name), power[i] = Knopf
async function runGame(cv, cfg, ui, alive) {
  const { events, finds, pool } = cfg, mode = cfg.teams[0].kin.mode, plant = mode === 'grow', two = cfg.teams.filter(q => !q.ai).length > 1, hunted = cfg.teams.some(q => q.hunter), [eatRef, foeRef] = cfg.chain;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, R = Math.random, dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const icons = {}, icon = i => icons[i] ??= (pic('i' + i, () => svg(ICON[i](), px)).then(im => { icons[i].im = im; }), {});
  cfg.teams.forEach(q => q.genes.forEach(icon)); pool.forEach(icon);
  const [prey, foePic] = await Promise.all([pic('e' + eatRef[1], () => svg(beast(eatRef), px)), pic('f' + foeRef[1], () => svg(beast(foeRef), px + ' overflow="visible"')), ...cfg.teams.flatMap(q => [[], ...q.genes.map(i => [i])].map(x => look(q.kin, merge(q.base, x)).ready))]);
  if (!alive()) return null;
  const g = cv.getContext('2d'); let W, H, S, T, B, V, T0;
  const fit = () => {
    const d = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
    T = cv.parentElement.querySelector('.tally').getBoundingClientRect().bottom + 8; B = H - 8;
    if (mode !== 'swim') T = Math.max(T, H * .36);
    T0 = T; V = Math.sqrt(W * (B - T)); S = Math.max(44, Math.min(106, V * (two ? .112 : .125)));
  };
  fit();
  const clampX = x => Math.max(S * .45, Math.min(W - S * .45, x)), clampY = y => Math.max(T + S * .4, Math.min(B - S * .45, y));
  const corner = q => q.y > H - 165 && (q.x > W - 150 || two && q.x < 150); // dort liegen die Kraft-Knöpfe
  const spot = (list, x0 = .08, x1 = .92, far0 = 1e9) => {
    let best, far = -1e12;
    for (let i = 0; i < 20; i++) { const q = { x: clampX(W * (x0 + R() * (x1 - x0))), y: clampY(T + R() * (B - T)) }, d = Math.min(far0, ...list.map(a => dist(a, q))) - (corner(q) ? 1e10 : 0); if (d > far) { far = d; best = q; } }
    return best;
  };
  let t = 0, shake = 0, spawn = 0, over = 0, hideT = 0, rockT = 0, ev = null, evT = 0, evLen = 6;
  const gone = [], food = [], bits = [], rocks = [], shots = [], webs = [], bubbles = [], foes = [], queue = events.map(e => [...e]), hunt = finds.map(f => f);
  const make = (p, q, genes, e) => { const a = { p, x: q.x, y: q.y, vx: 0, vy: 0, e, genes, s: statsOf(p.base, genes, mode), look: look(p.kin, merge(p.base, genes)), act: GENE[genes[0] ?? p.base.at(-1)]?.act || 'dash', tool: genes[0] ?? p.base.at(-1), chew: 0, daze: 0, born: t, w: R() * 9, dir: 1, safe: 0 }; p.fam.push(a); return a; };
  // log zählt je Gen, was wirklich passiert ist. Daraus wird am Ende die Erklärung.
  const P = cfg.teams.map((q, i) => { const x = W * (cfg.teams.length > 1 ? (i ? .7 : .3) : .5), y = (T + B) / 2; return { i, ...q, start: q.genes, caught: 0, fam: [], cur: { x, y }, target: { x, y }, keys: {}, boost: 0, len: 1, charge: 1, moved: false, log: {} }; });
  const humans = P.filter(p => !p.ai), all = () => P.flatMap(p => p.fam), lead = p => plant ? p.cur : p.fam.reduce((m, a) => dist(a, p.target) < dist(m, p.target) ? a : m);
  P.forEach(p => {
    // Von jedem Gen zwei Tiere, dazu zwei ohne neues Gen zum Vergleich
    const crew = [...p.start.flatMap(i => [[i], [i]]), [], [], ...(p.start.length ? [] : [[], []])];
    if (p.hunter) crew.splice(-1); if (p.ai) crew.push([], []);
    crew.forEach((genes, k) => make(p, p.ai ? spot(all(), .1, .95) : plant ? spot(all(), two ? .06 + p.i * .47 : .08, two ? .47 + p.i * .47 : .92) : { x: p.cur.x + Math.cos(k * 2.4) * S * .6 * Math.sqrt(k), y: clampY(p.cur.y + Math.sin(k * 2.4) * S * .5 * Math.sqrt(k)) }, genes, .5 + R() * .2));
  });
  const note = (a, what, n = 1) => { for (const i of a.genes) { const o = a.p.log[i] ??= {}; o[what] = (o[what] || 0) + n; } };
  // Eine Rettung zählt für das Gen, das sie möglich gemacht hat
  const credit = (a, what) => { const i = a.genes.reduce((m, k) => (GENE[k][what] || 0) > (GENE[m]?.[what] || 0) ? k : m, null); if (i) { const o = a.p.log[i] ??= {}; o[what] = (o[what] || 0) + 1; } };
  const counts = p => { const n = {}; for (const a of p.fam) for (const i of a.genes) n[i] = (n[i] || 0) + 1; return { size: p.fam.length, genes: n, plain: p.fam.filter(a => !a.genes.length).length, start: p.start, caught: p.caught, hunter: !!p.hunter, log: p.log }; };
  const tally = () => ui.tally(P.map(counts)); tally();
  const burst = (x, y, f, n = 6) => { for (let i = 0; i < n; i++) bits.push({ x, y, vx: (R() - .5) * 220, vy: -60 - R() * 160, t: 0, f }); };
  const say = (a, text, col = '#fff') => bits.push({ x: a.x, y: a.y - S * .5, vx: 0, vy: -70, t: 0, f: 't', text, col });
  const lose = (a, why) => { const p = a.p; if (p.fam.length <= (p.ai ? 1 : p.hunter ? 2 : 3)) { a.e = Math.max(a.e, .3); a.safe = t + 1.5; return false; } p.fam.splice(p.fam.indexOf(a), 1); a.gone = t; gone.push(a); note(a, why); tally(); return true; };
  const active = (a, k) => a.p.boost > 0 && a.act === k, during = k => ev === k;

  // ---- Leben: fressen, Kinder bekommen, vererben
  function eat(a, f) {
    if (f.dead) return; f.dead = true; Sound.pop(); burst(f.x, f.y, 's', f.gold ? 8 : 3); note(a, 'food');
    a.e += (f.gold ? .75 : .33) * a.s.eff;
  }
  function breed(a) {
    const p = a.p; a.e -= .5 * a.s.love ** 2; const kids = R() < a.s.twin ? 2 : 1; if (kids > 1) credit(a, 'twin');
    for (let k = 0; k < kids; k++) {
      if (p.fam.length >= (p.hunter ? 9 : p.ai ? 14 : CAP)) { const weak = p.fam.filter(b => b !== a).sort((x, y) => x.e - y.e)[0]; p.fam.splice(p.fam.indexOf(weak), 1); weak.gone = t; gone.push(weak); }
      // Kinder erben die Gene. Manchmal kommt ein Gen vom zweiten Elternteil dazu.
      let genes = [...a.genes]; const mate = p.fam.filter(b => b !== a && dist(a, b) < S * 3)[0];
      if (mate && R() < .3) { const extra = mate.genes.filter(i => !genes.some(k => SLOT[k] === SLOT[i]))[0]; if (extra && genes.length < 3) genes.push(extra); }
      const q = plant ? spot(all()) : { x: clampX(a.x + (R() - .5) * S), y: clampY(a.y + (R() - .5) * S * .5) };
      const b = make(p, q, genes, .45); b.safe = t + .8; burst(q.x, q.y, 'h', 3); note(b, 'kids');
    }
    Sound.baby(p.fam.length % 12); tally();
  }
  const stun = (f, s) => { if (f.stun < s) { f.stun = s; Sound.boing(); burst(f.x, f.y, 's', 10); } };
  // Gegner eines Spielers: fremde Jäger und die Tiere der anderen Seite
  const rivals = p => hunted ? P.filter(q => !!q.hunter !== !!p.hunter).flatMap(q => q.fam) : foes;
  const daze = (o, s) => { if (!o.p) return stun(o, s); if (o.daze < t + s) { o.daze = t + s; burst(o.x, o.y, 's', 5); } };
  // Ein Jäger aus einem Rudel schnappt zu. Die Abwehr der Beute zählt, die Gene des Jägers zählen dagegen.
  function bite(h, a) {
    const s = a.s, q = h.s; h.chew = t + .7; a.safe = t + 1; const win = (own, n) => R() < own - n;
    if (active(a, 'guard') || active(a, 'big') || active(a, 'air')) { credit(a, active(a, 'air') ? 'air' : 'arm'); daze(h, .9); return say(a, 'Geschützt!'); }
    if (win(s.scare, q.scare * .7 + .1)) { credit(a, 'scare'); daze(h, 1.1); Sound.boing(); return say(a, 'Buh!', '#ffe45c'); }
    if (win(s.air, q.air * .8 + (active(h, 'air') ? .5 : 0))) { credit(a, 'air'); a.hop = t; Sound.whoosh(); return say(a, 'Entwischt!'); }
    if (win(s.arm, q.arm * .35 + (q.eff > 1.2 ? .3 : 0) + (active(h, 'snap') || active(h, 'big') ? .6 : 0))) { credit(a, 'arm'); daze(h, .7); Sound.boing(); return say(a, 'Aua, hart!'); }
    if (!lose(a, 'caught')) return; h.p.caught++; note(h, 'prey'); h.e += .5 * q.eff; Sound.pop(); burst(a.x, a.y, 's', 8); say(a, 'Mampf!');
  }
  const newFood = (q, x) => { const f = { x: q.x, y: q.y, end: q.y, gold: false, born: t, w: R() * 9, life: 9, vx: 0, ...x }; food.push(f); return f; };
  function addFood() {
    const L = lead(humans[R() * humans.length | 0]), q = spot([...food, ...(plant ? P.map(p => p.cur) : hunted && !two ? [] : P.map(lead))]), animal = eatRef[0] === 'A';
    if (plant && Math.abs(q.x - L.x) < W * .15) q.x = clampX((q.x + W * .4) % W);
    newFood(q, { y: plant ? -30 : q.y, gold: R() < .1, vx: animal ? (R() - .5) * V * .09 : 0 });
  }

  // ---- Die Kraft: Jedes Tier setzt sein eigenes Gen ein
  function fire(p) {
    if (p.charge < 1 || over) return; p.moved = true; p.charge = 0; p.boost = p.len = 2.4; Sound.whoosh();
    for (const a of [...p.fam]) {
      if (a.act === 'make') { a.e += .12; burst(a.x, a.y, 's', 3); }
      const near = k => rivals(p).filter(f => dist(f, a) < S * k).sort((x, y) => dist(x, a) - dist(y, a)).slice(0, 3);
      if (a.act === 'snap') near(p.hunter ? 1.5 : 2.2).forEach(f => daze(f, p.hunter ? .8 : 2));
      if (a.act === 'flash') near(2.6).forEach(f => { credit(a, 'scare'); daze(f, 1.6); });
      if (a.act === 'stone' && shots.length < 4) { const to = near(9)[0]; if (to) shots.push({ x: a.x, y: a.y, to }); }
      if (a.act === 'web' && webs.length < 3) webs.push({ x: a.x, y: a.y, t: 0, a });
    }
  }

  // ---- Eingabe: Tasten, Finger, Maus
  const held = new Map(), at = ev => { const r = cv.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; };
  // Zu zweit per Finger: linke Bildhälfte steuert Orange, rechte Lila. Der Finger zieht wie an einem Steuerknüppel.
  const sticks = new Map(), pull = (k, q) => { const dx = q.x - k.x, dy = q.y - k.y, d = Math.hypot(dx, dy), m = 62; k.dx = dx / Math.max(d, m); k.dy = dy / Math.max(d, m); if (d > m * 1.5) { k.x = q.x - dx / d * m * 1.5; k.y = q.y - dy / d * m * 1.5; } if (d > 12) k.p.moved = k.p.byKey = true; };
  const steer = (p, q) => { p.moved = true; p.byKey = false; p.target.x = q.x; p.target.y = q.y; };
  const down = e => {
    e.preventDefault(); const q = at(e);
    if (two && e.pointerType !== 'mouse') { const p = humans[q.x < W / 2 ? 0 : 1]; if (!p.stick) { p.stick = { p, x: q.x, y: q.y, dx: 0, dy: 0 }; sticks.set(e.pointerId, p.stick); } return; }
    const p = humans.filter(p => ![...held.values()].includes(p)).sort((a, b) => dist(lead(a), q) - dist(lead(b), q))[0]; if (p) { held.set(e.pointerId, p); steer(p, q); } };
  const move = e => { const k = sticks.get(e.pointerId); if (k) return pull(k, at(e)); const p = held.get(e.pointerId) || (!two && e.pointerType === 'mouse' && humans[0]); if (p) steer(p, at(e)); };
  const up = e => { held.delete(e.pointerId); const k = sticks.get(e.pointerId); if (k) { k.p.stick = null; sticks.delete(e.pointerId); } };
  const key = e => { const k = keyFor(e.code, two); if (!k) return; e.preventDefault(); const p = humans[k[0]], on = e.type === 'keydown'; if (k[1] === 'go') { if (on && !e.repeat) fire(p); } else { p.keys[k[1]] = on; if (on) p.moved = p.byKey = true; } };
  const blur = () => { held.clear(); sticks.clear(); P.forEach(p => { p.keys = {}; p.stick = null; }); };
  // Beim Drehen des Tablets bleibt alles im Bild
  const turn = () => { fit(); for (const q of [...all(), ...food, ...bubbles, ...foes, ...webs, ...humans.flatMap(p => [p.target, p.cur])]) { q.x = clampX(q.x); q.y = Math.min(q.y, B - S * .45); } };
  cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); ui.power.forEach((b, i) => { b.onpointerdown = e => { e.preventDefault(); fire(humans[i]); }; });
  const wired = [['keydown', key], ['keyup', key], ['blur', blur], ['resize', turn], ['pointerup', up], ['pointercancel', up]]; wired.forEach(([n, f]) => addEventListener(n, f));
  const off = () => wired.forEach(([n, f]) => removeEventListener(n, f));

  // ---- Ein Zeitschritt
  function updatePlayer(p, dt) {
    p.boost = Math.max(0, p.boost - dt); if (!p.boost) p.charge = Math.min(1, p.charge + dt / 4.5); if (!p.ai) ui.charge(p.i, p.boost ? 0 : p.charge);
    if (!p.fam.length) return;
    const L = lead(p), run = V * .42, k = p.stick, dx = k ? k.dx : (p.keys.r ? 1 : 0) - (p.keys.l ? 1 : 0), dy = k ? k.dy : (p.keys.d ? 1 : 0) - (p.keys.u ? 1 : 0);
    if (Math.hypot(dx, dy) > .15) { const n = k ? 1 : Math.hypot(dx, dy), from = plant ? L : p.target, v = plant ? S * 1.6 : V * .62 * dt; p.target.x = from.x + dx / n * v; p.target.y = from.y + dy / n * v; p.glide = true; }
    else if (p.byKey && p.glide) { p.glide = false; if (plant) { p.target.x = L.x; p.target.y = L.y; } }
    p.target.x = clampX(p.target.x); p.target.y = clampY(p.target.y);
    if (plant) { const ex = p.target.x - p.cur.x, ey = p.target.y - p.cur.y, d = Math.hypot(ex, ey) || 1, v = Math.min(V * .85 * dt, d); p.cur.x += ex / d * v; p.cur.y += ey / d * v; foes.forEach(f => { if (f.stun <= 0 && dist(f, p.cur) < S * .8) { stun(f, 1.6); f.flee = 1.6; } }); }
    p.fam.slice().forEach((a, i) => {
      const s = a.s, blind = during('nacht') && !plant ? 1 - .5 * (1 - s.dark) : 1, sleep = active(a, 'sleep');
      const reach = S * .5 * s.reach * blind * (active(a, 'grab') ? 1.8 : 1) * (active(a, 'big') ? 1.3 : 1);
      if (!plant) {
        // Tiere folgen dem Spieler und holen sich selbst Futter, das in der Nähe liegt
        const n = i ? .62 * Math.sqrt(i) : 0; const goal = p.hunter ? rivals(p).filter(f => f.safe < t && !active(f, 'hide')) : food; let gx = p.target.x + Math.cos(i * 2.4) * n * S, gy = p.target.y + Math.sin(i * 2.4) * n * S * .8;
        let f0, best = S * (p.ai ? 9 : p.hunter ? 1.9 : 1.5) * s.reach * blind; for (const f of goal) { const d = dist(a, f); if (!f.dead && d < best && (p.ai || dist(f, p.target) < S * 2.6)) { best = d; f0 = f; } } if (f0) { gx = f0.x; gy = f0.y; } let pace = p.hunter ? 1.06 : 1;
        if (p.ai) { // wilde Beute läuft für sich, frisst und flieht
          pace = .5; if (!f0) { gx = a.x + Math.cos(t * .7 + a.w) * S; gy = a.y + Math.sin(t * .9 + a.w) * S; }
          const h = rivals(p).reduce((m, q) => dist(q, a) * (1 + q.s.hide) < (m ? dist(m, a) * (1 + m.s.hide) : 1e9) ? q : m, null), seen = h && dist(h, a) < S * 2.5 * (1 - .6 * h.s.hide) * (active(h, 'hide') ? .3 : 1);
          if (seen) { pace = .74; gx = a.x + (a.x - h.x) * 2 + (W / 2 - a.x) * .5; gy = a.y + (a.y - h.y) * 2 + ((T + B) / 2 - a.y) * .5; }
        }
        const ex = gx - a.x, ey = gy - a.y, d = Math.hypot(ex, ey) || 1, v = a.daze > t || a.chew > t ? 0 : Math.min(run * pace * s.spd * blind * (active(a, 'dash') ? 1.8 : active(a, 'air') ? 1.4 : sleep ? .4 : 1), d * 7);
        a.vx += (ex / d * v - a.vx) * Math.min(1, dt * 9); a.vy += (ey / d * v - a.vy) * Math.min(1, dt * 9);
        if (during('sturm') && !s.grip) a.vx += V * 2.4 * Math.sin(evT * 1.1 + .5) * dt;
        a.x = clampX(a.x + a.vx * dt); a.y = clampY(a.y + a.vy * dt); if (Math.abs(a.vx) > 18) a.dir = a.vx > 0 ? 1 : -1;
      }
      if (p.hunter) {
        if (a.daze < t && a.chew < t) for (const f of rivals(p)) { const d = dist(a, f); if (active(a, 'grab') && f.safe < t && d < S * 2) { f.x += (a.x - f.x) * dt * 2; f.y += (a.y - f.y) * dt * 2; f.pull = a; } if (f.safe < t && d < S * .2 + reach * .8) { bite(a, f); break; } }
      } else for (const f of food) if (!f.dead) { const d = dist(a, f); if (d < reach * (plant ? 1.15 : 1)) eat(a, f); else if (active(a, 'grab') && d < reach * 2.2) { f.pull = a; f.pullT = t; const v = V * .8 * dt / d; f.x += (a.x - f.x) * v; f.y += (a.y - f.y) * v; } }
      // Energie: Hunger, Licht und Wetter
      let use = (p.hunter ? .04 : p.ai ? .03 : .048) * s.up * (sleep ? 0 : 1), hurt = '';
      if (during('kalt')) { use += .17 * (1 - s.cold); hurt = 'froze'; } if (during('hitze')) { use += .17 * (1 - Math.max(-.6, s.dry)); hurt = 'dried'; }
      if (s.light) { const n = s.light * (during('licht') ? 3 : during('nacht') ? 0 : 1) * dt; a.e += n; note(a, 'light', n); } if (plant) a.e += (during('licht') ? .03 : during('nacht') ? 0 : .012) * dt;
      a.e -= use * dt; if (hurt && (hurt === 'froze' ? s.cold : s.dry) > .4) note(a, hurt === 'froze' ? 'cold' : 'dry', dt); if (during('nacht') && s.dark > .3) note(a, 'dark', dt);
      if (a.e <= 0) { if (lose(a, hurt || 'starved')) burst(a.x, a.y, 's', 5); } else if (a.e >= s.love && t > a.born + 1.2) breed(a);
    });
    if (plant) for (const f of food) if (!f.dead && dist(p.cur, f) < S * .7) { const a = p.fam.reduce((m, q) => dist(q, f) / q.s.reach < dist(m, f) / m.s.reach ? q : m); f.pull = a; eat(a, f); bits.push({ line: [f.x, f.y, a.x, a.y], x: 0, y: 0, vx: 0, vy: 0, t: 0, f: 'l' }); }
    if (!p.ai) for (const b of bubbles) if (!b.dead && (plant ? dist(p.cur, b) < S * .8 : p.fam.some(a => dist(a, b) < S * .75))) {
      // Mutation: die nächsten Tiere bekommen das neue Gen
      b.dead = true; Sound.yes(); burst(b.x, b.y, 'h', 6);
      p.fam.filter(a => !a.genes.includes(b.i) && a.genes.length < 3).sort((x, y) => dist(x, b) - dist(y, b)).slice(0, 2).forEach(a => { a.genes = [b.i, ...a.genes.filter(k => SLOT[k] !== SLOT[b.i])]; a.s = statsOf(p.base, a.genes, mode); a.look = look(p.kin, merge(p.base, a.genes)); a.act = GENE[b.i].act; a.tool = b.i; a.safe = t + 1.5; a.glow = t; });
      say(b, GENE[b.i].n + '!', '#ffe45c'); tally();
    }
  }
  function updateFoe(h, dt) {
    h.stun -= dt; h.chew -= dt; h.flee = (h.flee || 0) - dt;
    let prey1, best = 1e9, raw, rawD = 1e9;
    for (const a of all()) { if (a.safe > t) continue; const d = dist(a, h), hide = active(a, 'hide') || active(a, 'sleep') ? .95 : a.s.hide; if (d < rawD) { rawD = d; raw = a; } const k = d / Math.max(.12, 1 - hide); if (k < best) { best = k; prey1 = a; } }
    if (raw && raw !== prey1 && raw.s.hide > .15 && rawD < S * 2 && t > hideT) { hideT = t + 1; credit(raw, 'hide'); say(raw, 'Übersehen!'); }
    let v = V * (during('jagd') ? .32 : plant ? .2 : .25), tx = W / 2, ty = B; if (prey1) { tx = prey1.x; ty = prey1.y; } if (h.flee > 0) { tx = 2 * h.x - tx; ty = 2 * h.y - ty; v *= 1.5; }
    if (h.stun > 0 && !(h.flee > 0) || h.chew > 0) v = 0;
    const d = Math.hypot(tx - h.x, ty - h.y) || 1; h.vx += ((tx - h.x) / d * v - h.vx) * dt * 2.8; h.vy += ((ty - h.y) / d * v - h.vy) * dt * 2.8;
    h.x += h.vx * dt; if (h.x > S * .8 && h.x < W - S * .8) h.in = true; if (h.in && !h.leave) h.x = Math.max(S * .75, Math.min(W - S * .75, h.x)); h.y = clampY(h.y + h.vy * dt); if (Math.abs(h.vx) > 8) h.dir = h.vx > 0 ? 1 : -1;
    if (h.stun > 0 || h.chew > 0 || !prey1 || dist(prey1, h) > S * .8) return;
    const a = prey1, s = a.s; a.safe = t + 1.3;
    if (active(a, 'guard') || active(a, 'big') || active(a, 'air')) { credit(a, active(a, 'air') ? 'air' : 'arm'); stun(h, 1.5); say(a, 'Geschützt!'); }
    else if (R() < s.scare) { credit(a, 'scare'); h.stun = .1; h.flee = 2; Sound.boing(); say(a, 'Buh!', '#ffe45c'); }
    else if (R() < s.air) { credit(a, 'air'); h.chew = .8; Sound.whoosh(); say(a, 'Entwischt!'); a.hop = t; }
    else if (R() < s.arm) { credit(a, 'arm'); stun(h, 1.4); say(a, 'Aua, hart!'); }
    else if (lose(a, 'caught')) { h.chew = 1.1; Sound.hm(); shake = calm ? 0 : .2; burst(a.x, a.y, 's', 8); }
  }
  const addFoe = () => foes.push({ x: foes.length % 2 ? W + S * 1.4 : -S * 1.4, y: clampY(T + R() * (B - T)), vx: 0, vy: 0, stun: 0, chew: 0, dir: 1 });
  function update(dt) {
    t += dt; shake = Math.max(0, shake - dt); ui.time(Math.min(1, t / ROUND)); if (over) return;
    evT += dt; if (ev && evT > evLen) { ev = null; ui.event(null); if (foes.length > 1) foes.length = 1; }
    if (queue.length && t > queue[0][1]) { ev = queue.shift()[0]; evT = 0; ui.event(ev); Sound.event(); if (ev === 'jagd') addFoe(); }
    if (mode === 'swim') T = T0 + (B - T0) * (during('hitze') ? .32 * Math.sin(Math.min(1, evT / evLen) * Math.PI) : 0); // bei Hitze sinkt das Wasser
    spawn -= dt; if (spawn < 0 && food.length < (two ? 20 : 15)) { addFood(); spawn = .36 * (two ? .6 : 1) * (during('fest') ? .3 : during('kalt') || during('hitze') ? 1.35 : 1); }
    if (hunt.length && t > hunt[0] && bubbles.length < 3) {
      hunt.shift(); const known = [...new Set([...humans.flatMap(p => p.base), ...humans.flatMap(p => p.fam.flatMap(a => a.genes)), ...bubbles.map(b => b.i)])], free = pool.filter(i => !known.includes(i)), i = free[R() * free.length | 0];
      if (i) { icon(i); bubbles.push({ i, ...spot([...humans.map(lead), ...bubbles]), born: t, w: R() * 9 }); }
    }
    for (const b of bubbles) { b.x = clampX(b.x + Math.cos(t * .9 + b.w) * S * .5 * dt); b.y = clampY(b.y + Math.sin(t * 1.3 + b.w) * S * .4 * dt); if (t - b.born > 8) b.dead = true; }
    for (const p of P) updatePlayer(p, dt);
    // Sind nur noch wenige Beutetiere da, wandern neue vom Rand ein
    for (const p of P) if (p.ai && p.fam.length < 6 && (p.come = (p.come || 0) + dt) > .8) { p.come = 0; const x = R() < .5 ? S * .5 : W - S * .5, a = make(p, { x, y: clampY(T + R() * (B - T)) }, p.fam.length ? [...p.fam[R() * p.fam.length | 0].genes] : [], .5); a.safe = t + 1; tally(); }
    for (const f of food) {
      if (plant && f.y < f.end) f.y += V * .3 * dt; if (during('sturm')) f.x += V * .25 * Math.sin(evT * 1.1 + .5) * dt;
      if (f.vx) { f.x += f.vx * dt; if (f.x < S * .4 || f.x > W - S * .4) f.vx *= -1; } f.x = clampX(f.x); if (!plant) f.y = Math.max(f.y, T + S * .3); if (t - f.born > f.life) f.dead = true;
    }
    for (const w of webs) { w.t += dt; for (const f of food) if (!f.dead && dist(f, w) < S * 1.3 && R() < dt * 2.5) !w.a.p.hunter && w.a.p.fam.length && eat(w.a.gone ? w.a.p.fam[0] : w.a, f); rivals(w.a.p).forEach(f => { if (dist(f, w) < S * 1.3) daze(f, .5); }); }
    for (const s of shots) { const d = dist(s, s.to) || 1, v = V * 1.5 * dt; if (d < Math.max(v, S * .5)) { s.dead = true; daze(s.to, 2); } else { s.x += (s.to.x - s.x) / d * v; s.y += (s.to.y - s.y) / d * v; } }
    if (!hunted && t > 1.8 && !foes.length) addFoe(); foes.forEach(h => updateFoe(h, dt));
    if (during('steine')) { rockT -= dt; if (rockT < 0) { rockT = .75; const a = all(), q = R() < .6 ? a[R() * a.length | 0] : spot(rocks); rocks.push({ x: q.x, y: q.y, t: 0 }); } }
    for (const r of rocks) { r.t += dt; if (r.t > 1.3 && !r.hit) { r.hit = true; burst(r.x, r.y, 'r', 8); for (const a of all()) if (dist(a, r) < S * .6 && a.safe < t) { if (active(a, 'guard') || active(a, 'air') || R() < Math.max(a.s.arm, a.s.air)) { credit(a, a.s.arm >= a.s.air ? 'arm' : 'air'); a.safe = t + 1; } else lose(a, 'rock'); } } }
    for (const [list, dead] of [[food, f => f.dead], [bubbles, b => b.dead], [webs, w => w.t > 4], [shots, s => s.dead], [rocks, r => r.t > 1.6]]) for (let i = list.length; i--;) if (dead(list[i])) list.splice(i, 1);
    if (t >= ROUND) { over = t; ev = null; ui.event(null); Sound.yes(); all().forEach(a => burst(a.x, a.y, 'h', 2)); }
  }
  cv.game = { P, food, foes, bubbles, rivals, fire, steer, lead, update, counts, get S() { return S; }, get T() { return T; }, get over() { return over; } }; // für Tests

  // ---- Zeichnen
  const disc = (x, y, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const img = (im, x, y, z, rot = 0) => { if (!im) return; g.save(); g.translate(x, y); g.rotate(rot); g.drawImage(im, -z / 2, -z / 2, z, z); g.restore(); };
  const line = (x, y, x2, y2, s, w, bend = 0) => { g.strokeStyle = s; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + x2) / 2 + bend, (y + y2) / 2 - bend, x2, y2); g.stroke(); };
  const heart = (x, y, s) => { g.fillStyle = '#ff4d67'; g.beginPath(); g.moveTo(x, y + s * .5); g.bezierCurveTo(x - s * 1.1, y - s * .2, x - s * .5, y - s * .9, x, y - s * .3); g.bezierCurveTo(x + s * .5, y - s * .9, x + s * 1.1, y - s * .2, x, y + s * .5); g.fill(); };
  const GRAB = { arme: '#ff7a5c', hand: '#a5764d', ruessel: '#4a2d4f', leitung: '#8fd6ff', bluete: '#ffd23f', nacht: '#ffe45c' }, HIDE = { panzer: 1, haus: 1, ei: 1, schnecke: 1 };
  function drawFood(f) {
    const r = S * (f.gold ? .36 : .26) * Math.min(1, .3 + (t - f.born) * 3), left = f.life - (t - f.born), y = f.y + (calm ? 0 : Math.sin(t * 4 + f.w) * 3);
    if (f.pullT > t - .1) line(f.pull.x, f.pull.y, f.x, y, GRAB[f.pull.tool] || '#fff', S * .1, S * .25);
    g.globalAlpha = left < 1 ? Math.max(0, left) : 1; disc(f.x, y, r * (f.gold ? 1.35 : 1.15), f.gold ? 'rgba(255,240,120,.85)' : 'rgba(255,255,255,.4)');
    g.save(); g.translate(f.x, y); if (f.vx < 0) g.scale(-1, 1); g.drawImage(prey, -r, -r, r * 2, r * 2); g.restore(); g.globalAlpha = 1;
  }
  function drawBeing(a) {
    const p = a.p, fade = a.gone ? Math.max(0, 1 - (t - a.gone) / .8) : 1, grow = Math.min(1, .35 + (t - a.born) / 1.1), z = S * grow * (p.hunter ? 1.25 : p.ai ? .9 : 1); if (!fade) return;
    const on = k => !a.gone && active(a, k), act = !a.gone && p.boost > 0, u = act ? 1 - p.boost / p.len : 0, wob = calm ? 0 : 1, icy = during('kalt') && a.s.cold < .5, weak = a.e < .22;
    const hop = a.hop && t - a.hop < .6 ? Math.sin((t - a.hop) / .6 * Math.PI) * S * .7 : 0, lift = hop + (on('air') ? Math.max(0, Math.sin(u * Math.PI)) ** .5 * S * .7 : 0);
    g.fillStyle = p.ai ? 'rgba(20,30,50,.18)' : PCOL[p.i] + '55'; g.strokeStyle = PCOL[p.i]; g.lineWidth = 2.5; g.beginPath(); g.ellipse(a.x, a.y + S * .4, z * .4, z * .13, 0, 0, 7); g.fill(); if (two) g.stroke();
    if (a.glow && t - a.glow < 1.5) disc(a.x, a.y, S * .7, 'rgba(255,228,92,.45)');
    g.save(); g.globalAlpha = fade * (on('hide') ? .35 : 1); g.translate(a.x + (icy && wob ? Math.sin(t * 45) * 2 : 0), a.y - lift + (wob && !plant ? Math.sin(t * 6 + a.w) * 3 : 0)); if (a.dir < 0) g.scale(-1, 1); g.rotate(wob * Math.sin(t * 5 + a.w) * .06);
    if (on('guard') && HIDE[a.tool] && icons[a.tool]?.im) { g.rotate(wob * Math.sin(t * 16) * .05); g.drawImage(icons[a.tool].im, -z * .55, -z * .55, z * 1.1, z * 1.1); }
    else {
      const k = on('big') ? 1.35 : on('snap') ? 1.18 : on('flash') ? 1.1 + Math.sin(t * 20) * .1 : 1, w = z * 1.5 * k, beat = act ? 1 : .35, L = a.look.main ? a.look : look(p.kin, p.base);
      if (L.back) { g.save(); if (L.air) g.scale(1, 1 + wob * Math.sin(t * (act ? 26 : 7)) * .2 * beat); else g.rotate(wob * Math.sin(t * (act ? 22 : 7) + a.w) * .16 * beat); g.drawImage(L.back, -w / 2, -w / 2, w, w); g.restore(); }
      if (L.main) g.drawImage(L.main, -w / 2, -w / 2, w, w);
    }
    g.restore(); if (a.gone) return;
    if (a.daze > t) for (let i = 0; i < 3; i++) { const w = t * 5 + i * 2.1; disc(a.x + Math.cos(w) * z * .35, a.y - z * .5 + Math.sin(w) * z * .1, 5, '#ffe45c'); }
    if (weak && !p.ai) { const y = a.y - S * .62; disc(a.x, y, S * .17, '#fff'); g.fillStyle = '#c9303b'; g.font = `800 ${S * .26}px Grandstander,sans-serif`; g.textAlign = 'center'; g.fillText('!', a.x, y + S * .1); g.textAlign = 'start'; }
    if (on('guard') && !HIDE[a.tool]) { g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.arc(a.x, a.y, S * .6, 0, 7); g.stroke(); }
    if (on('dash')) for (const q of [-.18, .12]) line(a.x - a.vx * .08, a.y + q * S, a.x - a.vx * .18, a.y + q * S, 'rgba(255,255,255,.8)', 4);
    if (on('make')) { g.fillStyle = `rgba(255,236,130,${.4 * (1 - u)})`; g.beginPath(); g.moveTo(a.x - S * .15, 0); g.lineTo(a.x + S * .15, 0); g.lineTo(a.x + S * .5, a.y + S * .4); g.lineTo(a.x - S * .5, a.y + S * .4); g.fill(); }
    if (on('sleep')) { g.fillStyle = '#fff'; g.font = `800 ${S * .3}px Grandstander,sans-serif`; g.fillText('Z', a.x + S * (.3 + u * .3), a.y - S * (.4 + u * .5)); }
  }
  function drawFoe(h) {
    const z = S * (plant ? 1.25 : 1.65), s = h.stun > 0, y = h.y + (calm ? 0 : Math.sin(t * 7) * 3), x = h.x + (s && !calm ? Math.sin(t * 40) * 4 : 0);
    disc(x, y, z * .52, s ? 'rgba(255,255,255,.35)' : 'rgba(255,70,70,.3)');
    g.save(); g.translate(x, y); if ((h.dir < 0) !== (h.flee > 0 && Math.abs(h.vx) < 8)) g.scale(-1, 1); g.rotate(calm ? 0 : Math.sin(t * (h.chew > 0 ? 18 : 6)) * .06); g.drawImage(foePic, -z / 2, -z / 2, z, z); g.restore();
    if (s) for (let i = 0; i < 3; i++) { const w = t * 5 + i * 2.1; disc(x + Math.cos(w) * z * .4, y - z * .5 + Math.sin(w) * z * .1, 6, '#ffe45c'); }
  }
  const dark = document.createElement('canvas'), flakes = Array.from({ length: 44 }, () => [R(), R(), .5 + R()]);
  function weather(front) {
    const k = ev ? Math.min(1, evT * 1.5, (evLen - evT) * 1.5) : 0, wash = f => { g.fillStyle = f; g.fillRect(-20, -20, W + 40, H + 40); }; if (k <= 0) return;
    if (!front) {
      if (ev === 'hitze') { if (mode === 'swim') { g.fillStyle = '#ecc98a'; g.beginPath(); g.moveTo(-20, -20); for (let x = -20; x <= W + 40; x += 20) g.lineTo(x, T - 4 + (calm ? 0 : Math.sin(x / 45 + t * 2) * 6)); g.lineTo(W + 40, -20); g.fill(); } wash(`rgba(255,130,30,${.24 * k})`); }
      if (ev === 'kalt') wash(`rgba(170,220,255,${.34 * k})`); if (ev === 'steine') wash(`rgba(60,50,90,${.35 * k})`); if (ev === 'jagd') wash(`rgba(150,20,40,${.18 * k})`);
      if (ev === 'licht') for (let i = 0; i < 5; i++) { const x = W * i / 4 + Math.sin(t + i) * 30; g.fillStyle = `rgba(255,236,130,${.3 * k})`; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + W * .09, 0); g.lineTo(x - W * .1, H); g.lineTo(x - W * .28, H); g.fill(); }
      return;
    }
    if (ev === 'kalt') for (const f of flakes) disc((f[0] * W + t * 20 * f[2]) % W, (f[1] * H + t * 60 * f[2]) % H, 3 * f[2] + 1.5, 'rgba(255,255,255,.9)');
    if (ev === 'sturm') for (const f of flakes) { const x = ((f[0] * W + Math.cos(evT * 1.1 + .5) * -W * .9 * f[2]) % W + W) % W; line(x, f[1] * H, x + 40 * f[2], f[1] * H, `rgba(255,255,255,${.55 * k})`, 3); }
    if (ev === 'nacht') { // Tiere mit guten Augen sehen im Dunkeln mehr
      dark.width = W / 2; dark.height = H / 2; const n = dark.getContext('2d'); n.scale(.5, .5); n.fillStyle = `rgba(10,14,48,${.66 * k})`; n.fillRect(0, 0, W, H); n.globalCompositeOperation = 'destination-out';
      for (const p of humans) for (const a of plant ? [p.cur, ...p.fam] : p.fam) { const r = S * (.8 + 1.1 * (a.s?.dark || 0)), q = n.createRadialGradient(a.x, a.y, r * .5, a.x, a.y, r); q.addColorStop(0, '#000'); q.addColorStop(1, 'transparent'); n.fillStyle = q; n.beginPath(); n.arc(a.x, a.y, r, 0, 7); n.fill(); }
      g.drawImage(dark, 0, 0, W, H);
    }
  }
  function draw() {
    g.clearRect(0, 0, W, H); g.save(); if (shake) g.translate((R() - .5) * 12, (R() - .5) * 12); weather(false);
    for (const w of webs) { g.globalAlpha = Math.min(1, (4 - w.t) * 2); img(icons.faden?.im, w.x, w.y, S * 2.6 * Math.min(1, w.t * 5)); g.globalAlpha = 1; }
    for (const r of rocks) { const u = Math.min(1, r.t / 1.3); g.fillStyle = `rgba(20,20,50,${.2 + .35 * u})`; g.beginPath(); g.ellipse(r.x, r.y + S * .3, S * .6 * (.5 + u * .5), S * .24 * (.5 + u * .5), 0, 0, 7); g.fill(); }
    food.forEach(drawFood); gone.filter(a => t - a.gone < .8).forEach(drawBeing); all().sort((a, b) => a.y - b.y).forEach(drawBeing); foes.forEach(drawFoe);
    for (const s of shots) { disc(s.x, s.y, S * .18, '#6f7a8c'); disc(s.x - 4, s.y - 5, S * .06, '#c9d2de'); }
    weather(true);
    for (const b of bubbles) { const r = S * .5 * Math.min(1, (t - b.born) * 3), y = b.y + (calm ? 0 : Math.sin(t * 3 + b.w) * 5); g.globalAlpha = Math.min(1, 8 - (t - b.born)); disc(b.x, y, r * 1.35, 'rgba(255,228,92,.4)'); disc(b.x, y, r, '#fff'); g.strokeStyle = '#a52be6'; g.lineWidth = 5; g.setLineDash([12, 8]); g.lineDashOffset = -t * 30; g.beginPath(); g.arc(b.x, y, r, 0, 7); g.stroke(); g.setLineDash([]); img(icons[b.i]?.im, b.x, y, r * 1.4); g.globalAlpha = 1; }
    if (plant) for (const p of humans) { const r = S * .38 + (calm ? 0 : Math.sin(t * 6) * 2); disc(p.cur.x, p.cur.y, r + 6, PCOL[p.i]); disc(p.cur.x, p.cur.y, r, '#fff'); img(prey, p.cur.x, p.cur.y, r * 1.4); }
    for (const r of rocks) if (r.t < 1.3) { const u = 1 - r.t / 1.3, x = r.x - u * W * .3, y = r.y - u * H; line(x - S * .5, y - S * 1.1, x, y, '#ffb52e', S * .3); disc(x, y, S * .27, '#6d5145'); disc(x - 5, y - 6, S * .08, '#8f6f5f'); }
    if (!plant && !over) for (const p of humans) if (p.moved) { g.strokeStyle = two ? PCOL[p.i] : 'rgba(255,255,255,.75)'; g.lineWidth = 4; g.setLineDash([10, 10]); g.lineDashOffset = -t * 30; g.beginPath(); g.arc(p.target.x, p.target.y, S * .6, 0, 7); g.stroke(); g.setLineDash([]); }
    if (two && cfg.touch && !over) for (const p of humans) { // Steuerknüppel: erst als Hinweis, dann unter dem Finger
      const k = p.stick; if (!k && p.moved && t > 5) continue; const sway = k || calm ? 0 : Math.sin(t * 3) * 20, x = k ? k.x : W * (p.i ? .72 : .28), y = k ? k.y : H - 110;
      g.globalAlpha = k ? .8 : .6; disc(x, y, 62, 'rgba(255,255,255,.35)'); g.strokeStyle = PCOL[p.i]; g.lineWidth = 6; g.beginPath(); g.arc(x, y, 62, 0, 7); g.stroke(); disc(x + (k ? k.dx * 46 : sway), y + (k ? k.dy * 46 : 0), 28, PCOL[p.i]); g.globalAlpha = 1;
    }
    for (const b of bits) {
      g.globalAlpha = Math.max(0, 1 - b.t / (b.f === 't' ? 1.1 : .8));
      if (b.f === 'h') heart(b.x, b.y, 11); else if (b.f === 'l') line(...b.line, '#fff3b8', 6, 30); else if (b.f === 't') { g.font = `800 ${Math.max(17, S * .27)}px Grandstander,sans-serif`; g.textAlign = 'center'; g.lineWidth = 6; g.lineJoin = 'round'; g.strokeStyle = INK; g.strokeText(b.text, b.x, b.y); g.fillStyle = b.col; g.fillText(b.text, b.x, b.y); g.textAlign = 'start'; } else disc(b.x, b.y, b.f === 'r' ? 7 : 4, b.f === 'r' ? '#6d5145' : '#fff6b8');
    } g.globalAlpha = 1;
    if (two) for (const p of humans) { const L = lead(p), y = L.y - S * .85; disc(L.x, y, 15, PCOL[p.i]); g.fillStyle = '#fff'; g.font = '800 19px Grandstander,sans-serif'; g.textAlign = 'center'; g.fillText(p.i + 1, L.x, y + 7); g.textAlign = 'start'; }
    g.restore();
  }
  return new Promise(done => {
    let last;
    const frame = ts => {
      if (!alive()) return off();
      const dt = Math.min(.05, (ts - (last ?? ts)) / 1000); last = ts;
      update(dt); for (const b of bits) { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.f !== 't' && b.f !== 'l') b.vy += 260 * dt; } for (let i = bits.length; i--;) if (bits[i].t > (bits[i].f === 't' ? 1.1 : .8)) bits.splice(i, 1);
      draw(); if (over && t - over > 1.2) { off(); done(P.map(counts)); } else requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
}
