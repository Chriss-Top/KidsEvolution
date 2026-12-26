# Blubb und die Ur-Ur-Enkel

Ein Browserspiel über Evolution für Kinder ab der 1. Klasse. Aus dem Bakterium Blubb werden Schritt für Schritt immer komplexere Lebewesen.

**Spielen:** `index.html` im Browser öffnen. Es gibt keinen Build-Schritt und keine Abhängigkeiten.

## So läuft eine Runde

1. Ein Problem taucht auf, zum Beispiel „Im Wasser gibt es wenig Futter“.
2. Das Kind wählt eine von drei Eigenschaften.
3. Neun Sekunden zuschauen: Nur zwei Lebewesen haben die Eigenschaft. Bekommen sie mehr Kinder?
4. Passt die Eigenschaft, entsteht eine neue Lebensform. Passt sie nicht, erklärt das Spiel warum, und das Kind wählt neu.

Am Ende jedes Wegs folgen drei Fragen („Wer war früher da?“). Der Stammbaum sammelt 38 Lebensformen mit 17 Zielen. Von jedem entdeckten Punkt aus kann man neu abbiegen.

## Aufbau

| Datei | Inhalt |
| --- | --- |
| `js/data.js` | Stammbaum, alle Texte und Auswahlmöglichkeiten |
| `js/art.js` | Figuren, Kartenbilder und Hintergründe als SVG |
| `js/sim.js` | Zuschau-Runde (Canvas) |
| `js/sound.js` | Vorlesen und Klänge |
| `js/main.js` | Spielablauf, Quiz, Stammbaum |

Eine neue Lebensform braucht einen Eintrag in `TREE` (data.js), eine Zeichnung in `ART` (art.js) und eine Auswahl, die mit `to` auf sie zeigt.

Vorgelesen wird mit der deutschen Stimme des Geräts. Der Spielstand liegt nur im `localStorage`. Die Schriften Andika und Grandstander (SIL Open Font License 1.1) liegen im Ordner `fonts`.
