# Legal Code Lab

Dieses Prüfwerkzeug arbeitet neben dem Word-Add-in. Es verarbeitet keine Nutzerdokumente aus der veröffentlichten Anwendung. Der Testlink lädt weiter die bisherige Fassung.

## Erste Schritte

Im entpackten Projektordner mit Node.js 24, npm und Git ausführen. Die Installation benötigt Internet. Die regulären Tests verwenden Chromium und keinen KI-Dienst.

```sh
npm install --no-save --no-package-lock playwright@1.56.1
npx playwright install chromium
node --test lab/lab.test.mjs
node lab/run.mjs
node lab/browser.test.mjs
```

Danach lab/out/index.html öffnen. Die HTML-Datei funktioniert lokal. Sie zeigt den letzten abgeschlossenen Lauf. Nach einem neuen Durchlauf neu laden. Die Wochenübersicht in lab/out/woche.md umfasst die letzten sieben Tage desselben Arbeitsverzeichnisses. Die Historie liegt in lab/out/history.json. Vor einer Übernahme den Zeitstempel und den Quellstand prüfen.

## Eigene Dokumente

1. Eine berechtigt verwendbare PDF-, PNG-, JPG- oder TXT-Datei in lab/local/ ablegen. Der erste Aufruf erstellt den Ordner. Ein Bild pro Testfall. Für das erste Ausprobieren reichen erfundene Beispiele.
2. Ohne Referenz zeigt der Bericht die erkannte Kategorie oder einen Lesefehler. Die Erkennung gilt erst mit unabhängig geprüfter Referenz als bewertet. Die lokale ID besteht aus den ersten zwölf Stellen des SHA-256 der Datei.
3. Für beispiel.pdf eine Datei beispiel.pdf.json danebenlegen. Als Beispiel für eine Entscheidung dient folgende Struktur.

```json
{
  "control": false,
  "expect": {
    "art": "entscheidung",
    "gericht": "OGH",
    "zahl": "6 Ob 113/24x",
    "datum": "3.7.2025"
  }
}
```

Nur angeführte Felder werden verglichen. erst und folge prüfen die tatsächliche HTML-Ausgabe einschließlich Kursivschrift. Für einen absichtlich nicht erkennbaren Fall gilt `{"expect":null}`. Ein ganzes Heft benötigt eine separate Anforderung wie in cases.json. Ein korrekt abgewiesenes Einzelzitat allein besteht diesen Heft-Test nicht. Bei einer unabhängigen Kontrollprobe control auf true setzen. Für eine belastbare Fremdprüfung bisher unbenutzte Werke zurückhalten. Die mitgelieferten Kontrollfälle sind synthetisch und bereits bekannt.

Rohdokumente, lokale Sollwerte, Kosten und Berichte bleiben außerhalb der Git-Versionsverwaltung. Die Testkopie im Ausgabeordner kann vorübergehend auch den älteren privaten Testbestand aus quelle/tests enthalten. Das lokale Arbeitsverzeichnis vertraulich behandeln. Keine unkontrollierten Änderungen an der Anwendung mit privaten Daten testen. Die Arbeitskopie ist keine Sicherheits-Sandbox.

## Betrieb

| Kommando | Wirkung |
|---|---|
| node lab/run.mjs | Ein Durchlauf mit lokalem Vorschlag |
| node lab/run.mjs --strict | Fehlerstatus bei jedem verfehlten Sollwert im Bestand |
| node lab/run.mjs --watch | Beim Start, bei Änderungen und täglich zum UTC-Tageswechsel, solange das Programm läuft |
| node lab/run.mjs --ai | Zusätzlich einen OpenAI-Vorschlag anfordern |
| node lab/run.mjs --compare | Zwei OpenAI-Modelle und lokale Strategie am gleichen Bestand vergleichen |

Im Dauerbetrieb prüft der Prozess alle zehn Sekunden auf Änderungen. Beenden mit Strg+C. Für einen dauerhaft laufenden Dienst den Befehl auf einem eingeschalteten Rechner mit Prozessverwaltung starten. Bei abgebrochenem Prozess zuerst sicherstellen, dass kein Lauf mehr aktiv ist. Erst dann eventuell zurückgebliebene Ordner lab/out/lock und work-* entfernen. Das Kostenbuch behalten.

Der GitHub-Workflow läuft nach Übernahme ins Repository bei Push, Pull Request und manuell. Auf dem Standardbranch ist zusätzlich täglich 02:17 UTC eingestellt. GitHub Actions muss aktiviert sein. Die Läufe nutzen keine Schlüssel, keinen echten RIS-Massentest und keine privaten lokalen Dateien. Jeder frische Runner besitzt eine eigene Historie. Artefakte sind 14 Tage verfügbar. Längerfristige Vergleiche erfordern ein dauerhaftes lokales Arbeitsverzeichnis. Die laufende Website wird nicht aktualisiert.

## Was automatisch geschieht

- Die Steuerung startet Quellenauslesung, Tests, Sollvergleich, Diagnose, Vorschlagsbildung und Gegenprüfung. Es sind spezialisierte Programmmodule. Die KI ist optional.
- Der Test ruft die vorhandene PDF-/Bilderkennung und dateiDeuten auf. Übliche Grenzen der App wie ausgelassene PDF-Mittelseiten bleiben sichtbar. Die Textbeispiele testen gezielt die Auswertung nach der Extraktion.
- Die Diagnose benennt die erste bekannte Fehlerklasse. Fälle ohne Treffer verlangen gegebenenfalls manuelle Ursachenanalyse.
- Der Entwickler kombiniert enge Importmuster für Lexis und Zak. Für Buch, Aufsatz und OGH kann er aus synthetischen Beispielen mit einzeln beschrifteten Feldern zusätzlich neue Feldzuordnungen ableiten. Neue Formate brauchen gegebenenfalls weitere geprüfte Bausteine. Kein frei erzeugter KI-Code wird ausgeführt.
- Der beste Vorschlag nach Entwicklungsfällen durchläuft die Kontrollprüfung. Der Bericht weist auch negative Tests aus. Eine Regression, ein fehlgeschlagener Build oder ein offener Kontrollfall blockiert den Patch. Bekannte offene synthetische Ausgangsfälle sind im normalen Lauf toleriert. Der strenge Modus bewertet sie als Fehler.
- Vor der Übernahme lab/out/vorschlag.patch fachlich lesen. Mit `git apply --check lab/out/vorschlag.patch` lässt sich die Anwendbarkeit ohne Änderung prüfen. Kein automatischer Merge, keine Veröffentlichung. Nach einer genehmigten Änderung das Add-in neu bauen und alle Tests wiederholen. Die Produktlogik und der Zitierstandard ändern sich durch das Lab selbst nicht.

## OpenAI und Kosten

OPENAI_API_KEY als Umgebungsvariable über die lokale Geheimnisverwaltung des ausführenden Rechners hinterlegen. Niemals ins HTML, ins Repository oder in die Testdaten schreiben. Der Schlüssel des Claude-Imports im Produkt ist davon unabhängig.

Nur lab/cases.json ist für synthetische Entwicklungsfälle bestimmt. Dessen fehlgeschlagene Fälle einschließlich der Sollangaben können mit --ai oder --compare an die Responses API gehen. Originale, Berichte und Kontrollfälle sind ausgeschlossen. store=false ist gesetzt. Das ist keine Zusicherung einer bestimmten Verarbeitungsregion oder Aufbewahrung. Keine echten Verlagsinhalte oder personenbezogenen Angaben in cases.json aufnehmen.

Ein Aufruf pro Modell und Durchlauf, höchstens acht Fehlerbeispiele und 700 Ausgabetokens. GPT-6 Luna und GPT-5.4 mini wählen Bausteine und schlagen Grenztests vor. Identische Kombinationen werden nur einmal ausgeführt. Eine Auswahl ist kein Nachweis juristischer Richtigkeit. Die Schätzung nutzt pro Million Eingabe-/Ausgabetokens 0,10/0,50 bzw. 0,75/4,50 USD mit einem Planungsfaktor von 1,5 EUR pro USD einschließlich Reserve. Vor produktiver Nutzung Modellzugang und Preise prüfen.

Grenzen des lokalen Kostenbuchs in EUR sind 2 pro Lauf, 5 pro UTC-Tag, 50 pro UTC-Monat und 150 insgesamt. Vor jeder Anfrage wird konservativ reserviert. Bei fehlender Nutzungsinformation bleibt die Reservierung bestehen. Die Speicherung in lab/out/kosten.json ist lokal und ersetzt kein kontoweites Rechnungslimit. Kein paralleler Betrieb mehrerer Installationen mit gemeinsamem Budget. Nach Löschen des Kostenbuchs kennt das Lab bisherige Ausgaben nicht.

## Aussagekraft

Der aktuelle Bericht misst nur die beigefügten Beispiele. Die synthetischen Muster ersetzen weder echte Lexis-Exporte und Zak-Hefte noch eine fachliche Prüfung der Vorgaben oder Tests in Word und Safari. Die bestehende Word-Schnittstelle wird simuliert. Die Prüfung mit echten privaten Altdaten findet nur statt, wenn sowohl lesedaten/ als auch erkennung-soll.json unter quelle/tests vorliegen.
