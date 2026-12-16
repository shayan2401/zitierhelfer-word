// Prüft den Zitat-Prüfer mit nachgebautem Word und nachgebauter KI. RIS wird echt abgefragt (Internet nötig).
// Aufruf:  node tests/pruefer.test.mjs        (vorher: node bauen.mjs ...)
const { chromium } = await import(process.env.PLAYWRIGHT || "playwright");
import assert from "node:assert/strict";


const FUSSNOTEN = [
  "Vgl OGH 2 Ob 143/19x SZ 2019/115 = EvBl 2020/93 (Kietaibl) = NZ 2020/4 (Welser) = Zak 2020/40.",
  "OGH 6 Ob 56/21k ecolex 2021/500.",
  "OGH 03.07.2025, 6 Ob 113/24x.",
  "OGH 2 Ob 999/19x.",
  "Rabl, NZ 2020, 1 (5); Welser/Kletečka, Grundriss des bürgerlichen Rechts I, 15. Aufl. 2018, Rn. 33.",
  "EuGH C-558/16, Mahnkopf, ECLI:EU:C:2018:138.",
  "OGH 2 Ob 145/18i NZ 2019/70; 2 Ob 55/15z iFamZ 2016/166 (Hofmann).",
  "S auch OGH\u00a01\u00a0Ob\u00a060/07s.",
  "VfGH G 287/2022 VfSlg 20.590; VwGH Ro 2014/03/0076 VwSlg 18.953 A/2014."
];
const leer = { autor: "", titel: "", kurztitel: "", zeitschrift: "", jahr: "", anfang: "", seite: "", auflage: "", stelle: "" };
const KI_ANTWORT = { zitate: [
  { nr: 1, art: "aufsatz", felder: { ...leer, autor: "Rabl", zeitschrift: "NZ", jahr: "2020", anfang: "1", seite: "5" }, unsicher: [] },
  { nr: 2, art: "buch", felder: { ...leer, autor: "Welser/Kletečka", titel: "Grundriss des bürgerlichen Rechts I", auflage: "15", jahr: "2018", stelle: "Rz 33" }, unsicher: [] }
] };

const OFFICE = `
window.Word = { run: async f => f({ sync: async () => {}, document: { body: { footnotes: { load() {}, items: ${JSON.stringify(FUSSNOTEN)}.map(t => ({ body: { text: t } })) } } } }) };
window.Office = { HostType: { Word: "Word" }, context: { requirements: { isSetSupported: () => true } }, onReady: f => setTimeout(() => f({ host: "Word" })) };`;

let browser = await chromium.launch({ executablePath: process.env.CHROME });
let p = await browser.newPage();
let fehler = [], kiAnfragen = [];
p.on("pageerror", e => fehler.push(e.message));
await p.route("https://appsforoffice.microsoft.com/**", r => r.fulfill({ contentType: "text/javascript", body: OFFICE }));
await p.route("https://api.anthropic.com/**", function (r) {
  if(r.request().method()==="OPTIONS")return r.fulfill({status:204,headers:{"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"POST"}});
  kiAnfragen.push(JSON.parse(r.request().postData()));
  r.fulfill({ contentType: "application/json", headers: { "access-control-allow-origin": "*" },
    body: JSON.stringify({ stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify({zitate:KI_ANTWORT.zitate.map(({art,nr,felder})=>({art,nr,fields:Object.entries(felder).filter(([,v])=>v).map(([key,value])=>({key,value:key==="stelle"?"Rn. 33":value,line:nr}))}))}) }] }) });
});
await p.goto(new URL("../docs/taskpane.html",import.meta.url).href);
await p.click("#gear");await p.click("#kiBox summary");await p.check("#kiAktiv");
await p.selectOption("#anbieter","anthropic");await p.fill("#kiSchluessel","test");
await p.fill("#modell","mock");await p.check("#pruefKI");
await p.click("#tab1");await p.click("#prueferStart");
await p.waitForFunction(() => /Zitate? geprüft|ging nicht/.test(document.getElementById("prueferMeldung").textContent), null, { timeout: 60000 });
let protokoll = await p.evaluate(() => pruefErgebnis.map(x => ({ fn: x.fn, zitat: x.zitat, stufe: x.stufe, befunde: x.befunde, ris: x.ris && x.ris.text })));
for (let x of protokoll) console.log(x.stufe.padEnd(7), "Fn", x.fn, x.zitat, "\n         ", x.befunde.join(" | "), x.ris ? "\n          RIS: " + x.ris : "");
let finde = z => protokoll.find(x => x.zitat === z);

assert.equal(kiAnfragen.length, 1, "eine KI-Anfrage für alle Literaturzitate");
assert.equal(kiAnfragen[0].model, "mock");
assert.match(kiAnfragen[0].messages[0].content, /1\. Rabl, NZ 2020, 1 \(5\)\n2\. Welser/);
assert.equal(finde("OGH 2 Ob 143/19x SZ 2019/115 = EvBl 2020/93 (Kietaibl) = NZ 2020/4 (Welser) = Zak 2020/40").stufe, "ok");
assert.match(finde("OGH 2 Ob 143/19x SZ 2019/115 = EvBl 2020/93 (Kietaibl) = NZ 2020/4 (Welser) = Zak 2020/40").ris, /28\.11\.2019/);
assert.ok(finde("OGH 6 Ob 56/21k ecolex 2021/500").befunde.some(b => /SZ 2021\/59/.test(b)), "amtliche Sammlung laut RIS");
let ohneNull = finde("OGH 03.07.2025, 6 Ob 113/24x");
assert.ok(ohneNull.befunde.some(b => /führende Null/.test(b)) && !ohneNull.befunde.some(b => /Datum laut RIS/.test(b)));
assert.equal(finde("OGH 2 Ob 999/19x").stufe, "fehler");
assert.equal(finde("Rabl, NZ 2020, 1 (5)").stufe, "ok", "Folgezitat erkannt");
let welser = finde("Welser/Kletečka, Grundriss des bürgerlichen Rechts I, 15. Aufl. 2018, Rn. 33");
assert.ok(welser.befunde.some(b => b.includes("Welser/Kletečka, Grundriss des bürgerlichen Rechts I15 (2018)")), "Vorschlag nach AZR");
assert.ok(welser.befunde.some(b => /Rz/.test(b)) && welser.befunde.some(b => /Aufl/.test(b)));
assert.equal(finde("EuGH C-558/16, Mahnkopf, ECLI:EU:C:2018:138").stufe, "ok");
assert.ok(finde("OGH 2 Ob 55/15z iFamZ 2016/166 (Hofmann)"), "Gericht für zweites Zitat geerbt");

let unv = finde("OGH 1 Ob 60/07s");
assert.ok(unv && unv.stufe === "fehler" && unv.befunde.some(b => /Unveröffentlicht.*laut RIS „OGH 26.6.2007, 1 Ob 60\/07s“/.test(b)), "unveröffentlicht ohne Datum, trotz RIS-Treffer");
assert.equal(finde("VfGH G 287/2022 VfSlg 20.590").stufe, "ok", "VfGH mit VfSlg");
assert.equal(finde("VwGH Ro 2014/03/0076 VwSlg 18.953 A/2014").stufe, "ok", "VwGH mit VwSlg");

await p.click("#prueferVerzeichnis");
let verzeichnis = await p.evaluate(() => ({ l: literaturverzeichnis().length, j: judikaturverzeichnis().length }));
assert.ok(verzeichnis.l >= 2 && verzeichnis.j >= 5, "Verzeichnisse aus dem Dokument: " + JSON.stringify(verzeichnis));
assert.deepEqual(fehler, []);
await browser.close();
console.log("Zitat-Prüfer: alle Prüfungen bestanden. Verzeichnisse: " + JSON.stringify(verzeichnis));
