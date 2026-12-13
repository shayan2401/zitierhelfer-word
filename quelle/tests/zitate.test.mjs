// Prüft die Zitierregeln des Zitierhelfers ohne Browser.
// Aufruf:  node zitate.test.mjs ../zitierhelfer9.html          (prüfen)
//          node zitate.test.mjs ../zitierhelfer9.html --neu    (Sollwerte neu schreiben, nach bewusster Regeländerung)
import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
import path from "node:path";

let [datei, schalter] = process.argv.slice(2);
if (!datei) {
  console.error("Bitte den Pfad zur HTML-Datei angeben.");
  process.exit(2);
}
let html = fs.readFileSync(datei, "utf8");

// Nur die Regeln laden (Abschnitte 1 bis 8), ohne die Seite zu bedienen
let start = html.indexOf("// ---------- 1. KLEINE HELFER");
let ende = html.indexOf("// ---------- 9. DIE SEITE BEDIENEN");
assert.ok(start > 0 && ende > start, "Abschnitte 1 und 9 nicht gefunden");
let code = html.slice(start, ende) + `
globalThis.Z = { ARTEN, literaturverzeichnis, judikaturverzeichnis, eintraegeAus,
  setzeSammlung: s => { sammlung = s; }, csljsonLesen: typeof csljsonLesen === "function" ? csljsonLesen : null };`;
let kontext = vm.createContext({ console });
vm.runInContext(code, kontext);
let Z = kontext.Z;

// Beispielwerte jeder Art, so wie „Beispiel einfügen“ sie einträgt
let beispiel = art => Object.fromEntries(Z.ARTEN[art].felder.map(([name, , wert]) => [name, wert]));

let ist = { zitate: {}, literaturverzeichnis: [], judikaturverzeichnis: [] };
let sammlung = [];
for (let art in Z.ARTEN) {
  let w = beispiel(art);
  let a = Z.ARTEN[art];
  ist.zitate[art] = { erst: a.erst(w), folge: a.folge ? a.folge(w) : null };
  if (a.gruppe === "Literatur" || a.gruppe === "Judikatur") {
    sammlung.push(...JSON.parse(JSON.stringify(Z.eintraegeAus({ art, w }))));
  }
}
Z.setzeSammlung(sammlung);
ist.literaturverzeichnis = Z.literaturverzeichnis().map(e => e.html);
ist.judikaturverzeichnis = Z.judikaturverzeichnis().map(e => e.html);

// 1. Wörtliche Beispiele aus „Zitierweise Stand 2026“ (Christandl)
let ohneHtml = t => t.replace(/<[^>]+>/g, "");
let leitfaden = [
  ["kommentar", "folge", "Nemeth/Niedermayr in Schwimann/Kodek, ABGB IV5 § 781 ABGB Rz 4"],
  ["aufsatz", "folge", "Rabl, NZ 2020, 1 (5)"],
  ["regierungsvorlage", "erst", "ErläutRV 688 BlgNR 25. GP 20"],
  ["richtlinie", "folge", "WarenkaufRL 2019/771 ABl L 2019/136, 28"]
];
for (let [art, form, soll] of leitfaden) {
  assert.equal(ohneHtml(ist.zitate[art][form]), soll, "Leitfaden: " + art + " " + form);
}
let ogh = Z.ARTEN.entscheidung.erst;
assert.equal(ogh({ gericht: "OGH", zahl: "1 Ob 638/83", fundstellen: "", datum: "1.6.1983" }), "OGH 1.6.1983, 1 Ob 638/83");
assert.equal(ogh({ gericht: "OGH", zahl: "2 Ob 220/17t", fundstellen: "Zak 2019/93", datum: "" }), "OGH 2 Ob 220/17t Zak 2019/93");
// Amtliche Sammlung zuerst, dann glossierte, dann übrige
assert.equal(ohneHtml(ist.zitate.entscheidung.erst), "OGH 2 Ob 143/19x SZ 2019/115 = EvBl 2020/93 (Kietaibl) = NZ 2020/4 (Welser) = Zak 2020/40");

// 2. Alles andere darf sich nicht unbemerkt ändern (Sollwerte in sollwerte.json)
let sollDatei = path.join(path.dirname(new URL(import.meta.url).pathname), "sollwerte.json");
if (schalter === "--neu" || !fs.existsSync(sollDatei)) {
  fs.writeFileSync(sollDatei, JSON.stringify(ist, null, 2) + "\n");
  console.log("Sollwerte geschrieben: " + sollDatei);
} else {
  assert.deepEqual(JSON.parse(JSON.stringify(ist)), JSON.parse(fs.readFileSync(sollDatei, "utf8")));
}

// 3. Zotero-Import (CSL JSON), falls vorhanden
if (Z.csljsonLesen) {
  let { eintraege, uebersprungen } = Z.csljsonLesen(JSON.stringify([
    { type: "article-journal", title: "Neue Rechtsprechung zur Form", author: [{ family: "Rabl", given: "C" }],
      "container-title": "Österreichische Notariatszeitung", "container-title-short": "NZ", issued: { "date-parts": [[2020]] }, page: "1-9" },
    { type: "book", title: "Scheidung, Ehe und Lebensgemeinschaft", author: [{ family: "Deixler-Hübner" }], edition: "13", issued: { "date-parts": [[2019]] } },
    { type: "chapter", title: "Letztwillige Verfügungen", author: [{ family: "Mondel" }], editor: [{ family: "Deixler-Hübner" }, { family: "Schauer" }],
      "container-title": "Erbrecht NEU", issued: { "date-parts": [[2015]] }, page: "47-80" },
    { type: "legal_case", authority: "OGH", number: "2 Ob 143/19x", issued: { "date-parts": [[2019, 11, 28]] } },
    { type: "webpage", title: "Irgendwas" }
  ]));
  assert.equal(eintraege.length, 4);
  assert.equal(uebersprungen, 1);
  assert.equal(ohneHtml(Z.ARTEN.aufsatz.folge(eintraege[0].w)), "Rabl, NZ 2020, 1");
  assert.equal(ohneHtml(Z.ARTEN.buch.erst({ ...eintraege[1].w, stelle: "Rz 1" })), "Deixler-Hübner, Scheidung, Ehe und Lebensgemeinschaft13 (2019) Rz 1");
  assert.equal(ohneHtml(Z.ARTEN.sammelband.folge(eintraege[2].w)), "Mondel in Deixler-Hübner/Schauer 47");
  assert.deepEqual({ ...eintraege[3] }, { typ: "judikatur", gericht: "OGH", zahl: "2 Ob 143/19x", datum: "28.11.2019", fundstellen: "" });
  assert.throws(() => Z.csljsonLesen("{kein json"));
}

console.log("Alle Prüfungen bestanden: " + Object.keys(ist.zitate).length + " Quellenarten, "
  + ist.literaturverzeichnis.length + " Literatur- und " + ist.judikaturverzeichnis.length + " Judikatureinträge.");
