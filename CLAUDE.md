# Zitierhelfer: Übergabe für die Weiterarbeit

Zitate für österreichische juristische Arbeiten nach **Christandl, „Zitierweise Stand 2026“ (Uni Graz)**, als Webseite und als Word-Add-in. Sprache im Code, in Kommentaren und in der Oberfläche: Deutsch.

## Regeln für jede Änderung

- **Kleinste vollständige Lösung**, kein Over-Engineering. Was es im Code schon gibt, wiederverwenden.
- **Vor der Übergabe unabhängig prüfen lassen**: Code-Review plus alle Tests unten. Die 49 Christandl-Beispiele müssen wörtlich stimmen.
- **Nie ins Repo** (es ist öffentlich): `quelle/tests/lesedaten/` (Volltexte aus RDB, Urteile, private Dateien), `erkennung-soll.json`, API-Schlüssel, Schriftsätze.

## Zitierstandard

Es gilt Christandl. Andere Leitfäden (AZR, JKU) dienen nur zum Abgleich, bei Abweichungen gilt Christandl. Dazu kommen diese Vorgaben:
- Das Datum steht ohne führende Null: `26.6.2007`.
- Veröffentlichte Entscheidungen zitiert man ohne Datum, mit Fundstellen: `OGH 2 Ob 143/19x SZ 2019/115 = EvBl 2020/93 (Kietaibl)`.
- Unveröffentlichte Entscheidungen zitiert man mit Datum und Aktenzeichen: `OGH 26.6.2007, 1 Ob 60/07s`.
- Amtliche Sammlungen (SZ, SSt, VfSlg, VwSlg) stehen zuerst (Christandl Regel 2 d). Bis 2001 mit Band/Nummer (`SZ 72/7`), ab 2002 mit Jahr/Nummer (`SZ 2019/115`).
- Nach dem ECLI darf beim EuGH die Randnummer als optionales Feld stehen.

## Aufbau

```
quelle/zitierhelfer12.html   Der Zitierhelfer: eine Datei, läuft offline im Browser
  Abschnitte 1–8   Zitierregeln (ARTEN), Verzeichnisse, RDB/RIS/PDF-Erkennung
  Abschnitt 8b     KI-Erkennung (Claude API) als Rückfall: kiNoetig, kiErkennen, kiAnfrage
  Abschnitt 9      Seite bedienen
  Eingebettet      pdf.js und tesseract.js (gepackt, Apache 2.0). Nicht anfassen.
addin.js       Abschnitt 10: Word-Knöpfe (Fußnote einfügen, Verzeichnis ins Dokument)
pruefer.js     Abschnitt 11: Zitat-Prüfer (Fußnoten lesen, Regeln, RIS-Abgleich, Protokoll)
bauen.mjs      baut docs/taskpane.html = Zitierhelfer + 10 + 11, und manifest.xml
docs/          wird über GitHub Pages ausgeliefert: https://shayan2401.github.io/zitierhelfer-word/
manifest.vorlage.xml   Office-Manifest (XML, Mac/Windows/Web), Adresse wird eingesetzt
tests/         Tests der Word-Teile (Playwright, Word und KI nachgebaut)
quelle/tests/  Tests der Zitierregeln (Node, ohne Browser)
```

Die Zitierregeln werden nur im Zitierhelfer gepflegt. Das Add-in übernimmt sie beim Bauen unverändert. Eine neue Version baust du mit `node bauen.mjs quelle/zitierhelfer13.html <adresse>`. `bauen.mjs` bricht ab, wenn eine Ankerstelle fehlt oder ein Name aus 10/11 eine Funktion des Zitierhelfers überdecken würde.

## Produktvorgaben (Reza)

1. **Die Prüfung entscheiden Regeln, nicht die KI.** Ob es eine Quelle gibt, bestätigt allein das RIS. Die KI erfindet nichts und bestätigt nichts. Im Protokoll steht bei Literatur „Existenz nicht geprüft“.
2. **Sonnet 5.5** (`claude-sonnet-5-5`) erkennt und zerlegt die Zitate, in Paketen zu 15 Zitaten.
3. **Opus 5.5** (`claude-opus-5-5`) kommt nur bei schwierigen Fällen zum Einsatz (`kiSchwierig`: Kommentar, Sammelwerk, mehrere EuGH-Rechtssachen, alte SZ/SSt, unsichere Felder).
4. **Für Anwälte:** EU-Hosting, keine Speicherung der Schriftsätze, kein Training mit Kundendaten, ein Prüfprotokoll mit den RIS-Treffern.
5. **Vor dem Einfügen bestätigt der Nutzer.** Das Add-in ändert nichts im Dokument, ohne dass jemand klickt.

## Bauen und testen

```
node bauen.mjs quelle/zitierhelfer12.html https://shayan2401.github.io/zitierhelfer-word
node quelle/tests/christandl.test.mjs docs/taskpane.html   # 49 Christandl-Beispiele wörtlich
node quelle/tests/zitate.test.mjs docs/taskpane.html       # Sollwerte aller Quellenarten
node quelle/tests/erkennung.test.mjs docs/taskpane.html    # nur lokal, braucht lesedaten/
node quelle/tests/ki.test.mjs docs/taskpane.html           # nur lokal, braucht lesedaten/
PLAYWRIGHT=<pfad>/playwright/index.mjs node tests/word.test.mjs
PLAYWRIGHT=<pfad>/playwright/index.mjs node tests/pruefer.test.mjs   # fragt RIS live ab
```

Nach einer Änderung `docs/` committen und pushen, dann aktualisiert GitHub Pages die Seitenleiste. In Word ist nichts zu tun, außer `manifest.xml` hat sich geändert. Wie man das Add-in in Word lädt, steht in `ANLEITUNG.md`.

## Schnittstellen nach außen

- **RIS:** `https://data.bka.gv.at/ris/api/v2.6/Judikatur?Applikation=Justiz|Vfgh|Vwgh&Geschaeftszahl=…` oder `&Rechtssatznummer=RS…`. Die Schnittstelle erlaubt CORS (`*`). Treffer sind meist Rechtssätze. Datum und „Veröff:“ einer Entscheidung stehen in `Entscheidungstexte.item[]`, VfSlg/VwSlg in `Sammlungsnummer`.
- **Claude API:** direkt aus dem Browser (`anthropic-dangerous-direct-browser-access`). Der Schlüssel liegt nur lokal in `localStorage["zitierhelfer-claude-schluessel"]`.
- **CSP:** `bauen.mjs` erlaubt nur `appsforoffice.microsoft.com` (Office.js) und `data.bka.gv.at`. `api.anthropic.com` kommt aus der CSP des Zitierhelfers.

## Stand (13.12.2026)

- Das Add-in läuft in Word im Web. Getestet sind Fußnote einfügen (mit Leerzeichen nach dem Zeichen, kursiv richtig) und Fußnoten prüfen.
- Der Zitat-Prüfer prüft Form, OGH/VfGH/VwGH über RIS (Existenz, Datum, fehlende amtliche Sammlung), EuGH nur auf die Form, und Literatur über die KI-Zerlegung mit Neuaufbau nach ARTEN.

## Offene Punkte

- **EU-Betrieb:** Claude über AWS Bedrock in Frankfurt (eu-central-1) mit einem kleinen EU-Backend. Seitenleiste und KI-Aufrufe laufen dann darüber. Wartet auf ein AWS-Konto. Bis dahin nur mit Testdokumenten arbeiten, die direkte Claude-API verarbeitet nicht EU-only.
- **EuGH:** Ob es die Entscheidung gibt, wird nicht geprüft (Abgleich über CURIA oder EUR-Lex fehlt).
- **Zitat-Prüfer:** Kommalisten wie „OGH 1 Ob 1/20a, 2 Ob 2/21b“ und „RIS-Justiz RS…, zuletzt OGH …“ werden nur teilweise geprüft.
- `kiSenden` in `pruefer.js` ist eine Kopie aus `kiRufen` (8b). Bei Gelegenheit in 8b zusammenführen.
- Noch nicht in Word für Mac und Windows getestet.
