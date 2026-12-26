// Spielablauf: Start → Problem und Auswahl → Zuschauen → Ergebnis → … → Ziel mit Quiz → Stammbaum
{
  const $ = id => document.getElementById(id), app = $('app'), KEY = 'blubb-1';
  const UI = {
    speak: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l6 5V4L7 9z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a9 9 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    mute: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l6 5V4L7 9z" fill="currentColor"/><path d="M16 9l6 6M22 9l-6 6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    tree: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22v-8M12 16L6 10M12 14l6-5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><circle cx="6" cy="8" r="4" fill="currentColor"/><circle cx="18" cy="7" r="4" fill="currentColor"/><circle cx="12" cy="5" r="4" fill="currentColor"/></svg>',
    star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.8l3.1 6.5 7.1.9-5.2 4.9 1.3 7.1L12 17.7l-6.3 3.5L7 14.1 1.8 9.2l7.1-.9z"/></svg>',
  };
  let S = { at: 'bakt', found: ['bakt'], sound: true, played: false }, run = 0;
  try { const v = JSON.parse(localStorage.getItem(KEY)); if (v && TREE[v.at]) S = { ...S, ...v, found: v.found.filter(k => TREE[k]) }; } catch { }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { } };
  Sound.on = S.sound;
  const rnd = a => a[Math.random() * a.length | 0], ends = () => ENDS.filter(k => S.found.includes(k)).length;
  let sceneNow;
  const scene = k => { if (k !== sceneNow) { $('scene').innerHTML = drawScene(k); sceneNow = k; } };

  // Jeder Bildschirm bekommt eine Nummer. So bricht ein Wechsel laufende Runden ab.
  let spoken = '';
  const tell = t => { spoken = t; Sound.say(t); };
  function show(cls, html) {
    run++; Sound.stop(); app.className = cls;
    $('scene').className = cls === 'watch' && /walk|grow/.test(TREE[S.at].mode) ? 'up' : '';
    app.innerHTML = `<nav><button id="b-tree" class="ico" aria-label="Stammbaum">${UI.tree}</button><span id="when"></span><button id="b-sound" class="ico" aria-label="Ton an oder aus" aria-pressed="${S.sound}">${S.sound ? UI.speak : UI.mute}</button></nav>${html}`;
    $('b-tree').onclick = () => { Sound.tap(); openTree(); };
    $('b-sound').onclick = () => { Sound.on = S.sound = !S.sound; $('b-sound').innerHTML = S.sound ? UI.speak : UI.mute; $('b-sound').setAttribute('aria-pressed', S.sound); save(); };
    app.querySelectorAll('.again').forEach(b => b.onclick = () => Sound.say(spoken));
    app.scrollTop = 0; return run;
  }
  const again = `<button class="again ico" aria-label="Noch einmal vorlesen">${UI.speak}</button>`;
  const hero = (k, x = '') => `<div class="hero ${TREE[k].mode} ${x}">${drawArt(k)}</div>`;

  function start() {
    scene('urmeer');
    show('start', `<header><h1>Blubb und die Ur-Ur-Enkel</h1><p>Aus einem winzigen Bakterium werden Tiere und Pflanzen.</p></header>${hero('bakt')}
      <div class="row"><button id="go" class="big">${S.played && S.at !== 'bakt' ? 'Weiter spielen' : 'Los geht’s!'}</button>${S.played && S.at !== 'bakt' ? '<button id="new" class="big plain">Von vorne</button>' : ''}</div>
      <button id="adult" class="link">Für Erwachsene</button>`);
    $('go').onclick = () => { Sound.tap(); S.played = true; save(); TREE[S.at].o ? round(S.at === 'bakt') : finish(); };
    if ($('new')) $('new').onclick = () => { Sound.tap(); S.at = 'bakt'; save(); round(true); };
    $('adult').onclick = adults;
  }

  function round(intro, tried = []) {
    const n = TREE[S.at]; scene(n.scene);
    show('round', `${hero(S.at)}<section><div class="ask">${again}<h2>${n.q}</h2></div>
      <div class="cards" role="group" aria-label="Eigenschaften">${n.o.map((o, i) => `<button class="card" data-i="${i}" aria-pressed="false" ${tried.includes(i) ? 'disabled' : ''}>${drawIcon(o.i)}<b>${o.t}</b><span>${tried.includes(i) ? 'Hat hier nicht geholfen.' : o.d}</span></button>`).join('')}</div>
      <button id="go" class="big" disabled>Tippe auf ein Bild</button></section>`);
    $('when').textContent = since(n.t);
    const first = intro && S.at === 'bakt' ? 'Hallo! Ich bin Blubb, ein winziges Bakterium. ' : '';
    tell(first + n.q + ' Such dir ein Bild aus.');
    let sel = -1;
    app.querySelectorAll('.card').forEach(b => b.onclick = () => {
      sel = +b.dataset.i; Sound.tap();
      app.querySelectorAll('.card').forEach(x => x.setAttribute('aria-pressed', x === b));
      $('go').disabled = false; $('go').textContent = 'Zuschauen!';
      Sound.say(n.o[sel].t + '. ' + n.o[sel].d);
    });
    $('go').onclick = () => { if (sel >= 0) { Sound.tap(); watch(sel, tried); } };
  }

  async function watch(i, tried) {
    const from = S.at, n = TREE[from], o = n.o[i];
    const me = show('watch', `<canvas id="cv" role="img" aria-label="Viele Lebewesen. Du siehst, wer mehr Kinder bekommt."></canvas>
      <h2>Wer bekommt mehr Kinder?</h2>
      <div class="tally"><div><span class="pic">${drawIcon(o.i)}</span><b>mit</b><i id="c1"></i><strong id="n1"></strong></div><div><span class="pic none">${drawIcon(o.i)}</span><b>ohne</b><i id="c0"></i><strong id="n0"></strong></div><div class="time"><u></u></div></div>`);
    $('b-tree').hidden = true;
    const u = app.querySelector('.time u');
    $('when').textContent = 'Viel Zeit vergeht …';
    tell(`Nur zwei haben: ${o.t}. Schau genau hin! Wer bekommt mehr Kinder?`);
    u.style.animationDuration = SIM_MS + 'ms';
    const dots = (el, k) => { el.innerHTML = '<s></s>'.repeat(k); };
    dots($('c1'), 2); dots($('c0'), 8); $('n1').textContent = 2; $('n0').textContent = 8;
    await runSim($('cv'), from, o, (a, b) => { dots($('c1'), a); dots($('c0'), b); $('n1').textContent = a; $('n0').textContent = b; }, () => me === run);
    if (me !== run) return;
    o.to ? win(o) : miss(o, [...tried, i]);
  }

  function win(o) {
    const from = S.at; S.at = o.to; if (!S.found.includes(o.to)) S.found.push(o.to); save();
    const n = TREE[o.to]; scene(n.scene);
    const heir = rnd(['Die Kinder haben das geerbt.', 'Die Kinder bekamen das auch.', 'So wurden es immer mehr.']);
    show('reveal', `<div class="morph"><div class="was">${drawArt(from)}</div>${hero(o.to, 'pop')}</div>
      <section><div class="ask">${again}<h2>${n.n}</h2></div><p class="why"><span class="pic">${drawIcon(o.i)}</span><span>${o.r} ${heir}</span></p><p>${n.fact}</p><button id="go" class="big">Weiter</button></section>`);
    $('when').textContent = since(n.t); Sound.yes();
    tell(`Viele, viele Ur-Enkel später: ${n.n}! ${o.r} ${heir} ${n.fact}`);
    $('go').onclick = () => { Sound.tap(); n.o ? round() : quiz(); };
  }

  function miss(o, tried) {
    show('reveal', `<div class="morph">${hero(S.at)}</div><section><div class="ask">${again}<h2>Es hat sich wenig verändert.</h2></div><p class="why"><span class="pic">${drawIcon(o.i)}</span><span>${o.why}</span></p><p>Nicht alles hilft überall. Probier etwas anderes!</p><button id="go" class="big">Noch mal wählen</button></section>`);
    $('when').textContent = since(TREE[S.at].t); Sound.hm();
    tell(`Es hat sich wenig verändert. ${o.why} Nicht alles hilft überall. Probier etwas anderes!`);
    $('go').onclick = () => { Sound.tap(); round(false, tried); };
  }

  // Drei kurze Fragen: Wer lebte früher? Alle Paare stammen vom gerade gespielten Weg.
  function quiz() {
    const way = pathTo(S.at), qs = []; let done = 0;
    const third = Math.floor((way.length - 1) / 3) || 1;
    for (let i = 0; i < 3; i++) { const a = Math.min(i * third, way.length - 2), b = Math.min(a + third + (i === 2 ? 9 : 0), way.length - 1); qs.push([way[a], way[b]]); }
    qs.sort(() => Math.random() - .5);
    const ask = () => {
      const [a, b] = qs[done], pair = Math.random() < .5 ? [a, b] : [b, a];
      show('quiz', `<div class="ask">${again}<h2>Wer war früher da?</h2></div><div class="stars">${[0, 1, 2].map(i => `<span class="${i < done ? 'on' : ''}">${UI.star}</span>`).join('')}</div>
        <div class="pair">${pair.map(k => `<button data-k="${k}">${drawArt(k)}<b>${TREE[k].n}</b></button>`).join('')}</div><p id="hint" aria-live="polite"></p>`);
      tell('Wer war früher da? ' + pair.map(k => TREE[k].n).join(' oder ') + '?');
      const me = run;
      app.querySelectorAll('.pair button').forEach(x => x.onclick = () => {
        if (x.dataset.k !== a) { x.classList.remove('no'); void x.offsetWidth; x.classList.add('no'); x.disabled = true; Sound.hm(); $('hint').textContent = 'Fast! Schau noch mal.'; Sound.say('Fast! Schau noch mal.'); return; }
        app.querySelectorAll('.pair button').forEach(y => { y.disabled = true; }); x.classList.add('yes');
        done++; app.querySelectorAll('.stars span')[done - 1].classList.add('on'); Sound.yes();
        $('hint').textContent = `Richtig! ${TREE[a].n} war zuerst da.`; Sound.say(`Richtig! ${TREE[a].n} war zuerst da.`);
        setTimeout(() => { if (me === run) done < 3 ? ask() : finish(); }, 2600);
      });
    };
    ask();
  }

  function finish() {
    const n = TREE[S.at], way = pathTo(S.at); scene(n.scene);
    show('finish', `<div class="ask">${again}<h2>Geschafft! ${n.n}</h2></div>${hero(S.at)}
      <section><p>Das ist dein Weg. Am Anfang war Blubb!</p><ol class="way">${way.map(k => `<li title="${TREE[k].n}">${drawArt(k)}<span>${TREE[k].n}</span></li>`).join('')}</ol>
      <p class="count">${UI.star} Du hast ${ends()} von ${ENDS.length} Zielen entdeckt.</p>
      <div class="row"><button id="go" class="big">Neuen Weg suchen</button><button id="new" class="big plain">Von vorne</button></div></section>`);
    $('when').textContent = 'heute';
   
    tell(`Geschafft! ${n.n}. Das ist dein Weg. Am Anfang war Blubb! Du hast ${ends()} von ${ENDS.length} Zielen entdeckt.`);
    $('go').onclick = () => { Sound.tap(); openTree(); };
    $('new').onclick = () => { Sound.tap(); S.at = 'bakt'; save(); round(true); };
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
    Sound.stop(); const way = pathTo(S.at), box = $('tree');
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
    $('t-x').onclick = () => { Sound.tap(); closeTree(); }; $('t-x').focus();
    box.querySelectorAll('.map button').forEach(b => b.onclick = () => { Sound.tap(); nodeSheet(b.dataset.k); });
    Sound.say('Das ist der Stammbaum des Lebens. Alle sind miteinander verwandt. Tippe auf ein Lebewesen.');
  }
  const closeTree = () => { $('tree').hidden = true; app.inert = false; Sound.stop(); };
  function sheet(html, label) {
    const s = $('sheet'); s.innerHTML = `<div role="dialog" aria-modal="true" aria-label="${label}">${html}</div>`; s.hidden = false; $('tree').inert = true; if ($('tree').hidden) app.inert = true;
    s.onclick = ev => { if (ev.target === s) closeSheet(); }; $('s-x').onclick = () => { Sound.tap(); closeSheet(); }; $('s-x').focus();
  }
  function closeSheet() { $('sheet').hidden = true; $('tree').inert = false; if ($('tree').hidden) app.inert = false; Sound.stop(); }
  function nodeSheet(k) {
    const n = TREE[k], left = (n.o || []).filter(o => o.to && !S.found.includes(o.to)).length;
    sheet(`<div class="hero">${drawArt(k)}</div><h2>${n.n}</h2><p>${n.fact}</p><p class="small">${ENDS.includes(k) ? 'Gibt es heute noch. ' : ''}Zuerst da: ungefähr ${since(n.t)}.</p>
      <div class="row">${n.o ? `<button id="s-go" class="big">${left ? 'Hier neu abbiegen' : 'Ab hier spielen'}</button>` : ''}<button id="s-x" class="big plain">Zu</button></div>`, n.n);
    Sound.say(n.n + '. ' + n.fact);
    if ($('s-go')) $('s-go').onclick = () => { Sound.tap(); S.at = k; S.played = true; save(); closeSheet(); closeTree(); round(); };
  }
  function adults() {
    sheet(`<h2>Für Erwachsene</h2><p>Das Spiel zeigt die drei Schritte der natürlichen Auslese: Es gibt Unterschiede. Was zur Umwelt passt, führt zu mehr Nachwuchs. Der Nachwuchs erbt es.</p>
      <p>Gut zum Nachfragen: „Warum hat das geholfen?“ und „Würde das woanders auch helfen?“</p>
      <p>Was wir vereinfachen: In Wirklichkeit wählt niemand Eigenschaften aus, sie entstehen durch Zufall. Einzelne Tiere verwandeln sich nicht, und zwischen zwei Bildern liegen Millionen Jahre mit vielen kleinen Schritten. Kein Lebewesen ist das „Ziel“. Der Mensch ist nur einer von vielen Zweigen. Die Jahreszahlen sind gerundet.</p>
      <p>Alles wird vorgelesen, wenn das Gerät eine deutsche Stimme hat. Der Spielstand bleibt nur in diesem Browser. Es gibt keine Werbung und keine Datensammlung.</p>
      <div class="row"><button id="s-reset" class="big plain">Spielstand löschen</button><button id="s-x" class="big">Alles klar</button></div>`, 'Für Erwachsene');
    let sure = false;
    $('s-reset').onclick = () => { if (!sure) { sure = true; $('s-reset').textContent = 'Wirklich löschen?'; return; } S = { at: 'bakt', found: ['bakt'], sound: S.sound, played: false }; save(); closeSheet(); start(); };
  }
  addEventListener('keydown', ev => { if (ev.key === 'Escape') { if (!$('sheet').hidden) closeSheet(); else if (!$('tree').hidden) closeTree(); } });
  start();
}
