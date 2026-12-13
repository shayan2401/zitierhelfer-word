// Baut aus dem Zitierhelfer die Seitenleiste für Word. Die Zitierlogik bleibt unverändert.
// Aufruf:  node bauen.mjs ../knowledge/zitierhelfer11.html https://BEISPIEL.github.io/zitierhelfer-word
//   schreibt docs/taskpane.html und manifest.xml (mit dieser Adresse)
import fs from "node:fs";
import path from "node:path";

let [quelle, adresse] = process.argv.slice(2);
if (!quelle || !adresse) {
  console.error("Aufruf: node bauen.mjs <zitierhelfer.html> <https-Adresse ohne / am Ende>");
  process.exit(2);
}
adresse = adresse.replace(/\/$/, "");
let hier = path.dirname(new URL(import.meta.url).pathname);
let html = fs.readFileSync(quelle, "utf8");

// Jede Stelle muss genau einmal vorkommen, sonst hat sich der Zitierhelfer geändert
function ersetze(alt, neu) {
  let n = html.split(alt).length - 1;
  if (n !== 1) throw new Error(`Stelle ${n}-mal gefunden statt einmal: ${alt}`);
  html = html.replace(alt, () => neu);
}

const OFFICE = "https://appsforoffice.microsoft.com";
// Office.js muss vor allem anderen laden; die Sperre ins Internet bleibt, nur Microsofts Office-Skript darf dazu
html = html.replace(/script-src /, `script-src ${OFFICE} `);
html = html.replace(/connect-src /, `connect-src ${OFFICE} https://data.bka.gv.at `);   // RIS-Abfrage
if (!html.includes(`script-src ${OFFICE}`) || !html.includes(`connect-src ${OFFICE}`)) throw new Error("Content-Security-Policy nicht gefunden");
ersetze("<style>", `<script src="${OFFICE}/lib/1/hosted/office.js"></script>\n<style>\n  body { margin: 12px auto; padding: 0 12px; }   /* schmale Seitenleiste */`);
ersetze(`<button class="leise" data-kopiert="erst">Kopieren</button>`,
  `<button class="leise" data-kopiert="erst">Kopieren</button>\n  <button data-fussnote="erst" hidden>Als Fußnote einfügen</button>`);
ersetze(`<button class="leise" data-kopiert="folge">Kopieren</button>`,
  `<button class="leise" data-kopiert="folge">Kopieren</button>\n  <button data-fussnote="folge" hidden>Als Fußnote einfügen</button>`);
ersetze(`<button id="literaturKopieren" class="leise">Literaturverzeichnis kopieren</button>`,
  `<button id="literaturKopieren" class="leise">Literaturverzeichnis kopieren</button>\n  <button data-indokument="literatur" class="leise" hidden>Ins Dokument einfügen</button>`);
ersetze(`<button id="judikaturKopieren" class="leise">Judikaturverzeichnis kopieren</button>`,
  `<button id="judikaturKopieren" class="leise">Judikaturverzeichnis kopieren</button>\n  <button data-indokument="judikatur" class="leise" hidden>Ins Dokument einfügen</button>`);
ersetze(`<section id="verzeichnisse">`, `<section id="pruefer" hidden>
  <h2>Dokument prüfen</h2>
  <p>Prüft alle Fußnoten nach Christandl und gleicht Entscheidungen mit dem RIS ab. Es wird nichts im Dokument geändert.</p>
  <button id="prueferStart">Fußnoten prüfen</button>
  <p id="prueferMeldung" role="status"></p>
  <div id="prueferListe"></div>
  <button id="prueferVerzeichnis" class="leise" hidden>Quellen in die Verzeichnisse übernehmen</button>
  <button id="prueferKopieren" class="leise" hidden>Prüfprotokoll kopieren</button>
</section>

<section id="verzeichnisse">`);
ersetze("</style>", `  #pruefer { margin-top: 32px; padding-top: 12px; border-top: 2px solid #1d4e89; }
  .pruefung { padding: 8px 0; border-bottom: 1px solid #d5dce3; overflow-wrap: anywhere; }
  .pruefung p { margin: 0; }
  .pruefung .befund { margin-left: 1.2em; font-size: 0.9rem; color: #52606d; }
  .pruefung.fehler > p:first-child { color: #9b1c1c; }
  .pruefung.hinweis > p:first-child { color: #8a4b00; }
</style>`);
// Kein Name aus 10/11 darf eine Funktion des Zitierhelfers überdecken (sonst bricht dort still etwas)
let namen = t => [...t.matchAll(/^(?:async )?function (\w+)|^(?:const|let) (\w+)/gm)].map(m => m[1] || m[2]);
let doppelt = ["addin.js", "pruefer.js"].flatMap(f => namen(fs.readFileSync(path.join(hier, f), "utf8"))).filter(n => namen(html).includes(n));
if (doppelt.length) throw new Error("Name schon im Zitierhelfer vergeben: " + doppelt.join(", "));
// Abschnitte 10 und 11 hinter die Seite hängen; die Zitierregeln (1 bis 9) bleiben unberührt
ersetze("verzeichnisseZeigen();\n</script>", "verzeichnisseZeigen();\n\n" + ["addin.js", "pruefer.js"].map(f => fs.readFileSync(path.join(hier, f), "utf8")).join("\n") + "</script>");

fs.mkdirSync(path.join(hier, "docs"), { recursive: true });
fs.writeFileSync(path.join(hier, "docs", "taskpane.html"), html);
fs.writeFileSync(path.join(hier, "manifest.xml"),
  fs.readFileSync(path.join(hier, "manifest.vorlage.xml"), "utf8").replaceAll("{ADRESSE}", adresse));
console.log("Gebaut: docs/taskpane.html und manifest.xml für " + adresse);
