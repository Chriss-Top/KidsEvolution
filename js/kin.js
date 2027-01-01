// Das Wesen entsteht aus seinen Genen: Körper, Farbe, Lebensraum, Name, Futter und Feinde. Es gibt keinen festen Stammbaum.

// ---- Platz am Körper. Ein neues Gen verdrängt das alte am selben Platz.
const SLOT = { geissel: 'schwanz', flossen: 'schwanz', stab: 'schwanz', faden: 'schwanz', fluegel: 'flug', flughaut: 'flug', leitung: 'flug', panzer: 'haut', schnecke: 'haut', haus: 'haut', fell: 'haut', feder: 'haut', wachs: 'haut',
  gehirn: 'kopf', dunkel: 'kopf', nacht: 'auge', zaehne: 'mund', ruessel: 'mund', arme: 'glied', hand: 'glied', klettern: 'glied', sprung: 'glied', lunge: 'glied', gross: 'mass', riesig: 'mass', winzig: 'mass',
  sonne: 'licht', blatt: 'licht', ei: 'baby', samen: 'baby', zapfen: 'baby', apfel: 'baby', farbe: 'schmuck', bluete: 'schmuck', team: 'team', luft: 'luft' };
const MAXGENES = 7;
const merge = (base, extra) => extra.reduce((g, i) => [...g.filter(k => SLOT[k] !== SLOT[i]), i], [...base]);
// Ein Gen setzt sich in der ganzen Art durch. Zurück kommt auch, was dafür verschwindet.
function adopt(genes, i) { const next = merge(genes, [i]).slice(-MAXGENES); return [next, genes.filter(k => !next.includes(k))]; }

// ---- Lebensraum: folgt aus den Genen. Nach ein paar Runden kann das Wesen an Land gehen, fliegen oder zur Pflanze werden.
const LAND = { lunge: 2, luft: 2, klettern: 2, sprung: 2, hand: 1, fell: 1, feder: 1, ei: 1, gehirn: 1, flughaut: 1, fluegel: 1 }, SEA = { flossen: 2, geissel: 1, arme: 1, haus: 1 };
const GREEN = { sonne: 1, blatt: 2, leitung: 2, samen: 2, zapfen: 2, apfel: 2, bluete: 1 };
const sum = (genes, t) => genes.reduce((n, i) => n + (t[i] || 0), 0), has = (genes, ...k) => k.some(i => genes.includes(i));
function kinOf(genes, age, animal) {
  const land = sum(genes, LAND), sea = sum(genes, SEA), green = sum(genes, GREEN);
  let mode = 'swim';
  if (!animal && age > 1 && green >= 3 && green > land + sea) mode = 'grow';
  else if (age > 3 && land >= 2 && land > sea) mode = has(genes, 'fluegel', 'flughaut') ? 'fly' : 'walk';
  return { mode, age };
}
const stageOf = age => age < 3 ? 0 : age < 8 ? 1 : age < 14 ? 2 : 3;
function sceneOf({ mode, age }, genes) {
  const n = age / 3 | 0, of = (...s) => s[n % s.length];
  if (mode === 'swim') return age < 4 ? 'urmeer' : of('meer', 'riff'); if (mode === 'grow' && age < 5) return 'riff';
  return has(genes, 'nacht') && n % 2 ? 'nacht' : has(genes, 'fell', 'feder') && n % 2 ? 'eis' : of('wald', 'ufer', 'wiese');
}
// Neue Gene, die zu diesem Alter passen. Verwickelte Gene brauchen einen Körper aus vielen Zellen.
const EARLY = ['geissel', 'sonne', 'farbe', 'gross', 'winzig', 'team', 'dunkel', 'panzer', 'arme', 'wachs', 'zaehne', 'flossen'];
const MID = ['schnecke', 'haus', 'faden', 'ruessel', 'nacht', 'stab', 'luft', 'lunge', 'ei', 'riesig', 'sprung'], LATE = ['fell', 'feder', 'fluegel', 'flughaut', 'hand', 'klettern', 'gehirn'];
function poolOf(genes, { mode, age }, animal) {
  let g = [...EARLY, ...(age > 2 ? MID : []), ...(age > 6 ? LATE : [])];
  if (!animal && has(genes, 'sonne', 'blatt')) g = [...g, 'samen', 'leitung', 'bluete', 'blatt', ...(age > 5 ? ['zapfen', 'apfel'] : [])];
  if (mode === 'grow') g = ['farbe', 'winzig', 'riesig', 'team', 'dunkel', 'panzer', 'wachs', 'zaehne', 'sonne', 'samen', 'leitung', 'bluete', 'blatt', 'zapfen', 'apfel', 'faden'];
  return g.filter(i => !genes.includes(i) && !(animal && i === 'sonne'));
}

// ---- Nahrungskette: [Sammlung, Bild, Name]
const FOOD = {
  swim: [[['W', 'krume', 'Nährstoffe']], [['W', 'minialge', 'Mini-Algen'], ['W', 'plankton', 'Plankton']], [['W', 'plankton', 'Plankton'], ['A', 'wurm', 'Würmer']]],
  walk: [[['A', 'insekt', 'Insekten'], ['W', 'korn', 'Körner'], ['I', 'apfel', 'Früchte']]], fly: [[['A', 'flieger', 'Libellen'], ['W', 'korn', 'Körner'], ['I', 'bluete', 'Blüten-Saft']]],
  grow: [[['I', 'sonne', 'Sonnen-Licht'], ['W', 'tropfen', 'Wasser']]],
};
const FOES = {
  swim: [[['W', 'fress', 'Fress-Zelle'], ['A', 'einzeller', 'Wimper-Tierchen']], [['W', 'krebs', 'Riesen-Krebs'], ['A', 'qualle', 'Ur-Qualle']], [['W', 'panzerf', 'Panzer-Fisch'], ['A', 'hai', 'Hai']]],
  walk: [[['W', 'kroko', 'Riesen-Lurch'], ['W', 'segel', 'Segel-Echse']], [['W', 'trex', 'Raub-Dino'], ['W', 'schlange', 'Schlange'], ['W', 'katze', 'Säbelzahn-Katze']]], fly: [[['A', 'frosch', 'Frosch'], ['A', 'spinne', 'Spinne']], [['A', 'eule', 'Eule'], ['W', 'schlange', 'Schlange'], ['W', 'katze', 'Säbelzahn-Katze']]],
  grow: [[['I', 'schnecke', 'Schnecke']], [['A', 'insekt', 'Insekt'], ['A', 'glieder', 'Riesen-Krabbler']]],
};
function chainOf({ mode, age }) {
  const at = (t, lv) => { const q = t[Math.min(lv, t.length - 1)]; return q[age % q.length]; }, lv = mode === 'swim' ? Math.min(2, stageOf(age)) : mode === 'grow' ? +(age > 4) : +(age > 9);
  return [at(FOOD[mode], lv), at(FOES[mode], lv)];
}

// ---- Name aus den neuesten Genen
const NOUN = { swim: ['Zelle', 'Schwimmer', 'Schwimmer', 'Taucher'], walk: ['Zelle', 'Krabbler', 'Läufer', 'Renner'], fly: ['Zelle', 'Flatterer', 'Flieger', 'Segler'], grow: ['Zelle', 'Pflänzchen', 'Strauch', 'Baum'] };
const nameOf = (genes, kin) => genes.length ? [...genes.slice(-2).reverse().map(i => GENE[i].w), NOUN[kin.mode][stageOf(kin.age)]].join('-') : kin.age ? 'Blubb-' + NOUN[kin.mode][stageOf(kin.age)] : 'Blubb';

// ---- Farbe: Mischung aus den Farben aller Gene
function toneOf(genes, tint = 0, green) {
  let x = green ? -1.6 : Math.cos(-.35), y = green ? 2.2 : Math.sin(-.35); genes.forEach((i, k) => { const w = GENE[i].h * Math.PI / 180, v = .5 + k * .2; x += v * Math.cos(w); y += v * Math.sin(w); });
  const h = Math.round((Math.atan2(y, x) * 180 / Math.PI + 360 + tint) % 360), t = (s, q) => `hsl(${h},${s}%,${q}%)`;
  return { f: t(74, 69), d: t(52, 49), l: t(90, 89) };
}

// ---- Körper je Lebensraum und Alter. a: f Gesicht, m Mitte, t Schwanz, b Rücken, r Körper-Radien
function bodyOf({ mode, age, tint }, genes) {
  const { f, d, l: li } = toneOf(genes, tint, mode === 'grow'), st = stageOf(age), L = (q, w = 8, s = d) => l(q, s, w);
  if (st === 0) return { d, a: { f: [102, 98], m: [100, 100], t: [30, 104], b: [90, 62], r: [72, 44] }, s: e(100, 105, 76, 47, d) + e(100, 100, 75, 45, f) + e(66, 76, 20, 9, '#fff', 'opacity=".65" transform="rotate(-22 66 76)"') + c(48, 104, 8, d, 'opacity=".5"') + c(154, 112, 6, d, 'opacity=".5"') + face(102, 98) };
  if (mode === 'grow') {
    if (st === 1) return { d, a: { f: [100, 122], m: [100, 122], t: [58, 152], b: [100, 76], r: [50, 42] }, s: [-64, -32, 0, 32, 64].map(g => rot(g, 100, 124, p('M88 112Q70 62 100 22Q130 62 112 112Z', g % 64 ? f : d))).join('') + e(100, 128, 48, 40, d) + e(100, 123, 47, 38, f) + face(100, 120) + L('M70 170Q100 156 130 170', 10, '#7a5230') };
    const big = st === 3; return { d, a: { f: [100, 86], m: [100, 84], t: [58, 134], b: [100, 32], r: [62, 54] }, s: e(100, 190, 52, 9, '#000', 'opacity=".15"') + l('M100 188V118M100 150L70 124M100 144L132 120', '#85583a', big ? 27 : 19) + c(54, 100, big ? 40 : 30, d) + c(146, 100, big ? 40 : 30, d) + c(66, 60, 36, d) + c(134, 60, 36, d) + e(100, 86, 60, 54, f) + c(74, 54, 22, li, 'opacity=".55"') + c(128, 48, 15, li, 'opacity=".55"') + face(100, 86) };
  }
  if (st === 1) {
    const legs = mode === 'walk' ? L('M52 128l-8 30M82 134l-4 32M112 134l4 32M138 128l10 30', 11) : mode === 'fly' ? L('M92 134v26M116 134v26', 9) : '';
    return { d, a: { f: [144, 90], m: [88, 110], t: [14, 124], b: [80, 74], r: [70, 36] }, s: legs + [[30, 120, 22], [58, 113, 30], [94, 108, 38]].map(([x, y, r], i) => c(x, y + 4, r, d) + c(x, y, r, f) + e(x, y + r * .5, r * .55, r * .3, li, 'opacity=".6"')).join('') + L('M132 56Q128 34 116 28M158 56Q164 34 176 30', 7) + c(144, 94, 44, d) + c(144, 90, 43, f) + e(122, 66, 12, 7, '#fff', 'opacity=".6" transform="rotate(-35 122 66)"') + face(146, 88, 1) };
  }
  if (mode === 'swim') return { d, a: { f: [150, 92], m: [100, 104], t: [36, 104], b: [96, 60], r: [70, 46] },
    s: p('M50 104L8 66Q20 104 8 142Z', d) + p('M70 66Q96 18 124 62Z', d) + (st === 3 ? p('M58 74l-12-26 26 14zM128 60l8-28 16 32z', d) : '') + p('M34 104Q66 52 122 54Q184 58 188 102Q182 150 122 152Q66 152 34 104Z', f) + p('M60 126Q110 142 184 116Q172 150 122 152Q82 152 60 126Z', li) + L('M122 74Q108 102 122 132', 6) + [[72, 96], [88, 84], [90, 108]].map(([x, y]) => c(x, y, 6, d, 'opacity=".45"')).join('') + side(154, 90, 1.1) };
  if (mode === 'fly') return { d, a: { f: [142, 66], m: [90, 112], t: [32, 126], b: [84, 82], r: [50, 40] },
    s: L('M84 146v32h16M108 146v32h16', 9) + p('M58 104L8 118 14 140 64 134Z', d) + (st === 3 ? p('M118 40L104 8 128 24 138 4 148 34Z', d) : '') + e(92, 112, 52, 42, d) + e(92, 109, 51, 40, f) + e(106, 124, 32, 22, li) + c(138, 70, 40, d) + c(138, 67, 39, f) + side(146, 64, 1.1) };
  return { d, a: { f: [148, 76], m: [86, 122], t: [26, 112], b: [78, 88], r: [56, 36] },
    s: L('M36 118Q10 112 4 82', 16) + L('M56 140v38M116 140v38', 21) + e(88, 124, 60, 38, d) + e(88, 120, 59, 36, f) + L('M76 144v36M134 140v40', 21, f) + e(92, 138, 38, 15, li) + (st === 3 ? p('M118 52L108 12 142 38ZM158 38L188 10 182 54Z', d) : c(118, 48, 14, d) + c(176, 48, 14, d)) + c(148, 82, 44, d) + c(148, 78, 43, f) + e(150, 98, 26, 16, li) + face(150, 76, 1.05) };
}
// Mehrere Gene an einem Körper: back bewegt sich hinter dem Tier, main ist der Rest
function layers(kin, genes) {
  const B = bodyOf(kin, genes), x = { body: B.s, d: B.d, feder: genes.includes('feder') || kin.mode === 'fly' }, gs = genes.map(i => GEAR[i](B.a, x)), z = Math.max(.6, Math.min(1.4, gs.reduce((m, g) => m * (g.z || 1), 1)));
  const sized = s => z === 1 ? s : `<g transform="translate(100 100) scale(${z}) translate(-100 -100)">${s}</g>`, back = gs.map(g => g.b || '').join(''), [fx, fy] = B.a.f;
  const brow = kin.hunter ? l(`M${fx - 34} ${fy - 30}L${fx - 6} ${fy - 17}M${fx + 36} ${fy - 30}L${fx + 8} ${fy - 17}`, INK, 9) + p(`M${fx - 11} ${fy + 20}l5 14 6-13zM${fx + 7} ${fy + 20}l5 14 6-13z`, '#fff', `stroke="${INK}" stroke-width="2"`) : '';
  return { back: back && sized(back), main: sized(B.s + gs.map(g => g.f || '').join('') + brow) };
}
const drawKin = (kin, genes) => { const g = layers(kin, genes); return wide(`<g class="back">${g.back}</g>${g.main}`, 'overflow="visible" aria-hidden="true"'); };
