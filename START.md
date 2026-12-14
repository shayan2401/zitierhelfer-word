# et owl. · Testbeispiele · siehe ANLEITUNG.md für die Installation

**Schnellstart** — quelle/zitierhelfer12.html im Browser öffnen. Die Beispielquellen unten sind erfunden. Jeweils einen Block in „Text einfügen“ einsetzen und importieren. Die 25 bestehenden Kategorien sind erhalten.

## Entscheidung

    Lexis 360®
    OGH Volltexte
    OGH 3Ob15/22z
    OGH · 3Ob15/22z · 2.4.2023

## Heft mit zwei Beiträgen

    Zak 2025 Heft 3
    Inhaltsverzeichnis
    Kern, Neue Fristen, Zak 2025/17, 18
    Berger, Das Erbrecht, Zak 2025/18, 19

Die Auswahl übernimmt einen Beitrag. Bei Verzeichnissen ohne Autor, Titel oder rekonstruierbare erste Seite kann eine manuelle Eingabe erforderlich sein. Die Erkennung erfasst strukturierte Beitragsköpfe und bestimmte Inhaltsverzeichnisse. Überschriften allein reichen nicht. Bei langen Werken wird eine Seitenauswahl gelesen. Die OCR für bildbasierte PDFs ist auf die erste Seite begrenzt.

## Prüfung und Datenfluss

„Herkunft der Angaben“ zeigt Texttreffer auf Seiten. Das ist keine fachliche Bestätigung. ISBN-Prüfziffern werden lokal geprüft. Der manuelle Onlineabgleich überträgt die ausgewählte Geschäftszahl an RIS bzw. die DOI an Crossref. Anfragen können durch den Browser oder die Gegenstelle eingeschränkt sein. Keine Massennutzung ohne Klärung der Bedingungen.

Die letzten drei ausgelesenen Dateien bis je 30 MB werden innerhalb der Sitzung im Speicher wiederverwendet. Neuladen leert diesen Cache. Die Quellensammlung und die bisherige optionale Claude-Konfiguration sind davon unabhängig. Die Claude-Funktion kann bei hinterlegtem Schlüssel automatisch Text übertragen. Für rein lokale Tests das Schlüsselfeld leer lassen und keinen Onlineabgleich starten.

**Optionales OpenAI** — Node.js 24 und OPENAI_API_KEY als Umgebungsvariable auf dem eigenen Rechner. Im Projektordner mit node lab/server.mjs starten und http://127.0.0.1:3737 öffnen. Nur dort erscheint der OpenAI-Knopf. Nach Bestätigung werden bis zu 6.200 Zeichen des eingegebenen Texts oder des letzten Imports übertragen. Nur freigegebene Quellen verwenden. Die Auswahl der Textzeilen ist begrenzt. Antworten werden auf wörtliche Belege geprüft. Modell und Preise stehen in lab/openai.mjs. Kostenbuch und lokale Grenzen teilen sich Lab und Server. Es handelt sich um Schätzungen pro Installation. Keine öffentliche Bereitstellung dieses lokalen Servers.

**Lab** — Anleitung in lab/README.md. Der Stand dieser Lieferung liegt in lab/out/index.html. Der strenge Lauf prüft 26 synthetische Fälle und zehn Build- und Testschritte. Die lokale Einbindung von fünf Dropbox-Textköpfen wurde separat geprüft. Weder die Dokumente noch deren Texte stecken in den Testdaten. Die Referenzen sind keine externe juristische Freigabe. Frühere Berichte beschreiben historische Versionen.

**Word** — docs/taskpane.html wurde neu gebaut. Das bestehende Manifest verweist weiterhin auf GitHub Pages. Es lädt die dort veröffentlichte Version. Für einen eigenen Word-Test die bestehende Anleitung zur Bereitstellung verwenden. GitHub und der öffentliche Add-in-Host wurden nicht geändert. Die private Vorschau enthält die Browserfassung ohne Word-Funktionen und ohne lokalen OpenAI-Server.
