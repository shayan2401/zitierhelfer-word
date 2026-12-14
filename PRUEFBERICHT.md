# et owl. 1.3 · Kompatibilitätsbericht vom 14. Dezember 2026

**Stand** — Lokaler Teststand für einen Pilotversuch in Word. Die Software ist in diesem Paket enthalten. Auf GitHub ist dieses Update noch nicht veröffentlicht. Keine Freigabe für unbeaufsichtigten Produktionseinsatz.

## Tatsächlich ausgeführt

Die Seitenleiste lief unter Linux x64 mit echten Browser-Engines. Office.js und Word-Dokumente wurden für die Integrationstests nachgebildet. Weder ein echter Word-Client noch ein angemeldetes Word im Web war Teil dieser Tests.

| Test | Chromium 158.0.8127.0 | WebKit 26.5 | Firefox 153.0 |
|---|---|---|---|
| 🟡 WordApi 1.1, 1.3, 1.4 und 1.5 simuliert | 4/4 | 4/4 | 4/4 |
| 🟡 Fehlendes, verspätetes oder fehlerhaftes Office.js | 3/3 | 3/3 | 3/3 |
| 🟡 Gesperrter Speicher und reduzierte Browserfunktionen | 2/2 | 2/2 | 2/2 |
| PDF per simuliertem Ablegen, ungültiges PDF, Bild-OCR | bestanden | bestanden | bestanden |
| Vergleich helles und dunkles System bei identischem Inhalt | bestanden | bestanden | bestanden |

In jedem der 27 Szenarien wurden alle vier Tabs, Einstellungen, ein Beispiel und die Verfügbarkeit der Word-Funktionen geprüft. Die 1.5-Simulation prüft auch einen fehlgeschlagenen Schreibvorgang. „Offline“ bezeichnet hier ausgefallenes Office.js bei bereits geladener Oberfläche. Neue Seitenaufrufe und Onlineabgleiche benötigen Internet.

- Die aktuelle Erfassungsansicht entspricht im Chromium-Test der hinterlegten 384 × 1024 Pixel großen Referenz der bisherigen hellen Umsetzung. Pro Farbkanal gilt eine Toleranz von 3 aus 255 für Kantenglättung. Die Referenz ist ein Screenshot der früheren Implementierung.
- 25 Quellenarten mit 143 Feldpositionen und deren Beispielwerten, Pflichtstatus und Reihenfolge wurden in Chromium bei 280, 320, 360, 400 und 480 Pixeln mit jeweils beiden Systemfarben geprüft.
- 26 synthetische Quellenfälle, zehn Build- und Testschritte, vier Tests der Prüfsoftware und der zusätzliche PDF- und Berichtsfiltertest bestanden.
- 🟡 Simuliert wurden Erst- und Folgezitat, Formatierung, Einfügen eines Verzeichnisses, Korrektur einer Fußnote und Schutz vor Änderungen am inzwischen bearbeiteten Dokument. Weitere Tests deckten Sammlung, Suche, Kopierformate, Sicherung und Wiederherstellung, Dubletten, Zotero-Import, Zak-Heftauswahl und OGH-Import ab.
- Die XML-Datei lässt sich lesen und beide Aufrufadressen verweisen auf die Version 130. Die tatsächliche Installation des Manifests bleibt offen.

## Grenzen und Auffälligkeiten

- 🔴 Der direkte RIS-Livetest in der hiesigen Chromium-Umgebung schlug mit „Failed to fetch“ fehl. Neun externe RIS-Abrufe über einen separaten HTTPS-Client lieferten Antworten. Mit diesen Antworten bestand der simulierte Dokumenttest einschließlich zwei Literatur- und acht Judikatureinträgen. Der Hilfsabruf ist kein Teil des Produktes. Der direkte Dienstzugriff aus Word bleibt ungeprüft. Ein fehlender Treffer bei Netzfehlern gilt nicht als bestätigte Quelle.
- ⚪ EUR-Lex und Crossref wurden nicht durchgehend live bestätigt. Keine kostenpflichtigen KI-Aufrufe. Die Prüfung umfasst keine fachliche Garantie. Die bestehende EU-Verarbeitung blieb inhaltlich unverändert.
- Ein synthetischer Lexis-Kopf mit „3. Senat · 2.4.2023“ statt der vollständigen Entscheidungszeile wurde ausgelesen, aber nicht automatisch zugeordnet. In diesem Fall ist die manuelle Quellenwahl nötig. Der Test mit der vollständigen OGH-Zeile bestand.
- Die tatsächliche Ursache auf dem betroffenen Mac ist ohne Gerät und Versionsangaben offen. Der nachgestellte Abbruch durch die Farberkennung entfällt. Alte Webansichten ohne Unterstützung moderner JavaScript-Syntax können weiterhin scheitern. PDF- und OCR-Funktionen brauchen unter anderem Dekompression, Worker und je nach Aufgabe WebAssembly.

## Prüfung auf Originalgeräten

🟢 steht ausschließlich für in Word bestätigte Ergebnisse. Für diese Version liegt noch kein solcher Nachweis vor. 🟡 steht für Simulation, ⚪ für ausstehende Praxisprüfung und 🔴 für einen fehlgeschlagenen Test.

| Ziel | Status und Umfang |
|---|---|
| Word 2016, 2019, 2021 unter Windows | ⚪ Jeweils offen. Alte Webansichten sind besonders kritisch. Ohne WordApi 1.5 kein direkter Fußnotenzugriff. |
| Word 2016, 2019, 2021 auf dem Mac | ⚪ Jeweils offen. Auch die macOS-Webansicht und der konkrete Office-Build sind entscheidend. |
| Word 2024 und Microsoft 365 unter Windows | ⚪ x64 und ARM64 offen. Die vier API-Profile wurden simuliert. |
| Word 2024 und Microsoft 365 auf dem Mac | ⚪ Intel und Apple Silicon offen. Getestetes WebKit ist kein Word für Mac. |
| Word im Web | ⚪ Safari, Chrome, Edge und Firefox mit Microsoft-Konto offen. Browser-Engines allein bestätigen keine Office-Integration. |

Laut Microsoft benötigt das Einfügen einer Fußnote WordApi 1.5. Für Microsoft 365 nennt Microsoft Windows 2302 Build 16130.20332 und Mac 16.70. Entscheidend ist die Laufzeitabfrage. Unterhalb von 1.5 bleiben die manuelle Textprüfung und Kopieren vorgesehen, sofern die Seitenleiste startet.

Zur Abnahme pro Gerät die Schritte in ANLEITUNG.md ausführen und Betriebssystem, Architektur, Word-Build, Kontoart, Datum und Ergebnis dokumentieren. Besonders wichtig sind echte Fußnoten, Speichern und erneutes Öffnen, Wiederherstellung einer Sammlung, Dateiauswahl, Drag-and-drop und Onlineabgleich. Für vertrauliche Dokumente vorher Datenflüsse und Berechtigungen prüfen.

[Microsoft-Anforderungen](https://learn.microsoft.com/en-us/javascript/api/requirement-sets/word/word-api-requirement-sets) · [Word.Range](https://learn.microsoft.com/en-us/javascript/api/word/word.range) · [Webansichten](https://learn.microsoft.com/en-us/office/dev/add-ins/concepts/browsers-used-by-office-web-add-ins)
