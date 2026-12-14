// Prüft die KI-Erkennung (Abschnitt 8b) ohne Browser.
// Aufruf:  node ki.test.mjs ../zitierhelfer12.html          (ohne Internet, mit gespielter Antwort)
//          ANTHROPIC_API_KEY=sk-ant-… node ki.test.mjs ../zitierhelfer12.html --live
//          (fragt für jede unsicher erkannte Datei in lesedaten/ wirklich Claude, rund 3 bis 8 Cent pro Datei)
import fs from "node:fs"; import vm from "node:vm"; import path from "node:path"; import assert from "node:assert/strict";
let [html, schalter] = process.argv.slice(2);
let hier = path.dirname(new URL(import.meta.url).pathname);
let s = fs.readFileSync(html, "utf8");
let code = s.slice(s.indexOf("// ---------- 1. KLEINE HELFER"), s.indexOf("// ---------- 9. DIE SEITE BEDIENEN"))
  + "\nglobalThis.Z = { dateiDeuten, ARTEN, kiNoetig, kiAnfrage, kiAntwortDeuten, kiErkennen };";
let k = vm.createContext({ console, fetch: (...a) => k.netz(...a) }); vm.runInContext(code, k);
let Z = k.Z, ohne = t => t.replace(/<[^>]+>/g, "");
let zitat = e => ohne(Z.ARTEN[e.art].erst(e.w));

// Welche Dateien gehen an die KI?
let ordner = path.join(hier, "lesedaten");
const vorhanden = fs.existsSync(ordner);
if (!vorhanden) console.log("Ohne private Lesedaten laufen die KI-Tests mit synthetischem Text.");
let dateien = vorhanden ? fs.readdirSync(ordner).filter(f => f.endsWith(".json")).sort().map(f => JSON.parse(fs.readFileSync(path.join(ordner, f), "utf8"))) : [];
let unsicher = dateien.filter(d => Z.kiNoetig(Z.dateiDeuten(d)));
let erkannt = dateien.length - dateien.filter(d => !Z.dateiDeuten(d)).length;
console.log("Regeln: " + erkannt + " von " + dateien.length + " erkannt; an die KI gingen " + unsicher.length + " (nichts erkannt oder nur Dateiname).");

const probe = unsicher[0] || { dateiname:"Probe.pdf", titel:"Test", seiten:[[{text:"Test ".repeat(5000)}]] };
// Anfrage: jede Quellenart wählbar, jedes Feld verlangt, Text begrenzt
let anfrage = Z.kiAnfrage(probe);
let schema = anfrage.output_config.format.schema;
assert.deepEqual([...schema.properties.art.enum], [...Object.keys(Z.ARTEN), "keine"]);
assert.equal(schema.properties.felder.required.length, Object.keys(schema.properties.felder.properties).length);
assert.ok(anfrage.messages[0].content.length < 16000);
assert.equal(anfrage.model, "claude-sonnet-5-5");
assert.equal(Z.kiAnfrage(probe, "claude-opus-5-5").model, "claude-opus-5-5");

// Antwort deuten: nur Felder der gewählten Art, „keine“ und Unsinn ergeben null
let leer = Object.fromEntries(schema.properties.felder.required.map(n => [n, ""]));
let e = Z.kiAntwortDeuten({ art: "aufsatz", unsicher: ["titel", "gericht"],
  felder: { ...leer, autor: "Rabl", titel: "Neue Rechtsprechung", zeitschrift: "NZ", jahr: "2020", anfang: "1", gericht: "OGH" } });
assert.equal(zitat(e), "Rabl, Neue Rechtsprechung, NZ 2020, 1");
assert.equal(e.w.gericht, undefined);
assert.deepEqual([...e.offen.map(o => o[0])], ["", "titel"]);
assert.equal(e.ki, true);
assert.equal(Z.kiAntwortDeuten({ art: "keine", felder: leer, unsicher: [] }), null);
assert.equal(Z.kiAntwortDeuten({ art: "toString", felder: leer, unsicher: [] }), null);

// Ganzer Weg mit gespielter Antwort, Fehler mit Klartext
let antwort = (status, j) => ({ ok: status === 200, status, json: async () => j });
k.netz = async (adresse, o) => {
  assert.equal(o.headers["anthropic-dangerous-direct-browser-access"], "true");
  assert.equal(o.headers["x-api-key"], "test");
  return antwort(200, { stop_reason: "end_turn", content: [{ type: "thinking", thinking: "" },
    { type: "text", text: JSON.stringify({ art: "entscheidung", unsicher: [], felder: { ...leer, gericht: "OGH", zahl: "6 Ob 113/24x", datum: "3.7.2025" } }) }] });
};
let r = await Z.kiErkennen(probe, "test");
assert.equal(zitat(r), "OGH 3.7.2025, 6 Ob 113/24x");
assert.equal(r.modell, "claude-sonnet-5-5");

// Schwierige Fälle gehen ein zweites Mal an Opus; dessen Antwort gilt
let modelle = [];
let rufe = (sonnet, opus) => k.netz = async (adresse, o) => {
  let m = JSON.parse(o.body).model; modelle.push(m);
  return antwort(200, { stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify(m === "claude-sonnet-5-5" ? sonnet : opus) }] });
};
let entsch = (fundstellen, unsicher = []) => ({ art: "entscheidung", unsicher, felder: { ...leer, gericht: "OGH", zahl: "1 Ob 1/60", fundstellen } });
for (let [fall, eskaliert] of [[entsch("Zak 2020/40"), false], [entsch("SZ 33/12"), true], [entsch("SZ 2019/115"), false],
  [entsch("Zak 2020/40", ["zahl"]), true], [entsch("Zak 2020/40", ["titel", "datum"]), false],
  [{ art: "eugh", unsicher: [], felder: { ...leer, zahl: "C-300/21 und 301/21" } }, true],
  [{ art: "kommentar", unsicher: [], felder: leer }, true], [{ art: "eugh", unsicher: [], felder: { ...leer, zahl: "C-300/21 und C-301/21" } }, true],
  [{ art: "keine", unsicher: [], felder: leer }, false]]) {
  modelle = [];
  rufe(fall, entsch("SSt 1/1"));
  let e2 = await Z.kiErkennen(probe, "test");
  assert.deepEqual(modelle, eskaliert ? ["claude-sonnet-5-5", "claude-opus-5-5"] : ["claude-sonnet-5-5"], JSON.stringify(fall));
  if (eskaliert) assert.equal(e2.w.fundstellen + e2.modell, "SSt 1/1claude-opus-5-5");
}
// Scheitert Opus, bleibt das Sonnet-Ergebnis mit Hinweis
k.netz = async (adresse, o) => JSON.parse(o.body).model === "claude-opus-5-5" ? antwort(529, { error: { message: "Overloaded" } })
  : antwort(200, { stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify(entsch("SZ 33/12")) }] });
let e3 = await Z.kiErkennen(probe, "test");
assert.equal(e3.w.fundstellen, "SZ 33/12");
assert.ok(e3.offen.some(o => /Overloaded/.test(o[1])));
k.netz = async () => antwort(401, { error: { message: "invalid x-api-key" } });
await assert.rejects(Z.kiErkennen(probe, "x"), /API-Schlüssel stimmt nicht/);
k.netz = async () => antwort(200, { stop_reason: "max_tokens", content: [] });
await assert.rejects(Z.kiErkennen(probe, "x"), /nicht fertig/);
k.netz = async () => ({ ok: false, status: 502, json: async () => { throw new SyntaxError("<html>"); } });
await assert.rejects(Z.kiErkennen(probe, "x"), /Fehler 502/);
k.netz = async () => antwort(200, { stop_reason: "end_turn", content: [] });
await assert.rejects(Z.kiErkennen(probe, "x"), /keine Angaben/);
assert.deepEqual([...schema.properties.felder.properties.gk.enum], ["nein", "ja", ""]);
console.log("KI-Erkennung: alle Prüfungen bestanden.");

if (schalter === "--live") {
  k.netz = fetch;
  let neu = 0;
  for (let d of unsicher) {
    let r = await Z.kiErkennen(d, process.env.ANTHROPIC_API_KEY).catch(f => ({ fehler: f.message }));
    if (r && !r.fehler && !Z.dateiDeuten(d)) neu++;
    console.log(d.dateiname + "\n   → " + (r === null ? "keine Quelle" : r.fehler ? "FEHLER " + r.fehler : r.art + ": " + zitat(r)));
  }
  console.log("Mit KI: " + (erkannt + neu) + " von " + dateien.length + " erkannt (vorher " + erkannt + ").");
}
