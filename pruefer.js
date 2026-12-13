// ---------- 11. ZITAT-PRÜFER ----------
// Prüft die Fußnoten des Dokuments. Regeln entscheiden, RIS bestätigt, die KI zerlegt nur.
// Die KI bestätigt nie, dass es eine Quelle gibt: Das tut allein der RIS-Treffer.

const RIS = "https://data.bka.gv.at/ris/api/v2.6/Judikatur";
const RIS_APP = { OGH: "Justiz", OLG: "Justiz", LG: "Justiz", LGZ: "Justiz", BG: "Justiz", VfGH: "Vfgh", VwGH: "Vwgh", BVwG: "Bvwg", LVwG: "Lvwg" };
const GERICHT_TEIL = "OGH|OLG \\p{L}+|LGZ? \\p{L}+|BG \\p{L}+|VfGH|VwGH|BVwG|LVwG \\p{L}+";
const GERICHTE_RE = new RegExp("^(" + GERICHT_TEIL + ")\\s", "u");
const GZ = /\d+ ?\p{Lu}\p{L}* ?\d+\/\d+ ?\p{Ll}?(?!\p{L})|(?:\p{Lu}\p{L}* ?)?\d{4}\/\d+\/\d+|\p{Lu}\p{L}* ?\d+\/\d{4}/u;
const EINLEITUNG = /^(?:(?:vgl|siehe|s|so|ebenso|auch|dazu|schon|zB|etwa|bereits|insb|idS|aA|grundlegend|ausführlich|näher|anders|krit|statt vieler|zuletzt)\s+)+/i;

// Eine Fußnote in einzelne Zitate; „OGH 1 Ob 1/20a; 2 Ob 2/21b“ erbt das Gericht
function zitateTeilen(text) {
  let gericht = "";
  return text.replace(/[   ]/g, " ").replace(/^[\s\u0002]*/, "").replace(/\.\s*$/, "").split(/;\s+/).map(function (teil) {
    teil = teil.trim().replace(EINLEITUNG, "");
    let g = teil.match(GERICHTE_RE);
    if (g) gericht = g[1];
    // nur Geschäftszahlen erben das Gericht, nicht zB „VO 650/2012“
    else if (gericht && new RegExp("^(?:\\d{1,2}\\.\\d{1,2}\\.\\d{4}, )?(?:" + GZ.source + ")", "u").test(teil) && !/^(?:VO|RL|BGBl|ABl|LGBl)\b/.test(teil)) teil = gericht + " " + teil;
    else gericht = "";
    return teil;
  }).filter(t => t !== "");
}

// Formregeln, die für jedes Zitat gelten (AZR/Christandl)
function formPruefen(z) {
  let b = [];
  let null0 = z.match(/\b0\d\.\d{1,2}\.\d{4}\b|\b\d{1,2}\.0\d\.\d{4}\b/);
  if (null0) b.push("Datum ohne führende Null: „" + null0[0] + "“ → „" + null0[0].replace(/\b0(\d)/g, "$1") + "“.");
  let punkt = z.match(/\b(Abs|Rz|lit|Art|vgl|Hrsg|Bd|Nr|Erk|insb|uä|ua|zB|idF|iVm|aA)\./);
  if (punkt) b.push("Abkürzungen ohne Punkt: „" + punkt[0] + "“ → „" + punkt[1] + "“.");
  if (/\bRn\.? ?\d/.test(z)) b.push("Randzahl als „Rz“, nicht „Rn“.");
  if (/(?:^|[ ,])S\.? \d/.test(z)) b.push("Seitenzahl ohne „S“.");
  if (/\d\. Aufl/.test(z)) b.push("Auflage hochgestellt hinter dem Titel, nicht „Aufl“.");
  return b;
}

// „OGH 2 Ob 143/19x SZ 2019/115 = EvBl 2020/93“ oder „OGH 26.6.2007, 1 Ob 60/07s“
function zitatEntscheidungLesen(z) {
  let m = z.match(new RegExp("^(" + GERICHT_TEIL + ") (?:(\\d{1,2}\\.\\d{1,2}\\.\\d{4}),? )?(" + GZ.source + ")[ ,]*(.*)$", "u"));
  if (!m) return null;
  // „ua“ oder eine weitere Zahl mit Beistrich sind keine Fundstellen
  if (/^(?:ua|uva)$/.test(m[4]) || new RegExp("^(?:" + GZ.source + ")", "u").test(m[4])) m[4] = "";
  return { art: "entscheidung", w: { gericht: m[1], datum: m[2] || "", zahl: m[3], fundstellen: m[4].split(/\s*=\s*/).filter(f => f).join("\n") } };
}

const ohneTags = html => html.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const gleich = (a, b) => a.replace(/\s+/g, " ").trim() === b.replace(/\s+/g, " ").trim();
const gzGleich = (a, b) => a.replace(/\s/g, "").toLowerCase() === b.replace(/\s/g, "").toLowerCase();
const alsListe = x => x === undefined ? [] : Array.isArray(x) ? x : [x];

let risSpeicher = new Map();   // dieselbe Zahl nur einmal abfragen
function risSuchen(gericht, zahl, rs) {
  let schluessel = gericht.split(" ")[0] + "|" + zahl.replace(/\s/g, "") + "|" + (rs || "");
  if (!risSpeicher.has(schluessel)) risSpeicher.set(schluessel, risAbfragen(gericht, zahl, rs).catch(f => { risSpeicher.delete(schluessel); throw f; }));
  return risSpeicher.get(schluessel);
}

async function risAbfragen(gericht, zahl, rs) {
  let app = rs ? "Justiz" : RIS_APP[gericht.split(" ")[0]];
  let frage = rs ? "Rechtssatznummer=" + encodeURIComponent(rs) : "Geschaeftszahl=" + encodeURIComponent(zahl);
  let antwort = await fetch(RIS + "?Applikation=" + app + "&" + frage);
  if (!antwort.ok) throw new Error("RIS antwortet nicht (" + antwort.status + ")");
  let r = (await antwort.json()).OgdSearchResult;
  if (r.Error) throw new Error("RIS: " + JSON.stringify(r.Error));
  // Treffer sind meist Rechtssätze; die Entscheidung selbst steht in deren Liste „Entscheidungstexte“
  let texte = alsListe(r.OgdDocumentResults.OgdDocumentReference).flatMap(function (d) {
    let j = d.Data.Metadaten.Judikatur;
    let unter = j.Justiz || j.Vfgh || j.Vwgh || {};
    let eigen = { Dokumenttyp: j.Dokumenttyp, Geschaeftszahl: alsListe(j.Geschaeftszahl.item).join("; "), Entscheidungsdatum: j.Entscheidungsdatum,
      DokumentUrl: d.Data.Metadaten.Allgemein.DokumentUrl, Sammlung: unter.Sammlungsnummer, Rs: alsListe((unter.Rechtssatznummern || {}).item)[0] };
    return [eigen, ...alsListe((unter.Entscheidungstexte || {}).item)];
  });
  if (rs) return texte.filter(t => t.Rs === rs).slice(0, 1);
  // „G287/2022 ua (G287/2022-16, G288/2022-14)“: jede Zahl einzeln, ohne „-16“
  let zahlen = g => g.split(/[;,()]|\bua\b/).map(x => x.trim().replace(/-\d+$/, "")).filter(x => x);
  let passend = texte.filter(t => t.Geschaeftszahl.split(/;\s*/).flatMap(zahlen).some(g => gzGleich(g, zahl)));
  let sammlung = (passend.find(t => t.Sammlung) || {}).Sammlung;
  // Der Entscheidungstext trägt Datum und Veröffentlichung; ein Rechtssatz (außer beim VwGH) nur, dass es die Zahl gibt
  let text = passend.filter(t => t.Dokumenttyp === "Text");
  let liste = text.length ? text : passend.map(t => app === "Vwgh" ? t : { ...t, Entscheidungsdatum: "", Anmerkung: "" });
  return liste.map(t => ({ ...t, Sammlung: t.Sammlung || sammlung }));
}

const RIS_DATUM = d => d ? d.split("-").reverse().map(Number).join(".") : "";

// Prüft eine Entscheidung gegen RIS: gibt es sie, stimmt das Datum, fehlt die amtliche Sammlung?
async function risPruefen(e, p) {
  let treffer;
  try {
    treffer = await risSuchen(e.w.gericht, e.w.zahl);
  } catch (fehler) {
    p.befunde.push(fehler.message + ": Existenz nicht geprüft.");
    return;
  }
  if (treffer.length === 0) {
    p.stufe = "fehler";
    p.befunde.push("In RIS nicht gefunden: Geschäftszahl prüfen.");
    return;
  }
  let datum = RIS_DATUM(treffer.map(t => t.Entscheidungsdatum).find(d => d) || "");
  let url = (treffer.find(t => /JJT_|JFT_|JWT_/.test(t.DokumentUrl || "")) || treffer[0]).DokumentUrl;
  p.ris = { text: e.w.gericht + " " + datum + ", " + e.w.zahl, url: url };
  if (e.w.datum && datum && e.w.datum.replace(/\b0/g, "") !== datum) {
    p.stufe = "fehler";
    p.befunde.push("Datum laut RIS: " + datum + ".");
  }
  let veroeff = treffer.map(t => ((t.Anmerkung || "").match(/Veröff: ([^\n]*)/) || [])[1]).find(v => v);
  let amtlich = veroeff && veroeff.match(/\b(?:SZ|SSt) \d+\/\d+/);
  let slg = (treffer.find(t => t.Sammlung) || {}).Sammlung;
  if (!amtlich && slg) amtlich = [/^\d+$/.test(slg) ? "VfSlg " + slg : slg];
  // ganze Fundstellen vergleichen, damit „SZ 72/71“ nicht als „SZ 72/7“ durchgeht; VfSlg/VwSlg nur Sammlung und Nummer
  let flach = t => t.replace(/[.\s]/g, "");
  let kern = a => /^(VfSlg|VwSlg)/.test(a) ? flach(a).replace(/\/\d{4}$/, "").replace(/(\d)([A-Z])\/?\d*$/, "$1$2") : flach(a);
  if (amtlich && !e.w.fundstellen.split("\n").some(f => flach(f) === flach(amtlich[0]) || flach(f).startsWith(kern(amtlich[0])) && !/\d/.test(flach(f).slice(kern(amtlich[0]).length, kern(amtlich[0]).length + 1)))) {
    p.stufe = "fehler";
    p.befunde.push("Amtliche Sammlung fehlt, laut RIS: " + amtlich[0] + " (zuerst zitieren).");
  }
  if (!e.w.fundstellen && !e.w.datum && datum) e.w.datum = datum;
}

// Ein Zitat prüfen; ki ist das Ergebnis der KI-Zerlegung oder null
async function zitatPruefen(z, ki) {
  let p = { zitat: z, stufe: "ok", befunde: formPruefen(z), ris: null, quelle: null };
  let rs = z.match(/^RIS-Justiz (RS\d{7})/);
  let eugh = /^Eu(?:G|GH|GöD)\b/.test(z);
  let e = zitatEntscheidungLesen(z);
  if (rs) {
    let t = await risSuchen("", "", rs[1]).catch(() => null);
    if (t && t.length) p.ris = { text: "RIS-Justiz " + rs[1], url: t[0].DokumentUrl };
    else { p.stufe = "fehler"; p.befunde.push(t ? "Rechtssatz in RIS nicht gefunden." : "RIS antwortet nicht: Existenz nicht geprüft."); }
  } else if (eugh) {
    if (!/C-\d+\/\d+|T-\d+\/\d+/.test(z)) p.befunde.push("Rechtssache (C-…/…) fehlt.");
    if (!/ECLI:EU:[CTF]:\d{4}:\d+/.test(z)) { p.stufe = "fehler"; p.befunde.push("ECLI fehlt oder ist falsch geformt (ECLI:EU:C:Jahr:Nummer)."); }
    p.befunde.push("EuGH: Form geprüft, Existenz nicht online geprüft.");
    if (ki && ki.art === "eugh") p.quelle = ki;
  } else if (e) {
    let ohneDatum = !e.w.fundstellen && !e.w.datum;
    if (e.w.fundstellen && e.w.datum) p.befunde.push("Veröffentlicht: ohne Datum zitieren.");
    if (ARTEN.entscheidung.warne(e.w)) p.befunde.push(ARTEN.entscheidung.warne(e.w));
    await risPruefen(e, p);
    if (ohneDatum) { p.stufe = "fehler"; p.befunde.push("Unveröffentlicht: mit Datum zitieren, " + (e.w.datum ? "laut RIS „" + e.w.gericht + " " + e.w.datum + ", " + e.w.zahl + "“." : "zB „OGH 26.6.2007, 1 Ob 60/07s“.")); }
    let soll = ohneTags(ARTEN.entscheidung.erst({ ...e.w, datum: e.w.fundstellen ? "" : e.w.datum }));
    if ((e.w.fundstellen || e.w.datum) && !ohneDatum && !gleich(soll, z)) p.befunde.push("Nach Christandl: " + soll);
    p.quelle = e;
  } else if (ki && ki.art === "entscheidung" && ki.w.zahl && RIS_APP[(ki.w.gericht || "").split(" ")[0]]) {
    // Von der KI zerlegt, aber geprüft wird wie jede Entscheidung: über RIS
    await risPruefen(ki, p);
    p.befunde.push("Von der KI als Entscheidung gelesen: Schreibweise des Gerichts oder der Zahl prüfen.");
    p.quelle = ki;
  } else if (ki && ARTEN[ki.art].gruppe === "Judikatur") {
    p.stufe = "hinweis";
    p.befunde.push("Rechtsprechung, die die Regeln nicht lesen: Existenz nicht geprüft, nicht ins Verzeichnis übernommen.");
  } else if (ki) {
    let a = ARTEN[ki.art];
    if (a.warne && a.warne(ki.w)) p.befunde.push(a.warne(ki.w));
    let erst = ohneTags(a.erst(ki.w)), folge = a.folge ? ohneTags(a.folge(ki.w)) : "";
    if (!gleich(erst, z) && !gleich(folge, z)) p.befunde.push("Nach Christandl (von der KI zerlegt, bitte prüfen): " + (folge && z.length < erst.length * 0.7 ? folge : erst));
    p.befunde.push("Existenz nicht geprüft (Literatur).");
    p.quelle = ki;
  } else {
    p.befunde.push("Nur Formregeln geprüft." + (localStorage.getItem("zitierhelfer-claude-schluessel") ? "" : " Für den Abgleich mit Christandl API-Schlüssel eintragen."));
  }
  if (p.stufe === "ok" && p.befunde.some(b => !/^(EuGH: Form|Existenz nicht|Nur Formregeln)/.test(b))) p.stufe = "hinweis";
  if (p.stufe === "fehler" && p.befunde.some(b => /nicht gefunden/.test(b))) p.quelle = null;   // nicht ins Verzeichnis
  return p;
}

// Alle Zitate, die die Regeln nicht selbst lesen, in einer Anfrage zerlegen (günstig: Sonnet, schwierige einzeln mit Opus)
async function kiZerlegen(zitate, schluessel) {
  if (zitate.length === 0 || !schluessel) return [];
  let vorlage = kiAnfrage({ dateiname: "", titel: "", seiten: [] });
  let eins = vorlage.output_config.format.schema;
  let anfrage = modell => ({ ...vorlage, model: modell,
    system: vorlage.system.replace(/welche Quelle ein Dokument ist[^.]*\./, "welche Quelle einzelne Zitate aus Fußnoten bezeichnen, und zerlegst sie in Felder.")
      .replace(/Die zitierte Seite oder Randzahl kennst du nicht[^.]*\./, "Übernimm auch die zitierte Seite, Randzahl oder Stelle.")
      .replace(/Ist das Dokument keine[^.]*\./, "Ist ein Text keine Quellenangabe, wähle „keine“."),
    output_config: { ...vorlage.output_config, format: { type: "json_schema", schema: { type: "object", additionalProperties: false, required: ["zitate"],
      properties: { zitate: { type: "array", items: { ...eins, required: [...eins.required, "nr"], properties: { ...eins.properties, nr: { type: "integer" } } } } } } } } });
  let ergebnisse = [];
  // In Paketen zu 15, damit die Antwort nie abgeschnitten wird; „nr“ ordnet jede Antwort ihrem Zitat zu
  for (let start = 0; start < zitate.length; start += 15) {
    let paket = zitate.slice(start, start + 15);
    let antwort = await kiSenden({ ...anfrage(KI.modell), messages: [{ role: "user", content: "Zerlege jedes Zitat, eines pro Eintrag, mit seiner Nummer in „nr“:\n"
      + paket.map((z, i) => (start + i + 1) + ". " + z).join("\n") }] }, schluessel);
    for (let a of antwort.zitate) if (a.nr > start && a.nr <= start + paket.length) ergebnisse[a.nr - 1] = { ...a, modell: KI.modell };
  }
  // Opus nur für schwierige Fälle; geht das schief, bleibt das Sonnet-Ergebnis
  for (let i = 0; i < zitate.length; i++) {
    if (ergebnisse[i] && ergebnisse[i].art !== "keine" && kiSchwierig(ergebnisse[i])) {
      try {
        let stark = await kiSenden({ ...anfrage(KI.stark), messages: [{ role: "user", content: "Zerlege dieses Zitat, nr = 1:\n1. " + zitate[i] }] }, schluessel);
        if (stark.zitate[0]) ergebnisse[i] = { ...stark.zitate[0], modell: KI.stark };
      } catch (fehler) {
        ergebnisse[i].unsicher = [...ergebnisse[i].unsicher];
      }
    }
  }
  return zitate.map((z, i) => ergebnisse[i] ? kiAntwortDeuten(ergebnisse[i]) : null);
}

// shortcut: wie kiRufen in 8b, nur mit fertiger Anfrage; bei Gelegenheit dort zusammenführen
async function kiSenden(anfrage, schluessel) {
  let antwort = await fetch(KI.adresse, { method: "POST", headers: { "content-type": "application/json", "x-api-key": schluessel,
    "anthropic-version": "2026-10-21", "anthropic-beta": "server-side-fallback-2026-07-01", "anthropic-dangerous-direct-browser-access": "true" },
    body: JSON.stringify(anfrage) });
  let j = await antwort.json().catch(() => ({}));
  if (!antwort.ok) throw new Error(antwort.status === 401 ? "Der API-Schlüssel stimmt nicht." : (j.error && j.error.message) || "Fehler " + antwort.status);
  if (j.stop_reason !== "end_turn") throw new Error("Die KI hat nicht fertig geantwortet (" + j.stop_reason + ").");
  let text = (j.content || []).find(block => block.type === "text");
  if (!text) throw new Error("Die KI hat keine Angaben geliefert.");
  return JSON.parse(text.text);
}

let pruefErgebnis = [];

async function dokumentPruefen(fussnoten) {
  let liste = fussnoten.flatMap((text, i) => zitateTeilen(text).map(z => ({ fn: i + 1, z })));
  let selbst = z => /^(RIS-Justiz|EuG|EuGH|EuGöD) /.test(z) || zitatEntscheidungLesen(z);
  let fuerKi = liste.filter(x => !selbst(x.z));
  let ki = [], kiFehler = "";
  try {
    ki = await kiZerlegen(fuerKi.map(x => x.z), localStorage.getItem("zitierhelfer-claude-schluessel"));
  } catch (fehler) {
    kiFehler = "KI nicht erreichbar: " + fehler.message;
  }
  let protokoll = [];
  for (let x of liste) {
    let k = ki[fuerKi.indexOf(x)] || null;
    let p = await zitatPruefen(x.z, k);
    if (kiFehler && !k && !selbst(x.z)) p.befunde.push(kiFehler);
    protokoll.push({ fn: x.fn, ...p });
  }
  return protokoll;
}

function protokollZeigen(protokoll) {
  let ziel = element("prueferListe");
  ziel.replaceChildren();
  let zeichen = { ok: "✓", hinweis: "⚠", fehler: "✗" };
  for (let p of protokoll) {
    let zeile = document.createElement("div");
    zeile.className = "pruefung " + p.stufe;
    let kopf = document.createElement("p");
    kopf.textContent = zeichen[p.stufe] + " Fn " + p.fn + ": " + p.zitat;
    zeile.append(kopf);
    for (let b of p.befunde) {
      let li = document.createElement("p");
      li.className = "befund";
      li.textContent = b;
      zeile.append(li);
    }
    if (p.ris) {
      let a = document.createElement("a");
      a.href = p.ris.url;
      a.target = "_blank";
      a.textContent = "In RIS gefunden: " + p.ris.text;
      zeile.append(a);
    }
    if (p.quelle && p.quelle.modell) {
      let m = document.createElement("p");
      m.className = "befund";
      m.textContent = "Zerlegt von " + p.quelle.modell + ".";
      zeile.append(m);
    }
    ziel.append(zeile);
  }
  let n = s => protokoll.filter(p => p.stufe === s).length;
  element("prueferMeldung").textContent = protokoll.length === 0 ? "Keine Fußnoten gefunden."
    : protokoll.length + " Zitate geprüft: " + n("ok") + " in Ordnung, " + n("hinweis") + " mit Hinweis, " + n("fehler") + " mit Fehler.";
  element("prueferVerzeichnis").hidden = !protokoll.some(p => p.quelle);
  element("prueferKopieren").hidden = protokoll.length === 0;
}

async function prueferStarten(knopf) {
  knopf.disabled = true;
  element("prueferMeldung").textContent = "Lese Fußnoten und frage RIS ab …";
  try {
    let texte = [];
    await Word.run(async function (kontext) {
      let fussnoten = kontext.document.body.footnotes;
      fussnoten.load("items/body/text");
      await kontext.sync();
      texte = fussnoten.items.map(f => f.body.text);
    });
    pruefErgebnis = await dokumentPruefen(texte);
    protokollZeigen(pruefErgebnis);
  } catch (fehler) {
    element("prueferMeldung").textContent = "Prüfung ging nicht: " + fehler.message;
  }
  knopf.disabled = false;
}

// Gefundene Quellen in die Sammlung übernehmen; daraus entstehen die Verzeichnisse
function prueferSammeln() {
  let vorher = new Set(sammlung.map(e => JSON.stringify(e)));
  let neu = pruefErgebnis.filter(p => p.quelle && ARTEN[p.quelle.art] && (ARTEN[p.quelle.art].gruppe === "Literatur" || ARTEN[p.quelle.art].gruppe === "Judikatur" || p.quelle.art === "anmerkung"))
    .flatMap(p => eintraegeAus(p.quelle)).map(e => JSON.parse(JSON.stringify(e))).filter(e => !vorher.has(JSON.stringify(e)) && vorher.add(JSON.stringify(e)));
  sammlung.push(...neu);
  sammlungSpeichern();
  verzeichnisseZeigen();
  element("prueferMeldung").textContent = neu.length + " Quellen in die Verzeichnisse übernommen. Bitte dort prüfen.";
}

function protokollKopieren(knopf) {
  let text = pruefErgebnis.map(p => "Fn " + p.fn + " [" + p.stufe + "] " + p.zitat + (p.befunde.length ? "\n  " + p.befunde.join("\n  ") : "")
    + (p.ris ? "\n  RIS: " + p.ris.text + " " + p.ris.url : "")).join("\n");
  let html = "<pre>" + sicher(text) + "</pre>";
  inZwischenablage(knopf, html, text);
}

if (typeof Office !== "undefined") {
  Office.onReady(function (info) {
    if (info.host !== Office.HostType.Word) return;
    element("pruefer").hidden = false;
    let geht = Office.context.requirements.isSetSupported("WordApi", "1.5");
    element("prueferStart").disabled = !geht;
    if (!geht) element("prueferMeldung").textContent = "Diese Word-Version kann Fußnoten nicht für Add-ins lesen. Bitte Word aktualisieren.";
    element("prueferStart").addEventListener("click", e => prueferStarten(e.target));
    element("prueferVerzeichnis").addEventListener("click", prueferSammeln);
    element("prueferKopieren").addEventListener("click", e => protokollKopieren(e.target));
  });
}
