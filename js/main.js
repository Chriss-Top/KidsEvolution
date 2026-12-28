// Spielablauf: Start → Runde (Baukasten, Ortswahl oder Gen-Jagd) → Simulation → Was hat sich durchgesetzt? → … → Ziel mit Quiz → Stammbaum
{
  const $ = id => document.getElementById(id), app = $('app'), KEY = 'blubb-1';
  const UI = {
    speak: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l6 5V4L7 9z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a9 9 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    mute: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l6 5V4L7 9z" fill="currentColor"/><path d="M16 9l6 6M22 9l-6 6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    tree: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22v-8M12 16L6 10M12 14l6-5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><circle cx="6" cy="8" r="4" fill="currentColor"/><circle cx="18" cy="7" r="4" fill="currentColor"/><circle cx="12" cy="5" r="4" fill="currentColor"/></svg>',
    star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.8l3.1 6.5 7.1.9-5.2 4.9 1.3 7.1L12 17.7l-6.3 3.5L7 14.1 1.8 9.2l7.1-.9z"/></svg>',
  };
  let S = { at: 'bakt', found: ['bakt'], sound: true, played: false, two: false, genes: [], steps: 0, last: '' }, wins = [0, 0], run = 0;
  try { const v = JSON.parse(localStorage.getItem(KEY)); if (v && TREE[v.at]) { S = { ...S, ...v, found: v.found.filter(k => TREE[k]) }; S.genes = S.genes.filter(i => GENE[i]); } } catch { }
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
  const DNA = '<svg viewBox="0 0 200 200" aria-hidden="true"><path d="M62 10C62 70 138 70 138 100S62 130 62 190" fill="none" stroke="#ff5f57" stroke-width="17" stroke-linecap="round"/><path d="M66 34H134M88 62H112M88 138H112M66 166H134" stroke="#ffd23f" stroke-width="11" stroke-linecap="round"/><path d="M138 10C138 70 62 70 62 100S138 130 138 190" fill="none" stroke="#2f8fd8" stroke-width="17" stroke-linecap="round"/></svg>';
  const NAME = ['Orange', 'Lila'], fine = matchMedia('(any-pointer: fine)').matches || !matchMedia('(pointer: coarse)').matches;
  // Tasten-Bilder: Spieler a (WASD) und b (Pfeile)
  const caps = (which, go) => `<span class="caps"><span class="pad">${(which === 'a' ? ['W', 'A', 'S', 'D'] : ['↑', '←', '↓', '→']).map(k => `<kbd>${k}</kbd>`).join('')}</span>${go ? `<kbd class="wide">${which === 'a' ? 'Leertaste' : 'Enter'}</kbd>` : ''}</span>`;
  const chain = k => { const [f, e] = CHAIN[k]; return `<ul class="chain" aria-label="Nahrungskette: ${f[2]}, ${TREE[k].n}, ${e[2]}"><li>${svg(beast(f))}<span>${f[2]}</span></li><li class="arrow"></li><li class="me">${drawArt(k)}<span>Du</span></li><li class="arrow"></li><li class="foe">${svg(beast(e), 'overflow="visible"')}<span>${e[2]}</span></li></ul>`; };
  const score = () => S.two ? `<p class="score"><b class="p0">${wins[0]}</b> Punkte <b class="p1">${wins[1]}</b></p>` : '';
  // Der wichtigste Knopf bekommt den Tastatur-Fokus, kurz verzögert, damit Hämmern auf die Taste nichts überspringt
  const focusLater = (el, ms = 0) => { const me = run; setTimeout(() => { if (me === run && el?.isConnected && $('tree').hidden && $('sheet').hidden) el.focus({ preventScroll: true }); }, ms); };
  const hero = (k, x = '') => `<div class="hero ${TREE[k].mode} ${x}">${drawArt(k)}</div>`;

  const shuffle = a => { a = [...a]; for (let i = a.length; i--;) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // Dein Tier mit allen Genen, die sich bisher durchgesetzt haben
  const own = (extra = [], x = '') => `<div class="hero worn ${TREE[S.at].mode} ${x}">${drawWith(S.at, [...S.genes, ...extra])}</div>`;

  function start() {
    scene('urmeer'); const more = S.played && S.at !== 'bakt';
    const restart = () => { S.at = 'bakt'; S.genes = []; S.steps = 0; S.last = ''; save(); };
    show('start', `<header><h1>Blubb und die Ur-Ur-Enkel</h1><p>Misch die Gene und schau, was sich durchsetzt!</p></header>${more ? own() : hero('bakt')}
      <div class="row"><button id="go" class="big mode">${drawArt('bakt')}<span>1 Spieler</span></button><button id="go2" class="big mode duo">${drawArt('bakt')}${drawArt('bakt')}<span>2 Spieler</span></button></div>
      <div class="row foot">${more ? '<button id="new" class="link">Von vorne anfangen</button>' : ''}<button id="adult" class="link">Für Erwachsene</button></div><p class="version">Version ${VERSION}</p>`);
    const go = two => { Sound.tap(); S.two = two; S.played = true; wins = [0, 0]; save(); TREE[S.at].o ? round() : finish(); };
    $('go').onclick = () => go(false); $('go2').onclick = () => go(true);
    if ($('new')) $('new').onclick = () => { Sound.tap(); restart(); start(); };
    $('adult').onclick = adults; focusLater($(S.two ? 'go2' : 'go'));
  }

  // Jede Runde läuft anders ab. Die gleiche Art kommt nie zweimal hintereinander.
  let pickKey = null;
  const KINDS = ['bauen', 'bauen', 'ort', 'jagd', 'wild'];
  const some = (n, not = []) => shuffle(Object.keys(EVENT).filter(e => !not.includes(e))).slice(0, n);
  // Gene zur Auswahl: die Abzweigungen dieser Lebensform und zufällige andere
  function shelf(n) {
    const own1 = (TREE[S.at].o || []).map(o => o.i), rest = shuffle(poolOf(S.at).filter(i => !own1.includes(i) && !S.genes.includes(i)));
    return shuffle([...own1, ...rest].slice(0, n));
  }
  function round() {
    const n = TREE[S.at]; scene(n.scene);
    const kind = S.last ? rnd(KINDS.filter(k => k !== S.last)) : 'bauen'; S.last = kind; save();
    if (kind === 'ort') return place(); if (kind === 'jagd') return play(S.two ? [[], []] : [[]], [[some(1)[0], 6], [some(1, ['jagd'])[0], 14.5]], [.6, 2.2, 4.4, 7, 9.5, 12], 'Fang die Gene!');
    build(kind === 'wild');
  }

  // Baukasten: allein drei Gene, zu zweit jeder zwei
  function build(wild) {
    const two = S.two, need = two ? 2 : 3, list = shelf(8), n = TREE[S.at];
    show('round build', `<div class="stage">${own()}</div>${chain(S.at)}<section><h2>${wild ? 'Wildes Wetter kommt! ' : ''}${two ? 'Jeder mischt 2 Gene' : 'Misch 3 Gene!'}</h2>${two ? '<p class="turn" aria-live="polite"></p>' : ''}
      <div class="cards genes" role="group" aria-label="Gene">${list.map((i, k) => `<button class="card" data-k="${k}" aria-pressed="false" ${two ? 'tabindex="-1"' : ''}>${drawIcon(i)}<b>${GENE[i].n}</b><span class="marks"></span></button>`).join('')}</div>
      <div class="row"><button id="dice" class="big plain" ${two ? 'tabindex="-1"' : ''}>Zufall</button>${two ? '' : '<button id="go" class="big" disabled>Los!</button>'}</div></section>`);
    $('when').textContent = since(n.t);
    const me = run, cards = [...app.querySelectorAll('.card')], stage = app.querySelector('.stage'), picks = two ? [[], []] : [[]]; let gone = false;
    const wear = who => { stage.innerHTML = own(picks[who].map(k => list[k])); };
    const evs = wild ? some(3).map((e, i) => [e, 3 + i * 6.3]) : some(2).map((e, i) => [e, 5 + i * 8]);
    const launch = () => { if (gone) return; gone = true; play(picks.map(p => p.map(k => list[k])), evs, [9]); };
    const at = [0, 3], turn = app.querySelector('.turn'), open = () => picks.findIndex(p => p.length < need);
    const mark = () => {
      cards.forEach((b, k) => { const by = picks.map(p => p.includes(k)); b.classList.toggle('on', by.includes(true)); b.setAttribute('aria-pressed', by.includes(true));
        if (two) b.querySelector('.marks').innerHTML = [0, 1].map(p => by[p] ? `<i class="p${p} set">${p + 1}</i>` : at[p] === k && picks[p].length < need && fine ? `<i class="p${p}">${p + 1}</i>` : '').join(''); });
      if (two) { const p = open(); turn.innerHTML = p < 0 ? 'Los geht’s!' : fine ? [0, 1].map(q => `<b class="p${q}">${NAME[q]}</b>${caps('ab'[q], true)}`).join('') : `<b class="p${p}">${NAME[p]}</b> wählt`; }
      else { $('go').disabled = picks[0].length < need; $('go').textContent = picks[0].length < need ? `Noch ${need - picks[0].length}` : 'Los!'; }
    };
    const toggle = (p, k) => {
      if (gone) return; const mine = picks[p], i = mine.indexOf(k); if (i >= 0) mine.splice(i, 1); else if (mine.length < need) mine.push(k); else if (!two) { mine.shift(); mine.push(k); } else return;
      Sound.baby(mine.length * 3 + p * 4); wear(p); mark(); if (open() < 0) { if (two) setTimeout(() => { if (me === run && open() < 0) launch(); }, 900); else focusLater($('go')); }
    };
    cards.forEach((b, k) => { b.onclick = () => { if (!two) return toggle(0, k); const mine = picks.findIndex(p => p.includes(k)), p = open(); if (p >= 0) toggle(p, k); else if (mine >= 0) toggle(mine, k); }; });
    $('dice').onclick = () => { if (gone) return; Sound.whoosh(); picks.forEach((_, p) => { picks[p] = shuffle(list.map((_, k) => k)).slice(0, need); }); wear(0); mark(); if (two) setTimeout(() => { if (me === run) launch(); }, 900); else focusLater($('go')); };
    if (two) pickKey = ([p, k]) => { if (k === 'go') toggle(p, at[p]); else { const cols = getComputedStyle(app.querySelector('.genes')).gridTemplateColumns.split(' ').length, d = { l: -1, r: 1, u: -cols, d: cols }[k]; at[p] = (at[p] + d + list.length) % list.length; Sound.tap(); mark(); } };
    else { $('go').onclick = () => { Sound.tap(); launch(); }; focusLater(cards[0]); }
    mark();
  }

  // Ortswahl: Das Wetter ist bekannt, die Gene kommen durch Zufall
  function place() {
    const two = S.two, e = shuffle(Object.keys(EVENT)), spots = [e.slice(0, 2), e.slice(2, 4), e.slice(4, 6)], list = shelf(9).slice(0, two ? 4 : 3), teams = two ? [list.slice(0, 2), list.slice(2, 4)] : [list], who = Math.random() * 2 | 0;
    show('round place', `<div class="stage trio">${list.map((i, k) => `<figure>${drawWith(S.at, [...S.genes, i])}<figcaption>${two ? `<b class="p${k > 1 ? 1 : 0}">${k > 1 ? 2 : 1}</b> ` : ''}${GENE[i].n}</figcaption></figure>`).join('')}</div><section><h2>${two ? `<b class="p${who}">${NAME[who]}</b> bestimmt: ` : ''}Wohin wandert ihr?</h2>
      <div class="cards" role="group" aria-label="Orte">${spots.map((s, k) => `<button class="card" data-k="${k}"><span class="duoicon">${s.map(drawEvent).join('')}</span><b>${s.map(x => EVENT[x].n).join(' und ')}</b></button>`).join('')}</div></section>`);
    $('when').textContent = since(TREE[S.at].t); const me = run;
    app.querySelectorAll('.card').forEach((b, k) => { b.onclick = () => { if (app.querySelector('.picked')) return; Sound.tap(); b.classList.add('picked'); setTimeout(() => { if (me === run) play(teams, [[spots[k][0], 3.5], [spots[k][1], 12]], [9]); }, 450); }; });
    focusLater(app.querySelector('.card'));
  }

  async function play(teams, events, finds, title) {
    const from = S.at, two = teams.length > 1, foe = CHAIN[from][1];
    const me = show(`play${two ? ' two' : ''}`, `<canvas id="cv" role="img" aria-label="Spielfeld. Steuern mit Tasten, Finger oder Maus."></canvas>
      <div class="tally">${teams.map((_, p) => `<div class="team p${p}"></div>`).join('')}<div class="time"><u></u></div></div>
      <div id="event" aria-live="polite"></div>
      <div class="how">${title ? `<p class="find">${title}</p>` : ''}${fine ? teams.map((_, p) => `<p class="p${p}">${two ? `<b>${NAME[p]}</b>` : ''}${caps(two ? 'ab'[p] : 'b', false)}</p>`).join('') : `<p>Führe deine Familie!</p>`}<p class="danger">${svg(beast(foe), 'overflow="visible"')}<span>${foe[2]}!</span></p></div>
      ${teams.map((_, p) => `<button class="power p${p}" tabindex="-1" aria-label="Kraft: Alle setzen ihre Gene ein">${DNA}<em>Gen-Kraft!</em>${fine ? `<kbd>${two && p ? 'Enter' : 'Leertaste'}</kbd>` : ''}</button>`).join('')}`);
    $('b-tree').hidden = true; $('when').textContent = 'Was setzt sich durch?';
    const pw = [...app.querySelectorAll('.power')], rows = [...app.querySelectorAll('.team')], bar = app.querySelector('.time u'), full = [], chips = rows.map(() => ({}));
    const ui = {
      power: pw, time: v => { bar.style.transform = `scaleX(${1 - v})`; },
      tally: list => list.forEach((c, p) => {
        for (const i of [...Object.keys(c.genes), 'ohne']) if (!chips[p][i]) { const d = document.createElement('div'); d.className = 'chip'; d.innerHTML = `<span class="pic">${i === 'ohne' ? drawWith(from, S.genes) : drawIcon(i)}</span><strong></strong>`; rows[p].append(d); chips[p][i] = d; }
        const best = Math.max(1, ...Object.values(c.genes)); for (const i in chips[p]) { const v = i === 'ohne' ? c.plain : c.genes[i] || 0, d = chips[p][i], st = d.lastChild; if (st.textContent !== String(v)) { st.textContent = v; d.classList.remove('bump'); void d.offsetWidth; d.classList.add('bump'); } d.classList.toggle('lead', v === best && i !== 'ohne'); d.classList.toggle('out', !v); }
      }),
      charge: (p, v) => { pw[p].style.setProperty('--c', v * 360 + 'deg'); if (full[p] !== (v === 1)) { full[p] = v === 1; pw[p].classList.toggle('ready', full[p]); } },
      event: k => { const e = $('event'); if (e) e.innerHTML = k ? `<p>${drawEvent(k)}<span>${EVENT[k].n}!</span></p>` : ''; },
    };
    const own1 = (TREE[from].o || []).map(o => o.i), pool = [...new Set([...own1, ...own1, ...poolOf(from)])].filter(i => !S.genes.includes(i));
    const res = await runGame($('cv'), { from, base: S.genes, teams, events, finds, pool }, ui, () => me === run);
    if (me === run && res) result(res);
  }

  // Aus dem Protokoll der Runde: Wobei hat das Gen wirklich geholfen?
  function reason(i, c) {
    const o = c.log[i] || {}, x = k => `${o[k]}-mal`, best = [
      [(o.scare || 0) * 2, () => `${x('scare')} Jäger erschreckt`], [(o.arm || 0) * 2, () => `${x('arm')} Bisse und Stöße überstanden`], [(o.air || 0) * 2, () => `${x('air')} entwischt`],
      [(o.hide || 0) * 1.8, () => `${x('hide')} übersehen`], [(o.twin || 0) * 2, () => `${x('twin')} Zwillinge bekommen`], [(o.light || 0) * 4, () => 'Futter aus Licht gemacht'],
      [(o.cold || 0) / 6, () => 'gut gegen Kälte'], [(o.dry || 0) / 6, () => 'gut gegen Hitze'], [(o.dark || 0) / 7, () => 'gut im Dunkeln'], [(o.food || 0) / 5, () => `${x('food')} Futter gefunden`]].sort((a, b) => b[0] - a[0])[0];
    return best[0] > 0 ? best[1]() : 'diesmal wenig Glück';
  }
  const rank = c => Object.keys({ ...Object.fromEntries(c.start.map(i => [i, 0])), ...c.genes, ...c.log }).map(i => [i, c.genes[i] || 0]).sort((a, b) => b[1] - a[1]);

  function result(res) {
    const from = S.at, two = res.length > 1, win = two && res[1].size > res[0].size ? 1 : 0, c = res[win], order = rank(c), top = order[0]?.[1] > 0 ? order[0][0] : null;
    if (two && res[0].size !== res[1].size) wins[win]++;
    let to = null, text = '', head = 'Alles blieb, wie es war.';
    if (top) {
      head = `Durchgesetzt: ${GENE[top].n}!`; to = TREE[from].o.find(o => o.i === top)?.to;
      if (!to) { S.genes = [...S.genes, top].slice(-3); S.steps++; text = 'Dieses Gen haben jetzt alle.'; } else text = `Eine neue Art entsteht: ${TREE[to].n}!`;
      // Viele kleine Änderungen machen zusammen auch eine neue Art
      if (!to && S.steps >= 2) { const fresh = TREE[from].o.filter(o => !S.found.includes(o.to)); to = rnd(fresh.length ? fresh : TREE[from].o).to; text = `Viele kleine Schritte: ${TREE[to].n}!`; }
    } else S.steps++;
    if (to) { S.at = to; S.steps = 0; S.last = S.last || 'bauen'; if (!S.found.includes(to)) S.found.push(to); }
    save(); const n = TREE[S.at]; scene(n.scene); const most = Math.max(1, ...order.map(o => o[1]));
    show('reveal result', `<button class="morph" aria-label="${n.n} antippen">${own([], 'pop')}</button>
      <section>${two ? `<p class="duel"><b class="p0">${NAME[0]}: ${res[0].size} Tiere</b><b class="p1">${NAME[1]}: ${res[1].size} Tiere</b></p>` : ''}<h2>${head}</h2>
      <ul class="bars">${order.slice(0, 3).map(([i, v]) => `<li class="${i === top ? 'best' : ''}"><span class="pic">${drawIcon(i)}</span><div><p><b>${GENE[i].n}:</b> ${reason(i, c)}</p><span class="bar"><u style="width:${v / most * 100}%"></u><strong>${v}</strong></span></div></li>`).join('')}</ul>
      ${text ? `<p class="new"><b>${text}</b>${to ? ' ' + n.fact : ''}</p>` : ''}${score()}<button id="go" class="big">Weiter</button></section>`);
    $('when').textContent = since(n.t); Sound.yes();
    const m = app.querySelector('.morph'); m.onclick = () => { Sound.boing(); m.classList.remove('hop'); void m.offsetWidth; m.classList.add('hop'); };
    $('go').onclick = () => { Sound.tap(); n.o ? round() : quiz(); }; focusLater($('go'), 1200);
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
    show('finish', `<div class="ask"><h2>Geschafft! ${n.n}</h2></div>${own()}
      <section><p>${S.genes.length ? `So eins gibt es nur bei dir: mit ${S.genes.map(i => GENE[i].n).join(', ')}!` : 'Das ist dein Weg. Am Anfang war Blubb!'}</p><ol class="way">${way.map(k => `<li title="${TREE[k].n}">${drawArt(k)}<span>${TREE[k].n}</span></li>`).join('')}</ol>
      <p class="count">${UI.star} Du hast ${ends()} von ${ENDS.length} Zielen entdeckt.</p>${score()}
      <div class="row"><button id="go" class="big">Neuen Weg suchen</button><button id="new" class="big plain">Von vorne</button></div></section>`);
    $('when').textContent = 'heute'; focusLater($('go'), 500);
   
    $('go').onclick = () => { Sound.tap(); openTree(); };
    $('new').onclick = () => { Sound.tap(); S.at = 'bakt'; S.genes = []; S.steps = 0; S.last = ''; save(); round(); };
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
   
    if ($('s-go')) $('s-go').onclick = () => { Sound.tap(); S.at = k; S.steps = 0; S.last = ''; S.played = true; save(); closeSheet(); closeTree(); round(); };
  }
  function adults() {
    sheet(`<h2>Für Erwachsene</h2><p>Hinter jeder Runde steckt eine kleine Simulation. Jedes Tier hat eigene Gene, sammelt Energie und vererbt an seine Kinder. Das Ergebnis steht vorher nicht fest: Futter, Jäger, Wetter und Zufall entscheiden. Ein Gen, das heute hilft, kann morgen stören.</p>
      <p>Gut zum Nachfragen: „Warum hat sich das durchgesetzt?“ und „Wäre es bei Kälte auch so?“</p>
      <p>Was wir vereinfachen: In Wirklichkeit wählt niemand Eigenschaften aus, sie entstehen durch Zufall. Viele Mischungen aus dem Baukasten gab es nie. Einzelne Tiere verwandeln sich nicht, und zwischen zwei Bildern liegen Millionen Jahre mit vielen kleinen Schritten. Kein Lebewesen ist das „Ziel“. Der Mensch ist nur einer von vielen Zweigen. Die Jahreszahlen sind gerundet.</p>
      <p>Allein: Pfeiltasten oder WASD, dazu Leertaste oder Enter für die Kraft. Zu zweit: Orange spielt mit WASD und Leertaste, Lila mit den Pfeiltasten und Enter. Finger und Maus gehen auch. Die Texte sind kurz, das Spiel klappt aber auch nur mit den Bildern. Der Spielstand bleibt nur in diesem Browser. Es gibt keine Werbung und keine Datensammlung.</p>
      <details class="versions"><summary>Version ${VERSION}: Was ist neu?</summary><ul>${VERSIONS.map(([v, d, t]) => `<li><b>${v}</b> (${d}): ${t}</li>`).join('')}</ul></details>
      <div class="row"><button id="s-reset" class="big plain">Spielstand löschen</button><button id="s-x" class="big">Alles klar</button></div>`, 'Für Erwachsene');
    let sure = false;
    $('s-reset').onclick = () => { if (!sure) { sure = true; $('s-reset').textContent = 'Wirklich löschen?'; return; } S = { at: 'bakt', found: ['bakt'], sound: S.sound, played: false, two: S.two, genes: [], steps: 0, last: '' }; wins = [0, 0]; save(); closeSheet(); start(); };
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
    if (k[1] === 'go') { if (ev.repeat) ev.preventDefault(); else if (!inside) { const b = layer.querySelector('.big:not(:disabled)'); if (b) { ev.preventDefault(); b.focus(); } } return; }
    ev.preventDefault(); const all = [...layer.querySelectorAll('button')].filter(b => !b.disabled && !b.hidden);
    if (!inside) { all.find(b => !b.closest('nav'))?.focus(); return; }
    const mid = b => { const q = b.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; }, [x, y] = mid(now), [dx, dy] = { l: [-1, 0], r: [1, 0], u: [0, -1], d: [0, 1] }[k[1]];
    let best, far = 1e9; for (const b of all) { if (b === now) continue; const [a, c] = mid(b), on = (a - x) * dx + (c - y) * dy, side = Math.abs((a - x) * dy) + Math.abs((c - y) * dx); if (on > 8 && on + side * 5 < far) { far = on + side * 5; best = b; } }
    if (best) best.focus();
  });
  start();
}
