> Aktueller Einstieg für 1.8 siehe [README](README.md) und [Recherche](handbuch/RECHERCHE.md). Die älteren Hinweise zu KI und Freigabe sind historisch.

# Zitierhelfer: Übergabe für die Weiterarbeit

Zitate für österreichische juristische Arbeiten nach **AZR („Zitierweise Stand 2026“, Uni Graz)**, als Webseite und als Word-Add-in. Sprache im Code, in Kommentaren und in der Oberfläche: Deutsch.

## Regeln für jede Änderung

- **Kleinste vollständige Lösung**, kein Over-Engineering. Was es im Code schon gibt, wiederverwenden.
- **Vor der Übergabe unabhängig prüfen lassen**: Code-Review plus alle Tests unten. Die 49 AZR-Beispiele müssen wörtlich stimmen.
- **Nie ins Repo** (es ist öffentlich): `quelle/tests/lesedaten/` (Volltexte aus RDB, Urteile, private Dateien), `erkennung-soll.json`, API-Schlüssel, Schriftsätze.

## Zitierstandard

Es gilt AZR. Der Standard heißt in Code, Oberfläche, Tests und Texten immer „AZR“, nie nach einer Person. Andere Leitfäden (JKU) dienen nur zum Abgleich, bei Abweichungen gilt AZR. Dazu kommen diese Vorgaben:
- Das Datum steht ohne führende Null: `26.6.2007`.
- Veröffentlichte Entscheidungen zitiert man ohne Datum, mit Fundstellen: `OGH 2 Ob 143/19x SZ 2019/115 = EvBl 2020/93 (Kietaibl)`.
- Unveröffentlichte Entscheidungen zitiert man mit Datum und Aktenzeichen: `OGH 26.6.2007, 1 Ob 60/07s`.
- Amtliche Sammlungen (SZ, SSt, VfSlg, VwSlg) stehen zuerst (AZR Regel 2 d). Bis 2001 mit Band/Nummer (`SZ 72/7`), ab 2002 mit Jahr/Nummer (`SZ 2019/115`).
- Nach dem ECLI darf beim EuGH die Randnummer als optionales Feld stehen.

## Aufbau

```
quelle/zitierhelfer12.html   Der Zitierhelfer: eine Datei, läuft offline im Browser
  Abschnitte 1–8   Zitierregeln (ARTEN), Verzeichnisse, RDB/RIS/PDF-Erkennung
  Abschnitt 8b     Alte Claude-Helfer für Regressionstests. Aktive KI über anfordern, pruefeKI und vorschlagKI.
  Abschnitt 9      Seite bedienen
  Eingebettet      pdf.js und tesseract.js (gepackt, Apache 2.0). Nicht anfassen.
quelle/word/addin.js       Abschnitt 10: Word-Knöpfe (Fußnote einfügen, Verzeichnis ins Dokument)
quelle/word/pruefer.js     Abschnitt 11: Zitat-Prüfer (Fußnoten lesen, Regeln, RIS-Abgleich, Protokoll)
bauen.mjs      baut docs/taskpane.html = Zitierhelfer + 10 + 11, und manifest.xml
docs/          wird über GitHub Pages ausgeliefert: https://shayan2401.github.io/zitierhelfer-word/
manifest.vorlage.xml   Office-Manifest (XML, Mac/Windows/Web), Adresse wird eingesetzt
tests/         Tests der Word-Teile (Playwright, Word und KI nachgebaut)
quelle/tests/  Tests der Zitierregeln (Node, ohne Browser)
```

Die Zitierregeln werden nur im Zitierhelfer gepflegt. Das Add-in übernimmt sie beim Bauen unverändert. Eine neue Version baust du mit `node bauen.mjs quelle/zitierhelfer12.html <adresse>`. `bauen.mjs` bricht ab, wenn eine Ankerstelle fehlt oder ein Name aus 10/11 eine Funktion des Zitierhelfers überdecken würde.

## Produktvorgaben (Reza)

1. **Die Prüfung entscheiden Regeln, nicht die KI.** Treffer werden über RIS oder EUR-Lex bestätigt. KI-Angaben können falsch sein. Im Protokoll steht bei Literatur „Existenz nicht geprüft“.
2. **Sonnet 5.5** (`claude-sonnet-5-5`) erkennt und zerlegt die Zitate, in Paketen zu 15 Zitaten.
3. **Opus 5.5** (`claude-opus-5-5`) kommt nur bei schwierigen Fällen zum Einsatz (`kiSchwierig`: Kommentar, Sammelwerk, mehrere EuGH-Rechtssachen, alte SZ/SSt, unsichere Felder).
4. **Für Anwälte:** EU-Hosting, keine Speicherung der Schriftsätze, kein Training mit Kundendaten, ein Prüfprotokoll mit den RIS-Treffern.
5. **Vor dem Einfügen bestätigt der Nutzer.** Das Add-in ändert nichts im Dokument, ohne dass jemand klickt.

## Bauen und testen

```
node bauen.mjs quelle/zitierhelfer12.html https://shayan2401.github.io/zitierhelfer-word
node quelle/tests/azr.test.mjs docs/taskpane.html          # 49 AZR-Beispiele wörtlich
node quelle/tests/zitate.test.mjs docs/taskpane.html       # Sollwerte aller Quellenarten
node quelle/tests/erkennung.test.mjs docs/taskpane.html    # nur lokal, braucht lesedaten/
node quelle/tests/ki.test.mjs docs/taskpane.html           # nur lokal, braucht lesedaten/
node tests/import.test.mjs
node tests/oberflaeche.test.mjs
PLAYWRIGHT=<pfad>/playwright/index.mjs node tests/word.test.mjs
PLAYWRIGHT=<pfad>/playwright/index.mjs node tests/pruefer.test.mjs   # fragt RIS live ab
```

Nach einer Änderung `docs/` committen und pushen, dann aktualisiert GitHub Pages die Seitenleiste. In Word ist nichts zu tun, außer `manifest.xml` hat sich geändert. Wie man das Add-in in Word lädt, steht in `handbuch/ANLEITUNG.md`.

## Schnittstellen nach außen

- **RIS:** `https://data.bka.gv.at/ris/api/v2.6/Judikatur?Applikation=Justiz|Vfgh|Vwgh&Geschaeftszahl=…` oder `&Rechtssatznummer=RS…`. Die Schnittstelle erlaubt CORS (`*`). Treffer sind meist Rechtssätze. Datum und „Veröff:“ einer Entscheidung stehen in `Entscheidungstexte.item[]`, VfSlg/VwSlg in `Sammlungsnummer`.
- KI ab 1.4 nur mit Sitzungsschlüssel und Freigabe. Siehe handbuch/ANLEITUNG.md und tests/provider.test.mjs.
- **CSP:** `bauen.mjs` erlaubt nur `appsforoffice.microsoft.com` (Office.js) sowie `data.bka.gv.at` und `eur-lex.europa.eu`. `api.anthropic.com` kommt aus der CSP des Zitierhelfers.

## Stand (13.12.2026)

- Das Add-in läuft in Word im Web. Getestet sind Fußnote einfügen (mit Leerzeichen nach dem Zeichen, kursiv richtig) und Fußnoten prüfen.
- Der Zitat-Prüfer prüft Form, OGH/VfGH/VwGH über RIS (Existenz, Datum, fehlende amtliche Sammlung), EuGH auf Form und soweit zugänglich auf Urteil und ECLI, und Literatur über die KI-Zerlegung mit Neuaufbau nach ARTEN.

## Offene Punkte

- **EU-Betrieb:** Claude über AWS Bedrock in Frankfurt (eu-central-1) mit einem kleinen EU-Backend. Seitenleiste und KI-Aufrufe laufen dann darüber. Wartet auf ein AWS-Konto. Bis dahin nur mit Testdokumenten arbeiten, die direkte Claude-API verarbeitet nicht EU-only.
- **EUR-Lex** prüft einfache C- und T-Urteile über CELEX und ECLI-Metadaten. Bei blockierten oder nicht eindeutigen Antworten manuell nachsehen. Keine automatische Bestätigung von Beschlüssen oder verbundenen Verfahren.
- Kommalisten, mehrere RS-Nummern und „zuletzt“ werden getrennt geprüft. Die Zugehörigkeit zur Entscheidungskette und die zeitliche Reihenfolge sind gesondert zu prüfen.
- Word für Mac, Windows und Web mit echten Dokumenten erneut testen. Die Playwright-Tests simulieren Office.js. Bei Bedarf CHROME und PLAYWRIGHT als Pfade setzen.
- Im Prüfmodus verwendet kiZerlegen bis zu zwölf neue Zitate je Freigabe und Prüflauf.
