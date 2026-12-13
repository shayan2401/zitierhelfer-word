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
  await inWord(knopf, async kontext => {
    let fussnote = kontext.document.getSelection().insertFootnote("");
    stueckeSchreiben(fussnote.body.paragraphs.getLast(), teile);
  }, "Fußnote eingefügt");
}

// Ein Absatz pro Eintrag, Leerzeile zwischen den Gerichten (wie beim Kopieren)
async function verzeichnisEinfuegen(knopf, eintraege) {
  if (eintraege.length === 0) return;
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
  let beschriftung = knopf.dataset.beschriftung || knopf.textContent;
  knopf.dataset.beschriftung = beschriftung;
  try {
    await Word.run(async kontext => { await arbeit(kontext); await kontext.sync(); });
    knopf.textContent = erfolg + "!";
  } catch (fehler) {
    knopf.textContent = "Ging nicht: " + fehler.message;
  }
  setTimeout(() => knopf.textContent = beschriftung, 2500);
}

// Knöpfe nur in Word zeigen; im normalen Browser bleibt alles wie bisher
if (typeof Office !== "undefined") {
  Office.onReady(function (info) {
    if (info.host !== Office.HostType.Word) return;
    // Fußnoten über Add-ins gibt es ab WordApi 1.5 (Microsoft 365, Word im Web)
    let fussnoten = Office.context.requirements.isSetSupported("WordApi", "1.5");
    for (let knopf of document.querySelectorAll("[data-fussnote]")) {
      knopf.hidden = false;
      knopf.disabled = !fussnoten;
      if (!fussnoten) knopf.title = "Diese Word-Version kann keine Fußnoten über Add-ins einfügen. Bitte Word aktualisieren oder „Kopieren“ verwenden.";
      knopf.addEventListener("click", () => alsFussnote(knopf));
    }
    for (let knopf of document.querySelectorAll("[data-indokument]")) {
      knopf.hidden = false;
      knopf.addEventListener("click", () => verzeichnisEinfuegen(knopf, knopf.dataset.indokument === "literatur" ? literaturverzeichnis() : judikaturverzeichnis()));
    }
  });
}
