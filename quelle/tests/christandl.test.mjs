// Prüft jedes Beispiel aus „Zitierweise Stand 2026“ (Christandl) wörtlich.
// Aufruf:  node christandl.test.mjs ../zitierhelfer11.html
import fs from "node:fs";
import vm from "node:vm";

let html = fs.readFileSync(process.argv[2], "utf8");
let code = html.slice(html.indexOf("// ---------- 1. KLEINE HELFER"), html.indexOf("// ---------- 9. DIE SEITE BEDIENEN")) + `
globalThis.Z = { ARTEN, literaturverzeichnis, judikaturverzeichnis, eintraegeAus, setzeSammlung: s => { sammlung = s; } };`;
let kontext = vm.createContext({ console });
vm.runInContext(code, kontext);
let Z = kontext.Z;
let text = t => t.replace(/<[^>]+>/g, "");
let leer = art => Object.fromEntries(Z.ARTEN[art].felder.map(([n]) => [n, ""]));

// [Art, Felder, Erstzitat, Folgezitat oder null]
const FAELLE = [
  ["kommentar", { autor: "Nemeth/Niedermayr", hrsg: "Schwimann/Kodek", titel: "ABGB Praxiskommentar IV", kurztitel: "ABGB IV", auflage: "5", jahr: "2018", stelle: "§ 781 ABGB Rz 4" },
    "Nemeth/Niedermayr in Schwimann/Kodek (Hrsg), ABGB Praxiskommentar IV5 (2018) § 781 ABGB Rz 4", "Nemeth/Niedermayr in Schwimann/Kodek, ABGB IV5 § 781 ABGB Rz 4"],
  ["kommentar", { autor: "Pfurtscheller", hrsg: "Schwimann/Neumayr", titel: "ABGB Taschenkommentar", kurztitel: "ABGB TaKom", auflage: "5", jahr: "2020", stelle: "§ 260 ABGB Rz 2" },
    "Pfurtscheller in Schwimann/Neumayr (Hrsg), ABGB Taschenkommentar5 (2020) § 260 ABGB Rz 2", "Pfurtscheller in Schwimann/Neumayr, ABGB TaKom5 § 260 ABGB Rz 2"],
  ["kbb", { autor: "Musger", hrsg: "P. Bydlinski/Perner/Spitzer", auflage: "7", jahr: "2023", stelle: "§ 725 ABGB Rz 1" },
    "Musger in P. Bydlinski/Perner/Spitzer (Hrsg), Kommentar zum ABGB7 (2023) § 725 ABGB Rz 1", "Musger in KBB7 § 725 ABGB Rz 1"],
  ["klang", { autor: "Christandl", hrsg: "Fenyves/Kerschner/Vonkilch", auflage: "3", band: "§§ 647-755", jahr: "2021", stelle: "§ 745 ABGB Rz 40" },
    "Christandl in Fenyves/Kerschner/Vonkilch (Hrsg), Großkommentar zum ABGB – Klang-Kommentar3 – §§ 647-755 (2021) § 745 ABGB Rz 40", "Christandl in Fenyves/Kerschner/Vonkilch, ABGB3 (Klang) § 745 ABGB Rz 40"],
  ["onlinekommentar", { autor: "Mondel/Knechtel", hrsg: "Kletečka/Schauer", titel: "ABGB-ON", auflage: "1.04", stelle: "§ 552 ABGB Rz 3", stand: "1.2.2020", datenbank: "rdb.at" },
    "Mondel/Knechtel in Kletečka/Schauer (Hrsg), ABGB-ON1.04 § 552 ABGB Rz 3 (Stand 1.2.2020, rdb.at)", "Mondel/Knechtel in Kletečka/Schauer, ABGB-ON1.04 § 552 ABGB Rz 3"],
  ["onlinekommentar", { autor: "Mondel/Knechtel", hrsg: "Kletečka/Schauer", titel: "ABGB-ON", auflage: "1.04", stelle: "§ 552 Rz 3", stand: "1.2.2020", datenbank: "rdb.at" },
    "Mondel/Knechtel in Kletečka/Schauer (Hrsg), ABGB-ON1.04 § 552 Rz 3 (Stand 1.2.2020, rdb.at)", "Mondel/Knechtel in Kletečka/Schauer, ABGB-ON1.04 § 552 Rz 3"],
  ["buch", { autor: "Welser/Kletečka", titel: "Grundriss des bürgerlichen Rechts I – Allgemeiner Teil, Sachenrecht, Familienrecht", kurztitel: "Grundriss I", auflage: "15", jahr: "2018", stelle: "Rz 33" },
    "Welser/Kletečka, Grundriss des bürgerlichen Rechts I – Allgemeiner Teil, Sachenrecht, Familienrecht15 (2018) Rz 33", "Welser/Kletečka, Grundriss I15 Rz 33"],
  ["buch", { autor: "Apathy/Aigner/Wolkerstorfer", titel: "Zivilrecht VII – Erbrecht", kurztitel: "ZR VII ErbR", auflage: "7", jahr: "2018", stelle: "Rz 7/1" },
    "Apathy/Aigner/Wolkerstorfer, Zivilrecht VII – Erbrecht7 (2018) Rz 7/1", "Apathy/Aigner/Wolkerstorfer, ZR VII ErbR7 Rz 7/1"],
  ["buch", { autor: "Deixler-Hübner", titel: "Scheidung, Ehe und Lebensgemeinschaft", kurztitel: "Scheidung", auflage: "13", jahr: "2019", stelle: "Rz 24" },
    "Deixler-Hübner, Scheidung, Ehe und Lebensgemeinschaft13 (2019) Rz 24", "Deixler-Hübner, Scheidung13 Rz 24"],
  ["buch", { autor: "Tomandl", titel: "Arbeitskräfteüberlassung", kurztitel: "", auflage: "4", jahr: "2021", stelle: "2" },
    "Tomandl, Arbeitskräfteüberlassung4 (2021) 2", "Tomandl, Arbeitskräfteüberlassung4 2"],
  ["buch", { autor: "Koziol", titel: "Österreichisches Haftpflichtrecht I", kurztitel: "Haftpflichtrecht I", auflage: "4", jahr: "2020", stelle: "C/10/Rz 29" },
    "Koziol, Österreichisches Haftpflichtrecht I4 (2020) C/10/Rz 29", "Koziol, Haftpflichtrecht I4 C/10/Rz 29"],
  ["buch", { autor: "Koziol/Apathy/Koch", titel: "Österreichisches Haftpflichtrecht III", kurztitel: "Haftpflichtrecht III", auflage: "3", jahr: "2014", stelle: "A/2/Rz 39" },
    "Koziol/Apathy/Koch, Österreichisches Haftpflichtrecht III3 (2014) A/2/Rz 39", "Koziol/Apathy/Koch, Haftpflichtrecht III3 A/2/Rz 39"],
  ["aufsatz", { autor: "Rabl", titel: "Neue Rechtsprechung zur Form einer fremdhändigen letztwilligen Verfügung, die aus mehreren Blättern (Bögen) besteht", zeitschrift: "NZ", jahr: "2020", anfang: "1", seite: "5" },
    "Rabl, Neue Rechtsprechung zur Form einer fremdhändigen letztwilligen Verfügung, die aus mehreren Blättern (Bögen) besteht, NZ 2020, 1 (5)", "Rabl, NZ 2020, 1 (5)"],
  ["besprechung", { autor: "Schwarzenegger", titel: "Neues zur Rechtsnatur der reinen Stundung in § 765 Abs 2 ABGB – Zugleich eine Besprechung der E 2 Ob 49/19y", zeitschrift: "EF-Z", jahr: "2020", anfang: "70", seite: "71" },
    "Schwarzenegger, Neues zur Rechtsnatur der reinen Stundung in § 765 Abs 2 ABGB – Zugleich eine Besprechung der E 2 Ob 49/19y, EF-Z 2020, 70 (71)", "Schwarzenegger, EF-Z 2020, 70 (71)"],
  ["sammelband", { autor: "Mondel", titel: "Letztwillige Verfügungen einschließlich Erbunwürdigkeits- und Enterbungsgründe", hrsg: "Deixler-Hübner/Schauer", band: "Erbrecht NEU", auflage: "", jahr: "2015", anfang: "47", seite: "49" },
    "Mondel, Letztwillige Verfügungen einschließlich Erbunwürdigkeits- und Enterbungsgründe, in Deixler-Hübner/Schauer (Hrsg), Erbrecht NEU (2015) 47 (49)", "Mondel in Deixler-Hübner/Schauer 47 (49)"],
  ["sammelband", { autor: "Beclin", titel: "Begriff der nichtehelichen Lebensgemeinschaft", hrsg: "Deixler-Hübner", band: "Handbuch Familienrecht", auflage: "2", jahr: "2020", anfang: "123", seite: "125" },
    "Beclin, Begriff der nichtehelichen Lebensgemeinschaft, in Deixler-Hübner (Hrsg), Handbuch Familienrecht2 (2020) 123 (125)", "Beclin in Deixler-Hübner2 123 (125)"],
  ["handbuch", { autor: "Oberhumer", titel: "Besondere Vermächtnisnehmer", hrsg: "Ferrari/Likar-Peer", band: "Handbuch Erbrecht", kurzband: "HB Erbrecht", auflage: "2", jahr: "2020", stelle: "Rz 6.11" },
    "Oberhumer, Besondere Vermächtnisnehmer, in Ferrari/Likar-Peer (Hrsg), Handbuch Erbrecht2 (2020) Rz 6.11", "Oberhumer in Ferrari/Likar-Peer, HB Erbrecht2 Rz 6.11"],
  ["festschrift", { autor: "Umlauft", titel: "Fragen im Zusammenhang mit der Pflichtteilsberechtigung gem § 783 Abs 1 ABGB idF ErbRÄG 2015 als Voraussetzung für die unbefristete Schenkungshinzurechnung", fs: "Bittner", jahr: "2018", anfang: "719", seite: "721" },
    "Umlauft, Fragen im Zusammenhang mit der Pflichtteilsberechtigung gem § 783 Abs 1 ABGB idF ErbRÄG 2015 als Voraussetzung für die unbefristete Schenkungshinzurechnung, in FS Bittner (2018) 719 (721)", "Umlauft in FS Bittner 719 (721)"],
  ["loseblatt", { autor: "Vrba", kapitel: "A.I.", titel: "Begriff und Voraussetzungen des ersatzfähigen Schadens", hrsg: "Vrba", band: "Schadenersatz in der Praxis", lieferung: "48. Lfg Juni 2023", stelle: "Rz 15" },
    "Vrba, A.I. Begriff und Voraussetzungen des ersatzfähigen Schadens, in Vrba (Hrsg), Schadenersatz in der Praxis (48. Lfg Juni 2023) Rz 15", "Vrba, A.I., in Vrba Rz 15"],
  ["online", { autor: "Statistik Austria", titel: "Armut und soziale Eingliederung", kurztitel: "Armut", url: "http://www.statistik.at/web_de/statistiken/menschen_und_gesellschaft/soziales/armut_und_soziale_eingliederung/index.html", stand: "24.7.2017", abruf: "" },
    "Statistik Austria, Armut und soziale Eingliederung, http://www.statistik.at/web_de/statistiken/menschen_und_gesellschaft/soziales/armut_und_soziale_eingliederung/index.html (Stand 24.7.2017)",
    "Statistik Austria, Armut, http://www.statistik.at/web_de/statistiken/menschen_und_gesellschaft/soziales/armut_und_soziale_eingliederung/index.html"],
  ["online", { autor: "Statistik Austria", titel: "Armut und soziale Eingliederung", kurztitel: "Armut", url: "http://www.statistik.at/x", stand: "", abruf: "1.1.2026" },
    "Statistik Austria, Armut und soziale Eingliederung, http://www.statistik.at/x (zuletzt abgerufen am 1.1.2026)", null],
  ["entscheidung", { gericht: "OGH", zahl: "1 Ob 638/83", fundstellen: "", datum: "1.6.1983" }, "OGH 1.6.1983, 1 Ob 638/83", null],
  ["entscheidung", { gericht: "OGH", zahl: "2 Ob 220/17t", fundstellen: "Zak 2019/93", datum: "" }, "OGH 2 Ob 220/17t Zak 2019/93", null],
  ["mehrere", { gericht: "OGH", liste: "2 Ob 145/18i NZ 2019/70\n2 Ob 55/15z iFamZ 2016/166 (Hofmann)" }, "OGH 2 Ob 145/18i NZ 2019/70; 2 Ob 55/15z iFamZ 2016/166 (Hofmann)", null],
  ["ris", { rs: "RS0010271", ursprung: "", gericht: "", zahl: "", fundstellen: "", datum: "" }, "RIS-Justiz RS0010271", null],
  ["ris", { rs: "RS0061119", ursprung: "", gericht: "OGH", zahl: "14 Os 108/08a", fundstellen: "EvBl 2008/174\nSSt 2008/48", datum: "" },
    // Abweichung gewollt: SSt ist amtliche Sammlung und steht vorne (Vorgabe Reza, Christandl Regel 2 d)
    "RIS-Justiz RS0061119, zuletzt OGH 14 Os 108/08a SSt 2008/48 = EvBl 2008/174", null],
  ["ris", { rs: "RS0006682\nRS0008000", ursprung: "", gericht: "", zahl: "", fundstellen: "", datum: "" }, "RIS-Justiz RS0006682; RS0008000", null],
  ["entscheidung", { gericht: "OGH", zahl: "2 Ob 143/19x", fundstellen: "Zak 2020/40\nNZ 2020/4 (Welser)\nSZ 2019/115\nEvBl 2020/93 (Kietaibl)", datum: "" },
    "OGH 2 Ob 143/19x SZ 2019/115 = EvBl 2020/93 (Kietaibl) = NZ 2020/4 (Welser) = Zak 2020/40", null],
  ["entscheidung", { gericht: "OGH", zahl: "2 Ob 55/15z", fundstellen: "iFamZ 2016/166 (Hofmann)", datum: "" }, "OGH 2 Ob 55/15z iFamZ 2016/166 (Hofmann)", null],
  ["anmerkung", { autor: "Tschugguel", titel: "Testamentsbindung im unmittelbaren Anschluss – Anmerkung zu OGH 2 Ob 4/21h", zeitschrift: "EF-Z", jahr: "2021", anfang: "181", seite: "182" },
    "Tschugguel, Testamentsbindung im unmittelbaren Anschluss – Anmerkung zu OGH 2 Ob 4/21h, EF-Z 2021, 181 (182)", "Tschugguel, EF-Z 2021, 181 (182)"],
  ["egmr", { datum: "3.2.2011", gk: "", zahl: "35637/03", parteien: "Sporer/Österreich", fundstellen: "EF-Z 2011/33 (Nademleinsky)\niFamZ 2011/5 (Klaar)" },
    "EGMR 3.2.2011, 35637/03, Sporer/Österreich, EF-Z 2011/33 (Nademleinsky) = iFamZ 2011/5 (Klaar)", null],
  ["egmr", { datum: "3.11.2011", gk: "ja", zahl: "57813/00", parteien: "S.H. ua/Österreich", fundstellen: "EF-Z 2012/7 (Bernat)\nZak 2011/726" },
    "EGMR 3.11.2011 (GK), 57813/00, S.H. ua/Österreich, EF-Z 2012/7 (Bernat) = Zak 2011/726", null],
  ["eugh", { zahl: "C-558/16", name: "Mahnkopf", ecli: "ECLI:EU:C:2018:138", fundstellen: "JEV 2018/8 (Rudolf)" }, "EuGH C-558/16, Mahnkopf, ECLI:EU:C:2018:138, JEV 2018/8 (Rudolf)", null],
  // Leitfaden Auer-Mayer/Marhold/Kovacs: Beispiele, die mit Christandl übereinstimmen
  ["entscheidung", { gericht: "OGH", zahl: "9 ObA 87/18m", fundstellen: "Arb 13.540", datum: "" }, "OGH 9 ObA 87/18m Arb 13.540", null],
  ["entscheidung", { gericht: "OGH", zahl: "9 ObA 87/18m", fundstellen: "", datum: "27.9.2018" }, "OGH 27.9.2018, 9 ObA 87/18m", null],
  ["entscheidung", { gericht: "OGH", zahl: "9 ObA 19/18m", fundstellen: "ZAS 2019, 323 (Pfalz)", datum: "" }, "OGH 9 ObA 19/18m ZAS 2019, 323 (Pfalz)", null],
  ["aufsatz", { autor: "Schrammel", titel: "LSD-BG – Rechtsprobleme und Sanktionen bei Entsendungen", zeitschrift: "ZAS", jahr: "2020", anfang: "12", seite: "15" },
    "Schrammel, LSD-BG – Rechtsprobleme und Sanktionen bei Entsendungen, ZAS 2020, 12 (15)", "Schrammel, ZAS 2020, 12 (15)"],
  ["gesetz", { titel: "Universitätsgesetz 2002", stamm: "BGBl. I Nr. 120/2002", idf: "BGBl. I Nr. 62/2026", abk: "UG" }, "Universitätsgesetz 2002 BGBl I 2002/120 idF BGBl I 2026/62", "UG"],
  // Randnummer nach AZR Regel 42 (optional)
  ["eugh", { zahl: "C-472/10", name: "Invitel", ecli: "ECLI:EU:C:2012:242", rn: "43", fundstellen: "" }, "EuGH C-472/10, Invitel, ECLI:EU:C:2012:242, Rn 43", null],
  ["eugh", { zahl: "C-558/16", name: "Mahnkopf", ecli: "ECLI:EU:C:2018:138", rn: "12", fundstellen: "JEV 2018/8 (Rudolf)" }, "EuGH C-558/16, Mahnkopf, ECLI:EU:C:2018:138, Rn 12, JEV 2018/8 (Rudolf)", null],
  // SSt als amtliche Sammlung (Vorgabe Reza, AZR Regel 54): ab 2002 Jahr/Nummer, bis 2001 Band/Nummer
  ["entscheidung", { gericht: "OGH", zahl: "14 Os 108/08a", fundstellen: "SSt 2008/48", datum: "" }, "OGH 14 Os 108/08a SSt 2008/48", null],
  ["entscheidung", { gericht: "OGH", zahl: "14 Os 108/08a", fundstellen: "EvBl 2008/174\nSSt 2008/48", datum: "" }, "OGH 14 Os 108/08a SSt 2008/48 = EvBl 2008/174", null],
  ["entscheidung", { gericht: "OGH", zahl: "1 Ob 1/76", fundstellen: "EvBl 1976/100\nSSt 47/19", datum: "" }, "OGH 1 Ob 1/76 SSt 47/19 = EvBl 1976/100", null],
  ["regierungsvorlage", { nummer: "688", gp: "25", seite: "20" }, "ErläutRV 688 BlgNR 25. GP 20", null],
  ["ministerialentwurf", { titel: "FamRÄG 2008", nummer: "198", gp: "23", seite: "" }, "ME FamRÄG 2008, 198/ME 23. GP", null],
  ["ministerialentwurf", { titel: "FamRÄG 2008", nummer: "198", gp: "23", seite: "3" }, "ME FamRÄG 2008, 198/ME 23. GP Erläut 3", null],
  ["ausschussbericht", { ausschuss: "JAB", nummer: "1158", gp: "17", seite: "4" }, "JAB 1158 BlgNR 17. GP 4", null],
  ["gesetz", { titel: "Allgemeines bürgerliches Gesetzbuch", stamm: "JGS 1811/946", idf: "BGBl I 2025/111", abk: "ABGB" }, "Allgemeines bürgerliches Gesetzbuch JGS 1811/946 idF BGBl I 2025/111", "ABGB"],
  ["gesetz", { titel: "Erbrechts-Änderungsgesetz 2015", stamm: "BGBl I 2015/87", idf: "", abk: "ErbRÄG 2015" }, "Erbrechts-Änderungsgesetz 2015 BGBl I 2015/87", "ErbRÄG 2015"]
];

let fehler = [];
if (Z.ARTEN.entscheidung.warne({ fundstellen: "SSt 1976/19" }) === "") fehler.push("Kein Hinweis bei SSt mit Jahr vor 2002");
if (Z.ARTEN.entscheidung.warne({ fundstellen: "SSt 2008/48\nSSt 47/19\nSZ 52/198" }) !== "") fehler.push("Falscher Hinweis bei richtigen Fundstellen");

// Verzeichnisse (Abschnitte 5 und 6)
let eintrag = (art, w) => JSON.parse(JSON.stringify(Z.eintraegeAus({ art, w: { ...leer(art), ...w } })));
Z.setzeSammlung([
  ...eintrag("entscheidung", { gericht: "LGZ Wien", zahl: "45 R 299/11w", fundstellen: "EFSlg 131.165", datum: "18.8.2011" }),
  ...eintrag("entscheidung", { gericht: "VwGH", zahl: "2005/05/0049", fundstellen: "VwSlg 16827 A\nZVR 2006/184\nZfVB 2007/458\nZfVB 2007/466", datum: "31.1.2006" }),
  ...eintrag("entscheidung", { gericht: "OGH", zahl: "2 Ob 55/15z", fundstellen: "SZ 2016/44\niFamZ 2016/166 (Hofmann)\nJBl 2016, 469\nNZ 2017/7", datum: "12.4.2016" }),
  ...eintrag("entscheidung", { gericht: "OGH", zahl: "4 Ob 527/91", fundstellen: "", datum: "18.6.1991" }),
  ...eintrag("entscheidung", { gericht: "VfGH", zahl: "G 405/2015", fundstellen: "VfSlg 20150\nDRdA 2018/10\nÖJZ 2017/131", datum: "14.3.2017" }),
  ...eintrag("entscheidung", { gericht: "OGH", zahl: "1 Ob 509/89", fundstellen: "JBl 1989, 650 (Dullinger)", datum: "18.1.1989" }),
  ...eintrag("eugh", { zahl: "C-558/16", name: "Mahnkopf", ecli: "ECLI:EU:C:2018:138", fundstellen: "JEV 2018/8 (Rudolf)\nÖJZ 2018/84\nZak 2018/149" }),
  ...eintrag("entscheidung", { gericht: "OGH", zahl: "1 Ob 779/79", fundstellen: "SZ 52/198\nEvBl 1980/118\nJBl 1980, 652", datum: "14.12.1979" }),
  ...eintrag("ris", { rs: "RS0031143", ursprung: "17.3.1976" }),
  ...eintrag("ris", { rs: "RS0050038", ursprung: "11.5.1955" }),
  ...eintrag("ris", { rs: "RS0002751", ursprung: "10.7.1974" })
]);
let judSoll = [
  "EuGH C-558/16, Mahnkopf, ECLI:EU:C:2018:138, JEV 2018/8 (Rudolf) = ÖJZ 2018/84 = Zak 2018/149",
  "OGH 14.12.1979, 1 Ob 779/79 SZ 52/198 = EvBl 1980/118 = JBl 1980, 652",
  "OGH 18.1.1989, 1 Ob 509/89 JBl 1989, 650 (Dullinger)",
  "OGH 18.6.1991, 4 Ob 527/91",
  "OGH 12.4.2016, 2 Ob 55/15z SZ 2016/44 = iFamZ 2016/166 (Hofmann) = JBl 2016, 469 = NZ 2017/7",
  "VfGH 14.3.2017, G 405/2015 VfSlg 20150 = DRdA 2018/10 = ÖJZ 2017/131",
  "VwGH 31.1.2006, 2005/05/0049 VwSlg 16827 A = ZVR 2006/184 = ZfVB 2007/458 = ZfVB 2007/466",
  "LGZ Wien 18.8.2011, 45 R 299/11w EFSlg 131.165",
  "RIS-Justiz RS0050038, 11.5.1955",
  "RIS-Justiz RS0002751, 10.7.1974",
  "RIS-Justiz RS0031143, 17.3.1976"
];
let judIst = Z.judikaturverzeichnis().map(e => text(e.html));
if (JSON.stringify(judIst) !== JSON.stringify(judSoll)) {
  fehler.push("Judikaturverzeichnis\n  soll: " + judSoll.join("\n        ") + "\n  ist:  " + judIst.join("\n        "));
}

Z.setzeSammlung([
  ...eintrag("kommentar", { autor: "X", hrsg: "Schwimann/Neumayr", titel: "ABGB Taschenkommentar", auflage: "5", jahr: "2020", stelle: "§ 1" }),
  ...eintrag("aufsatz", { autor: "Rabl", titel: "Neue Rechtsprechung zur Form einer fremdhändigen letztwilligen Verfügung, die aus mehreren Blättern (Bögen) besteht", zeitschrift: "NZ", jahr: "2020", anfang: "1" }),
  ...eintrag("kommentar", { autor: "Y", hrsg: "Schwimann/Kodek", titel: "ABGB Praxiskommentar V", auflage: "5", jahr: "2021", stelle: "§ 1" }),
  ...eintrag("sammelband", { autor: "Rabl", titel: "Das Erbrechts-Änderungsgesetz 2015", hrsg: "Rabl/Zöchling-Jud", band: "Das neue Erbrecht – Erbrechts-Änderungsgesetz 2015", jahr: "2015", anfang: "1" }),
  ...eintrag("onlinekommentar", { autor: "Z", hrsg: "Kletečka/Schauer", titel: "ABGB-ON", auflage: "1.04", stelle: "§ 1", stand: "1.2.2020", datenbank: "rdb.at" }),
  ...eintrag("kommentar", { autor: "Z", hrsg: "Schwimann/Kodek", titel: "ABGB Praxiskommentar IV", auflage: "5", jahr: "2018", stelle: "§ 1" }),
  ...eintrag("buch", { autor: "Deixler-Hübner", titel: "Scheidung, Ehe und Lebensgemeinschaft", auflage: "13", jahr: "2019", stelle: "Rz 1" })
]);
let litSoll = [
  "Deixler-Hübner, Scheidung, Ehe und Lebensgemeinschaft13 (2019)",
  "Kletečka/Schauer (Hrsg), ABGB-ON1.04 (rdb.at)",
  "Rabl, Das Erbrechts-Änderungsgesetz 2015, in Rabl/Zöchling-Jud (Hrsg), Das neue Erbrecht – Erbrechts-Änderungsgesetz 2015 (2015) 1",
  "Rabl, Neue Rechtsprechung zur Form einer fremdhändigen letztwilligen Verfügung, die aus mehreren Blättern (Bögen) besteht, NZ 2020, 1",
  "Schwimann/Kodek (Hrsg), ABGB Praxiskommentar IV5 (2018), V5 (2021)",
  "Schwimann/Neumayr (Hrsg), ABGB Taschenkommentar5 (2020)"
];
let litIst = Z.literaturverzeichnis().map(e => text(e.html));
if (JSON.stringify(litIst) !== JSON.stringify(litSoll)) {
  fehler.push("Literaturverzeichnis\n  soll: " + litSoll.join("\n        ") + "\n  ist:  " + litIst.join("\n        "));
}
for (let [art, w, erst, folge] of FAELLE) {
  let a = Z.ARTEN[art];
  let werte = { ...leer(art), ...w };
  let istErst = text(a.erst(werte));
  if (istErst !== erst) fehler.push(art + " Erstzitat\n  soll: " + erst + "\n  ist:  " + istErst);
  if (folge !== null) {
    let istFolge = a.folge ? text(a.folge(werte)) : "(kein Folgezitat)";
    if (istFolge !== folge) fehler.push(art + " Folgezitat\n  soll: " + folge + "\n  ist:  " + istFolge);
  }
}
console.log(fehler.length === 0 ? "Christandl: alle " + FAELLE.length + " Beispiele wörtlich gleich." : fehler.join("\n"));
process.exit(fehler.length ? 1 : 0);
