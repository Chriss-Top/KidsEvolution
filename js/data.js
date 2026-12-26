// Der Stammbaum. Jeder Eintrag ist eine Lebensform.
// n Name · t ungefähr vor wie vielen Millionen Jahren (0 = heute) · scene Hintergrund
// mode Bewegung (swim, walk, fly, grow) · fact Lernsatz · q Problem der Runde · fx Ereignis beim Zuschauen
// o Auswahl: i Bild, t Titel, d Erklärung; dazu entweder
//   to + r (Eigenschaft hilft, r sagt warum) oder why (hilft hier nicht, why sagt warum)
const TREE = {
  bakt: { n: 'Bakterium', t: 3500, scene: 'urmeer', mode: 'swim', fact: 'Bakterien sind winzig klein. Sie waren die ersten Lebewesen.',
    q: 'Im Wasser gibt es wenig Futter. Was hilft?', fx: 'food', o: [
      { i: 'geissel', t: 'Schwänzchen', d: 'Damit kann man schwimmen.', to: 'flitz', r: 'Mit Schwänzchen kommt man schneller zum Futter.' },
      { i: 'sonne', t: 'Sonnen-Kraft', d: 'Futter machen aus Licht.', to: 'cyano', r: 'Mit Sonnen-Kraft macht man sich das Futter selbst.' },
      { i: 'farbe', t: 'Bunte Punkte', d: 'Das sieht hübsch aus.', why: 'Bunte Punkte machen nicht satt.' }] },
  flitz: { n: 'Flitz-Bakterium', t: 3000, scene: 'urmeer', mode: 'swim', fact: 'Es dreht sein Schwänzchen wie einen Propeller.',
    q: 'Achtung! Andere wollen dich fressen. Was hilft?', fx: 'hunter', o: [
      { i: 'winzig', t: 'Noch kleiner', d: 'Winziger als winzig.', why: 'Ganz Kleine kann man leicht fressen.' },
      { i: 'gross', t: 'Größer werden', d: 'Mit einem Zell-Kern in der Mitte.', to: 'einzeller', r: 'Große passen nicht so leicht in einen Mund.' },
      { i: 'farbe', t: 'Bunte Punkte', d: 'Das sieht hübsch aus.', why: 'Den Jägern sind bunte Punkte ganz egal.' }] },
  cyano: { n: 'Blau-Grün-Bakterium', t: 2700, scene: 'urmeer', mode: 'swim', fact: 'Es macht Luft zum Atmen. Die brauchen wir noch heute!',
    q: 'Das Wasser schubst dich hin und her. Was hilft?', fx: 'sun', o: [
      { i: 'team', t: 'Zusammen wohnen', d: 'Du ziehst in eine große Zelle ein.', to: 'alge', r: 'In der großen Zelle ist es sicher. Dafür gibst du ihr Futter ab.' },
      { i: 'dunkel', t: 'Ins Dunkle', d: 'Tief unten ist es ruhig.', why: 'Im Dunkeln fehlt das Licht. Ohne Licht gibt es kein Futter.' },
      { i: 'schnecke', t: 'Langsam sein', d: 'Immer mit der Ruhe.', why: 'Langsam sein hilft nicht gegen die Wellen.' }] },
  einzeller: { n: 'Wimper-Tierchen', t: 1500, scene: 'urmeer', mode: 'swim', fact: 'Es ist nur eine einzige Zelle. Zellen sind die Bau-Steine von allen Lebewesen.',
    q: 'Die Jäger werden immer größer! Was hilft?', fx: 'hunter', o: [
      { i: 'schnecke', t: 'Langsam sein', d: 'Immer mit der Ruhe.', why: 'Langsame werden schnell erwischt.' },
      { i: 'dunkel', t: 'Schlafen', d: 'Augen zu und warten.', why: 'Beim Schlafen kann man nicht weglaufen.' },
      { i: 'team', t: 'Zusammen halten', d: 'Viele Zellen kleben aneinander.', to: 'kugel', r: 'Zusammen sind viele Zellen groß und stark.' }] },
  kugel: { n: 'Zell-Kugel', t: 800, scene: 'meer', mode: 'swim', fact: 'Viele Zellen helfen einander. Auch du bist aus vielen Zellen gebaut.',
    q: 'Leckeres Futter treibt vorbei. Wie bekommst du es?', fx: 'food', o: [
      { i: 'arme', t: 'Fang-Arme', d: 'Damit greift man das Futter.', to: 'polyp', r: 'Mit Fang-Armen angelt man sich das Futter.' },
      { i: 'dunkel', t: 'Schlafen', d: 'Vielleicht kommt das Futter ja.', why: 'Wer schläft, verpasst das Futter.' },
      { i: 'kopf', t: 'Ein Kopf', d: 'Vorne ist der Mund.', to: 'wurm', r: 'Mit einem Kopf weiß man, wo vorne ist. So findet man Futter.' }] },
  polyp: { n: 'Polyp', t: 580, scene: 'meer', mode: 'swim', fact: 'Er hat kein Gehirn. Aber er hat viele Arme!',
    q: 'Auf dem Meeres-Boden wird es eng. Was hilft?', fx: 'food', o: [
      { i: 'glocke', t: 'Schwimm-Glocke', d: 'Auf und zu, so schwebt man weg.', to: 'qualle', r: 'Mit der Schwimm-Glocke kommt man überall hin.' },
      { i: 'haus', t: 'Haus aus Kalk', d: 'Fest wie ein Stein.', to: 'koralle', r: 'Im Haus aus Kalk ist man gut geschützt.' },
      { i: 'fluegel', t: 'Flügel', d: 'Hoch in die Luft!', why: 'Dünne Flügel helfen hier unter Wasser nicht.' }] },
  qualle: { n: 'Qualle', t: 500, scene: 'meer', mode: 'swim', fact: 'Quallen sind fast ganz aus Wasser. Es gab sie schon vor den Dinos!' },
  koralle: { n: 'Koralle', t: 240, scene: 'riff', mode: 'grow', fact: 'Korallen sind Tiere! Zusammen bauen sie ein riesiges Riff.' },
  wurm: { n: 'Ur-Wurm', t: 550, scene: 'meer', mode: 'swim', fact: 'Er hat vorne einen Kopf und hinten einen Po. Das war ganz neu!',
    q: 'Ein schneller Jäger kommt! Was hilft?', fx: 'hunter', o: [
      { i: 'stab', t: 'Rücken-Stab', d: 'Er macht den Körper stark.', to: 'fisch', r: 'Mit starkem Rücken schwimmt man schnell davon.' },
      { i: 'panzer', t: 'Panzer', d: 'Eine harte Schale zum Schutz.', to: 'glieder', r: 'An der harten Schale beißt sich der Jäger die Zähne aus.' },
      { i: 'dunkel', t: 'Schlafen', d: 'Augen zu und warten.', why: 'Beim Schlafen kann man nicht fliehen.' }] },
  fisch: { n: 'Ur-Fisch', t: 480, scene: 'meer', mode: 'swim', fact: 'Er hat innen einen Rücken-Stab. Du hast dort deine Wirbel-Säule.',
    q: 'Das Wasser im See wird immer weniger! Was hilft?', fx: 'dry', o: [
      { i: 'lunge', t: 'Lunge und starke Flossen', d: 'Luft atmen und krabbeln.', to: 'lurch', r: 'Mit Lunge und starken Flossen kommt man auch an Land zurecht.' },
      { i: 'riesig', t: 'Riesig werden', d: 'So groß wie ein Bus.', why: 'Riesige Fische brauchen noch mehr Wasser.' },
      { i: 'zaehne', t: 'Schnell und bissig', d: 'Ab ins große Meer!', to: 'hai', r: 'Schnelle Jäger finden im großen Meer viel Futter.' }] },
  hai: { n: 'Hai', t: 400, scene: 'meer', mode: 'swim', fact: 'Haie bekommen immer wieder neue Zähne. Ihr Leben lang!' },
  lurch: { n: 'Ur-Lurch', t: 365, scene: 'ufer', mode: 'walk', fact: 'Aus Flossen wurden Beine. Er konnte schon an Land gehen.',
    q: 'Es ist trocken. Die weichen Eier gehen kaputt! Was hilft?', fx: 'dry', o: [
      { i: 'ei', t: 'Ei mit Schale', d: 'Innen bleibt es schön nass.', to: 'reptil', r: 'In der Schale trocknet das Baby nicht aus.' },
      { i: 'sprung', t: 'Spring-Beine', d: 'Hüpf, zum nächsten Teich!', to: 'frosch', r: 'Mit Spring-Beinen ist man schnell am nächsten Teich.' },
      { i: 'flossen', t: 'Wieder Flossen', d: 'Zum Schwimmen.', why: 'Ohne Wasser helfen Flossen nicht.' }] },
  frosch: { n: 'Frosch', t: 200, scene: 'ufer', mode: 'walk', fact: 'Als Baby ist er eine Kaulquappe und lebt im Wasser.' },
  reptil: { n: 'Ur-Echse', t: 315, scene: 'wald', mode: 'walk', fact: 'Sie legt Eier mit Schale. So kann sie weit weg vom Wasser leben.',
    q: 'Nachts ist es kalt und Jäger schleichen herum. Was hilft?', fx: 'night', o: [
      { i: 'fell', t: 'Warmes Fell', d: 'Kuschelig wie eine Decke.', to: 'saeuger', r: 'Mit Fell ist man auch in kalten Nächten wach.' },
      { i: 'feder', t: 'Weiche Federn', d: 'Sie halten den Körper warm.', to: 'dino', r: 'Federn waren zuerst zum Wärmen da. Nicht zum Fliegen!' },
      { i: 'panzer', t: 'Dicker Panzer', d: 'Kopf einziehen, fertig!', to: 'schild', r: 'Im Panzer ist man vor Jägern sicher.' }] },
  schild: { n: 'Schildkröte', t: 220, scene: 'ufer', mode: 'walk', fact: 'Ihr Panzer ist aus Knochen. Er ist an ihr fest gewachsen.' },
  dino: { n: 'Feder-Dino', t: 160, scene: 'wald', mode: 'walk', fact: 'Viele Dinos hatten Federn. Manche waren klein wie ein Huhn.',
    q: 'Ein Stein aus dem All! Es wird kalt und Futter ist knapp. Was hilft?', fx: 'comet', o: [
      { i: 'riesig', t: 'Riesig werden', d: 'So groß wie ein Haus.', why: 'Riesige Tiere brauchen riesig viel Futter. Das gab es nicht mehr.' },
      { i: 'fluegel', t: 'Klein mit Flügeln', d: 'Wegfliegen und Körner suchen.', to: 'vogel', r: 'Kleine Flieger brauchen wenig Futter und finden es überall.' },
      { i: 'zaehne', t: 'Große Zähne', d: 'Für große Beute.', why: 'Große Beute gab es fast nicht mehr.' }] },
  vogel: { n: 'Ur-Vogel', t: 66, scene: 'wiese', mode: 'fly', fact: 'Vögel sind die Ur-Enkel von Dinos. Die Amsel im Garten auch!',
    q: 'Viele Vögel suchen das gleiche Futter. Wo gibt es noch mehr?', fx: 'food', o: [
      { i: 'nacht', t: 'Nacht-Augen', d: 'Im Dunkeln gut sehen.', to: 'eule', r: 'Wer nachts gut sieht, findet Mäuse, die sonst keiner findet.' },
      { i: 'flossen', t: 'Tauch-Flügel', d: 'Unter Wasser Fische fangen.', to: 'pinguin', r: 'Mit Tauch-Flügeln erreicht man die Fische im Meer.' },
      { i: 'riesig', t: 'Riesig werden', d: 'Schwer wie ein Elefant.', why: 'So schwer kann man nicht mehr fliegen.' }] },
  pinguin: { n: 'Pinguin', t: 60, scene: 'eis', mode: 'walk', fact: 'Er ist ein Vogel. Aber er fliegt nicht. Er taucht!' },
  eule: { n: 'Eule', t: 60, scene: 'nacht', mode: 'fly', fact: 'Ihre Federn sind so weich, dass man sie nicht hört.' },
  saeuger: { n: 'Ur-Säugetier', t: 200, scene: 'nacht', mode: 'walk', fact: 'Es hat Fell und die Babys trinken Milch. So wie bei uns!',
    q: 'Die großen Dinos sind weg. Überall ist Platz! Wohin?', fx: 'food', o: [
      { i: 'flossen', t: 'Flossen', d: 'Ab ins Meer!', to: 'wal', r: 'Mit Flossen findet man im Meer viel Futter.' },
      { i: 'flughaut', t: 'Flug-Haut', d: 'Ab in die Luft!', to: 'fleder', r: 'Mit Flug-Haut fängt man nachts Mücken in der Luft.' },
      { i: 'hand', t: 'Greif-Hände', d: 'Ab auf die Bäume!', to: 'affe', r: 'Mit Greif-Händen kommt man an die Früchte im Baum.' }] },
  wal: { n: 'Wal', t: 40, scene: 'meer', mode: 'swim', fact: 'Er ist kein Fisch! Er atmet Luft und trinkt als Baby Milch.' },
  fleder: { n: 'Fledermaus', t: 52, scene: 'nacht', mode: 'fly', fact: 'Sie ruft ganz hoch und hört das Echo. So findet sie den Weg.' },
  affe: { n: 'Ur-Affe', t: 25, scene: 'wald', mode: 'walk', fact: 'Seine Augen schauen nach vorne. So kann er gut greifen und klettern.',
    q: 'Der Wald wird kleiner. Es gibt mehr Wiesen. Was hilft?', fx: 'sun', o: [
      { i: 'flossen', t: 'Flossen', d: 'Zum Schwimmen.', why: 'Auf der Wiese kann man nicht schwimmen.' },
      { i: 'gehirn', t: 'Aufrecht und schlau', d: 'Hände frei für Werkzeug.', to: 'mensch', r: 'Wer auf zwei Beinen geht, hat die Hände frei.' },
      { i: 'klettern', t: 'Super klettern', d: 'Im Wald bleiben.', to: 'schimp', r: 'Gute Kletterer finden im Wald noch genug Früchte.' }] },
  mensch: { n: 'Mensch', t: 0.3, scene: 'wiese', mode: 'walk', fact: 'Das bist du! Alle Lebewesen auf der Erde sind mit dir verwandt.' },
  schimp: { n: 'Schimpanse', t: 1, scene: 'wald', mode: 'walk', fact: 'Er angelt Termiten mit einem Stock. Mensch und Schimpanse haben die gleichen Ur-Ur-Großeltern.' },
  glieder: { n: 'Ur-Krabbler', t: 520, scene: 'meer', mode: 'walk', fact: 'Er trägt sein Skelett außen. Und er hat ganz viele Beine!',
    q: 'An Land ist viel Platz und kaum ein Jäger. Was hilft dort?', fx: 'sun', o: [
      { i: 'luft', t: 'Luft-Löcher', d: 'Damit atmet man an Land.', to: 'insekt', r: 'Mit Luft-Löchern kann man an Land atmen.' },
      { i: 'flossen', t: 'Flossen', d: 'Zum Schwimmen.', why: 'An Land helfen Flossen nicht.' },
      { i: 'faden', t: 'Spinn-Fäden', d: 'Stark und klebrig.', to: 'spinne', r: 'Mit klebrigen Fäden fängt man an Land Futter.' }] },
  spinne: { n: 'Spinne', t: 300, scene: 'wald', mode: 'walk', fact: 'Sie hat acht Beine. Zähl nach! Insekten haben nur sechs.' },
  insekt: { n: 'Ur-Insekt', t: 400, scene: 'wald', mode: 'walk', fact: 'Insekten haben immer sechs Beine. Zähl nach!',
    q: 'Das Futter wächst hoch oben. Was hilft?', fx: 'food', o: [
      { i: 'panzer', t: 'Schwerer Panzer', d: 'Dick und hart.', why: 'Mit so viel Gewicht kommt man nicht hoch.' },
      { i: 'fluegel', t: 'Flügel', d: 'Hoch in die Luft!', to: 'flieger', r: 'Mit Flügeln kommt man schnell ganz nach oben.' },
      { i: 'flossen', t: 'Flossen', d: 'Zum Schwimmen.', why: 'Mit Flossen kommt man nicht auf Pflanzen.' }] },
  flieger: { n: 'Flug-Insekt', t: 320, scene: 'wald', mode: 'fly', fact: 'Insekten konnten als erste Tiere fliegen. Lange vor den Vögeln!',
    q: 'Überall blühen jetzt Blumen! Wie kommst du an den süßen Saft?', fx: 'flowers', o: [
      { i: 'ruessel', t: 'Langer Rüssel', d: 'Wie ein Trink-Halm.', to: 'falter', r: 'Mit dem langen Rüssel trinkt man tief aus der Blüte.' },
      { i: 'team', t: 'Team-Arbeit', d: 'Zusammen sammeln und teilen.', to: 'biene', r: 'Im Team sammelt man mehr und hilft den Kindern.' },
      { i: 'dunkel', t: 'Schlafen', d: 'Augen zu und warten.', why: 'Wer schläft, findet keine Blumen.' }] },
  falter: { n: 'Schmetterling', t: 100, scene: 'wiese', mode: 'fly', fact: 'Zuerst ist er eine Raupe. Dann wird er ein Schmetterling.' },
  biene: { n: 'Biene', t: 100, scene: 'wiese', mode: 'fly', fact: 'Sie hilft den Blumen. Ohne Bienen gäbe es viel weniger Äpfel.' },
  alge: { n: 'Grün-Alge', t: 1000, scene: 'meer', mode: 'swim', fact: 'Sie ist grün und lebt vom Licht. Alle Land-Pflanzen stammen von Grün-Algen ab.',
    q: 'Am Ufer ist viel Licht. Aber es ist trocken! Was hilft?', fx: 'dry', o: [
      { i: 'geissel', t: 'Schwänzchen', d: 'Damit kann man schwimmen.', why: 'An Land kann man nicht schwimmen.' },
      { i: 'wachs', t: 'Schutz-Haut', d: 'Das Wasser bleibt drin.', to: 'moos', r: 'Mit der Schutz-Haut trocknet man an Land nicht so schnell aus.' },
      { i: 'dunkel', t: 'Ins Dunkle', d: 'Da ist es kühl.', why: 'Pflanzen brauchen Licht. Im Dunkeln haben sie Hunger.' }] },
  moos: { n: 'Erste Land-Pflanze', t: 470, scene: 'ufer', mode: 'grow', fact: 'Sie war winzig, so ähnlich wie Moos. Sie machte das Land grün.',
    q: 'Alle wollen ans Licht. Es wird eng! Was hilft?', fx: 'sun', o: [
      { i: 'leitung', t: 'Stiel mit Wasser-Röhren', d: 'So wächst man hoch.', to: 'farn', r: 'Mit Wasser-Röhren wird man groß und bekommt mehr Licht.' },
      { i: 'winzig', t: 'Noch kleiner', d: 'Winziger als winzig.', why: 'Die Kleinsten stehen im Schatten.' },
      { i: 'dunkel', t: 'Ins Dunkle', d: 'Da ist noch Platz.', why: 'Pflanzen brauchen Licht. Im Dunkeln haben sie Hunger.' }] },
  farn: { n: 'Farn', t: 390, scene: 'wald', mode: 'grow', fact: 'Farne wurden früher so groß wie Bäume. Tiere mochten den Farn-Wald.',
    q: 'Es regnet nur noch selten. Was hilft den Pflanzen-Babys?', fx: 'dry', o: [
      { i: 'farbe', t: 'Bunte Punkte', d: 'Das sieht hübsch aus.', why: 'Bunte Punkte helfen nicht gegen Durst.' },
      { i: 'blatt', t: 'Riesige dünne Blätter', d: 'Ganz groß und zart.', why: 'Aus großen dünnen Blättern verdunstet viel Wasser.' },
      { i: 'samen', t: 'Samen', d: 'Ein Baby mit Schale und Proviant.', to: 'samen', r: 'Ein Samen kann warten, bis es wieder regnet.' }] },
  samen: { n: 'Samen-Pflanze', t: 360, scene: 'ufer', mode: 'grow', fact: 'In jedem Samen schläft eine kleine Pflanze.',
    q: 'Die Samen sollen weit reisen. Wer hilft ihnen?', fx: 'wind', o: [
      { i: 'zapfen', t: 'Zapfen', d: 'Der Wind trägt die Samen.', to: 'tanne', r: 'Die Samen haben kleine Flügel. Der Wind pustet sie weit weg.' },
      { i: 'apfel', t: 'Süße Früchte', d: 'Tiere tragen die Samen.', to: 'apfel', r: 'Tiere fressen die Frucht und tragen die Samen weiter.' },
      { i: 'bluete', t: 'Große Blüten', d: 'Sie locken Bienen an.', to: 'sonnen', r: 'Bienen bringen den Blüten-Staub. So wachsen ganz viele Samen.' }] },
  tanne: { n: 'Tanne', t: 150, scene: 'eis', mode: 'grow', fact: 'Ihre Nadeln sind Blätter. Sie bleibt auch im Winter grün.' },
  apfel: { n: 'Apfel-Baum', t: 50, scene: 'wiese', mode: 'grow', fact: 'Im Apfel sind braune Kerne. Das sind die Samen!' },
  sonnen: { n: 'Sonnen-Blume', t: 50, scene: 'wiese', mode: 'grow', fact: 'Eine große Blume hat über tausend Kerne. Vögel lieben sie!' },
};
for (const k in TREE) for (const o of TREE[k].o || []) if (o.to) TREE[o.to].from = k;
const ENDS = Object.keys(TREE).filter(k => !TREE[k].o);
function pathTo(k) { const p = []; for (; k; k = TREE[k].from) p.unshift(k); return p; }
function since(t) { return t < 1 ? 'vor 300 Tausend Jahren' : t === 1 ? 'vor 1 Million Jahren' : 'vor ' + t.toLocaleString('de-DE') + ' Millionen Jahren'; }
