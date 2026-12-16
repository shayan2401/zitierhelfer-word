# et owl. · Word-Add-in 1.8

Österreichische juristische Quellen nach AZR erfassen, Fußnoten prüfen und Verzeichnisse in Word pflegen.

[Installation](handbuch/ANLEITUNG.md) · [Recherche](handbuch/RECHERCHE.md) · [Design](handbuch/et-owl-1.8-Entwurf-02.pdf) · [Prüfbericht](handbuch/PRUEFBERICHT.md)

## Neu in 1.8

Literatur direkt aus der Fußnote nachschlagen, Suchziele sortieren und Links beim Werk speichern. Fundstelle und Aussage haben getrennte Prüfstände. Der Abgleich mit RIS und EUR-Lex bleibt unabhängig von der Wahl zwischen lokaler Erkennung und KI. Vor der Weitergabe einer Datei die enthaltenen Quellen, Links und Prüfstände prüfen.

## Orientierung

| Pfad | Inhalt |
| --- | --- |
| [manifest.xml](manifest.xml) | In Word zu installierendes Manifest für die über GitHub Pages bereitgestellte Version |
| [docs](docs) | Öffentliche Seitenleiste und vier Eulensymbole |
| [quelle](quelle) | Browserfassung mit AZR-Regeln, eingebetteten Schriften und PDF-Werkzeugen |
| [quelle/word](quelle/word) | Word-Anbindung, Speicher, Prüfer, Recherche und Gestaltung |
| [quelle/tests](quelle/tests) | AZR-Beispiele und Sollwerte |
| [tests](tests) | Integrations-, Darstellungs- und Regressionstests |
| [handbuch](handbuch) | Bedienung, Entwürfe und Prüfberichte |
| [lab](lab) | Lokales Testlabor für synthetische Quellen |
| [.github/workflows](.github/workflows) | Automatisierte Tests |

## Bauen und prüfen

Node.js 24 im Projektordner verwenden. Die Vorlage manifest.vorlage.xml ist keine Installationsdatei.

```sh
node bauen.mjs quelle/zitierhelfer12.html https://shayan2401.github.io/zitierhelfer-word
node quelle/tests/azr.test.mjs docs/taskpane.html
node quelle/tests/zitate.test.mjs docs/taskpane.html
node tests/zitierstil.test.mjs
node tests/zitierwahl.test.mjs
node tests/recherche.test.mjs
node --test lab/lab.test.mjs
node tests/vorschau.mjs
```

Die Vorschau liegt danach in lab/out/et-owl-1.8-Vorschau.html. Sie verwendet synthetische Fußnoten und simulierte Dienste. Beim Öffnen in Word gilt dagegen die im Manifest angegebene Adresse. Für das Update den kompletten Stand inklusive docs und Manifest gemeinsam versionieren und die Veröffentlichung auf GitHub Pages abwarten.

### Browser- und Layouttests

```sh
npm install --no-save --no-package-lock playwright@1.56.1 pngjs@7.0.0
npx playwright install chromium firefox webkit
node tests/design.test.mjs
node tests/kompatibel.test.mjs
node tests/dateien.test.mjs
node lab/run.mjs --strict
node lab/browser.test.mjs
```

Die Tests simulieren Word. Der Live-Test mit externen Diensten läuft separat über `node tests/pruefer.test.mjs`. Der optionale Pixelvergleich mit REFERENZ=1 verwendet die historische 1.6-Ansicht und ist kein Freigabekriterium für 1.8.

Keine Zugangsdaten, privaten Volltexte, echten Dokumente oder lokalen Laborberichte einchecken. PDF.js und Tesseract.js stehen unter der Apache-Lizenz 2.0. Schriftlizenzen stehen in der HTML-Datei.
