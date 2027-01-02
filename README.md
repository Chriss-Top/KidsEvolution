# Blubb und die Ur-Ur-Enkel

Ein Browserspiel über Evolution für Kinder ab der 1. Klasse. Aus der Zelle Blubb wird über 20 Runden ein erfundenes Wesen. Sein Körper ergibt sich aus den Genen, die sich durchsetzen.

**Spielen:** `index.html` im Browser öffnen. Es gibt keinen Build-Schritt und keine Abhängigkeiten.

## Steuerung

| | Bewegen | Kraft einsetzen |
| --- | --- | --- |
| 1 Spieler | Pfeiltasten oder WASD | Leertaste oder Enter |
| 2 Spieler, Orange | WASD | Leertaste |
| 2 Spieler, Lila | Pfeiltasten | Enter |

**Tablet ohne Tastatur:** Allein läuft die Familie dem Finger nach. Zu zweit steuert Orange auf der linken Bildhälfte und Lila auf der rechten, wie mit einem Steuerknüppel. Jeder hat einen eigenen Kraft-Knopf. Über „Zum Startbildschirm“ läuft das Spiel ohne Browserleiste (`manifest.webmanifest`).

Die Maus geht auch. Alle Menüs lassen sich mit denselben Tasten bedienen, Escape geht zurück.

## Rollen

| | Familie | Jäger |
| --- | --- | --- |
| 1 Spieler | Fressen, wachsen, vor einem Fressfeind fliehen | Ein Rudel führen und Beute fangen |
| 2 Spieler | Zwei Familien nebeneinander | Familie gegen Jäger, die Rollen wechseln jede Runde |

Im Jäger-Spiel entwickeln sich beide Seiten: Auch das Gen, das sich bei der Gegenseite durchsetzt, bleibt erhalten. Die Familie gewinnt gegen die Jäger, wenn am Ende mindestens neun Tiere übrig sind.

## So läuft eine Runde

Es gibt keine falsche Wahl. Was hilft, zeigt erst die Simulation. Die Rundenarten wechseln sich ab:

- **Baukasten:** Allein mischt man drei Gene aus acht, zu zweit jeder zwei. „Zufall“ würfelt.
- **Wildes Wetter:** Wie der Baukasten, aber mit drei Ereignissen.
- **Ortswahl:** Die Gene kommen durch Zufall, das Kind wählt das Wetter.
- **Gen-Jagd:** Ohne neue Gene starten und sie unterwegs einfangen.

In der Simulation (22 Sekunden) hat jedes Tier eigene Gene und eigene Energie und vererbt an seine Kinder. Danach zeigen Balken, welches Gen sich durchgesetzt hat. Dieses Gen behalten alle.

## Wie das Wesen entsteht

Es gibt keinen festen Stammbaum. `js/kin.js` baut das Wesen aus seinen Genen:

- **Plätze:** Jedes Gen hat einen Platz am Körper (`SLOT`). Ein neues Gen verdrängt das alte am selben Platz. Höchstens sieben bleiben.
- **Lebensraum:** Gene wie Lunge oder Flossen ziehen an Land oder ins Wasser, Flügel in die Luft, Licht-Gene machen eine Pflanze (`kinOf`).
- **Körper:** Er wächst nach Runde 3, 8 und 14. Die Farbe mischt sich aus den Genen.
- **Nahrungskette, Hintergrund und Name** folgen daraus.

Nach 20 Runden kommt das Wesen in die Sammlung. Danach kann man zehn Runden weiterentwickeln oder neu anfangen. „Dein Stammbaum“ zeigt den eigenen Weg, Seitenäste zeigen Gene, die sich nicht durchgesetzt haben.

## Aufbau

| Datei | Inhalt |
| --- | --- |
| `js/version.js` | Versionsnummer und Liste der Neuerungen |
| `js/art.js` | Tiere, Kartenbilder und Hintergründe als SVG |
| `js/traits.js` | Gene mit Aussehen und Werten, Ereignisse |
| `js/kin.js` | Körper, Lebensraum, Name und Nahrungskette aus den Genen |
| `js/game.js` | Simulation (Canvas) |
| `js/sound.js` | Klänge |
| `js/main.js` | Spielablauf, Stammbaum, Sammlung |

Ein neues Gen braucht einen Eintrag in `GENE` und `GEAR` (traits.js), ein Bild in `ICON` (art.js), einen Platz in `SLOT` und einen Eintrag in `EARLY`, `MID`, `LATE` oder `poolOf` (kin.js).

Der Spielstand liegt nur im `localStorage`. Die Schriften Andika und Grandstander (SIL Open Font License 1.1) liegen im Ordner `fonts`.

## Versionen

Die Nummer steht auf dem Startbild unten rechts, die Neuerungen stehen unter „Für Erwachsene“. Aufbau: große Umbauten, neue Funktionen, Korrekturen (5.1.0). Für eine neue Version oben in `js/version.js` eine Zeile ergänzen und in `index.html` alle `?v=` auf dieselbe Nummer setzen. So laden Browser nach einem Update sofort die neuen Dateien.
