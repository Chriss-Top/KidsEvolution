// Die Spielrunde: Das Kind führt seine Familie, sammelt Futter und weicht Gefahren aus.
// Die gewählte Eigenschaft bestimmt, wie gut das geht. Eine passende Eigenschaft gibt Tempo, Reichweite oder Schutz.
const GOAL = 10;
const POWER = {
  geissel: 'speed', kopf: 'speed', stab: 'speed', flossen: 'speed', fluegel: 'speed', glocke: 'speed', sprung: 'speed', lunge: 'speed', zaehne: 'speed', flughaut: 'speed', klettern: 'speed', luft: 'speed',
  sonne: 'magnet', arme: 'magnet', ruessel: 'magnet', hand: 'magnet', faden: 'magnet', nacht: 'magnet', gehirn: 'magnet', leitung: 'magnet', samen: 'magnet', zapfen: 'magnet', apfel: 'magnet', bluete: 'magnet', wachs: 'magnet',
  gross: 'shield', team: 'shield', panzer: 'shield', haus: 'shield', ei: 'shield', fell: 'shield', feder: 'shield',
};
const spriteCache = {};
function sprite(kind, k) {
  return spriteCache[kind + k] ??= new Promise(ok => {
    const im = new Image(); im.onload = im.onerror = () => ok(im);
    im.src = 'data:image/svg+xml,' + encodeURIComponent(svg((kind === 'art' ? ART : ICON)[k](), 'width="320" height="320"'));
  });
}
// Ergebnis: Größe der Familie am Ende. ui.count(mit, ohne), ui.time(0…1), ui.charge(0…1), ui.power = Knopf
async function runGame(cv, from, opt, ui, alive, easy) {
  const node = TREE[from], good = !!opt.to, fx = node.fx, mode = node.mode, plant = mode === 'grow';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, power = good ? POWER[opt.i] : 'none';
  const pickArt = fx === 'flowers' ? 'bluete' : from === 'affe' || from === 'insekt' ? 'apfel' : fx === 'wind' ? 'samen' : fx === 'sun' ? 'sonne' : null;
  const [old, icon, neu, pick, bug] = await Promise.all([sprite('art', from), sprite('icon', opt.i), good ? sprite('art', opt.to) : null, pickArt && sprite('icon', pickArt), sprite('art', 'insekt')]);
  if (!alive()) return 0;
  const g = cv.getContext('2d'), R = Math.random, LEN = good ? 26 : 15, dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  let W, H, S, T, B, V, T0;
  const fit = () => {
    const d = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
    T = cv.parentElement.querySelector('.tally').getBoundingClientRect().bottom + 8; B = H - 8;
    if (mode === 'walk' || plant) T = Math.max(T, H * .36);
    T0 = T; V = Math.sqrt(W * (B - T)); S = Math.max(50, Math.min(116, V * .14));
  };
  fit();
  const clampX = x => Math.max(S * .45, Math.min(W - S * .45, x)), clampY = y => Math.max(T + S * .4, Math.min(B - S * .45, y));
  const spot = (list, x0 = .08, x1 = .92) => {
    let best, far = -1;
    for (let i = 0; i < 20; i++) { const q = { x: clampX(W * (x0 + R() * (x1 - x0))), y: clampY(T + R() * (B - T)) }, d = Math.min(1e9, ...list.map(a => dist(a, q))) - (q.x > W - 150 && q.y > H - 160 ? 1e10 : 0); if (d > far || !best) { far = d; best = q; } }
    return best;
  };
  // fam = eigene Familie, riv = die anderen ohne Eigenschaft
  const fam = [], riv = [], gone = [], food = [], bits = [], rocks = [], bugs = [];
  let hunter = null, t = 0, eaten = 0, boost = 0, charge = 1, safe = 0, shake = 0, spawn = 0, rockT = 1.2, bugT = 3, rivT = 0, moved = false, ended = 0;
  const target = { x: W / 2, y: (T + B) / 2 }, keys = {};
  const being = (q, type) => ({ x: q.x, y: q.y, vx: 0, vy: 0, born: t, w: R() * 9, dir: 1, type });
  for (let i = 0; i < 2; i++) fam.push(being(plant ? spot(fam, .3, .7) : { x: W / 2 + (i - .5) * S, y: target.y }, 0));
  for (let i = 0; i < 5; i++) riv.push(being(spot([...fam, ...riv]), 0));
  const count = () => ui.count(fam.length, riv.length); count();
  const burst = (x, y, f, n = 6) => { for (let i = 0; i < n; i++) bits.push({ x, y, vx: (R() - .5) * 220, vy: -60 - R() * 160, t: 0, f }); };
  function baby(at) {
    // Die Kinder erben die Eigenschaft. Spätere Kinder sehen schon wie die neue Lebensform aus.
    const q = plant ? spot([...fam, ...riv]) : { x: at.x + (R() - .5) * S, y: at.y + (R() - .5) * S * .5 };
    fam.push(being(q, good && fam.length >= 5 ? 1 : 0)); burst(q.x, q.y, 'h', 4); Sound.baby(fam.length); count();
    if (fam.length >= GOAL && !ended) { ended = t; Sound.yes(); fam.forEach(a => burst(a.x, a.y, 'h', 3)); }
  }
  function eat(f, by) {
    f.dead = true; burst(f.x, f.y, 's', f.gold ? 10 : 4); Sound.pop();
    eaten += f.gold ? 3 : 1; const cost = good ? 2 : 3;
    while (eaten >= cost && !ended) { eaten -= cost; baby(by); }
  }
  function hurt(a) {
    if (safe > t || ended) return;
    safe = t + 1.4; shake = calm ? 0 : .3; Sound.hm(); burst(a.x, a.y, 's', 8);
    if (fam.length > 1) { fam.splice(fam.indexOf(a), 1); a.gone = t; gone.push(a); count(); }
  }
  const hint = () => { moved = true; };
  const shoo = q => { const b = bugs.find(b => !b.off && dist(b, q) < S * .75); if (b) { b.off = true; Sound.tap(); burst(b.x, b.y, 's', 6); } return b; };
  const at = ev => { const r = cv.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; };
  const down = ev => {
    ev.preventDefault(); hint(); const q = at(ev);
    if (shoo(q)) return;
    if (plant) { const f = food.filter(f => !f.dead && dist(f, q) < S * (good ? .75 : .5)).sort((a, b) => dist(a, q) - dist(b, q))[0]; if (f) eat(f, f); }
    else Object.assign(target, q);
  };
  const move = ev => { if (!plant && (ev.pointerType === 'mouse' || ev.buttons)) { hint(); Object.assign(target, at(ev)); } };
  const fire = () => {
    if (charge < 1 || ended) return; hint(); charge = 0;
    if (power === 'none') { Sound.puff(); fam.forEach(a => burst(a.x, a.y, 's', 2)); return; }
    boost = power === 'shield' ? 3.4 : 2; Sound.whoosh();
  };
  const key = ev => {
    const k = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd' }[ev.key];
    if (k) { ev.preventDefault(); keys[k] = ev.type === 'keydown'; hint(); }
    else if (ev.key === ' ' && ev.type === 'keydown' && !ev.repeat) { ev.preventDefault(); fire(); }
  };
  const power1 = ev => { ev.preventDefault(); fire(); };
  cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); ui.power.addEventListener('pointerdown', power1);
  addEventListener('keydown', key); addEventListener('keyup', key); addEventListener('resize', fit);
  const off = () => { removeEventListener('keydown', key); removeEventListener('keyup', key); removeEventListener('resize', fit); };
  cv.game = { fam, riv, food, bugs, rocks, target, fire, eat, shoo, get hunter() { return hunter; } }; // für Tests

  const falls = fx === 'dry' || fx === 'wind' || plant, drift = from === 'kugel' || fx === 'wave';
  // Treibendes und fallendes Futter kommt nie direkt auf die Familie zu, sonst müsste man nichts tun
  function addFood() {
    const gold = R() < .12, lane = (fam[0].y - T) / (B - T) + .28 + R() * .44, q = drift ? { x: W + 20, y: clampY(T + lane % 1 * (B - T)) } : spot([...food, ...(plant ? [] : fam)]);
    if (falls && !plant && Math.abs(q.x - fam[0].x) < W * .25) q.x = clampX((q.x + W * .45) % W);
    food.push({ ...q, end: q.y, y: falls ? -30 : q.y, gold, born: t, w: R() * 9, life: (falls ? 6 : 9) * (good ? 1 : .6) });
  }
  function update(dt) {
    t += dt; boost = Math.max(0, boost - dt); shake = Math.max(0, shake - dt); charge = Math.min(1, charge + dt / 5); ui.charge(boost ? 0 : charge); ui.time(Math.min(1, t / LEN));
    const speed = V * (good ? .55 : .24) * (boost && power === 'speed' ? 2 : 1), reach = S * (good ? .55 : .36) * (power === 'magnet' ? 1.35 : 1);
    if (keys.l || keys.r || keys.u || keys.d) { target.x += ((keys.r ? 1 : 0) - (keys.l ? 1 : 0)) * speed * 1.3 * dt; target.y += ((keys.d ? 1 : 0) - (keys.u ? 1 : 0)) * speed * 1.3 * dt; }
    if (fx === 'drain') T = T0 + (B - T0) * .5 * Math.min(1, t / LEN); // der Wasserspiegel sinkt
    target.x = clampX(target.x); target.y = clampY(target.y);
    spawn -= dt; if (spawn < 0 && food.length < 12) { addFood(); spawn = (good ? .42 : .7) * (easy ? .6 : 1); }
    if (!plant) fam.forEach((a, i) => {
      const n = i ? .55 * Math.sqrt(i) : 0, gx = target.x + Math.cos(i * 2.4) * n * S, gy = target.y + Math.sin(i * 2.4) * n * S * .8, dx = gx - a.x, dy = gy - a.y, d = Math.hypot(dx, dy) || 1;
      const v = Math.min(speed * (1 - i * .025), d * 7); a.vx += (dx / d * v - a.vx) * Math.min(1, dt * 9); a.vy += (dy / d * v - a.vy) * Math.min(1, dt * 9);
      if (fx === 'wave') a.vx += Math.sin(t * 1.6) * V * (good ? .5 : 2) * dt;
      a.x = clampX(a.x + a.vx * dt); a.y = clampY(a.y + a.vy * dt); if (Math.abs(a.vx) > 18) a.dir = a.vx > 0 ? 1 : -1;
    });
    for (const a of riv) {
      if (plant) continue;
      a.vx += (R() - .5) * 260 * dt; a.vy += (R() - .5) * 180 * dt; const v = Math.hypot(a.vx, a.vy); if (v > 55) { a.vx *= 55 / v; a.vy *= 55 / v; }
      for (const b of riv) if (a !== b && dist(a, b) < S) { a.vx += (a.x - b.x) * dt * 2; a.vy += (a.y - b.y) * dt * 2; }
      const x = a.x + a.vx * dt, y = a.y + a.vy * dt; a.x = clampX(x); a.y = clampY(y); if (a.x !== x) a.vx *= -1; if (a.y !== y) a.vy *= -1;
      if (Math.abs(a.vx) > 8) a.dir = a.vx > 0 ? 1 : -1;
      const f = food.find(f => !f.dead && dist(f, a) < S * .35); if (f) f.dead = true;
    }
    // Wer die Eigenschaft nicht hat, wird mit der Zeit weniger. Hilft sie nicht, ist es umgekehrt.
    rivT += dt; if (rivT > (good ? 3.4 : 4) && !ended) { rivT = 0; if (good) { if (riv.length) { const a = riv.pop(); a.gone = t; gone.push(a); } } else riv.push(being(spot([...fam, ...riv]), 0)); count(); }
    for (const f of food) {
      if (falls && f.y < f.end) f.y += V * .3 * dt * (fx === 'wind' ? .8 : 1); if (fx === 'wind' && f.y < f.end) f.x = clampX(f.x + Math.sin(t * 2 + f.w) * 60 * dt);
      if (fx === 'drain') f.y = Math.max(f.y, T + S * .3);
      if (drift) f.x -= V * .2 * dt;
      if (boost && power === 'magnet') { const a = fam.reduce((m, q) => dist(q, f) < dist(m, f) ? q : m), d = dist(a, f) || 1, v = Math.min(d / dt, V * 1.5); f.x += (a.x - f.x) / d * v * dt; f.y += (a.y - f.y) / d * v * dt; }
      if (t - f.born > f.life || f.x < -30) f.dead = true;
      if (f.dead) continue;
      const a = (!plant || boost && power === 'magnet') && fam.find(a => dist(a, f) < reach); if (a) eat(f, a);
    }
    for (let i = food.length; i--;) if (food[i].dead) food.splice(i, 1);
    if ((fx === 'hunter' || fx === 'night') && t > 1.6) {
      hunter ??= { x: -S, y: (T + B) / 2, vx: 0, vy: 0, stun: 0 };
      const h = hunter, a = fam[0], wide = Math.sin(t * .9) > -.55, v = V * (easy ? .14 : .2) + (good ? 0 : V * .08), d = dist(a, h) || 1, aim = h.stun > 0 ? -1.6 : wide ? 1 : .15;
      h.stun -= dt; h.vx += ((a.x - h.x) / d * v * aim - h.vx) * dt * 2.4; h.vy += ((a.y - h.y) / d * v * aim - h.vy) * dt * 2.4; h.x += h.vx * dt; h.y = clampY(h.y + h.vy * dt); h.x = Math.max(-S * 1.5, Math.min(W + S * 1.5, h.x));
      const hit = fam.find(q => dist(q, h) < S * .78);
      if (hit && h.stun <= 0) { if (boost && power === 'shield') { h.stun = 1.6; Sound.boing(); burst(h.x, h.y, 's', 12); } else { hurt(hit); h.stun = 1.3; } }
    }
    if (fx === 'comet') {
      rockT -= dt; if (rockT < 0) { rockT = easy ? 1.5 : 1; const q = R() < .5 ? target : spot(rocks); rocks.push({ x: q.x, y: q.y, t: 0 }); }
      for (const r of rocks) { r.t += dt; if (r.t > 1.3 && !r.hit) { r.hit = true; const a = fam.find(a => dist(a, r) < S * .6); if (a) hurt(a); burst(r.x, r.y, 'r', 8); } }
      for (let i = rocks.length; i--;) if (rocks[i].t > 1.6) rocks.splice(i, 1);
    }
    if (plant) {
      bugT -= dt; if (bugT < 0 && bugs.length < 2) { bugT = easy ? 6 : 4; const l = R() < .5; bugs.push({ x: l ? -S : W + S, y: clampY(T + R() * (B - T)), dir: l ? 1 : -1 }); }
      for (const b of bugs) { const a = fam.reduce((m, q) => dist(q, b) < dist(m, b) ? q : m), d = dist(a, b) || 1; if (b.off) { b.y -= V * 1.4 * dt; b.spin = (b.spin || 0) + dt * 12; } else { b.x += (a.x - b.x) / d * V * .13 * dt; b.y += (a.y - b.y) / d * V * .13 * dt; b.dir = a.x > b.x ? 1 : -1; if (d < S * .5) { hurt(a); b.off = true; } } }
      for (let i = bugs.length; i--;) if (bugs[i].y < -S * 2) bugs.splice(i, 1);
    }
  }
  const disc = (x, y, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const heart = (x, y, s) => { g.fillStyle = '#ff4d67'; g.beginPath(); g.moveTo(x, y + s * .5); g.bezierCurveTo(x - s * 1.1, y - s * .2, x - s * .5, y - s * .9, x, y - s * .3); g.bezierCurveTo(x + s * .5, y - s * .9, x + s * 1.1, y - s * .2, x, y + s * .5); g.fill(); };
  function drawFood(f) {
    const r = S * (f.gold ? .3 : .21) * Math.min(1, .3 + (t - f.born) * 3), left = f.life - (t - f.born), y = f.y + (calm ? 0 : Math.sin(t * 4 + f.w) * 3);
    g.globalAlpha = left < 1 ? Math.max(0, left) : 1;
    if (f.gold) disc(f.x, y, r * 1.35, 'rgba(255,255,255,.55)');
    if (pick) { g.drawImage(pick, f.x - r * 1.2, y - r * 1.2, r * 2.4, r * 2.4); }
    else if (fx === 'dry') { g.fillStyle = '#1f86dd'; g.beginPath(); g.moveTo(f.x, y - r * 1.5); g.bezierCurveTo(f.x + r * .5, y - r * .7, f.x + r, y - r * .2, f.x + r, y + r * .2); g.arc(f.x, y + r * .2, r, 0, Math.PI); g.bezierCurveTo(f.x - r, y - r * .2, f.x - r * .5, y - r * .7, f.x, y - r * 1.5); g.fill(); disc(f.x - r * .35, y + r * .1, r * .28, '#c5e8ff'); }
    else { disc(f.x, y + 2, r, '#d98a00'); disc(f.x, y, r * .94, f.gold ? '#fff06a' : '#ffd23f'); disc(f.x - r * .3, y - r * .3, r * .28, '#fffbe0'); }
    g.globalAlpha = 1;
  }
  function drawBeing(a, mine) {
    const grow = Math.min(1, .3 + (t - a.born) / .7), fade = a.gone ? Math.max(0, 1 - (t - a.gone) / .8) : 1, z = S * grow * (mine ? 1.08 : .92); if (!fade) return;
    if (mine) { g.fillStyle = 'rgba(255,210,63,.42)'; g.beginPath(); g.ellipse(a.x, a.y, z * .56, z * .5, 0, 0, 7); g.fill(); }
    g.save(); g.globalAlpha = fade * (mine ? (safe > t && t % .24 < .12 ? .45 : 1) : .8); g.translate(a.x, a.y + (calm || plant ? 0 : Math.sin(t * 6 + a.w) * 3)); if (a.dir < 0) g.scale(-1, 1); g.rotate(calm ? 0 : Math.sin(t * 5 + a.w) * .07);
    g.drawImage(mine && a.type ? neu : old, -z / 2, -z / 2, z, z); g.restore();
    if (mine && !a.type && !a.gone) { const r = S * .17 * grow, x = a.x + z * .36, y = a.y - z * .36; disc(x, y, r + 3, '#ffb300'); disc(x, y, r, '#fff'); g.drawImage(icon, x - r * .8, y - r * .8, r * 1.6, r * 1.6); }
  }
  function drawHunter(h) {
    const s = S * 1.05, m = .28 + .22 * Math.sin(t * 8); g.save(); g.translate(h.x, h.y); if (h.vx < 0 !== h.stun > 0) g.scale(-1, 1); if (h.stun > 0 && !calm) g.rotate(Math.sin(t * 20) * .15);
    g.fillStyle = g.strokeStyle = '#28305f';
    if (mode === 'walk') { // Raubtier mit Beinen, Ohren und Schwanz
      g.lineCap = 'round'; g.lineWidth = s * .2; for (const [x, q] of [[-.5, 0], [-.2, 2], [.2, 1], [.48, 3]]) { g.beginPath(); g.moveTo(x * s, s * .3); g.lineTo(x * s + Math.sin(t * 9 + q * 1.6) * s * .14, s * .82); g.stroke(); }
      g.lineWidth = s * .15; g.beginPath(); g.moveTo(-s * .7, 0); g.quadraticCurveTo(-s * 1.2, 0, -s * 1.15, -s * .5); g.stroke();
      for (const x of [-.22, .2]) { g.beginPath(); g.moveTo(s * (x - .16), -s * .45); g.lineTo(s * (x - .02), -s * .95); g.lineTo(s * (x + .2), -s * .42); g.fill(); }
    } else {
      g.beginPath(); g.moveTo(-s * .5, 0); g.quadraticCurveTo(-s * 1.1, -s * .2, -s * 1.25, -s * .55); g.quadraticCurveTo(-s, 0, -s * 1.25, s * .55); g.quadraticCurveTo(-s * 1.1, s * .2, -s * .5, 0); g.fill();
      g.beginPath(); g.moveTo(-s * .3, -s * .4); g.quadraticCurveTo(0, -s * 1.05, s * .3, -s * .4); g.fill();
    }
    g.beginPath(); g.ellipse(0, 0, s * .82, s * .58, 0, 0, 7); g.fill();
    g.fillStyle = '#ff6b7d'; g.beginPath(); g.moveTo(s * .2, s * .12); g.arc(s * .2, s * .12, s * .58, -m, m); g.fill(); g.fillStyle = '#fff'; for (const q of [-1, 1]) { g.beginPath(); g.moveTo(s * .52, s * .12 + q * m * s * .32); g.lineTo(s * .62, s * .12 + q * m * s * .1); g.lineTo(s * .7, s * .12 + q * m * s * .45); g.fill(); }
    disc(s * .22, -s * .22, s * .17, fx === 'night' ? '#ffe45c' : '#fff'); disc(s * .27, -s * .21, s * .1, INK); g.strokeStyle = '#28305f'; g.lineWidth = s * .09; g.beginPath(); g.moveTo(s * .04, -s * .44); g.lineTo(s * .4, -s * .32); g.stroke(); g.restore();
  }
  function draw() {
    g.clearRect(0, 0, W, H); g.save(); if (shake) g.translate((R() - .5) * 14, (R() - .5) * 14);
    const wash = (f) => { g.fillStyle = f; g.fillRect(-20, -20, W + 40, H + 40); };
    if (fx === 'drain') {
      const sky = g.createLinearGradient(0, 0, 0, T); sky.addColorStop(0, '#ffd98a'); sky.addColorStop(1, '#fff1cc'); g.fillStyle = sky; g.beginPath(); g.moveTo(-20, -20);
      for (let x = -20; x <= W + 40; x += 20) g.lineTo(x, T + (calm ? 0 : Math.sin(x / 45 + t * 2) * 6)); g.lineTo(W + 40, -20); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 5; g.stroke(); disc(W * .14, T0 + 6, S * .55, '#ff9d3b');
    }
    if (fx === 'dry') wash(`rgba(255,150,40,${Math.min(.22, t / 60)})`); if (fx === 'night') wash('rgba(20,28,80,.42)'); if (fx === 'comet') wash('rgba(60,66,100,.35)');
    if (fx === 'wave') { g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 7; for (let i = 0; i < 5; i++) { g.beginPath(); for (let x = -40; x <= W + 40; x += 30) g.lineTo(x + Math.cos(t * 1.6) * -60, T + (B - T) * (i + .5) / 5 + Math.sin(x / 60 + i) * 12); g.stroke(); } }
    for (const r of rocks) { const u = Math.min(1, r.t / 1.3); g.fillStyle = `rgba(20,20,50,${.2 + .35 * u})`; g.beginPath(); g.ellipse(r.x, r.y + S * .3, S * .6 * (.5 + u * .5), S * .24 * (.5 + u * .5), 0, 0, 7); g.fill(); }
    if (!plant && !ended && moved) { g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 4; g.setLineDash([10, 10]); g.lineDashOffset = -t * 30; g.beginPath(); g.arc(target.x, target.y, S * .7, 0, 7); g.stroke(); g.setLineDash([]); }
    food.forEach(drawFood); gone.forEach(a => drawBeing(a, false)); [...riv].sort((a, b) => a.y - b.y).forEach(a => drawBeing(a, false)); [...fam].sort((a, b) => a.y - b.y).forEach(a => drawBeing(a, true));
    if (boost && power === 'shield') for (const a of fam) { g.strokeStyle = '#8ff0ff'; g.lineWidth = 5; g.fillStyle = 'rgba(143,240,255,.25)'; g.beginPath(); g.arc(a.x, a.y, S * .62, 0, 7); g.fill(); g.stroke(); }
    if (boost && power === 'speed') { g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 5; g.lineCap = 'round'; for (const a of fam) for (const q of [-.2, .1]) { g.beginPath(); g.moveTo(a.x - a.vx * .06, a.y + q * S); g.lineTo(a.x - a.vx * .16, a.y + q * S); g.stroke(); } }
    if (boost && power === 'magnet') for (const a of fam) { g.strokeStyle = `rgba(255,226,90,${boost / 2})`; g.lineWidth = 4; g.beginPath(); g.arc(a.x, a.y, S * (.5 + (1 - boost * 2 % 1) * .7), 0, 7); g.stroke(); }
    for (const b of bugs) { g.save(); g.translate(b.x, b.y); if (b.dir < 0) g.scale(-1, 1); g.rotate(b.spin || Math.sin(t * 9) * .08); g.drawImage(bug, -S * .42, -S * .42, S * .84, S * .84); g.restore(); if (!b.off) { g.strokeStyle = '#ff5f57'; g.lineWidth = 4; g.beginPath(); g.arc(b.x, b.y, S * .52, 0, 7); g.stroke(); } }
    if (hunter) drawHunter(hunter);
    for (const r of rocks) if (r.t < 1.3) { const u = 1 - r.t / 1.3, x = r.x - u * W * .3, y = r.y - u * H; g.strokeStyle = '#ffb52e'; g.lineWidth = S * .3; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - S * .5, y - S * 1.1); g.lineTo(x, y); g.stroke(); disc(x, y, S * .27, '#6d5145'); disc(x - 5, y - 6, S * .08, '#8f6f5f'); }
    for (const b of bits) { g.globalAlpha = Math.max(0, 1 - b.t / .8); if (b.f === 'h') heart(b.x, b.y, 12); else disc(b.x, b.y, b.f === 'r' ? 7 : 4, b.f === 'r' ? '#6d5145' : '#fff6b8'); } g.globalAlpha = 1;
    if (!moved && !plant) { // Fingerzeig, bis das Kind zum ersten Mal steuert
      const x = target.x + Math.sin(t * 2.4) * S * 1.3, y = target.y + S * .8; disc(x, y, S * .3 + Math.sin(t * 6) * 3, 'rgba(255,255,255,.4)'); disc(x, y, S * .17, '#fff');
    }
    g.restore();
  }
  return new Promise(done => {
    let last;
    const frame = ts => {
      if (!alive()) return off();
      const dt = Math.min(.05, (ts - (last ?? ts)) / 1000); last = ts;
      update(dt); for (const b of bits) { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 260 * dt; } for (let i = bits.length; i--;) if (bits[i].t > .8) bits.splice(i, 1);
      draw();
      if (ended ? t - ended > 1.1 : t >= LEN) { off(); done(fam.length); } else requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
}
