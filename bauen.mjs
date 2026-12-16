// Baut aus dem Zitierhelfer die Seitenleiste für Word. Die Zitierlogik bleibt unverändert.
// Aufruf:  node bauen.mjs ../knowledge/zitierhelfer11.html https://BEISPIEL.github.io/zitierhelfer-word
//   schreibt docs/taskpane.html und manifest.xml (mit dieser Adresse)
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";

let [quelle, adresse] = process.argv.slice(2);
if (!quelle || !adresse) {
  console.error("Aufruf: node bauen.mjs <zitierhelfer.html> <https-Adresse ohne / am Ende>");
  process.exit(2);
}
adresse = adresse.replace(/\/$/, "");
let hier = path.dirname(fileURLToPath(import.meta.url));
let html = fs.readFileSync(quelle, "utf8");

// Jede Stelle muss genau einmal vorkommen, sonst hat sich der Zitierhelfer geändert
function ersetze(alt, neu) {
  let n = html.split(alt).length - 1;
  if (n !== 1) throw new Error(`Stelle ${n}-mal gefunden statt einmal: ${alt}`);
  html = html.replace(alt, () => neu);
}

const OFFICE = "https://appsforoffice.microsoft.com";
// Office.js früh laden, ohne die lokale Navigation zu blockieren; die Sperre ins Internet bleibt, nur Microsofts Office-Skript darf dazu
html = html.replace(/script-src /, `script-src ${OFFICE} `);
html = html.replace(/connect-src /, `connect-src ${OFFICE} https://data.bka.gv.at https://eur-lex.europa.eu `);   // RIS-Abfrage
if (!html.includes(`script-src ${OFFICE}`) || !html.includes(`connect-src ${OFFICE}`)) throw new Error("Content-Security-Policy nicht gefunden");
ersetze("<style>", `<script defer src="${OFFICE}/lib/1/hosted/office.js"></script>\n<style>`);
ersetze('<div class="zitat" id="erstBox" hidden>', '<p id="rat" role="status" hidden></p><div class="zitat" id="erstBox" hidden>');
ersetze('aktuellesZitat = { art: element("art").value, w: w };','aktuellesZitat = { art: element("art").value, w: w }; queueMicrotask(empfehlungPlanen);');
ersetze('  aktuellesZitat = null;', '  aktuellesZitat = null; element("rat").hidden=true;');
ersetze('</style>', '#ketten,#rat{margin:16px 0;padding:14px 0;border-block:1px solid var(--linie);font:14px/1.45 var(--ui);overflow-wrap:anywhere}#ketten article{border-top:1px solid var(--linie);margin-top:12px;padding-top:12px}#ketten button{width:auto;margin:5px 10px 0 0}#ketten select{max-width:100%}#ketten .beleg{font:18px/1.4 var(--book)}</style>');
ersetze(`<button class="leise" data-kopiert="erst">Kopieren</button>`,
  `<button class="leise" data-kopiert="erst">Kopieren</button>\n  <button data-fussnote="erst" hidden>Fußnote einfügen</button>`);
ersetze(`<button class="leise" data-kopiert="folge">Kopieren</button>`,
  `<button class="leise" data-kopiert="folge">Kopieren</button>\n  <button data-fussnote="folge" hidden>Fußnote einfügen</button>`);
ersetze(`<button id="literaturKopieren" class="leise">Literaturverzeichnis kopieren</button>`,
  `<button id="literaturKopieren" class="leise">Literaturverzeichnis kopieren</button>\n  <button data-indokument="literatur" class="leise" hidden>Ins Dokument einfügen</button>`);
ersetze(`<button id="judikaturKopieren" class="leise">Judikaturverzeichnis kopieren</button>`,
  `<button id="judikaturKopieren" class="leise">Judikaturverzeichnis kopieren</button>\n  <button data-indokument="judikatur" class="leise" hidden>Ins Dokument einfügen</button>`);
ersetze(`<section id="verzeichnisse">`, `<section id="pruefer" hidden>
  <p id="dienstInfo">RIS und EUR-Lex prüfen Entscheidungen. KI für Fußnoten ist ausgeschaltet.</p>
  <button id="prueferStart" class="haupt">Fußnoten prüfen</button>
  <p id="prueferMeldung" role="status"></p>
  <progress id="fortschritt" aria-label="Prüffortschritt" hidden></progress>
  <button id="abbruch" hidden>Prüfung abbrechen</button>
  <div id="prueferListe"></div>
  <button id="protokollAnsehen" hidden>Prüfprotokoll ansehen</button>
  <button id="prueferVerzeichnis" class="leise" hidden>Quellen in die Verzeichnisse übernehmen</button>
  <div id="ketten" hidden></div>
</section>
<section id="recherche" hidden aria-label="Quellenrecherche">
</section>

<section id="verzeichnisse">`);
ersetze("function sammlungSpeichern() {", "function sammlungSpeichern() {\n  if (dokumentSpeichern()) return;");
ersetze("  let neue = eintraegeAus(aktuellesZitat);","  let neue = eintraegeAus(aktuellesZitat);\n  if (mappe.aktiv && !bearbeitet) neue = eindeutigeQuellen(neue, sammlung);\n  if (!neue.length) { element('sammelMeldung').textContent='Bereits im Verzeichnis.';return; }");
ersetze('<label for="suche">Sammlung durchsuchen</label>',`<section id="ablageDok" hidden>
  <h2>Dieses Dokument</h2>
  <p id="dokStatus" role="status"></p>
  <button class="leise" id="nochmal" hidden>Erneut speichern</button>
  <button class="leise" id="vorstand" hidden>Vorige Fassung wiederherstellen</button>
  <details><summary>Persönliche Bibliothek</summary>
    <p>Nur auf diesem Gerät. Übernimm ausgewählte Quellen in das Dokument.</p>
    <input type="search" id="privatSuche" placeholder="Bibliothek durchsuchen" aria-label="Persönliche Bibliothek durchsuchen">
    <div id="privatListe"></div>
    <button class="leise" id="privatExport">Bibliothek sichern</button>
    <button class="leise" id="privatImport">Bibliothek laden</button>
    <input type="file" id="privatDatei" accept=".json" hidden>
    <p id="privatStatus" role="status"></p>
  </details>
</section>
<label for="suche">Dokumentquellen durchsuchen</label>`);
ersetze('    knoepfe.append(weg);','    if (window.owlDokument) privatTaste(knoepfe,eintrag.zitate);\n    knoepfe.append(weg);');
ersetze('Deine Sammlung wird nur in diesem Browser gespeichert. Speichere regelmäßig eine Sicherungsdatei.', 'Die Sicherungsdatei enthält die aktuelle Sammlung. In Word bitte zusätzlich das Dokument speichern.');
ersetze('</style>', '#ablageDok{font:15px/1.45 var(--ui);border-bottom:1px solid var(--linie);padding-bottom:16px;margin-bottom:16px}#ablageDok summary{cursor:pointer;padding:12px 0;font-weight:600}#ablageDok button{margin:4px 8px 4px 0;font:14px var(--ui)}#privatListe{max-height:300px;overflow:auto;overflow-wrap:anywhere}#privatListe p{border-bottom:1px solid var(--linie);padding-bottom:8px}#privatListe span{display:block;font:17px/1.35 var(--book)}</style>');
// Kein Name aus 10/11 darf eine Funktion des Zitierhelfers überdecken (sonst bricht dort still etwas)
let namen = t => [...t.matchAll(/^(?:async )?function (\w+)|^(?:const|let) (\w+)/gm)].map(m => m[1] || m[2]);
const moduleWord=["speicher.js","ketten.js","addin.js","pruefer.js","recherche.js"].map(f=>path.join("quelle","word",f));
ersetze("</style>",fs.readFileSync(path.join(hier,"quelle","word","design.css"),"utf8")+"\n</style>");
ersetze('    zeile.append(inhalt, knoepfe);','    zeile.append(inhalt, knoepfe); if(window.owlDokument) Recherche.bibliothek(inhalt,eintrag.zitate);');
ersetze("function showPane(n){","function showPane(n){if(window.owlBereit) Recherche.schliessen();");
let doppelt = moduleWord.flatMap(f => namen(fs.readFileSync(path.join(hier, f), "utf8"))).filter(n => namen(html).includes(n));
if (doppelt.length) throw new Error("Name schon im Zitierhelfer vergeben: " + doppelt.join(", "));
// Abschnitte 10 und 11 hinter die Seite hängen; die Zitierregeln (1 bis 9) bleiben unberührt
ersetze("verzeichnisseZeigen();\n</script>", "verzeichnisseZeigen();\n\n" + moduleWord.map(f => fs.readFileSync(path.join(hier, f), "utf8")).join("\n") + "</script>");

fs.mkdirSync(path.join(hier, "docs"), { recursive: true });
fs.writeFileSync(path.join(hier, "docs", "taskpane.html"), html);
fs.writeFileSync(path.join(hier, "manifest.xml"),
  fs.readFileSync(path.join(hier, "manifest.vorlage.xml"), "utf8").replaceAll("{ADRESSE}", adresse));
console.log("Gebaut: docs/taskpane.html und manifest.xml für " + adresse);
