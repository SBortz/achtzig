# Achtzig: Open-Source-Möbel

*[English below](#english)*

**Das Sofa, das mit umzieht.** Ein modulares Sofa zum Selberbauen, aus Holz vom Baumarkt. Jede Sitzfläche misst 80 × 80 cm, die Lehnen kommen aussen dazu. Du planst deine Form, baust die Sitze einmal, und das Sofa kann mitwachsen und mit umziehen.

**[achtzig.ch](https://achtzig.ch)** · [Konfigurator](https://achtzig.ch/konfigurator.html) · [Zusammenbau in 3D](https://achtzig.ch/aufbau.html) · [Pläne zum Drucken](https://achtzig.ch/zuschnitt.html)

![Konfigurator](vorschau.jpg)

> **Noch nicht gebaut.** Masse, Schrauben und Zuschnitte sind am Computer geprüft, die Festigkeit ist überschlagen. Belastet hat das Sofa noch niemand. Bau zuerst einen einzelnen Sitz mit Lehne, lehn dich kräftig an, und kauf erst danach das Material für den Rest. Nachbau auf eigene Verantwortung.

## So ist es gedacht

- **Ein Raster:** Zwei ganze Sitze und ein halber sind zusammen 80 × 200 cm. Darauf passt eine normale Matratze, oder du nimmst Schaum.
- **Zuschnitt im Baumarkt:** Alles Holz ist rechtwinklig. Daheim bleiben kurze schräge Schnitte mit der Stichsäge.
- **Keine Löcher aussen:** Alle Schrauben kommen von innen. Die Sitze halten mit gewöhnlichen Schraubzwingen zusammen.
- **Waschbar:** Bezüge halten mit Klettband und Reissverschluss.

## Selbst ausprobieren

Es ist eine statische Webseite ohne Bauschritt. Repo klonen, einen beliebigen Webserver starten, zum Beispiel:

```sh
python3 -m http.server 8080
```

Dann <http://localhost:8080> öffnen.

## Wo was steckt

| Datei | Inhalt |
|---|---|
| `system.js` | die Konstruktion: alle Masse, Teile, Schrauben, Stückliste. Alles andere liest daraus |
| `szene.js`, `szenenbuch.js` | 3D-Darstellung und Bauschritte |
| `app.js`, `aufbau.js`, `zuschnitt.js` | Konfigurator, Zusammenbau, Druckmappe |
| `sprache.js`, `en.js` | Sprachwahl und englisches Wörterbuch. Deutsch steht im Code, `node uitest/texte.mjs` meldet jeden Satz ohne Übersetzung |
| `seite/` | Landingpage |
| `video/` | Szenen des Films, ebenfalls aus `system.js` gerechnet |
| `test.mjs` | prüft 612 Sitzvarianten: Überschneidungen, Schraubenlagen, Verschnitt (`npm test`) |
| `uitest/` | Prüfung im Browser, braucht Playwright und einen laufenden Webserver |

## Mitmachen

Am meisten hilft gerade ein **gebauter Mustersitz**: Fotos, Masse, was gewackelt hat und was nicht passte. Schreib dazu ein [Issue](https://github.com/SBortz/achtzig/issues). Verbesserungen gern als Pull Request, vorher `npm test` laufen lassen.

## Lizenzen

- **Konstruktion, Pläne, Texte und Bilder:** [CERN Open Hardware Licence Version 2, Permissive](LICENSE-CERN-OHL-P-2.0.txt)
- **Programmcode:** [MIT](LICENSE)
- **three.js** in `vendor/`: MIT. **Alegreya Sans** in `seite/schrift/`: SIL Open Font License

Nachbauen, verändern, weitergeben und verkaufen ist erlaubt.

---

## English

**The sofa that moves with you.** Achtzig (German for “eighty”) is an open-source modular sofa you can build yourself from hardware-store wood. Every seating area measures 80 × 80 cm, with the backrests added on the outside. Plan your shape, build the seats once, and the sofa can grow and move with you. Two and a half seats take an ordinary 80 × 200 cm mattress, or you use foam.

**[achtzig.ch](https://achtzig.ch/?lang=en)** · [Configurator](https://achtzig.ch/konfigurator.html?lang=en) · [Assembly in 3D](https://achtzig.ch/aufbau.html?lang=en) · [Plans to print](https://achtzig.ch/zuschnitt.html?lang=en)

> **Not built yet.** Dimensions, screws and cuts have been checked on the computer, and the strength is a rough calculation. Nobody has put weight on the sofa yet. Build a single seat with a backrest first, lean on it hard, and only then buy the material for the rest. You build at your own risk.

The website follows your browser language: German for German browsers, English for everyone else. A button switches between them. It is a static site with no build step: clone the repo, run `python3 -m http.server 8080` and open <http://localhost:8080>. All dimensions and parts live in `system.js`; `npm test` checks 612 seat variants.

What helps most right now is a **built sample seat**: photos, measurements, what wobbled and what did not fit. Please open an [issue](https://github.com/SBortz/achtzig/issues), in English or German.

Design, plans, texts and images: [CERN-OHL-P-2.0](LICENSE-CERN-OHL-P-2.0.txt). Code: [MIT](LICENSE).
