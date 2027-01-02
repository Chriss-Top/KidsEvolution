// Spielablauf: Start → Rolle (Familie oder Jäger) → Runde → Simulation → Was hat sich durchgesetzt? → … nach 20 Runden ist das Wesen fertig
{
  const $ = id => document.getElementById(id), app = $('app'), KEY = 'blubb-2', GOAL = 20;
  const UI = {
    speak: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l6 5V4L7 9z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a9 9 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    mute: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l6 5V4L7 9z" fill="currentColor"/><path d="M16 9l6 6M22 9l-6 6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    tree: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22v-8M12 16L6 10M12 14l6-5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><circle cx="6" cy="8" r="4" fill="currentColor"/><circle cx="18" cy="7" r="4" fill="currentColor"/><circle cx="12" cy="5" r="4" fill="currentColor"/></svg>',
    star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.8l3.1 6.5 7.1.9-5.2 4.9 1.3 7.1L12 17.7l-6.3 3.5L7 14.1 1.8 9.2l7.1-.9z"/></svg>',
  };
  // genes: dein Wesen · other: die Gegenseite (Beute oder Jäger) · log: der Weg bis hierher · album: fertige Wesen
  const fresh = () => ({ age: 0, goal: GOAL, genes: [], other: [], log: [], last: '' });
  let S = { ...fresh(), album: [], sound: true, two: false, hunt: false }, wins = [0, 0], run = 0;
  try {
    const v = JSON.parse(localStorage.getItem(KEY)), ok = a => Array.isArray(a) ? a.filter(i => GENE[i]) : [];
    if (v && v.age >= 0) S = { ...S, ...v, genes: ok(v.genes), other: ok(v.other), log: (v.log || []).map(x => ({ ...x, genes: ok(x.genes), lost: ok(x.lost) })), album: (v.album || []).map(x => ({ ...x, genes: ok(x.genes) })) };
  } catch { }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { } };
  Sound.on = S.sound;
  const rnd = a => a[Math.random() * a.length | 0];
  // Im Jäger-Spiel bleiben beide Seiten Tiere, damit sie laufen können
  const kin = (x = {}) => ({ ...kinOf(S.genes, S.age, S.hunt), ...x }), me1 = () => kin({ hunter: S.hunt && !S.two });
  let sceneNow;
  const scene = k => { if (k !== sceneNow) { $('scene').innerHTML = drawScene(k); sceneNow = k; } };

  // Jeder Bildschirm bekommt eine Nummer. So bricht ein Wechsel laufende Runden ab.
  function show(cls, html) {
    run++; pickKey = null; app.className = cls;
    $('scene').className = /^play/.test(cls) && kin().mode !== 'swim' ? 'up' : '';
    app.innerHTML = `<nav><button id="b-tree" class="ico" aria-label="Stammbaum">${UI.tree}</button><span id="when"></span><button id="b-sound" class="ico" aria-label="Ton an oder aus" aria-pressed="${S.sound}">${S.sound ? UI.speak : UI.mute}</button></nav>${html}`;
    $('b-tree').onclick = () => { Sound.tap(); openTree(); };
    $('b-sound').onclick = () => { Sound.on = S.sound = !S.sound; $('b-sound').innerHTML = S.sound ? UI.speak : UI.mute; $('b-sound').setAttribute('aria-pressed', S.sound); save(); };
    app.scrollTop = 0; return run;
  }
  const DNA = '<svg viewBox="0 0 200 200" aria-hidden="true"><path d="M62 10C62 70 138 70 138 100S62 130 62 190" fill="none" stroke="#ff5f57" stroke-width="17" stroke-linecap="round"/><path d="M66 34H134M88 62H112M88 138H112M66 166H134" stroke="#ffd23f" stroke-width="11" stroke-linecap="round"/><path d="M138 10C138 70 62 70 62 100S138 130 138 190" fill="none" stroke="#2f8fd8" stroke-width="17" stroke-linecap="round"/></svg>';
  const FINGER = '<svg class="finger" viewBox="0 0 200 200" aria-hidden="true"><path d="M78 112V42a17 17 0 0 1 34 0v52l44 12q18 6 15 26l-9 40q-3 16-20 16h-38q-14 0-22-12l-38-50q-8-12 3-20t21 2z" fill="#fff" stroke="#1d2b45" stroke-width="9" stroke-linejoin="round"/></svg>';
  const NAME = ['Orange', 'Lila'], full = document.documentElement.requestFullscreen && document.fullscreenEnabled;
  // Tasten-Hinweise oder Finger-Hinweise? Es zählt, womit zuletzt gespielt wurde. Ein Tablet mit Stift bleibt ein Tablet.
  let fine = !matchMedia('(pointer: coarse)').matches;
  addEventListener('pointerdown', ev => { if (ev.pointerType === 'touch') fine = false; else if (ev.pointerType === 'mouse') fine = true; }, true);
  addEventListener('contextmenu', ev => { if (!fine) ev.preventDefault(); });
  // Tasten-Bilder: Spieler a (WASD) und b (Pfeile)
  const caps = (which, go) => `<span class="caps"><span class="pad">${(which === 'a' ? ['W', 'A', 'S', 'D'] : ['↑', '←', '↓', '→']).map(k => `<kbd>${k}</kbd>`).join('')}</span>${go ? `<kbd class="wide">${which === 'a' ? 'Leertaste' : 'Enter'}</kbd>` : ''}</span>`;
  // Nahrungskette: wer frisst wen in dieser Runde
  const chain = () => {
    const [f, e] = chainOf(kin()), li = (c, d, n) => `<li class="${c}">${d}<span>${n}</span></li>`, mine = drawKin(me1(), S.genes), other = drawKin(kin({ tint: 150, hunter: S.two }), S.other);
    const mid = S.hunt && !S.two ? li('', other, 'Beute') : li('me', mine, S.hunt ? 'Familie' : 'Du'), top = !S.hunt ? li('foe', svg(beast(e), 'overflow="visible"'), e[2]) : S.two ? li('foe', other, 'Jäger') : li('me', mine, 'Du');
    return `<ul class="chain" aria-label="Nahrungskette">${li('', svg(beast(f)), f[2])}<li class="arrow"></li>${mid}<li class="arrow"></li>${top}</ul>`;
  };
  const score = () => S.two ? `<p class="score"><b class="p0">${wins[0]}</b> Punkte <b class="p1">${wins[1]}</b></p>` : '';
  // Der wichtigste Knopf bekommt den Tastatur-Fokus, kurz verzögert, damit Hämmern auf die Taste nichts überspringt
  const focusLater = (el, ms = 0) => { const me = run; setTimeout(() => { if (me === run && el?.isConnected && $('tree').hidden && $('sheet').hidden) el.focus({ preventScroll: true }); }, ms); };
  const shuffle = a => { a = [...a]; for (let i = a.length; i--;) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const own = (x = '') => `<div class="hero worn ${kin().mode} ${x}">${drawKin(me1(), S.genes)}</div>`;
  const step = () => `Runde ${S.age + 1} von ${S.goal}`;

  function start() {
    scene('urmeer'); const more = S.age > 0, solo = k => drawKin({ mode: 'swim', age: 0, ...k }, []);
    show('start', `<header><h1>Blubb und die Ur-Ur-Enkel</h1><p>Misch die Gene und schau, was sich durchsetzt!</p></header>${own()}
      <div class="row"><button id="go" class="big mode">${solo()}<span>1 Spieler</span></button><button id="go2" class="big mode duo">${solo()}${solo({ tint: -60 })}<span>2 Spieler</span></button></div>
      <div class="row foot">${more ? '<button id="new" class="link">Von vorne anfangen</button>' : ''}<button id="adult" class="link">Für Erwachsene</button>${full ? '<button id="full" class="link">Vollbild</button>' : ''}</div><p class="version">Version ${VERSION}</p>`);
    if (more) $('when').textContent = step();
    const go = two => { Sound.tap(); S.two = two; wins = [0, 0]; save(); roles(); };
    $('go').onclick = () => go(false); $('go2').onclick = () => go(true);
    if ($('new')) $('new').onclick = () => { Sound.tap(); S = { ...S, ...fresh() }; save(); start(); };
    if (full) $('full').onclick = () => { Sound.tap(); if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); };
    $('adult').onclick = adults; focusLater($(S.two ? 'go2' : 'go'));
  }

  // Familie oder Jäger? Zu zweit: zwei Familien oder Familie gegen Jäger
  function roles() {
    const a = S.age, k = (x, g = S.genes) => drawKin({ ...kinOf(g, a, true), ...x }, g), mate = k({ tint: -60 }), prey = k({ tint: 150 }, S.other);
    show('round roles', `<div class="stage">${own()}</div><section><h2>${S.two ? 'Was wollt ihr spielen?' : 'Wer willst du sein?'}</h2><div class="cards two" role="group" aria-label="Rolle">
      <button class="card" data-h="0"><span class="duoicon">${S.two ? k() + mate : k() + svg(beast(chainOf(kinOf(S.genes, a))[0]))}</span><b>${S.two ? 'Zwei Familien' : 'Familie'}</b><span>${S.two ? 'Wer wächst mehr?' : 'Friss und flieh!'}</span></button>
      <button class="card" data-h="1"><span class="duoicon">${k({ hunter: true }) + prey}</span><b>${S.two ? 'Familie gegen Jäger' : 'Jäger'}</b><span>${S.two ? 'Ihr wechselt euch ab!' : 'Fang die Beute!'}</span></button></div></section>`);
    scene(sceneOf(kin(), S.genes));
    app.querySelectorAll('.card').forEach(b => { b.onclick = () => { Sound.tap(); S.hunt = b.dataset.h === '1'; begin(); }; }); focusLater(app.querySelector(`[data-h="${+S.hunt}"]`));
  }
  function begin() {
    // Die Gegenseite hat sich auch schon entwickelt
    if (S.hunt) while (S.other.length < Math.min(5, S.age / 3 | 0)) S.other = adopt(S.other, rnd(poolOf(S.other, kin(), true)))[0];
    if (S.age >= S.goal) return finish(); save(); round();
  }

  // Jede Runde läuft anders ab. Die gleiche Art kommt nie zweimal hintereinander.
  let pickKey = null;
  const KINDS = ['bauen', 'bauen', 'ort', 'jagd', 'wild'];
  const some = (n, not = []) => shuffle(Object.keys(EVENT).filter(e => !not.includes(e) && !(S.hunt && e === 'jagd'))).slice(0, n);
  // Gene zur Auswahl. Was zuletzt verloren hat, kommt seltener wieder.
  const shelf = n => { const late = S.log.at(-1)?.lost || []; return shuffle(poolOf(S.genes, kin(), S.hunt).filter(i => !(S.hunt && S.two && S.other.includes(i)))).sort((a, b) => late.includes(a) - late.includes(b)).slice(0, n); };
  // Zu zweit wird abwechselnd gejagt: Wer ist in dieser Runde der Jäger?
  const hunterIs = () => S.hunt ? S.two ? (S.age + 1) % 2 : 0 : -1;
  const ROLE = p => S.hunt && S.two ? (p === hunterIs() ? ' jagt' : ' flieht') : '';
  function round() {
    scene(sceneOf(kin(), S.genes));
    const kind = S.last ? rnd(KINDS.filter(k => k !== S.last)) : 'bauen'; S.last = kind; save();
    if (kind === 'ort') return place(); if (kind === 'jagd') return play(S.two ? [[], []] : [[]], [[some(1)[0], 6], [some(1, ['jagd'])[0], 14.5]], [.6, 2.2, 4.4, 7, 9.5, 12], 'Fang die Gene!');
    build(kind === 'wild');
  }

  // Jedes neue Gen an einem eigenen Tier. hunterIs bestimmt zu zweit, wer welche Seite spielt.
  const figures = list => list.map(([i, p]) => { const foe = S.hunt && S.two && p === hunterIs(), base = foe ? S.other : S.genes; return `<figure>${drawKin(foe ? kin({ tint: 150, hunter: true }) : me1(), merge(base, [i]))}<figcaption>${S.two ? `<b class="p${p}">${p + 1}</b> ` : ''}${GENE[i].n}</figcaption></figure>`; }).join('');

  // Baukasten: allein drei Gene, zu zweit jeder zwei
  function build(wild) {
    const two = S.two, need = two ? 2 : 3, list = shuffle(shelf(8));
    show('round build', `<div class="stage">${own()}</div>${chain()}<section><h2>${wild ? 'Wildes Wetter kommt! ' : ''}${two ? 'Jeder mischt 2 Gene' : 'Misch 3 Gene!'}</h2>${two ? '<p class="turn" aria-live="polite"></p>' : ''}
      <div class="cards genes" role="group" aria-label="Gene">${list.map((i, k) => `<button class="card" data-k="${k}" aria-pressed="false" ${two ? 'tabindex="-1"' : ''}>${drawIcon(i)}<b>${GENE[i].n}</b><span class="marks"></span></button>`).join('')}</div>
      <div class="row"><button id="dice" class="big plain" ${two ? 'tabindex="-1"' : ''}>Zufall</button>${two ? '' : '<button id="go" class="big" disabled>Los!</button>'}</div></section>`);
    $('when').textContent = step();
    const me = run, cards = [...app.querySelectorAll('.card')], stage = app.querySelector('.stage'), picks = two ? [[], []] : [[]]; let gone = false;
    const wear = () => { const all = picks.flatMap((q, p) => q.map(k => [list[k], p])); stage.className = all.length ? 'stage trio' : 'stage'; stage.innerHTML = all.length ? figures(all) : own(); };
    const evs = wild ? some(3).map((e, i) => [e, 3 + i * 6.3]) : some(2).map((e, i) => [e, 5 + i * 8]);
    const launch = () => { if (gone) return; gone = true; play(picks.map(p => p.map(k => list[k])), evs, [9]); };
    const at = [0, 3], turn = app.querySelector('.turn'), open = () => picks.findIndex(p => p.length < need);
    const mark = () => {
      cards.forEach((b, k) => { const by = picks.map(p => p.includes(k)); b.classList.toggle('on', by.includes(true)); b.setAttribute('aria-pressed', by.includes(true));
        if (two) b.querySelector('.marks').innerHTML = [0, 1].map(p => by[p] ? `<i class="p${p} set">${p + 1}</i>` : at[p] === k && picks[p].length < need && fine ? `<i class="p${p}">${p + 1}</i>` : '').join(''); });
      if (two) { const p = open(); turn.innerHTML = p < 0 ? 'Los geht’s!' : fine ? [0, 1].map(q => `<b class="p${q}">${NAME[q]}${ROLE(q)}</b>${caps('ab'[q], true)}`).join('') : `<b class="p${p}">${NAME[p]}${ROLE(p)}</b> wählt`; }
      else { $('go').disabled = picks[0].length < need; $('go').textContent = picks[0].length < need ? `Noch ${need - picks[0].length}` : 'Los!'; }
    };
    const toggle = (p, k) => {
      if (gone) return; const mine = picks[p], i = mine.indexOf(k); if (i >= 0) mine.splice(i, 1); else if (mine.length < need) mine.push(k); else if (!two) { mine.shift(); mine.push(k); } else return;
      Sound.baby(mine.length * 3 + p * 4); wear(); mark(); if (open() < 0) { if (two) setTimeout(() => { if (me === run && open() < 0) launch(); }, 900); else focusLater($('go')); }
    };
    cards.forEach((b, k) => { b.onclick = () => { if (!two) return toggle(0, k); const mine = picks.findIndex(p => p.includes(k)), p = open(); if (p >= 0) toggle(p, k); else if (mine >= 0) toggle(mine, k); }; });
    $('dice').onclick = () => { if (gone) return; Sound.whoosh(); picks.forEach((_, p) => { picks[p] = shuffle(list.map((_, k) => k)).slice(0, need); }); wear(); mark(); if (two) setTimeout(() => { if (me === run) launch(); }, 900); else focusLater($('go')); };
    if (two) pickKey = ([p, k]) => { if (k === 'go') toggle(p, at[p]); else { const cols = getComputedStyle(app.querySelector('.genes')).gridTemplateColumns.split(' ').length, d = { l: -1, r: 1, u: -cols, d: cols }[k]; at[p] = (at[p] + d + list.length) % list.length; Sound.tap(); mark(); } };
    else { $('go').onclick = () => { Sound.tap(); launch(); }; focusLater(cards[0]); }
    mark();
  }

  // Ortswahl: Das Wetter ist bekannt, die Gene kommen durch Zufall
  function place() {
    const two = S.two, e = some(6), spots = [e.slice(0, 2), e.slice(2, 4), e.slice(4, 6)], list = shelf(9).slice(0, two ? 4 : 3), teams = two ? [list.slice(0, 2), list.slice(2, 4)] : [list], who = Math.random() * 2 | 0;
    show('round place', `<div class="stage trio">${figures(list.map((i, k) => [i, two && k > 1 ? 1 : 0]))}</div><section><h2>${two ? `<b class="p${who}">${NAME[who]}</b> bestimmt: ` : ''}Wohin wandert ihr?</h2>
      <div class="cards" role="group" aria-label="Orte">${spots.map((s, k) => `<button class="card" data-k="${k}"><span class="duoicon">${s.map(drawEvent).join('')}</span><b>${s.map(x => EVENT[x].n).join(' und ')}</b></button>`).join('')}</div></section>`);
    $('when').textContent = step(); const me = run;
    app.querySelectorAll('.card').forEach((b, k) => { b.onclick = () => { if (app.querySelector('.picked')) return; Sound.tap(); b.classList.add('picked'); setTimeout(() => { if (me === run) play(teams, [[spots[k][0], 3.5], [spots[k][1], 12]], [9]); }, 450); }; });
    focusLater(app.querySelector('.card'));
  }

  async function play(teams, events, finds, title) {
    const two = S.two, k = kin(), links = chainOf(k), foe = links[1], hunter = hunterIs(), prey = S.hunt && !two;
    // Seiten aufstellen. Allein als Jäger lebt die Beute von selbst und bekommt zufällig neue Gene.
    const sides = teams.map((genes, p) => S.hunt && two && p === hunter ? { kin: { ...k, tint: 150, hunter: true }, base: S.other, genes, hunter: true } : { kin: { ...k, hunter: prey }, base: S.genes, genes, hunter: prey });
    if (prey) sides.push({ kin: { ...k, tint: 150 }, base: S.other, genes: shuffle(poolOf(S.other, k, true)).slice(0, 2), ai: true });
    const me = show(`play${two ? ' two' : ''}${prey ? ' prey' : ''}`, `<canvas id="cv" role="img" aria-label="Spielfeld. Steuern mit Tasten, Finger oder Maus."></canvas>
      <div class="tally">${sides.map((q, p) => `<div class="team p${p}${q.ai ? ' ai' : ''}">${S.hunt ? `<span class="who">${q.hunter ? 'Jäger' : q.ai ? 'Beute' : 'Familie'}</span>` : ''}</div>`).join('')}<div class="time"><u></u></div></div>
      <div id="event" aria-live="polite"></div>
      <div class="how">${title ? `<p class="find">${title}</p>` : ''}${fine || two ? teams.map((_, p) => `<p class="p${p}">${two ? `<b>${NAME[p]}${ROLE(p)}</b>` : ''}${fine ? caps(two ? 'ab'[p] : 'b', false) : FINGER}</p>`).join('') : `<p>${FINGER}<span>Zieh mit dem Finger!</span></p>`}${prey ? '<p class="danger">Fang die Beute!</p>' : S.hunt ? '' : `<p class="danger">${svg(beast(foe), 'overflow="visible"')}<span>${foe[2]}!</span></p>`}</div>
      ${teams.map((_, p) => `<button class="power p${p}" tabindex="-1" aria-label="Kraft: Alle setzen ihre Gene ein">${DNA}<em>Gen-Kraft!</em>${fine ? `<kbd>${two && p ? 'Enter' : 'Leertaste'}</kbd>` : ''}</button>`).join('')}`);
    $('b-tree').hidden = true; $('when').textContent = 'Was setzt sich durch?';
    const pw = [...app.querySelectorAll('.power')], rows = [...app.querySelectorAll('.team')], bar = app.querySelector('.time u'), full = [], chips = rows.map(() => ({}));
    const ui = {
      power: pw, time: v => { bar.style.transform = `scaleX(${1 - v})`; },
      tally: list => list.forEach((c, p) => {
        for (const i of [...Object.keys(c.genes), 'ohne']) if (!chips[p][i]) { const d = document.createElement('div'); d.className = 'chip'; d.innerHTML = `<span class="pic">${i === 'ohne' ? drawKin(sides[p].kin, sides[p].base) : drawIcon(i)}</span><strong></strong>`; rows[p].append(d); chips[p][i] = d; }
        const best = Math.max(1, ...Object.values(c.genes)); for (const i in chips[p]) { const v = i === 'ohne' ? c.plain : c.genes[i] || 0, d = chips[p][i], st = d.lastChild; if (st.textContent !== String(v)) { st.textContent = v; d.classList.remove('bump'); void d.offsetWidth; d.classList.add('bump'); } d.classList.toggle('lead', v === best && i !== 'ohne'); d.classList.toggle('out', !v); }
      }),
      charge: (p, v) => { pw[p].style.setProperty('--c', v * 360 + 'deg'); if (full[p] !== (v === 1)) { full[p] = v === 1; pw[p].classList.toggle('ready', full[p]); } },
      event: k => { const e = $('event'); if (e) e.innerHTML = k ? `<p>${drawEvent(k)}<span>${EVENT[k].n}!</span></p>` : ''; },
    };
    const pool = poolOf(S.genes, k, S.hunt).filter(i => !(S.hunt && S.other.includes(i)));
    const res = await runGame($('cv'), { teams: sides, touch: !fine, chain: links, events, finds, pool }, ui, () => me === run);
    if (me === run && res) result(res);
  }

  // Aus dem Protokoll der Runde: Wobei hat das Gen wirklich geholfen?
  function reason(i, c) {
    const o = c.log[i] || {}, x = k => `${o[k]}-mal`, best = [
      [(o.prey || 0) * 2, () => `${x('prey')} Beute gefangen`],
      [(o.scare || 0) * 2, () => `${x('scare')} Jäger erschreckt`], [(o.arm || 0) * 2, () => `${x('arm')} Bisse und Stöße überstanden`], [(o.air || 0) * 2, () => `${x('air')} entwischt`],
      [(o.hide || 0) * 1.8, () => `${x('hide')} übersehen`], [(o.twin || 0) * 2, () => `${x('twin')} Zwillinge bekommen`], [(o.light || 0) * 4, () => 'Futter aus Licht gemacht'],
      [(o.cold || 0) / 6, () => 'gut gegen Kälte'], [(o.dry || 0) / 6, () => 'gut gegen Hitze'], [(o.dark || 0) / 7, () => 'gut im Dunkeln'], [(o.food || 0) / 5, () => `${x('food')} Futter gefunden`]].sort((a, b) => b[0] - a[0])[0];
    return best[0] > 0 ? best[1]() : 'diesmal wenig Glück';
  }
  const rank = c => Object.keys({ ...Object.fromEntries(c.start.map(i => [i, 0])), ...c.genes, ...c.log }).map(i => [i, c.genes[i] || 0]).sort((a, b) => b[1] - a[1]);

  const LIFE = { swim: 'im Wasser', walk: 'an Land', fly: 'in der Luft', grow: 'als Pflanze' };
  function result(res) {
    const two = S.two, h = hunterIs(), versus = S.hunt && two, tops = res.map(c => { const q = rank(c)[0]; return q?.[1] > 0 ? q[0] : null; });
    // Wer gewinnt? Zwei Familien: die größere. Familie gegen Jäger: Die Familie muss groß genug bleiben.
    const win = !two ? 0 : versus ? (res[1 - h].size >= 9 ? 1 - h : h) : res[1].size > res[0].size ? 1 : 0, tie = two && !versus && res[0].size === res[1].size;
    if (two && !tie) wins[win]++;
    const mine = versus ? 1 - h : win, top = tops[mine], before = kin(), lost = rank(res[mine]).filter(([i]) => i !== top).map(q => q[0]).slice(0, 4); let gone = [], text = '', rival = '';
    if (top) [S.genes, gone] = adopt(S.genes, top);
    const ot = S.hunt ? tops[versus ? h : 1] : null; if (ot) { S.other = adopt(S.other, ot)[0]; rival = `<p class="rival">${drawIcon(ot)}<span>${versus ? 'Die Jäger' : 'Die Beute'} hat sich auch verändert: <b>${GENE[ot].n}</b></span></p>`.replace('Die Jäger hat', 'Die Jäger haben'); }
    S.age++; const now = kin(); S.log.push({ genes: S.genes, top, lost, mode: now.mode, hunt: S.hunt && !two }); save();
    if (now.mode !== before.mode) text = `Großer Schritt: Ihr lebt jetzt ${LIFE[now.mode]}!`; else if (stageOf(now.age) !== stageOf(before.age)) text = 'Der Körper wächst und wird verwickelter!';
    else if (gone.length) text = `Dafür verschwindet: ${GENE[gone[0]].n}.`; else if (!top) text = 'Kein neues Gen hat sich durchgesetzt.';
    scene(sceneOf(now, S.genes)); const c = res[win], show1 = versus ? res.map((q, p) => [q, p]) : [[c, win]], rows = show1.flatMap(([q, p]) => { const o = rank(q).slice(0, versus ? 2 : 3), most = Math.max(1, ...o.map(x => x[1])); return o.map(([i, v]) => `<li class="${i === tops[p] ? 'best' : ''}"><span class="pic">${drawIcon(i)}</span><div><p>${versus ? `<b class="p${p}">${p + 1}</b> ` : ''}<b>${GENE[i].n}:</b> ${reason(i, q)}</p><span class="bar"><u style="width:${v / most * 100}%"></u><strong>${v}</strong></span></div></li>`); });
    const head = versus ? `<b class="p${win}">${NAME[win]}</b> gewinnt!` : top ? `Durchgesetzt: ${GENE[top].n}!` : 'Alles blieb, wie es war.';
    const sizes = two ? `<p class="duel">${res.map((q, p) => `<b class="p${p}">${NAME[p]}: ${q.hunter ? `${q.caught} gefangen` : `${q.size} Tiere`}</b>`).join('')}</p>` : S.hunt ? `<p class="duel"><b class="p0">${res[0].caught} Beute-Tiere gefangen</b></p>` : '';
    show('reveal result', `<button class="morph" aria-label="Dein Wesen antippen">${own('pop')}</button>
      <section>${sizes}<h2>${head}</h2><ul class="bars">${rows.join('')}</ul>${text ? `<p class="new"><b>${text}</b></p>` : ''}${versus ? '' : rival}${top && !versus ? `<p class="fact">In echt: ${GENE[top].fact}</p>` : ''}${score()}<button id="go" class="big">Weiter</button></section>`);
    $('when').textContent = nameOf(S.genes, now); Sound.yes();
    const m = app.querySelector('.morph'); m.onclick = () => { Sound.boing(); m.classList.remove('hop'); void m.offsetWidth; m.classList.add('hop'); };
    $('go').onclick = () => { Sound.tap(); if (S.age < S.goal) return round(); S.album = [...S.album.slice(-23), { genes: S.genes, age: S.age, mode: now.mode, hunt: me1().hunter }]; save(); finish(); }; focusLater($('go'), 1200);
  }

  const past = x => drawKin({ mode: x.mode, age: x.age, hunter: x.hunt }, x.genes);
  function finish() {
    const k = kin(), name = nameOf(S.genes, k), n = S.log.length, pick = [...new Set([0, 1, 2, 3, 4, 5].map(i => Math.round(i * n / 5)))]; scene(sceneOf(k, S.genes));
    show('finish', `<div class="ask"><h2>Geschafft! ${name}</h2></div>${own()}
      <section><p>So ein Wesen gibt es nur bei dir. So fing es an:</p><ol class="way">${pick.map(i => i ? past({ ...S.log[i - 1], age: i }) : drawKin({ mode: 'swim', age: 0 }, [])).map(d => `<li>${d}</li>`).join('')}</ol>
      <p class="count">${UI.star} ${S.album.length === 1 ? 'Dein erstes fertiges Wesen!' : `${S.album.length} fertige Wesen in deiner Sammlung`}</p>${score()}
      <div class="row"><button id="go" class="big">Weiter entwickeln</button><button id="new" class="big plain">Neues Wesen</button></div></section>`);
    $('when').textContent = `${S.age} Runden`; focusLater($('go'), 800);
    $('go').onclick = () => { Sound.tap(); S.goal = S.age + 10; save(); round(); };
    $('new').onclick = () => { Sound.tap(); S = { ...S, ...fresh() }; save(); roles(); };
  }

  // Dein Stammbaum: unten Blubb, darüber jede Runde. Seitenäste zeigen Gene, die sich nicht durchgesetzt haben.
  function openTree() {
    const box = $('tree'), RH = 118, W = Math.min(innerWidth - 20, 620), n = S.log.length, H = (n + 1) * RH + 40, at = i => [W / 2 + Math.sin(i * 1.1) * W * .13, H - 70 - i * RH];
    const list = [{ genes: [], age: 0, mode: 'swim' }, ...S.log.map((x, i) => ({ ...x, age: i + 1 }))]; let lines = '', dots = '';
    list.forEach((x, i) => {
      const [px1, y] = at(i); if (i) { const [a, b] = at(i - 1); lines += `<path d="M${a} ${b}C${a} ${b - 50} ${px1} ${y + 50} ${px1} ${y}" stroke="#ffd23f" stroke-width="13"/>`;
        x.lost.slice(0, 3).forEach((g, k) => { const sx = k % 2 ? 1 : -1, ex = px1 + sx * W * (k > 1 ? .36 : .25), ey = y + (k > 1 ? 34 : 8); lines += `<path d="M${a} ${b - 14}Q${(a + ex) / 2} ${ey + 46} ${ex} ${ey}" stroke="#8d78aa" stroke-width="6" stroke-dasharray="1 13"/>`; dots += `<span class="lost" style="left:${ex}px;top:${ey}px" title="${GENE[g].n}">${drawIcon(g)}</span>`; }); }
      dots += `<button data-i="${i}" class="${i === n ? 'here' : ''}" style="left:${px1}px;top:${y}px" aria-label="Runde ${i}: ${nameOf(x.genes, x)}">${past(x)}</button>${x.top ? `<span class="got" style="left:${px1 + 42}px;top:${y + 26}px">${drawIcon(x.top)}</span>` : ''}`;
    });
    box.innerHTML = `<header><h2>Dein Stammbaum</h2><span class="count">${UI.star}${S.album.length} fertig</span><button id="t-x" class="big">Zurück</button></header>${S.album.length ? `<div class="album" aria-label="Fertige Wesen">${S.album.map((x, i) => `<button data-a="${i}" aria-label="${nameOf(x.genes, x)}">${past(x)}</button>`).join('')}</div>` : ''}
      <div class="scroll" tabindex="0" aria-label="Stammbaum, unten Blubb, oben dein Wesen"><div class="map" style="width:${W}px;height:${H}px"><svg viewBox="0 0 ${W} ${H}" fill="none" stroke-linecap="round" aria-hidden="true">${lines}</svg>${dots}</div></div>`;
    box.hidden = false; app.inert = true; const sc = box.querySelector('.scroll'); sc.scrollTop = 0;
    $('t-x').onclick = () => { Sound.tap(); closeTree(); }; box.querySelector('.here').focus({ preventScroll: true });
    box.querySelectorAll('[data-i]').forEach(b => { b.onclick = () => { Sound.tap(); card(list[b.dataset.i]); }; }); box.querySelectorAll('[data-a]').forEach(b => { b.onclick = () => { Sound.tap(); card(S.album[b.dataset.a]); }; });
  }
  const card = x => { const g = x.top || x.genes.at(-1); sheet(`<div class="hero">${past(x)}</div><h2>${nameOf(x.genes, x)}</h2><p class="geneset">${x.genes.map(i => `<span title="${GENE[i].n}">${drawIcon(i)}</span>`).join('')}</p>${g ? `<p><b>${GENE[g].n}</b></p><p>In echt: ${GENE[g].fact}</p>` : '<p>Hier fing alles an.</p>'}<div class="row"><button id="s-x" class="big">Zu</button></div>`, nameOf(x.genes, x)); };
  const closeTree = () => { $('tree').hidden = true; app.inert = false; };
  function sheet(html, label) {
    const s = $('sheet'); s.innerHTML = `<div role="dialog" aria-modal="true" aria-label="${label}">${html}</div>`; s.hidden = false; $('tree').inert = true; if ($('tree').hidden) app.inert = true;
    s.onclick = ev => { if (ev.target === s) closeSheet(); }; $('s-x').onclick = () => { Sound.tap(); closeSheet(); }; $('s-x').focus();
  }
  function closeSheet() { $('sheet').hidden = true; $('tree').inert = false; if ($('tree').hidden) app.inert = false; }
  function adults() {
    sheet(`<h2>Für Erwachsene</h2><p>Hinter jeder Runde steckt eine kleine Simulation. Jedes Tier hat eigene Gene, sammelt Energie und vererbt an seine Kinder. Das Ergebnis steht vorher nicht fest: Futter, Jäger, Wetter und Zufall entscheiden. Ein Gen, das heute hilft, kann morgen stören.</p>
      <p>Gut zum Nachfragen: „Warum hat sich das durchgesetzt?“ und „Wäre es bei Kälte auch so?“</p><p>Als Jäger führt das Kind ein Rudel. Die Beute entwickelt sich mit: Wer gut flieht oder geschützt ist, bleibt übrig und bekommt Kinder. Gefangene Tiere verschwinden einfach, es gibt nichts Blutiges zu sehen.</p>
      <p>Was wir vereinfachen: In Wirklichkeit wählt niemand Eigenschaften aus, sie entstehen durch Zufall. Die Wesen im Spiel sind erfunden: Körper, Farbe und Lebensraum folgen den gesammelten Genen, nicht der echten Erdgeschichte. Der Satz „In echt“ zeigt, wo es die Eigenschaft wirklich gibt. Einzelne Tiere verwandeln sich nicht, und echte Veränderungen brauchen sehr viele Generationen.</p>
      <p>Allein: Pfeiltasten oder WASD, dazu Leertaste oder Enter für die Kraft. Zu zweit: Orange spielt mit WASD und Leertaste, Lila mit den Pfeiltasten und Enter. Am Tablet geht alles mit dem Finger: Allein läuft die Familie dem Finger nach. Zu zweit steuert Orange auf der linken Bildhälfte und Lila auf der rechten, jeder mit eigenem Kraft-Knopf. Über „Teilen“ oder das Browser-Menü lässt sich das Spiel zum Startbildschirm hinzufügen, dann läuft es ohne Browserleiste. Die Texte sind kurz, das Spiel klappt aber auch nur mit den Bildern. Der Spielstand bleibt nur in diesem Browser. Es gibt keine Werbung und keine Datensammlung.</p>
      <details class="versions"><summary>Version ${VERSION}: Was ist neu?</summary><ul>${VERSIONS.map(([v, d, t]) => `<li><b>${v}</b> (${d}): ${t}</li>`).join('')}</ul></details>
      <div class="row"><button id="s-reset" class="big plain">Spielstand löschen</button><button id="s-x" class="big">Alles klar</button></div>`, 'Für Erwachsene');
    let sure = false;
    $('s-reset').onclick = () => { if (!sure) { sure = true; $('s-reset').textContent = 'Wirklich löschen?'; return; } S = { ...S, ...fresh(), album: [] }; wins = [0, 0]; save(); closeSheet(); start(); };
  }
  // Menüs mit Tasten: Pfeile oder WASD wandern zum nächsten Knopf, Leertaste oder Enter wählt
  addEventListener('keydown', ev => {
    if (ev.key === 'Escape') { if (!$('sheet').hidden) closeSheet(); else if (!$('tree').hidden) closeTree(); else if (!/^start/.test(app.className)) start(); return; }
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const layer = !$('sheet').hidden ? $('sheet') : !$('tree').hidden ? $('tree') : app;
    const k = keyFor(ev.code, S.two); if (!k) return; fine = true;
    if (layer === app && /^play/.test(app.className)) return;
    const now = document.activeElement, inside = now?.tagName === 'BUTTON' && layer.contains(now);
    if (layer === app && pickKey && !inside) { ev.preventDefault(); if (!ev.repeat) pickKey(k); return; }
    if (k[1] === 'go') { if (ev.repeat) ev.preventDefault(); else if (!inside) { const b = layer.querySelector('.big:not(:disabled)'); if (b) { ev.preventDefault(); b.focus(); } } return; }
    ev.preventDefault(); const all = [...layer.querySelectorAll('button')].filter(b => !b.disabled && !b.hidden);
    if (!inside) { all.find(b => !b.closest('nav'))?.focus(); return; }
    const mid = b => { const q = b.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }, [x, y] = mid(now), [dx, dy] = { l: [-1, 0], r: [1, 0], u: [0, -1], d: [0, 1] }[k[1]];
    let best, far = 1e9; for (const b of all) { if (b === now) continue; const [a, c] = mid(b), on = (a - x) * dx + (c - y) * dy, side = Math.abs((a - x) * dy) + Math.abs((c - y) * dx); if (on > 8 && side < on * 1.5 + 30 && on + side * 5 < far) { far = on + side * 5; best = b; } }
    if (best) best.focus();
  });
  start();
}
