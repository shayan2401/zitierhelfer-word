// Prüft die Erkennung von Dateien anhand gespeicherter Lese-Ergebnisse (Ordner lesedaten/).
// Aufruf:  node erkennung.test.mjs ../zitierhelfer11.html          (prüfen)
//          node erkennung.test.mjs ../zitierhelfer11.html --neu    (Sollwerte nach bewusster Änderung neu schreiben)
import fs from "node:fs"; import vm from "node:vm"; import path from "node:path"; import assert from "node:assert/strict";
let [html, schalter] = process.argv.slice(2);
let hier = path.dirname(new URL(import.meta.url).pathname);
let s = fs.readFileSync(html, "utf8");
let code = s.slice(s.indexOf("// ---------- 1. KLEINE HELFER"), s.indexOf("// ---------- 9. DIE SEITE BEDIENEN")) + "\nglobalThis.Z = { dateiDeuten, ARTEN };";
let k = vm.createContext({ console }); vm.runInContext(code, k);
let ohne = t => t.replace(/<[^>]+>/g, "");
let ist = {};
let ordner = path.join(hier, "lesedaten");
if (!fs.existsSync(ordner)) { console.log("Übersprungen: Ordner lesedaten/ fehlt (geschützte Volltexte, nur lokal, nicht im Repo)."); process.exit(0); }
for (let datei of fs.readdirSync(ordner).filter(f => f.endsWith(".json")).sort()) {
  let d = JSON.parse(fs.readFileSync(path.join(ordner, datei), "utf8"));
  let e = k.Z.dateiDeuten(d);
  if (!e) { ist[d.dateiname] = null; continue; }
  let w = { ...Object.fromEntries(k.Z.ARTEN[e.art].felder.map(([n]) => [n, ""])), ...e.w };
  ist[d.dateiname] = { art: e.art, zitat: ohne(k.Z.ARTEN[e.art].erst(w)), offen: e.offen.map(o => o[0]) };
}
let soll = path.join(hier, "erkennung-soll.json");
if (schalter === "--neu" || !fs.existsSync(soll)) {
  fs.writeFileSync(soll, JSON.stringify(ist, null, 2) + "\n");
  console.log("Sollwerte geschrieben: " + soll);
} else {
  assert.deepEqual(JSON.parse(JSON.stringify(ist)), JSON.parse(fs.readFileSync(soll, "utf8")));
}
let n = Object.values(ist);
console.log("Erkennung unverändert: " + n.filter(x => x).length + " von " + n.length + " Dateien erkannt.");
