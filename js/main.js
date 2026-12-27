// Spielablauf: Start → Problem und Auswahl → Spielrunde → Verwandlung → … → Ziel mit Quiz → Stammbaum
{
  const $ = id => document.getElementById(id), app = $('app'), KEY = 'blubb-1';
  const UI = {
    speak: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l6 5V4L7 9z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a9 9 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    mute: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l6 5V4L7 9z" fill="currentColor"/><path d="M16 9l6 6M22 9l-6 6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    tree: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22v-8M12 16L6 10M12 14l6-5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><circle cx="6" cy="8" r="4" fill="currentColor"/><circle cx="18" cy="7" r="4" fill="currentColor"/><circle cx="12" cy="5" r="4" fill="currentColor"/></svg>',
    star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.8l3.1 6.5 7.1.9-5.2 4.9 1.3 7.1L12 17.7l-6.3 3.5L7 14.1 1.8 9.2l7.1-.9z"/></svg>',
  };
  let S = { at: 'bakt', found: ['bakt'], sound: true, played: false, two: false }, wins = [0, 0], run = 0;
  try { const v = JSON.parse(localStorage.getItem(KEY)); if (v && TREE[v.at]) S = { ...S, ...v, found: v.found.filter(k => TREE[k]) }; } catch { }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { } };
  Sound.on = S.sound;
  const rnd = a => a[Math.random() * a.length | 0], ends = () => ENDS.filter(k => S.found.includes(k)).length;
  let sceneNow;
  const scene = k => { if (k !== sceneNow) { $('scene').innerHTML = drawScene(k); sceneNow = k; } };

  // Jeder Bildschirm bekommt eine Nummer. So bricht ein Wechsel laufende Runden ab.
  function show(cls, html) {
    run++; pickKey = null; app.className = cls;
    $('scene').className = /^play/.test(cls) && /walk|grow/.test(TREE[S.at].mode) ? 'up' : '';
    app.innerHTML = `<nav><button id="b-tree" class="ico" aria-label="Stammbaum">${UI.tree}</button><span id="when"></span><button id="b-sound" class="ico" aria-label="Ton an oder aus" aria-pressed="${S.sound}">${S.sound ? UI.speak : UI.mute}</button></nav>${html}`;
    $('b-tree').onclick = () => { Sound.tap(); openTree(); };
    $('b-sound').onclick = () => { Sound.on = S.sound = !S.sound; $('b-sound').innerHTML = S.sound ? UI.speak : UI.mute; $('b-sound').setAttribute('aria-pressed', S.sound); save(); };
    app.scrollTop = 0; return run;
  }
  const NAME = ['Orange', 'Lila'], fine = matchMedia('(any-pointer: fine)').matches || !matchMedia('(pointer: coarse)').matches;
  // Tasten-Bilder: Spieler a (WASD) und b (Pfeile)
  const caps = (which, go) => `<span class="caps"><span class="pad">${(which === 'a' ? ['W', 'A', 'S', 'D'] : ['↑', '←', '↓', '→']).map(k => `<kbd>${k}</kbd>`).join('')}</span>${go ? `<kbd class="wide">${which === 'a' ? 'Leertaste' : 'Enter'}</kbd>` : ''}</span>`;
  const chain = k => { const [f, e] = CHAIN[k]; return `<ul class="chain" aria-label="Nahrungskette: ${f[2]}, ${TREE[k].n}, ${e[2]}"><li>${svg(beast(f))}<span>${f[2]}</span></li><li class="arrow"></li><li class="me">${drawArt(k)}<span>Du</span></li><li class="arrow"></li><li class="foe">${svg(beast(e), 'overflow="visible"')}<span>${e[2]}</span></li></ul>`; };
  const score = () => S.two ? `<p class="score"><b class="p0">${wins[0]}</b> Punkte <b class="p1">${wins[1]}</b></p>` : '';
  // Der wichtigste Knopf bekommt den Tastatur-Fokus, kurz verzögert, damit Hämmern auf die Taste nichts überspringt
  const focusLater = (el, ms = 0) => { const me = run; setTimeout(() => { if (me === run && el?.isConnected && $('tree').hidden && $('sheet').hidden) el.focus({ preventScroll: true }); }, ms); };
  const hero = (k, x = '') => `<div class="hero ${TREE[k].mode} ${x}">${drawArt(k)}</div>`;

  function start() {
    scene('urmeer'); const more = S.played && S.at !== 'bakt';
    show('start', `<header><h1>Blubb und die Ur-Ur-Enkel</h1><p>Friss, flieh und werde immer mehr!</p></header>${hero('bakt')}
      <div class="row"><button id="go" class="big mode">${drawArt('bakt')}<span>1 Spieler</span></button><button id="go2" class="big mode duo">${drawArt('bakt')}${drawArt('bakt')}<span>2 Spieler</span></button></div>
      <div class="row foot">${more ? '<button id="new" class="link">Von vorne anfangen</button>' : ''}<button id="adult" class="link">Für Erwachsene</button></div>`);
    const go = two => { Sound.tap(); S.two = two; S.played = true; wins = [0, 0]; save(); TREE[S.at].o ? round() : finish(); };
    $('go').onclick = () => go(false); $('go2').onclick = () => go(true);
    if ($('new')) $('new').onclick = () => { Sound.tap(); S.at = 'bakt'; save(); start(); };
    $('adult').onclick = adults; focusLater($(S.two ? 'go2' : 'go'));
  }

  // Auswahl. Zu zweit wählt jeder eine eigene Karte: mit seinen Tasten oder nacheinander per Fingertipp.
  let pickKey = null;
  function round(tried = []) {
    const n = TREE[S.at], two = S.two; scene(n.scene);
    show('round', `<div class="stage">${hero(S.at)}</div>${chain(S.at)}<section><h2>${n.q}</h2>${two ? '<p class="turn" aria-live="polite"></p>' : ''}
      <div class="cards" role="group" aria-label="Eigenschaften">${n.o.map((o, i) => `<button class="card" data-i="${i}" ${two ? 'tabindex="-1"' : ''} ${tried.includes(i) ? 'disabled' : ''}>${drawIcon(o.i)}<b>${o.t}</b><span class="marks"></span></button>`).join('')}</div></section>`);
    $('when').textContent = since(n.t);
    const me = run, cards = [...app.querySelectorAll('.card')], open = cards.filter(b => !b.disabled), stage = app.querySelector('.stage'), picks = [null, null];
    const wear = i => { stage.innerHTML = `<div class="hero ${n.mode} worn">${drawGeared(S.at, n.o[i].i)}</div>`; };
    const start = list => setTimeout(() => { if (me === run) play(list, tried); }, 900);
    if (!two) {
      cards.forEach((b, i) => { b.onmouseenter = b.onfocus = () => { if (!app.querySelector('.picked')) wear(i); }; b.onclick = () => { if (app.querySelector('.picked')) return; Sound.tap(); wear(i); b.classList.add('picked'); start([i]); }; });
      focusLater(open[0]); return;
    }
    const at = [0, open.length - 1], turn = app.querySelector('.turn');
    const mark = () => {
      cards.forEach((b, i) => { b.querySelector('.marks').innerHTML = [0, 1].map(p => picks[p] === i ? `<i class="p${p} set">${p + 1}</i>` : picks[p] === null && open[at[p]] === b ? `<i class="p${p}">${p + 1}</i>` : '').join(''); b.classList.toggle('picked', picks.includes(i)); });
      const p = picks.indexOf(null); turn.innerHTML = p < 0 ? 'Los geht’s!' : `<b class="p${p}">${NAME[p]}</b> wählt ${fine ? caps(p ? 'b' : 'a', true) : 'eine Karte'}`;
    };
    const take = (p, i) => { if (picks[p] !== null) return; picks[p] = i; Sound.baby(p * 5); wear(i); mark(); if (!picks.includes(null)) start(picks); };
    cards.forEach((b, i) => { b.onclick = () => { const p = picks.indexOf(null); if (p >= 0) take(p, i); }; });
    pickKey = ([p, k]) => { if (picks[p] !== null) return; if (k === 'go') take(p, +open[at[p]].dataset.i); else { at[p] = (at[p] + (k === 'r' || k === 'd' ? 1 : open.length - 1)) % open.length; Sound.tap(); mark(); } };
    mark();
  }

  async function play(picks, tried, easy) {
    const from = S.at, n = TREE[from], os = picks.map(i => n.o[i]), two = os.length > 1, foeName = CHAIN[from][1][2];
    const me = show(`play${two ? ' two' : ''}`, `<canvas id="cv" role="img" aria-label="Spielfeld. Steuern mit Tasten, Finger oder Maus."></canvas>
      <div class="tally">${os.map((o, p) => `<div class="p${p}"><span class="pic">${drawIcon(o.i)}</span><i></i></div>`).join('')}<div class="rest"><span class="pic">${drawArt(from)}</span><strong id="n0"></strong></div><div class="time"><u></u></div></div>
      <div class="how">${os.map((o, p) => `<p class="p${p}"><b>${two ? NAME[p] : 'Du'}</b>${fine ? caps(two ? 'ab'[p] : 'b', false) : ''}<span>${o.t}: ${VERB[o.i]}</span></p>`).join('')}<p class="danger">${svg(beast(CHAIN[from][1]), 'overflow="visible"')}<span>Achtung: ${foeName}!</span></p></div>
      ${os.map((o, p) => `<button class="power p${p}" tabindex="-1" aria-label="${o.t}: ${VERB[o.i]}">${drawIcon(o.i)}<em>${VERB[o.i]}</em>${fine ? `<kbd>${two && p ? 'Enter' : 'Leertaste'}</kbd>` : ''}</button>`).join('')}`);
    $('b-tree').hidden = true; $('when').textContent = two ? `Wer hat zuerst ${GOAL}?` : `Mach ${GOAL} daraus!`;
    const pw = [...app.querySelectorAll('.power')], rows = [...app.querySelectorAll('.tally i')], bar = app.querySelector('.time u'), full = [];
    const ui = {
      power: pw, time: v => { bar.style.transform = `scaleX(${1 - v})`; },
      count: (sizes, rest) => { sizes.forEach((a, p) => { rows[p].innerHTML = Array.from({ length: GOAL }, (_, k) => `<s class="${k < a ? 'on' : ''}"></s>`).join(''); }); $('n0').textContent = rest; },
      charge: (p, v) => { pw[p].style.setProperty('--c', v * 360 + 'deg'); if (full[p] !== (v === 1)) { full[p] = v === 1; pw[p].classList.toggle('ready', full[p]); } },
    };
    const sizes = await runGame($('cv'), from, os, ui, () => me === run, easy);
    if (me !== run) return;
    // Die Evolution folgt der Familie mit einer passenden Eigenschaft und den meisten Kindern
    const good = os.map((o, p) => p).filter(p => os[p].to).sort((a, b) => sizes[b] - sizes[a]), best = good[0], bad = [...new Set(picks.filter(i => !n.o[i].to))];
    if (best === undefined) return miss(bad.map(i => n.o[i]), [...tried, ...bad]);
    if (sizes[best] < (easy ? 4 : two ? 5 : GOAL - 3)) return almost(picks, tried);
    if (two) wins[best]++;
    hatch(os[best], two ? { best, tie: good.length > 1 && sizes[good[0]] === sizes[good[1]], other: os[1 - best] } : null);
  }

  // Verwandlung: dreimal antippen
  function hatch(o, duo) {
    let left = 3; const old = S.at;
    show('hatch', `<h2>${duo ? `<b class="p${duo.best}">${NAME[duo.best]}</b> gewinnt!` : fine ? 'Drück die Leertaste!' : 'Tippe mich an!'}</h2><button id="egg" aria-label="Dreimal antippen oder Leertaste drücken">${drawGeared(old, o.i)}</button><div class="pips"><s></s><s></s><s></s></div>`);
    const me = run, egg = $('egg'); focusLater(egg, 350);
    egg.onclick = () => {
      if (!left) return; left--; app.querySelectorAll('.pips s')[2 - left].className = 'on'; Sound.baby((3 - left) * 4);
      egg.classList.remove('hit'); void egg.offsetWidth; egg.classList.add('hit'); egg.style.setProperty('--z', 1 + (3 - left) * .12);
      if (!left) { egg.classList.add('flash'); setTimeout(() => { if (me === run) win(o, duo); }, 520); }
    };
  }

  function win(o, duo) {
    S.at = o.to; if (!S.found.includes(o.to)) S.found.push(o.to); save();
    const n = TREE[o.to]; scene(n.scene);
    show('reveal', `<button class="morph" aria-label="${n.n} antippen">${hero(o.to, 'pop')}</button>
      <section><h2>${n.n}</h2><p class="why"><span class="pic">${drawIcon(o.i)}</span><span>${o.r}</span></p>${duo && !duo.other.to ? `<p class="why no"><span class="pic">${drawIcon(duo.other.i)}</span><span>${duo.other.why}</span></p>` : ''}<p>${n.fact}</p>${score()}<button id="go" class="big">Weiter</button></section>`);
    $('when').textContent = since(n.t); Sound.yes();
    const m = app.querySelector('.morph'); m.onclick = () => { Sound.boing(); m.classList.remove('hop'); void m.offsetWidth; m.classList.add('hop'); };
    $('go').onclick = () => { Sound.tap(); n.o ? round() : quiz(); }; focusLater($('go'), 900);
  }

  const why = o => `<p class="why"><span class="pic">${drawIcon(o.i)}</span><span>${o.why}</span></p>`;
  function miss(os, tried) {
    show('reveal', `<div class="morph"><div class="hero ${TREE[S.at].mode}">${drawGeared(S.at, os[0].i)}</div></div><section><h2>Das hat nicht geholfen.</h2>${os.map(why).join('')}<button id="go" class="big">Neu wählen</button></section>`);
    $('when').textContent = since(TREE[S.at].t); Sound.hm();
    $('go').onclick = () => { Sound.tap(); round(tried); }; focusLater($('go'), 700);
  }

  function almost(picks, tried) {
    const o = TREE[S.at].o[picks.find(i => TREE[S.at].o[i].to)];
    show('reveal', `<div class="morph"><div class="hero ${TREE[S.at].mode}">${drawGeared(S.at, o.i)}</div></div><section><h2>Fast geschafft!</h2><p>Friss mehr und nutze deine Kraft.</p><p class="why"><span class="pic">${drawIcon(o.i)}</span><span>${fine ? 'Drück die Kraft-Taste.' : 'Tippe auf den großen runden Knopf.'}</span></p><button id="go" class="big">Noch einmal!</button></section>`);
    $('go').onclick = () => { Sound.tap(); play(picks, tried, true); }; focusLater($('go'), 700);
  }

  // Drei kurze Fragen: Wer lebte früher? Alle Paare stammen vom gerade gespielten Weg.
  function quiz() {
    const way = pathTo(S.at), qs = []; let done = 0;
    const third = Math.floor((way.length - 1) / 3) || 1;
    for (let i = 0; i < 3; i++) { const a = Math.min(i * third, way.length - 2), b = Math.min(a + third + (i === 2 ? 9 : 0), way.length - 1); qs.push([way[a], way[b]]); }
    qs.sort(() => Math.random() - .5);
    const ask = () => {
      const [a, b] = qs[done], pair = Math.random() < .5 ? [a, b] : [b, a];
      show('quiz', `<div class="ask"><h2>${S.two ? `<b class="p${done % 2}">${NAME[done % 2]}</b> ist dran: ` : ''}Wer war früher da?</h2></div><div class="stars">${[0, 1, 2].map(i => `<span class="${i < done ? 'on' : ''}">${UI.star}</span>`).join('')}</div>
        <div class="pair">${pair.map(k => `<button data-k="${k}">${drawArt(k)}<b>${TREE[k].n}</b></button>`).join('')}</div><p id="hint" aria-live="polite"></p>`);
      const me = run; focusLater(app.querySelector('.pair button'), 300);
      app.querySelectorAll('.pair button').forEach(x => x.onclick = () => {
        if (x.dataset.k !== a) { x.classList.remove('no'); void x.offsetWidth; x.classList.add('no'); x.disabled = true; focusLater(app.querySelector('.pair button:not(:disabled)')); Sound.hm(); $('hint').textContent = 'Fast! Schau noch mal.'; return; }
        app.querySelectorAll('.pair button').forEach(y => { y.disabled = true; }); x.classList.add('yes');
        done++; app.querySelectorAll('.stars span')[done - 1].classList.add('on'); Sound.yes();
        $('hint').textContent = `Richtig! ${TREE[a].n} war zuerst da.`;
        setTimeout(() => { if (me === run) done < 3 ? ask() : finish(); }, 1500);
      });
    };
    ask();
  }

  function finish() {
    const n = TREE[S.at], way = pathTo(S.at); scene(n.scene);
    show('finish', `<div class="ask"><h2>Geschafft! ${n.n}</h2></div>${hero(S.at)}
      <section><p>Das ist dein Weg. Am Anfang war Blubb!</p><ol class="way">${way.map(k => `<li title="${TREE[k].n}">${drawArt(k)}<span>${TREE[k].n}</span></li>`).join('')}</ol>
      <p class="count">${UI.star} Du hast ${ends()} von ${ENDS.length} Zielen entdeckt.</p>${score()}
      <div class="row"><button id="go" class="big">Neuen Weg suchen</button><button id="new" class="big plain">Von vorne</button></div></section>`);
    $('when').textContent = 'heute'; focusLater($('go'), 500);
   
    $('go').onclick = () => { Sound.tap(); openTree(); };
    $('new').onclick = () => { Sound.tap(); S.at = 'bakt'; save(); round(); };
  }

  // Stammbaum: unten Blubb, oben die Lebewesen von heute
  const pos = {}, LW = 92, RH = 112; let leaf = 0, deep = 0;
  (function lay(k, d) {
    deep = Math.max(deep, d); const kids = (TREE[k].o || []).filter(o => o.to).map(o => o.to);
    kids.forEach(q => lay(q, d + 1));
    pos[k] = { d, x: kids.length ? (pos[kids[0]].x + pos[kids[kids.length - 1]].x) / 2 : leaf++ * LW + LW / 2 };
  })('bakt', 0);
  const TW = leaf * LW, TH = (deep + 1) * RH; for (const k in pos) pos[k].y = TH - RH / 2 - pos[k].d * RH;
  function openTree() {
    const way = pathTo(S.at), box = $('tree');
    const edges = Object.keys(TREE).filter(k => TREE[k].from).sort((a, b) => way.includes(a) - way.includes(b)).map(k => {
      const a = pos[TREE[k].from], b = pos[k], on = way.includes(k), seen = S.found.includes(k);
      return `<path d="M${a.x} ${a.y}C${a.x} ${a.y - 70} ${b.x} ${b.y + 78} ${b.x} ${b.y}" stroke="${on ? '#ffd23f' : seen ? '#b98352' : '#6d5a78'}" stroke-width="${on ? 13 : seen ? 10 : 6}" ${seen ? '' : 'stroke-dasharray="1 15"'}/>`;
    }).join('');
    box.innerHTML = `<header><h2>Stammbaum des Lebens</h2><span class="count">${UI.star}${ends()} von ${ENDS.length}</span><button id="t-x" class="big">Zurück</button></header><div class="scroll" tabindex="0" aria-label="Stammbaum, unten das Bakterium, oben die Lebewesen von heute"><div class="map" style="width:${TW}px;height:${TH}px"><svg viewBox="0 0 ${TW} ${TH}" fill="none" stroke-linecap="round" aria-hidden="true">${edges}</svg>${Object.keys(TREE).map(k => {
      const f = S.found.includes(k), q = pos[k];
      return `<button data-k="${k}" class="${f ? '' : 'q'} ${k === S.at ? 'here' : ''}" style="left:${q.x}px;top:${q.y}px" ${f ? '' : 'disabled'} aria-label="${f ? TREE[k].n : 'Noch nicht entdeckt'}">${f ? drawArt(k) : '?'}</button>`;
    }).join('')}</div></div>`;
    box.hidden = false; app.inert = true;
    const sc = box.querySelector('.scroll'), h = pos[S.at];
    sc.scrollLeft = h.x - sc.clientWidth / 2; sc.scrollTop = h.y - sc.clientHeight / 2;
    $('t-x').onclick = () => { Sound.tap(); closeTree(); }; (box.querySelector('.here') || $('t-x')).focus({ preventScroll: true });
    box.querySelectorAll('.map button').forEach(b => b.onclick = () => { Sound.tap(); nodeSheet(b.dataset.k); });
   
  }
  const closeTree = () => { $('tree').hidden = true; app.inert = false; };
  function sheet(html, label) {
    const s = $('sheet'); s.innerHTML = `<div role="dialog" aria-modal="true" aria-label="${label}">${html}</div>`; s.hidden = false; $('tree').inert = true; if ($('tree').hidden) app.inert = true;
    s.onclick = ev => { if (ev.target === s) closeSheet(); }; $('s-x').onclick = () => { Sound.tap(); closeSheet(); }; ($('s-go') || $('s-x')).focus();
  }
  function closeSheet() { $('sheet').hidden = true; $('tree').inert = false; if ($('tree').hidden) app.inert = false; }
  function nodeSheet(k) {
    const n = TREE[k], left = (n.o || []).filter(o => o.to && !S.found.includes(o.to)).length;
    sheet(`<div class="hero">${drawArt(k)}</div><h2>${n.n}</h2><p>${n.fact}</p><p class="small">${ENDS.includes(k) ? 'Gibt es heute noch. ' : ''}Zuerst da: ungefähr ${since(n.t)}.</p>
      ${n.o ? chain(k) : ''}<div class="row">${n.o ? `<button id="s-go" class="big">${left ? 'Hier neu abbiegen' : 'Ab hier spielen'}</button>` : ''}<button id="s-x" class="big plain">Zu</button></div>`, n.n);
   
    if ($('s-go')) $('s-go').onclick = () => { Sound.tap(); S.at = k; S.played = true; save(); closeSheet(); closeTree(); round(); };
  }
  function adults() {
    sheet(`<h2>Für Erwachsene</h2><p>Das Spiel zeigt die drei Schritte der natürlichen Auslese: Es gibt Unterschiede. Was zur Umwelt passt, führt zu mehr Nachwuchs. Der Nachwuchs erbt es.</p>
      <p>Gut zum Nachfragen: „Warum hat das geholfen?“ und „Würde das woanders auch helfen?“</p>
      <p>Was wir vereinfachen: In Wirklichkeit wählt niemand Eigenschaften aus, sie entstehen durch Zufall. Einzelne Tiere verwandeln sich nicht, Geschick beim Sammeln ist Spielspaß, und zwischen zwei Bildern liegen Millionen Jahre mit vielen kleinen Schritten. Kein Lebewesen ist das „Ziel“. Der Mensch ist nur einer von vielen Zweigen. Die Jahreszahlen sind gerundet.</p>
      <p>Allein: Pfeiltasten oder WASD, dazu Leertaste oder Enter für die Kraft. Zu zweit: Orange spielt mit WASD und Leertaste, Lila mit den Pfeiltasten und Enter. Finger und Maus gehen auch. Die Texte sind kurz, das Spiel klappt aber auch nur mit den Bildern. Der Spielstand bleibt nur in diesem Browser. Es gibt keine Werbung und keine Datensammlung.</p>
      <div class="row"><button id="s-reset" class="big plain">Spielstand löschen</button><button id="s-x" class="big">Alles klar</button></div>`, 'Für Erwachsene');
    let sure = false;
    $('s-reset').onclick = () => { if (!sure) { sure = true; $('s-reset').textContent = 'Wirklich löschen?'; return; } S = { at: 'bakt', found: ['bakt'], sound: S.sound, played: false, two: S.two }; wins = [0, 0]; save(); closeSheet(); start(); };
  }
  // Menüs mit Tasten: Pfeile oder WASD wandern zum nächsten Knopf, Leertaste oder Enter wählt
  addEventListener('keydown', ev => {
    if (ev.key === 'Escape') { if (!$('sheet').hidden) closeSheet(); else if (!$('tree').hidden) closeTree(); else if (!/^start/.test(app.className)) start(); return; }
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const layer = !$('sheet').hidden ? $('sheet') : !$('tree').hidden ? $('tree') : app;
    if (layer === app && /^play/.test(app.className)) return;
    const k = keyFor(ev.code, S.two); if (!k) return;
    const now = document.activeElement, inside = now?.tagName === 'BUTTON' && layer.contains(now);
    if (layer === app && pickKey && !inside) { ev.preventDefault(); if (!ev.repeat) pickKey(k); return; }
    if (k[1] === 'go') { if (ev.repeat) ev.preventDefault(); else if (!inside) { const b = layer.querySelector('#egg, .big:not(:disabled)'); if (b) { ev.preventDefault(); b.focus(); } } return; }
    ev.preventDefault(); const all = [...layer.querySelectorAll('button')].filter(b => !b.disabled && !b.hidden);
    if (!inside) { all.find(b => !b.closest('nav'))?.focus(); return; }
    const mid = b => { const q = b.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }, [x, y] = mid(now), [dx, dy] = { l: [-1, 0], r: [1, 0], u: [0, -1], d: [0, 1] }[k[1]];
    let best, far = 1e9; for (const b of all) { if (b === now) continue; const [a, c] = mid(b), on = (a - x) * dx + (c - y) * dy, side = Math.abs((a - x) * dy) + Math.abs((c - y) * dx); if (on > 8 && on + side * 5 < far) { far = on + side * 5; best = b; } }
    if (best) best.focus();
  });
  start();
}
