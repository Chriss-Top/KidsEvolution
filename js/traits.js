// Sichtbare Eigenschaften, Aktionen und die Nahrungskette.

// Ansatzpunkte am Körper: f Gesicht, m Mitte, t Schwanz, b Rücken, r Körper-Radien
const BODY = {
  bakt: { f: [102, 98], m: [100, 100], t: [30, 104], b: [90, 62], r: [72, 44] }, flitz: { f: [126, 97], m: [116, 100], t: [54, 104], b: [105, 62], r: [66, 40] },
  cyano: { f: [156, 84], m: [98, 104], t: [16, 122], b: [80, 72], r: [92, 44] }, einzeller: { f: [122, 94], m: [100, 100], t: [20, 102], b: [95, 50], r: [78, 54] },
  kugel: { f: [100, 96], m: [100, 100], t: [25, 105], b: [100, 28], r: [74, 74] }, polyp: { f: [100, 108], m: [100, 122], t: [66, 150], b: [100, 70], r: [40, 56] },
  wurm: { f: [148, 92], m: [82, 112], t: [12, 128], b: [70, 88], r: [74, 34] }, fisch: { f: [152, 92], m: [104, 104], t: [40, 104], b: [100, 60], r: [70, 46] },
  lurch: { f: [150, 66], m: [90, 122], t: [20, 110], b: [80, 92], r: [58, 34] }, reptil: { f: [148, 90], m: [92, 126], t: [18, 95], b: [78, 102], r: [58, 32] },
  dino: { f: [144, 50], m: [95, 114], t: [30, 85], b: [84, 88], r: [46, 38] }, vogel: { f: [150, 72], m: [95, 116], t: [16, 112], b: [85, 84], r: [54, 42] },
  saeuger: { f: [156, 102], m: [88, 134], t: [14, 120], b: [80, 102], r: [58, 40] }, affe: { f: [100, 70], m: [100, 142], t: [30, 110], b: [100, 112], r: [40, 40] },
  glieder: { f: [154, 104], m: [92, 108], t: [26, 130], b: [90, 72], r: [76, 38] }, insekt: { f: [152, 88], m: [78, 114], t: [14, 116], b: [92, 96], r: [62, 26] },
  flieger: { f: [160, 95], m: [100, 104], t: [14, 104], b: [110, 88], r: [44, 20] }, alge: { f: [100, 134], m: [100, 138], t: [60, 160], b: [100, 60], r: [40, 40] },
  moos: { f: [98, 142], m: [100, 146], t: [24, 160], b: [100, 104], r: [82, 40] }, farn: { f: [100, 150], m: [100, 152], t: [66, 170], b: [100, 116], r: [32, 32] },
  samen: { f: [100, 94], m: [100, 96], t: [66, 120], b: [100, 56], r: [34, 34] },
};
// Ein Kartenbild verkleinert an eine Stelle setzen
const put = (k, x, y, size, deg = 0) => `<g transform="translate(${x} ${y}) rotate(${deg}) scale(${size / 200}) translate(-100 -100)">${ICON[k]()}</g>`;
const around = (n, a, k, fn, from = 0) => Array.from({ length: n }, (_, i) => { const w = from + i * 2 * Math.PI / n; return fn(a.m[0] + a.r[0] * k * Math.cos(w), a.m[1] + a.r[1] * k * Math.sin(w), w, i); }).join('');
const zzz = (x, y) => l(`M${x} ${y}h18l-18 20h18M${x + 26} ${y - 24}h12l-12 14h12`, '#fff', 6);

// b liegt hinter dem Körper und bewegt sich, f liegt davor, z ändert die Größe
const GEAR = {
  geissel: a => ({ b: l(`M${a.t[0] + 14} ${a.t[1]}q-14-30-28 0t-28 0t-24 0`, '#ffd23f', 15) + l(`M${a.t[0] + 14} ${a.t[1]}q-14-30-28 0t-28 0t-24 0`, '#c94f86', 9) }),
  sonne: a => ({ b: around(12, a, 1.1, (x, y, w) => l(`M${x} ${y}L${x + 26 * Math.cos(w)} ${y + 26 * Math.sin(w)}`, '#ffd23f', 11)), f: around(7, a, .74, (x, y) => c(x, y, 7, '#46bf64') + c(x - 2, y - 2, 2.5, '#d5ffd0'), .4) }),
  gross: a => ({ z: 1.3, f: c(a.m[0] - 34, a.m[1] + 2, 20, '#7c63d9') + c(a.m[0] - 38, a.m[1] - 4, 7, '#d8ccff') }),
  team: (a, k) => k === 'cyano' ? { b: e(100, 104, 116, 78, '#ffe3ad', 'opacity=".9" stroke="#e58a1f" stroke-width="8"') + c(60, 56, 17, '#e58a1f') } : { b: [[8, 30], [188, 24], [14, 176], [190, 174]].map(([x, y]) => `<g transform="translate(${x} ${y}) scale(.5) translate(-100 -100)">${ART[k]()}</g>`).join('') },
  arme: a => ({ b: around(9, a, .9, (x, y, w, i) => l(`M${x} ${y}q${40 * Math.cos(w + .8)} ${40 * Math.sin(w + .8)} ${52 * Math.cos(w)} ${52 * Math.sin(w)}`, i % 2 ? '#ff7a5c' : '#e2553a', 13)) }),
  kopf: () => ({ f: c(166, 96, 46, '#c9682f') + c(166, 92, 43, '#ffb170') + face(172, 86, 1) + p('M160 110Q176 128 194 108Z', '#8e2f4c') }),
  glocke: a => ({ f: p('M34 84C32-20 168-20 166 84Q150 98 134 84Q117 98 100 84Q83 98 66 84Q50 98 34 84Z', '#e27fc4') + p('M42 76C42-8 154-8 156 76Q100 90 42 76Z', '#ff9fd6') + e(72, 24, 15, 8, '#fff', 'opacity=".8" transform="rotate(-28 72 24)"') }),
  haus: a => ({ b: put('haus', 100, 122, 230) }),
  stab: a => ({ f: l(`M${a.t[0] + 4} ${a.t[1] - 12}Q${a.m[0]} ${a.b[1] - 6} ${a.f[0] - 34} ${a.f[1] - 4}`, '#fff', 15) + l(`M${a.t[0] + 4} ${a.t[1] - 12}Q${a.m[0]} ${a.b[1] - 6} ${a.f[0] - 34} ${a.f[1] - 4}`, '#2f8fd8', 7) + [.2, .4, .6, .8].map(u => { const x = a.t[0] + (a.f[0] - 34 - a.t[0]) * u, y = a.b[1] + 10 + Math.abs(u - .55) * 34; return l(`M${x} ${y - 11}v24`, '#2f8fd8', 6); }).join('') }),
  panzer: (a, k) => ({ f: put('panzer', a.m[0] - 4, a.m[1] - a.r[1] * .55, a.r[0] * 2.1) }),
  lunge: a => ({ f: l(`M${a.m[0] - 32} ${a.m[1] + 34}l-10 36h16M${a.m[0] + 24} ${a.m[1] + 34}l2 36h16`, '#1d73b8', 17) + c(a.m[0] - 12, a.m[1] + 4, 31, '#eaf6ff') + put('lunge', a.m[0] - 12, a.m[1] + 4, 52) }),
  zaehne: a => ({ f: put('zaehne', a.f[0] + 14, a.f[1] + 26, 62, -4), b: l(`M${a.t[0] - 4} ${a.t[1] - 24}h-34M${a.t[0] - 14} ${a.t[1]}h-34M${a.t[0] - 4} ${a.t[1] + 24}h-34`, '#fff', 7) }),
  ei: a => ({ f: put('ei', a.t[0] + 14, 150, 84) }),
  sprung: a => ({ b: l(`M${a.m[0] - 34} ${a.m[1]}L${a.m[0] - 78} ${a.m[1] - 22}L${a.m[0] - 48} ${a.m[1] + 34}L${a.m[0] - 84} ${a.m[1] + 66}h40`, '#7ed957', 21), f: l(`M${a.m[0] - 16} ${a.m[1] + 4}L${a.m[0] - 62} ${a.m[1] - 28}L${a.m[0] - 26} ${a.m[1] + 34}L${a.m[0] - 60} ${a.m[1] + 62}h42`, '#6cc644', 21) }),
  fell: a => ({ b: around(24, a, .95, (x, y, w, i) => l(`M${x} ${y}l${(24 + i % 3 * 5) * Math.cos(w)} ${(24 + i % 3 * 5) * Math.sin(w)}`, i % 2 ? '#a5826c' : '#6e4f3c', 13)), f: around(9, a, .5, (x, y) => l(`M${x - 10} ${y - 8}l5 17M${x + 4} ${y - 8}l5 17`, '#6e4f3c', 7)) }),
  feder: a => ({ b: [-62, -34, -8].map(d => put('feder', a.t[0] - 4, a.t[1] - 10, 108, d - 70)).join('') , f: [0, 1, 2, 3].map(i => put('feder', a.m[0] - 40 + i * 24, a.m[1] - a.r[1] * .62, 54, 90)).join('') }),
  fluegel: (a, k) => ({ b: `<g transform="translate(${a.b[0]} ${a.b[1] + 12})">${k === 'dino' ? p('M0 0Q-74-20-86-112Q-20-104 26-10Z', '#1f6f86') : e(-34, -48, 22, 62, '#bfeaf5', 'transform="rotate(-24)" stroke="#6cb9cf" stroke-width="5"')}</g>`, f: `<g transform="translate(${a.b[0]} ${a.b[1] + 12})">${k === 'dino' ? p('M-24 8Q-52-60-20-124Q34-78 30 8Z', '#2b8f9e') + l('M-12-4Q-24-52-14-88M8-2Q8-40-2-66', '#8fe0e4', 7) : e(4, -52, 24, 66, '#dff6fb', 'transform="rotate(10)" stroke="#6cb9cf" stroke-width="5" opacity=".92"')}</g>` }),
  nacht: a => ({ f: [-20, 18].map(d => c(a.f[0] + d, a.f[1] - 2, 24, '#8d5c36') + c(a.f[0] + d, a.f[1] - 2, 20, '#ffc02e') + c(a.f[0] + d + 2, a.f[1] - 2, 13, INK) + c(a.f[0] + d + 7, a.f[1] - 8, 5, '#fff')).join('') }),
  flossen: a => ({ b: p(`M${a.t[0] + 22} ${a.t[1]}l-56-40q20 40 0 84Z`, '#2f8fd8'), f: p(`M${a.m[0] + 10} ${a.m[1]}q-54 14-58 62q50-6 82-52Z`, '#2f8fd8') + l(`M${a.m[0] - 2} ${a.m[1] + 12}q-24 14-32 34`, '#bfe6ff', 6) }),
  flughaut: a => ({ b: put('flughaut', a.m[0] + 6, a.m[1] - 34, 260) }),
  hand: a => ({ f: l(`M${a.m[0] + 24} ${a.m[1] + 4}Q${a.m[0] + 50} ${a.m[1] + 34} ${a.m[0] + 84} ${a.m[1] + 24}`, '#8a5d3a', 17) + put('hand', a.m[0] + 104, a.m[1] + 10, 70, 60) + put('hand', a.m[0] - 50, a.m[1] + 24, 62, -100) }),
  gehirn: a => ({ b: l('M176 200L190 60', '#a97842', 11), f: put('gehirn', 100, 12, 78) + c(184, 60, 20, '#8f9bad') + c(178, 54, 6, '#c9d2de') }),
  klettern: a => ({ b: l('M64 130Q10 90 26 10M136 130Q190 90 174 10', '#8a5d3a', 19) + put('hand', 26, 0, 58, -8) + put('hand', 174, 0, 58, 8) + l('M-30-6Q100-34 230-6', '#4fae5a', 11) }),
  luft: a => ({ f: [-44, -18, 8].map(d => e(a.m[0] + d, a.m[1] + 4, 9, 15, '#3d1a10') + e(a.m[0] + d, a.m[1] + 4, 5, 10, '#8fe0ff')).join(''), b: [-44, -18, 8].map(d => l(`M${a.m[0] + d - 8} ${a.b[1] - 14}q8-14 0-26t0-24`, '#dff6fb', 8)).join('') }),
  faden: a => ({ b: l(`M${a.t[0] + 20} ${a.t[1]}L${a.t[0] - 20} ${a.t[1] - 30}`, '#fff', 5) + c(a.t[0] - 20, a.t[1] - 40, 46, '#eef2ff', 'opacity=".75"') + put('faden', a.t[0] - 20, a.t[1] - 40, 100) }),
  ruessel: a => ({ f: l(`M${a.f[0] + 12} ${a.f[1] + 18}q44 0 50 40q2 26-18 22q-14-6-2-16`, '#4a2d4f', 10) }),
  wachs: a => ({ f: e(100, 104, 108, 104, '#9fe8ff', 'opacity=".28"') + e(100, 104, 108, 104, 'none', 'stroke="#d5f6ff" stroke-width="8"') + l('M24 74Q38 34 74 18', '#fff', 11) }),
  leitung: a => ({ b: l('M100 130V-30', '#3f8f3a', 34) + l('M92 130V-24M108 130V-24', '#8fd6ff', 7) + p('M116 20Q156-26 190 0Q170 40 116 38ZM84 54Q44 8 8 34Q28 74 84 72Z', '#66c468') + c(100, -30, 24, '#79c95a') }),
  samen: a => ({ f: [[34, 78], [166, 78], [52, 150], [150, 150]].map(([x, y]) => put('samen', x, y, 58)).join('') }),
  zapfen: a => ({ f: [[42, 62], [158, 62], [52, 130], [148, 130]].map(([x, y]) => put('zapfen', x, y, 54)).join('') }),
  apfel: a => ({ f: [[42, 62], [158, 62], [52, 130], [148, 130]].map(([x, y]) => put('apfel', x, y, 52)).join('') }),
  bluete: a => ({ f: [[36, 58], [164, 58], [100, 6]].map(([x, y]) => put('bluete', x, y, 74)).join('') }),
  // Eigenschaften, die im jeweiligen Level nicht helfen
  farbe: a => ({ f: around(9, a, .8, (x, y, w, i) => c(x, y, 10, ['#f0523d', '#2f8fd8', '#46bf64', '#ffd23f', '#a05fd6'][i % 5])) }),
  winzig: () => ({ z: .6 }),
  riesig: () => ({ z: 1.5 }),
  dunkel: a => ({ f: p(`M${a.f[0] - 34} ${a.f[1] - 18}Q${a.f[0] - 30} ${a.f[1] - 74} ${a.f[0] - 74} ${a.f[1] - 58}Q${a.f[0] - 10} ${a.f[1] - 100} ${a.f[0] + 34} ${a.f[1] - 18}Z`, '#4a5fc1') + l(`M${a.f[0] - 36} ${a.f[1] - 17}H${a.f[0] + 36}`, '#fff', 13) + c(a.f[0] - 74, a.f[1] - 56, 12, '#ffd23f') + zzz(a.f[0] + 34, a.f[1] - 50) }),
  schnecke: a => ({ f: c(a.b[0] - 18, a.b[1] + 4, 42, '#b8693d') + l(`M${a.b[0] - 18} ${a.b[1] + 4}q0-12 11-10q15 5 8 20q-12 17-30 5q-18-18 0-38q22-17 42 2`, '#f5c99a', 8) }),
  blatt: a => ({ b: put('blatt', 32, 90, 150, -80) + put('blatt', 168, 90, 150) }),
};
const gearOf = (from, i) => GEAR[i](BODY[from], from);
// Größerer Ausschnitt, damit Flügel und Schwänze Platz haben
const WIDE = 'viewBox="-50 -50 300 300"';
const wide = (inner, x = '') => `<svg xmlns="http://www.w3.org/2000/svg" ${WIDE} ${x}>${inner}</svg>`;
const sized = (g, s) => g.z ? `<g transform="translate(100 100) scale(${g.z}) translate(-100 -100)">${s}</g>` : s;
function drawGeared(from, i) { const g = gearOf(from, i); return wide(sized(g, `<g class="back">${g.b || ''}</g>${ART[from]()}${g.f || ''}`), 'overflow="visible" aria-hidden="true"'); }

// Was die Kraft-Taste macht
const ACT = {
  geissel: 'dash', glocke: 'dash', stab: 'dash', flossen: 'dash', luft: 'dash', lunge: 'dash',
  arme: 'grab', hand: 'grab', ruessel: 'grab', leitung: 'grab', bluete: 'grab',
  sonne: 'make', nacht: 'make', samen: 'make', zapfen: 'make', apfel: 'make',
  team: 'guard', haus: 'guard', panzer: 'guard', ei: 'guard', fell: 'guard', feder: 'guard', wachs: 'guard',
  sprung: 'air', fluegel: 'air', flughaut: 'air', klettern: 'air',
  kopf: 'snap', zaehne: 'snap', gehirn: 'stone', faden: 'web', gross: 'big',
};
const VERB = {
  geissel: 'Flitzen!', glocke: 'Pumpen!', stab: 'Lossausen!', flossen: 'Tauchen!', luft: 'Durchatmen!', lunge: 'An Land!',
  arme: 'Angeln!', hand: 'Greifen!', ruessel: 'Trinken!', leitung: 'Wachsen!', bluete: 'Anlocken!',
  sonne: 'Licht tanken!', nacht: 'Umschauen!', samen: 'Aussäen!', zapfen: 'Loslassen!', apfel: 'Abwerfen!',
  team: 'Zusammen!', haus: 'Ins Haus!', panzer: 'Einziehen!', ei: 'Ins Ei!', fell: 'Kuscheln!', feder: 'Aufplustern!', wachs: 'Abdichten!',
  sprung: 'Springen!', fluegel: 'Fliegen!', flughaut: 'Segeln!', klettern: 'Hochklettern!',
  kopf: 'Schnappen!', zaehne: 'Zubeißen!', gehirn: 'Werfen!', faden: 'Netz bauen!', gross: 'Groß machen!',
  farbe: 'Schillern!', winzig: 'Schrumpfen!', riesig: 'Aufblasen!', dunkel: 'Schlafen!', schnecke: 'Trödeln!', blatt: 'Wedeln!',
};

// Weitere Tiere und Futter, die nur in der Nahrungskette vorkommen
const WILD = {
  fress: () => p('M22 104Q4 60 44 58Q52 14 98 30Q142 6 158 50Q200 62 180 104Q198 150 150 154Q132 192 92 172Q44 188 42 146Q6 142 22 104Z', '#4d8f5a') + p('M34 102Q22 70 54 68Q62 32 98 44Q138 24 146 62Q180 72 166 104Q178 138 142 140Q122 172 92 156Q54 168 54 134Q22 132 34 102Z', '#74bd7b') + c(62, 128, 15, '#3a7046') + c(136, 132, 9, '#a9e0a6') + eye(82, 78, 15) + eye(124, 78, 15) + l('M62 58l30 9M144 58l-30 9', '#2c5a37', 7) + p('M66 102Q102 118 142 102Q134 142 104 142Q74 142 66 102Z', '#5b1f3a') + p('M76 106l8 12 8-9zM116 110l9 9 7-13z', '#fff'),
  krebs: () => [0, 1, 2, 3, 4].map(i => e(38 + i * 22, 140, 9, 24, '#a83a2c', `transform="rotate(24 ${38 + i * 22} 140)"`) + e(38 + i * 22, 70, 9, 22, '#a83a2c', `transform="rotate(-24 ${38 + i * 22} 70)"`)).join('') + p('M30 104L-8 72Q4 104-8 136Z', '#a83a2c') + e(92, 104, 76, 38, '#d9573f') + l('M52 74v60M76 68v72M100 68v72', '#a83a2c', 6) + l('M156 94Q200 74 196 112M156 118Q196 122 184 148', '#a83a2c', 14) + l('M54 60M132 74L140 50', '#a83a2c', 8) + eye(142, 48, 16) + l('M126 32l30 8', '#5e1c14', 7) + p('M128 116h30l-8 16h-14Z', '#5b1f3a'),
  panzerf: () => p('M40 104L0 58Q14 104 0 150Z', '#4c5a66') + e(92, 104, 66, 42, '#6d7f8d') + p('M94 58Q150 44 190 88L196 116Q160 156 96 150Q114 104 94 58Z', '#a08a5c') + p('M108 70Q150 60 178 90L180 104Q130 98 110 92Z', '#c9b27e') + l('M124 66l-6 80', '#7c693f', 6) + eye(150, 86, 14) + l('M134 68l34 10', '#4b3d20', 7) + p('M134 116L194 108Q188 146 138 142Z', '#5b1f3a') + p('M150 114l8 18 9-20zM180 110l4 16 8-18zM142 141l8-15 8 14zM170 138l7-14 6 10z', '#fff') + p('M66 134Q48 160 58 176Q86 164 94 146Z', '#4c5a66'),
  kroko: () => l('M54 124Q18 124-8 96', '#4d5f2c', 26) + l('M66 138l-16 34M122 138l16 34', '#4d5f2c', 21) + e(90, 122, 64, 32, '#77893f') + p('M100 92Q130 60 158 84L204 104Q206 118 190 120L104 122Z', '#77893f') + p('M104 122L196 120Q188 144 126 144Q104 140 104 122Z', '#c8cf8e') + p('M130 121l7 13 7-13zM152 121l7 13 7-13zM174 121l7 12 7-12z', '#fff') + c(134, 72, 18, '#77893f') + eye(136, 72, 13) + l('M118 54l32 8', '#34421a', 7) + [36, 58, 80].map(x => p(`M${x} 96l10-18 10 18Z`, '#4d5f2c')).join(''),
  segel: () => p('M28 110Q40 6 90 4Q136 12 134 108Z', '#c2452d') + l('M50 108Q54 50 70 22M76 104V12M102 104Q104 40 104 16M122 104Q124 60 118 34', '#f08a5c', 7) + l('M44 126Q14 130-10 110', '#6b4a2b', 20) + l('M62 138l-12 34M118 138l12 34', '#6b4a2b', 18) + e(88, 124, 58, 26, '#96693d') + p('M112 100Q150 72 186 104L190 122Q150 146 112 132Z', '#96693d') + p('M134 124L188 118Q180 142 136 138Z', '#5b1f3a') + p('M146 122l6 13 7-14zM168 120l5 12 7-13z', '#fff') + eye(150, 98, 12) + l('M134 82l30 8', '#3f2814', 6),
  trex: () => p('M74 104Q24 112-12 82Q18 88 42 70Z', '#4c7a3a') + l('M80 142l-14 32h24M112 144l6 30h22', '#3a602c', 22) + e(88, 114, 50, 42, '#6a9c4f') + e(104, 126, 30, 28, '#dfe6a8') + l('M124 108q20 0 20 16', '#4c7a3a', 11) + p('M88 84Q86 22 132 22Q186 20 196 56L194 72Q160 82 130 82L118 112Z', '#6a9c4f') + p('M130 80L192 72Q192 100 148 102Q132 98 130 80Z', '#5b1f3a') + p('M140 79l7 14 7-16zM160 77l6 13 7-15zM178 74l5 12 7-13zM150 101l6-11 6 9z', '#fff') + eye(146, 48, 14) + l('M128 30l34 8', '#2b4a1e', 8),
  schlange: () => l('M-4 164Q30 120 62 156T122 156Q150 130 128 104', '#3c8a5c', 30) + l('M0 160Q30 122 62 154T120 152', '#ffd23f', 9, 'stroke-dasharray="1 24"') + e(142, 78, 50, 34, '#4fae77') + p('M130 92Q166 100 188 82Q182 108 146 110Z', '#5b1f3a') + p('M152 95l5 13 6-14zM172 91l4 11 7-14z', '#fff') + l('M184 96l18 8M202 104l10-5M202 104l6 9', '#e2343f', 5) + eye(146, 66, 14) + l('M128 46l34 10', '#1f5a3a', 7),
  katze: () => l('M34 116Q-6 110 0 66', '#b56f2c', 17) + l('M54 132l-6 42M78 138v36M116 138v36M136 130l8 44', '#b56f2c', 20) + e(86, 116, 60, 34, '#dd9440') + [44, 68, 92].map(x => l(`M${x} 88v24`, '#8a4f1a', 8)).join('') + p('M112 48l4-34 28 22zM158 40l24-24 6 36z', '#dd9440') + c(148, 74, 44, '#dd9440') + e(160, 92, 28, 20, '#ffeccf') + eye(134, 66, 13) + eye(166, 66, 13) + l('M118 48l26 9M182 48l-24 9', '#6b3a10', 7) + c(162, 82, 6, INK) + p('M140 94Q162 106 184 94Q180 112 162 112Q144 112 140 94Z', '#5b1f3a') + p('M146 96l6 32 9-30zM168 98l7 30 8-33z', '#fff'),
  krume: () => c(100, 104, 66, '#d98a00') + c(100, 98, 62, '#ffd23f') + c(80, 78, 17, '#fff3b8') + c(124, 120, 9, '#f0ab1c') + c(86, 124, 7, '#f0ab1c'),
  minialge: () => cell(70, 78, 42, '#8adb7a', '#3f9a4c') + cell(130, 88, 42, '#8adb7a', '#3f9a4c') + cell(96, 138, 42, '#8adb7a', '#3f9a4c'),
  plankton: () => l('M40 80L10 52M40 80L4 88M60 130l-14 34M88 138l-6 36M116 134l6 34', '#e2705a', 9) + e(88, 104, 62, 38, '#ff9e7a') + e(80, 92, 34, 11, '#ffd2bf') + p('M146 92L196 66 186 106 196 142 146 118Z', '#e2705a') + eye(50, 96, 14),
  korn: () => [[66, 120, -30], [130, 118, 28], [98, 66, 0]].map(([x, y, d]) => rot(d, x, y, e(x, y, 24, 42, '#b5792e') + e(x - 3, y - 3, 18, 34, '#edbd62') + l(`M${x} ${y - 24}v44`, '#b5792e', 5))).join(''),
  tropfen: () => p('M100 14Q168 92 168 126A68 62 0 0 1 32 126Q32 92 100 14Z', '#1f86dd') + p('M100 42Q148 98 148 124A48 46 0 0 1 52 124Q52 98 100 42Z', '#5db4f5') + e(76, 124, 11, 21, '#e0f3ff'),
};
// Nahrungskette je Level: Futter → du → Fressfeind. [Sammlung, Bild, Name]
const CHAIN = {
  bakt: [['W', 'krume', 'Nährstoffe'], ['W', 'fress', 'Fress-Zelle']], flitz: [['W', 'krume', 'Nährstoffe'], ['W', 'fress', 'Fress-Zelle']],
  cyano: [['I', 'sonne', 'Sonnen-Licht'], ['A', 'einzeller', 'Wimper-Tierchen']], einzeller: [['A', 'bakt', 'Bakterien'], ['W', 'fress', 'Fress-Zelle']],
  kugel: [['W', 'minialge', 'Mini-Algen'], ['A', 'qualle', 'Ur-Qualle']], polyp: [['W', 'plankton', 'Plankton'], ['I', 'schnecke', 'Meeres-Schnecke']],
  wurm: [['W', 'minialge', 'Mini-Algen'], ['W', 'krebs', 'Riesen-Krebs']], fisch: [['A', 'wurm', 'Würmer'], ['W', 'panzerf', 'Panzer-Fisch']],
  lurch: [['A', 'insekt', 'Insekten'], ['W', 'kroko', 'Riesen-Lurch']], reptil: [['A', 'insekt', 'Insekten'], ['W', 'segel', 'Segel-Echse']],
  dino: [['A', 'flieger', 'Libellen'], ['W', 'trex', 'Raub-Dino']], vogel: [['W', 'korn', 'Körner'], ['W', 'schlange', 'Schlange']],
  saeuger: [['A', 'insekt', 'Insekten'], ['A', 'eule', 'Eule']], affe: [['I', 'apfel', 'Früchte'], ['W', 'katze', 'Säbelzahn-Katze']],
  glieder: [['W', 'minialge', 'Mini-Algen'], ['W', 'krebs', 'Riesen-Krebs']], insekt: [['I', 'blatt', 'Blätter'], ['A', 'spinne', 'Spinne']],
  flieger: [['I', 'bluete', 'Blüten-Saft'], ['A', 'frosch', 'Frosch']], alge: [['I', 'sonne', 'Sonnen-Licht'], ['I', 'schnecke', 'Wasser-Schnecke']],
  moos: [['I', 'sonne', 'Sonnen-Licht'], ['A', 'insekt', 'Insekt']], farn: [['W', 'tropfen', 'Wasser'], ['A', 'insekt', 'Insekt']],
  samen: [['I', 'sonne', 'Sonnen-Licht'], ['A', 'glieder', 'Riesen-Krabbler']],
};
const beast = ([set, k]) => ({ A: ART, I: ICON, W: WILD })[set][k]();
