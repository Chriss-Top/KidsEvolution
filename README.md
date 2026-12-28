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

Es gibt keine falsche Wahl. Was hilft, zeigt erst die Simulation.

Die Rundenarten wechseln sich ab, nie kommt dieselbe zweimal hintereinander:

- **Baukasten:** Allein mischt man drei Gene aus acht, zu zweit jeder zwei. „Zufall“ würfelt eine Mischung.
- **Wildes Wetter:** Wie der Baukasten, aber mit drei Ereignissen in einer Runde.
- **Ortswahl:** Die Gene kommen durch Zufall, das Kind wählt das Wetter.
- **Gen-Jagd:** Die Familie startet ohne neue Gene und fängt sie unterwegs ein.

In der Simulation (22 Sekunden) hat jedes Tier eigene Gene und eigene Energie. Es frisst, hungert, wird gejagt und vererbt seine Gene an die Kinder. Manchmal mischen sich Gene zweier Eltern. Ereignisse wie Kälte, Hitze, Sturm oder Jagd-Zeit ändern, was gerade nützt. Danach zeigen Balken, welches Gen sich durchgesetzt hat und wobei es geholfen hat. Dieses Gen behalten alle, höchstens drei bleiben. Führt es im Stammbaum zu einer Abzweigung, entsteht eine neue Art, sonst spätestens nach zwei Schritten.

Die Werte der Gene stehen in `GENE` (traits.js). Jedes Gen hat Stärken, viele haben auch Schwächen.

Am Ende jedes Wegs folgen drei Fragen („Wer war früher da?“). Der Stammbaum sammelt 38 Lebensformen mit 17 Zielen. Von jedem entdeckten Punkt aus kann man neu abbiegen.

## Aufbau

| Datei | Inhalt |
| --- | --- |
| `js/version.js` | Versionsnummer und Liste der Neuerungen |
| `js/data.js` | Stammbaum mit Texten und Abzweigungen |
| `js/art.js` | Figuren, Kartenbilder und Hintergründe als SVG |
| `js/traits.js` | Gene mit Aussehen und Werten, Ereignisse, Nahrungskette |
| `js/game.js` | Simulation (Canvas) |
| `js/sound.js` | Klänge |
| `js/main.js` | Spielablauf, Quiz, Stammbaum |

Eine neue Lebensform braucht einen Eintrag in `TREE` (data.js), eine Zeichnung in `ART` (art.js), Körperpunkte in `BODY` (traits.js) und eine Abzweigung, die mit `to` auf sie zeigt. Hat sie selbst Abzweigungen, braucht sie auch `CHAIN` und `poolOf` (traits.js).

Der Spielstand liegt nur im `localStorage`. Die Schriften Andika und Grandstander (SIL Open Font License 1.1) liegen im Ordner `fonts`.

## Versionen

Die Nummer steht auf dem Startbild unten rechts, die Neuerungen stehen unter „Für Erwachsene“. Aufbau: große Umbauten, neue Funktionen, Korrekturen (4.1.0). Für eine neue Version oben in `js/version.js` eine Zeile ergänzen und in `index.html` alle `?v=` auf dieselbe Nummer setzen. So laden Browser nach einem Update sofort die neuen Dateien.
