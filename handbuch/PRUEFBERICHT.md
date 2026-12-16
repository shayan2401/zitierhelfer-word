# et owl. 1.8 · Prüfbericht zum Entwurf 02

Stand 16.12.2026. Lokaler Build für das bestehende Add-in. Die Versionsnummer im Manifest lautet 1.8.0.0. Der Build allein ändert den auf GitHub Pages veröffentlichten Stand nicht.

## Ausgeführt

- 49 AZR-Beispiele wortgleich. Sollwerte für 25 Quellenarten, 14 Literatur- und 7 Judikatureinträge bestanden.
- Zitierstil, vier Labortests und synthetische KI-Tests bestanden. Private Beispieldokumente waren nicht Bestandteil des Laufs.
- Die Node-Simulation prüft die Trennung von Erfassung, KI-Freigabe, RIS und EUR-Lex. Sie prüft zudem das Dropdown, die Reihenfolge, die Kopierhilfe, den Anbieterwechsel, das Fehlen eines Treffers, einen Dienstausfall, die Einzelwiederholung, die Speicherung eines Direktlinks, das Wiederladen eines Prüfstands und die Rücknahme einer Bestätigung nach Textänderung.
- Die Schriftdateien sind im HTML eingebettet. Hilfstext in #484640 erreicht rechnerisch 8,96 zu 1 auf #faf9f5. Eine Prüfung der gesamten Anwendung auf Barrierefreiheit steht noch aus.

## Vor einer Freigabe in Word

Der lokale Chromium-Start scheiterte am fehlenden Browserprogramm. Die folgenden Tests sind vorbereitet, ihr Bestehen ist noch offen.

1. In GitHub Actions die Testläufe für macOS, Windows und Linux ausführen. Die Bilder unter design-* mit [Entwurf 02](et-owl-1.8-Entwurf-02.pdf) bei 390 CSS-Pixeln vergleichen. Besonders auf Schriften, abgeschnittene Schaltflächen, Zoom und Tastaturnavigation achten.
2. In Word für Mac, Windows und Web echte Fußnoten lesen. Einen Prüfstand speichern, Word schließen, neu öffnen und die Quelle sowie den Link prüfen. Eine Seitenzahl ändern und erneut prüfen. In einer zweiten Kopie Schreibschutz, Änderungsverfolgung und gleichzeitiges Bearbeiten testen.
3. Das Öffnen des Systembrowsers, die Zwischenablage und die Anbietersyntax mit öffentlichen Beispieldaten testen. Login, Paywall, Weiterleitung und Treffer hängen von den jeweiligen Diensten ab. Ein Suchergebnis wird nie automatisch als manuelle Inhaltsprüfung gezählt.
4. Abbruch während der Anfrage sowie erneute Abfrage bei Netzausfall prüfen. Die Word-Dokumenteinstellungen unterstützen keine Sperre für parallele Änderungen. Der Vergleich der Revision ersetzt diese Sperre nicht.

Die folgenden Berichte gelten für frühere Fassungen.

---

# et owl. 1.7 · 16.12.2026

Lokaler Build. Die vier Word-Symbole verwenden das Eulenlogo der Seitenleiste. Die Erfassungswahl ist unabhängig vom Dokumentprüfer. Der Test `node tests/zitierwahl.test.mjs` verwendet simulierte Bedienelemente und Netzantworten. 49 AZR-Beispiele und die Sollwerte der 25 Quellenarten sowie Zitierstil und vier Labortests bestanden.

Offen bleiben die Sichtkontrolle und der Test in Word, in echten Browsern und mit Live-Diensten. Die lokale Chromium-Installation war unvollständig. Die Bildreferenz und der Screenshot aus 1.6 zeigen die bisherige Oberfläche. Die folgenden Berichte gelten für frühere Versionen.

---

# et owl. 1.6 · Prüfbericht

Lokaler Build auf Basis von 1.5 (cb2512d). Die Dateien wurden nicht veröffentlicht. Das Manifest verweist auf die GitHub-Pages-Adresse. Bis die Seite aktualisiert wird, lädt Word die dort bereitgestellte Fassung.

## Dokument und Bibliothek

Der Test tests/speicher.test.mjs lief in Chromium, WebKit und Firefox unter Linux mit simulierter Word- und Dateischnittstelle. Er legte eine Quelle über die Fußnotentaste an, erzeugte ein Literaturverzeichnis und aktualisierte es nach Aufnahme einer weiteren Quelle. Eine manuelle Textänderung blieb beim nächsten Durchlauf bestehen. Nach Wechsel zwischen zwei simulierten Dateien blieben die Quellen getrennt und persönlich gemerkte Quellen sichtbar. Der Test lud die vorige lokale Fassung und prüfte Schreibfehler und eine zwischenzeitlich geänderte Revision. Der Datei-Abgleich wurde mit einer nachgebildeten Datei einschließlich externer Änderung, Zusammenführen und Trennen geprüft.

Alle 27 simulierten Kompatibilitätsprofile bestanden. Zusatztests in den drei Browsern prüften ein Judikaturverzeichnis, acht aufeinanderfolgende Änderungen und den Schutz einer beschädigten Sammlung. Der strikte Lauf mit 13 Build- und Testschritten, vier Labortests und der PDF- und Berichtsfiltertest bestanden. Die neue Speichersuite ist auch in der GitHub-Actions-Konfiguration für drei Betriebssysteme hinterlegt. Die CI wurde hier nicht ausgelöst.

## Noch in Word zu prüfen

- Auf macOS und Windows eine Kopie einer DOCX-Datei anlegen. Eine Literaturquelle und eine Entscheidung einfügen, beide Verzeichnisse erzeugen und nach einer weiteren Quelle die Aktualisierung prüfen.
- Nach dem Speicherhinweis die Datei speichern, Word vollständig schließen, dieselbe Datei auf einem zweiten Gerät mit installiertem Add-in öffnen und die Dokumentquellen vergleichen. Persönliche Quellen dürfen nicht mitkommen.
- Schreibschutz, Änderungsverfolgung, abweichende Formatvorlagen und große Sammlungen auf den Zielgeräten prüfen. Die simulierten Tests messen keine realen Office-Speichergrenzen.
- Der Textvergleich schützt vor erkannten manuellen Textänderungen. Reine Formatänderungen können bei einer Neuerstellung verloren gehen. Die Versionsprüfung ist keine Sperre für gleichzeitiges Bearbeiten. Ein Gerätewechsel setzt den abgeschlossenen Speichervorgang voraus. Der persönliche Dateiabgleich benötigt die entsprechende Dateischnittstelle und einen separat synchronisierten Ordner. Es wurde kein Cloud-Dienst mit echten Konten getestet.

---

# et owl. 1.5 · Prüfbericht

Lokaler Build auf Basis von 1.4 (78594dc). Die ZIP enthält die erzeugte Word-Seitenleiste und das Manifest. Die GitHub-Pages-Adresse im Manifest lädt die dort veröffentlichte Version. Vor dem Test mit Word daher die neue Seite veröffentlichen, siehe ANLEITUNG.md.

## Was geprüft wurde

- Die neue Testsuite lief in Chromium, Firefox und WebKit unter Linux mit simulierter Word-Schnittstelle. 120 Varianten der Seitenangabe wurden jeweils als verfrühte Kurzform und wiederholter Vollbeleg getestet. Reihen von 10, 100, 500 und 1.000 Fußnoten enthielten jeweils dasselbe Werk.
- Zusätzliche Fälle deckten Auflagen, KBB, Zeitschriften mit Heftnummer, fehlende und mehrdeutige Werke, mehrere Belege pro Fußnote sowie eine Gerichtsentscheidung ab. Ein späterer Vollbeleg darf nicht gekürzt werden, solange die erste Stelle unvollständig ist.
- Die Simulation prüfte die Empfehlung vor und nach dem ersten Verweis, das Einfügen einer Kurzform, den Sprung zum ersten Verweis, das Ersetzen mit erhaltenem „Vgl.“ und Punkt, die lokale Neuberechnung sowie die Ablehnung veralteter und doppelter Treffer.
- Der strikte Testlauf mit 12 Build- und Testschritten einschließlich der simulierten KI-Anbieter sowie vier Labortests und der PDF- und Berichtsfiltertest bestanden.
- Alle 27 simulierten Start- und Kompatibilitätsprofile sowie PDF-Drop und OCR in den drei Browsern bestanden.

## Dropbox-Stichprobe

Sechs PDFs aus Zak, ÖJZ, ecolex und Kommentarliteratur lieferten 92 vorgefilterte Textzeilen. Darunter waren Kopfzeilen, Zeilenumbrüche, unvollständige Belege und mehrere Verweise pro Zeile. Nach Aufteilung an Semikolons blieben 131 Teile. Sechs wurden einem Werk zugeordnet, 42 erhielten Hinweise und 83 blieben ohne Zuordnung und ohne konkreten Hinweis. Im Originalmaterial gab es keinen automatischen Korrekturvorschlag. Die sechs erkannten Vollbelege wurden jeweils künstlich wiederholt. In allen sechs Fällen folgte ein Kürzungsvorschlag, dessen Kurzform in der erneuten Prüfung akzeptiert wurde. Das ist ein Konsistenztest, keine unabhängige fachliche Bestätigung der Zitierweise. Aus diesen Zahlen lässt sich keine Trefferquote für echte Word-Dokumente ableiten. Die Auszüge blieben im lokalen Test und sind nicht im Paket enthalten.

## Grenzen

Die Funktion arbeitet in der Word-Seitenleiste mit den Fußnoten des Hauptdokuments. Fließtext, Endnoten und Textfelder werden nicht als eigene Zitatquellen gescannt. Die Reihenfolge orientiert sich an der Position im Dokument. Fn bezeichnet den laufenden Index, der bei einer abschnittsweise neu beginnenden Nummerierung abweichen kann.

Die Erkennung nutzt vorhandene Literaturdaten und lesbare Vollbelege, vor allem Aufsätze, Bücher und Kommentare. Ungewöhnliche Abkürzungen, freie Prosa, OCR-Fehler und isolierte Kurzformen können unerkannt bleiben. Ein fehlender Hinweis bestätigt keine Fehlerfreiheit. Auflagen, die nur als flache Ziffern im Text vorliegen, lassen sich nicht immer typografisch rekonstruieren. Bei einer mehrdeutigen Kurzform gilt die manuelle Wahl nur im aktuellen Prüflauf. Die Vorschläge werden lokal berechnet. Der bestehende externe Quellenabgleich bleibt separat.

Keine native Word-Installation auf macOS oder Windows getestet. Keine Live-KI- oder RIS-Prüfung in diesem Lauf. Vor produktivem Einsatz an einer Dokumentkopie insbesondere die Position der Fußnotenzeichen, Formatierung, Änderungsverfolgung und Rückgängig-Funktion prüfen.
