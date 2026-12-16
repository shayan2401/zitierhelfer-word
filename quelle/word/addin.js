// ---------- 10. WORD-ADD-IN ----------
// Wird von bauen.mjs an die Seite angehängt. Nutzt nur, was die Seite schon zeigt:
// das fertige Zitat (#erst, #folge) und die Verzeichnisse.

// Zerlegt angezeigtes HTML in Textstücke mit Kursiv/Hochgestellt, damit Word selbst formatiert
function stuecke(knoten, i = false, sup = false) {
  return [...knoten.childNodes].flatMap(k => k.nodeType === 3
    ? (k.data ? [{ text: k.data, i, sup }] : [])
    : stuecke(k, i || k.nodeName === "I", sup || k.nodeName === "SUP"));
}

function stueckeSchreiben(ziel, teile) {
  for (let s of teile) {
    let r = ziel.insertText(s.text, "End");
    r.font.italic = s.i;
    r.font.superscript = s.sup;
  }
}

async function alsFussnote(knopf) {
  let teile = stuecke(element(knopf.dataset.fussnote));
  const q = aktuellesZitat;
  let eingefuegt=false;
  await inWord(knopf, async kontext => {
    if(q?.w.autor && ARTEN[q.art].folge && kontext.document.body?.footnotes){
      const box=element("rat");
      let text="";
      try { text=await ratLesen(kontext,q); } catch(_) { box.hidden=true; }
      if(q!==aktuellesZitat) throw Error("Zitat geändert. Bitte nochmals wählen.");
      if(text){
        const neu=box.hidden||box.textContent!==text;
        box.textContent=text;box.hidden=false;
        if(neu && text.startsWith(knopf.dataset.fussnote==="erst"?"Folgezitat":"Erstzitat")) throw Error("Empfehlung aktualisiert. Zum Bestätigen nochmals klicken.");
      }
    }
    let fussnote = kontext.document.getSelection().insertFootnote("");
    stueckeSchreiben(fussnote.body.paragraphs.getLast(), teile);
    await kontext.sync(); eingefuegt=true;
  }, "Fußnote eingefügt");
  if(eingefuegt && mappe.aktiv && q && ["Judikatur","Literatur"].includes(ARTEN[q.art].gruppe)) dokumentErgaenzen(eintraegeAus(q));
  empfehlungPlanen();
}

// Ein Absatz pro Eintrag, Leerzeile zwischen den Gerichten (wie beim Kopieren)
async function verzeichnisEinfuegen(knopf, eintraege) {
  if (eintraege.length === 0) return;
  if(mappe.aktiv) return registerEinsetzen(knopf);
  let hilfe = document.createElement("div");
  await inWord(knopf, async kontext => {
    let absatz = kontext.document.getSelection().paragraphs.getLast();
    eintraege.forEach(function (eintrag, n) {
      if (n > 0 && eintraege[n - 1].gruppe !== eintrag.gruppe) {
        absatz = absatz.insertParagraph("", "After");
      }
      absatz = absatz.insertParagraph("", "After");
      hilfe.innerHTML = eintrag.html;
      stueckeSchreiben(absatz, stuecke(hilfe));
    });
  }, "Eingefügt");
}

async function inWord(knopf, arbeit, erfolg) {
  if (knopf.disabled) return;
  knopf.disabled = true;
  clearTimeout(knopf.ruecksetzen);
  let beschriftung = knopf.dataset.beschriftung || knopf.textContent;
  knopf.dataset.beschriftung = beschriftung;
  try {
    await Word.run(async kontext => { await arbeit(kontext); await kontext.sync(); });
    knopf.textContent = erfolg;
  } catch (fehler) {
    knopf.textContent = "Ging nicht: " + fehler.message;
  }
  knopf.disabled = false;
  knopf.ruecksetzen = setTimeout(() => knopf.textContent = beschriftung, 2500);
}

// Knöpfe nur in Word zeigen; im normalen Browser bleibt alles wie bisher
function wordVerbinden() {
  let verbunden = false;
  const meldung = "Word-Verbindung fehlt. Kopieren und manuelle Prüfung sind verfügbar. Bitte Internetverbindung prüfen und das Add-in neu öffnen.";
  const wartezeit = setTimeout(() => { if (!verbunden) startHinweis(meldung); }, 10000);
  function fehlt() {
    clearTimeout(wartezeit);
    if (!verbunden) startHinweis(meldung);
  }
  function bereit(info) {
    if (verbunden) return;
    if (!info || info.host !== Office.HostType.Word) return fehlt();
    let fussnoten = false, absaetze = false;
    try {
      const sets = Office.context.requirements;
      fussnoten = sets.isSetSupported("WordApi","1.5");
      absaetze = fussnoten || sets.isSetSupported("WordApi","1.3");
    } catch (_) { return fehlt(); }
    clearTimeout(wartezeit);
    verbunden = true;
    if (element("startInfo").textContent === meldung) element("startInfo").hidden = true;
    for (let knopf of document.querySelectorAll("[data-fussnote]")) {
      knopf.hidden = false;
      knopf.disabled = !fussnoten;
      if (!fussnoten) knopf.title = "Diese Word-Version kann keine Fußnoten über Add-ins einfügen. Bitte Word aktualisieren oder „Kopieren“ verwenden.";
      knopf.addEventListener("click", () => alsFussnote(knopf));
    }
    for (let knopf of document.querySelectorAll("[data-indokument]")) {
      knopf.hidden = false;
      knopf.disabled = !absaetze;
      if (!absaetze) knopf.title = "Diese Word-Version unterstützt das Einfügen nicht. Bitte kopieren.";
      knopf.addEventListener("click", () => verzeichnisEinfuegen(knopf, knopf.dataset.indokument === "literatur" ? literaturverzeichnis() : judikaturverzeichnis()));
    }
    prueferVerbinden(fussnoten);
    dokumentStart();
  }
  try {
    if (typeof Office === "undefined" || typeof Office.onReady !== "function") return fehlt();
    const start = Office.onReady(bereit);
    if (start && typeof start.catch === "function") start.catch(fehlt);
  } catch (_) { fehlt(); }
}
document.addEventListener("DOMContentLoaded", wordVerbinden, {once:true});
