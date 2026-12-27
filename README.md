# Blubb und die Ur-Ur-Enkel

Ein Browserspiel über Evolution für Kinder ab der 1. Klasse. Aus dem Bakterium Blubb werden Schritt für Schritt immer komplexere Lebewesen.

**Spielen:** `index.html` im Browser öffnen. Es gibt keinen Build-Schritt und keine Abhängigkeiten.

## Steuerung

| | Bewegen | Kraft einsetzen |
| --- | --- | --- |
| 1 Spieler | Pfeiltasten oder WASD | Leertaste oder Enter |
| 2 Spieler, Orange | WASD | Leertaste |
| 2 Spieler, Lila | Pfeiltasten | Enter |

Finger und Maus gehen auch. Zu zweit am Tablet führt jeder Finger die nächste Familie. Alle Menüs lassen sich mit denselben Tasten bedienen, Escape geht zurück.

## So läuft eine Runde

1. Ein Problem taucht auf. Die Nahrungskette zeigt: Das frisst du, und das frisst dich.
2. Das Kind wählt eine von drei Eigenschaften. Sie ist sofort am Körper zu sehen. Zu zweit wählt jeder eine eigene.
3. Die Familie frisst sich satt, bekommt Kinder und flieht vor dem Fressfeind. Die Kraft-Taste löst die Aktion der Eigenschaft aus, zum Beispiel Flitzen, Angeln oder Einziehen.
4. Zehn Familienmitglieder sind das Ziel. Eine passende Eigenschaft hilft dabei deutlich. Eine unpassende hilft kaum, dann erklärt das Spiel warum. Zu zweit geht die Evolution mit der größten Familie weiter, deren Eigenschaft passt.

Am Ende jedes Wegs folgen drei Fragen („Wer war früher da?“). Der Stammbaum sammelt 38 Lebensformen mit 17 Zielen. Von jedem entdeckten Punkt aus kann man neu abbiegen.

## Aufbau

| Datei | Inhalt |
| --- | --- |
| `js/data.js` | Stammbaum, alle Texte und Auswahlmöglichkeiten |
| `js/art.js` | Figuren, Kartenbilder und Hintergründe als SVG |
| `js/traits.js` | Sichtbare Eigenschaften, Aktionen, Nahrungskette |
| `js/game.js` | Spielrunde (Canvas) |
| `js/sound.js` | Klänge |
| `js/main.js` | Spielablauf, Quiz, Stammbaum |

Eine neue Lebensform braucht einen Eintrag in `TREE` (data.js), eine Zeichnung in `ART` (art.js) und eine Auswahl, die mit `to` auf sie zeigt. Hat sie selbst wieder eine Auswahl, braucht sie auch `BODY` und `CHAIN` (traits.js).

Der Spielstand liegt nur im `localStorage`. Die Schriften Andika und Grandstander (SIL Open Font License 1.1) liegen im Ordner `fonts`.
