// Prüft die Seitenleiste mit einem nachgebauten Word (ohne echtes Office).
// Aufruf:  node word.test.mjs        (vorher: node ../bauen.mjs ... )
// PLAYWRIGHT=<Pfad zu playwright/index.mjs>, falls nicht lokal installiert
const { chromium } = await import(process.env.PLAYWRIGHT || "playwright");
import assert from "node:assert/strict";


// Nachgebautes Office.js: merkt sich, was in Word landen würde
const FALSCHES_OFFICE = `
window.WORD = { fussnoten: [], absaetze: [] };
function lauf(liste) { return { insertText(t) { let r = { text: t, font: {} }; liste.push(r); return r; } }; }
function absatz() { let a = lauf([]); a.runs = []; a.insertText = lauf(a.runs).insertText; a.insertParagraph = () => { let n = absatz(); WORD.absaetze.push(n.runs); return n; }; return a; }
window.Word = { run: async f => f({ sync: async () => {}, document: { getSelection: () => ({
  insertFootnote() { let runs = []; WORD.fussnoten.push(runs); return { body: { paragraphs: { getLast: () => lauf(runs) } } }; },
  paragraphs: { getLast: () => absatz() } }) } }) };
window.Office = { HostType: { Word: "Word" }, context: { requirements: { isSetSupported: () => true } }, onReady: f => setTimeout(() => f({ host: "Word" })) };`;

let seite = new URL("../docs/taskpane.html",import.meta.url).href;
let browser = await chromium.launch({ executablePath: process.env.CHROME });
let p = await browser.newPage();
let fehler = [];
p.on("pageerror", e => fehler.push(e.message));
await p.route("https://appsforoffice.microsoft.com/**", r => r.fulfill({ contentType: "text/javascript", body: FALSCHES_OFFICE }));
await p.goto(seite);
await p.evaluate(() => localStorage.clear());

// Kommentar-Beispiel: Erstzitat mit Kursiv und hochgestellter Auflage
await p.selectOption("#art", "kommentar");
if(!await p.isVisible("#beispiel"))await p.click("#extras summary");
  await p.click("#beispiel");
await p.click("#erstellen");
let erwartet = await p.textContent("#erst");
await p.click("[data-fussnote=erst]");
await p.click("[data-fussnote=folge]");
let word = await p.evaluate(() => WORD);
assert.equal(word.fussnoten.length, 2);
let [erst] = word.fussnoten;
assert.equal(erst.map(r => r.text).join(""), erwartet, "Fußnote = angezeigtes Erstzitat");
assert.ok(erst.some(r => r.font.italic && !r.font.superscript), "Autor kursiv");
assert.ok(erst.some(r => r.font.superscript), "Auflage hochgestellt");
assert.ok(erst.every(r => typeof r.font.italic === "boolean" && typeof r.font.superscript === "boolean"), "jedes Stück ausdrücklich formatiert");
assert.ok(/\.$/.test(erwartet), "Fußnote endet mit Punkt");

// Verzeichnis ins Dokument
await p.click("#sammeln");
await p.click("#tab3");await p.click("[data-indokument=literatur]");
word = await p.evaluate(() => WORD);
assert.equal(word.absaetze.length, 1);
assert.ok(word.absaetze[0].length > 0, "Verzeichniseintrag geschrieben");

assert.deepEqual(fehler, [], "keine Skriptfehler");
await browser.close();
console.log("Word-Seitenleiste: Fußnoten und Verzeichnis richtig eingefügt.\nFußnote: " + erwartet);
