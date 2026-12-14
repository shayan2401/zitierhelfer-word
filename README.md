# et owl. · Word-Add-in 1.3

[Installation und Update](ANLEITUNG.md) · [Kompatibilität und Tests](PRUEFBERICHT.md)

Die Word-Seitenleiste liegt in docs/taskpane.html. Die Browserfassung für Offline-Tests ohne Word liegt in quelle/zitierhelfer12.html. Die XML-Vorlage ist keine Installationsdatei.

## Entwicklung

Im Projektordner mit Node.js 24 ausführen. Die folgenden Tests starten keine echte Word-Installation.

```sh
npm install --no-save --no-package-lock playwright@1.56.1 pngjs@7.0.0
npx playwright install chromium firefox webkit
node bauen.mjs quelle/zitierhelfer12.html https://shayan2401.github.io/zitierhelfer-word
node --test lab/lab.test.mjs
node lab/run.mjs --strict
node lab/browser.test.mjs
node tests/kompatibel.test.mjs
node tests/dateien.test.mjs
```

Der lokale Bericht entsteht in lab/out/index.html. Der direkte Onlinetest mit synthetischen Geschäftszahlen ist separat über `node tests/pruefer.test.mjs` ausführbar. Er ist von der Netzverbindung und externen Diensten abhängig.

Der Bildvergleich zwischen den Systemfarben läuft automatisch. Für den zusätzlichen Vergleich mit der archivierten Referenz die Umgebungsvariable REFERENZ auf 1 setzen und dieselbe Chromium-Version und Schriftumgebung verwenden. Andere Rendering-Umgebungen können Pixelabweichungen erzeugen.

Der Workflow in .github/workflows ist für Push, Pull Request und regelmäßige Kontrollen vorbereitet. Er läuft erst nach Übernahme der Projektdateien ins Repository und Aktivierung von Actions. Der reine Upload der HTML-Datei aktualisiert nur das Add-in. Veröffentlichungen werden durch die Tests nicht automatisch gesperrt.

PDF.js und Tesseract.js stehen unter der Apache-Lizenz 2.0. Schriftlizenzen stehen in der HTML-Datei.
