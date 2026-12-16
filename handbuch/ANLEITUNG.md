# et owl. für Word · 1.8

## Update für deinen Mac

1. Die ZIP entpacken. Auf [GitHub im Ordner docs](https://github.com/shayan2401/zitierhelfer-word/upload/main/docs) die Datei `docs/taskpane.html` und alle vier PNG-Symbole aus `docs/` hochladen. Die Dateinamen beibehalten. Auf **Commit changes** klicken. Die Eule bleibt das Symbol für alle vier Größen. Das Add-in wird über GitHub Pages öffentlich bereitgestellt.
2. Die [Word-Adresse](https://shayan2401.github.io/zitierhelfer-word/taskpane.html?v=180) prüfen. Im normalen Browser fehlt die Word-Verbindung erwartungsgemäß. Unter Zahnrad → KI-Erkennung muss die Anbieterauswahl sichtbar sein. Falls dort noch die alte Version erscheint, den Abschluss von Pages unter **Actions** prüfen.
3. Word mit **⌘ Q** ganz schließen. Im Finder **⌘ ⇧ G** drücken und den folgenden Pfad öffnen.

   `~/Library/Containers/com.microsoft.Word/Data/Documents/wef`

4. Die bisherige et-owl-XML durch die Datei `manifest.xml` aus dem Hauptordner der ZIP ersetzen. Nur eine Kopie dieses Add-ins im Ordner lassen. Andere Add-ins unberührt lassen. Bei einer Erstinstallation den Ordner wef gegebenenfalls anlegen.
5. Word starten und **Blank Document** öffnen. **Home → Add-ins → et owl.** auswählen. Bei der älteren englischen Oberfläche wie auf deinem Mac den kleinen Pfeil am Symbol **Insert → Add-ins** im Menüband verwenden.

## Windows

1. Dieselbe veröffentlichte Seitenleiste wie oben verwenden. Für einen privaten Test die Datei `manifest.xml` in einen eigenen Ordner legen. Den Ordner für das eigene Konto im Netzwerk freigeben oder einen bereits freigegebenen Add-in-Testordner verwenden. Den UNC-Pfad kopieren, etwa `\\MEINPC\WordAddins`.
2. In Word **File → Options → Trust Center → Trust Center Settings → Trusted Add-in Catalogs** öffnen. Den Pfad als **Catalog Url** eintragen, **Add catalog** wählen und **Show in Menu** aktivieren. Mit **OK** bestätigen. Falls eine Organisation das verwaltet, deren freigegebenen Katalog nutzen.
3. Word neu starten. **Home → Add-ins → Advanced → Shared Folder** öffnen, **et owl.** auswählen und hinzufügen. Dieser Testweg ist für XML-Manifeste gedacht.

## Erster Test in Word

- In einem leeren Testdokument nacheinander Prüfen, Bibliothek, Verzeichnisse und Erfassen anklicken. Auch mit dunklem System muss die Seitenleiste hell bleiben.
- Unter „Weitere Angaben“ ein Beispiel einfügen. Erst- und Folgezitat als Fußnoten einsetzen. In Word Inhalt, Kursivschrift und hochgestellte Auflage vergleichen.
- Die Quelle sammeln, Word neu starten und das Verzeichnis am Ende eines Absatzes in einer Dokumentkopie einfügen.
- Eine Testfußnote „Buch Rn. 5.“ prüfen. Die Korrektur erst nach Sichtprüfung anwenden. Das Dokument speichern und erneut öffnen.
- Bei gesperrtem Speicher die Bibliothek vor dem Schließen sichern. Vor einem Update keine Website-Daten löschen. Damit könnten gespeicherte Quellen verloren gehen.

Das erstmalige Laden benötigt Internet. Fehlt WordApi 1.5, bleiben Kopieren und die manuelle Textprüfung verfügbar, sofern die Webansicht die Oberfläche unterstützt. WordApi 1.3 wird für das direkte Einfügen der Verzeichnisse vorausgesetzt. Bei fehlender Dateiverarbeitung „Text einfügen“ verwenden.

Nur freigegebene Testdaten einsetzen. Der Dokumentabgleich kann Kennungen an RIS und EUR-Lex senden. Der manuelle Onlineabgleich kann auch Crossref verwenden.
## Zitierweise wählen

Unter **Erfassen** ist **AZR-Regeln** vorausgewählt. Die lokale Erkennung und die manuelle Eingabe benötigen keinen KI-Schlüssel. **Mit KI** ergänzt die Erkennung um belegte Vorschläge. Der Wechsel behält die Formularwerte und verwirft eine offene Sendevorschau. Bereits übertragene Auszüge lassen sich nicht zurückholen. Beide Wege formatieren Zitate nach AZR.

Unter **Prüfen** bleibt der Abgleich mit RIS und EUR-Lex in beiden Fällen aktiv. Die zusätzliche KI-Freigabe für Fußnoten ist davon unabhängig. Sie bleibt auch beim Wechsel auf **AZR-Regeln** erhalten.

## KI einrichten

1. Unter dem Zahnrad **KI-Erkennung** öffnen, die Sitzung aktivieren und Anbieter wählen. Ohne KI laufen die bisherigen Regeln weiter.
2. Eigenen API-Schlüssel eintragen. Bei einem kompatiblen Dienst zuerst die vollständige HTTPS-Basisadresse inklusive Versionspfad eintragen, beispielsweise https://anbieter.example/v1. Nur vertrauenswürdige Hosts verwenden. Der Schlüssel wird direkt an diesen Dienst gesendet. Wechsel von Anbieter oder Adresse löscht die Eingabe.
3. **Verbindung testen & Modelle laden** ruft nur /models ab. Die Liste bestätigt weder Modellrechte noch die Unterstützung des Chat-Formats. Die Modell-ID kann auch manuell eingegeben werden.
4. Unter „Erfassen“ **Mit KI** wählen und eine Quelle importieren. **KI-Auszug prüfen** öffnet die Vorschau. Empfänger und Auszug prüfen. Erst **Auszug senden** überträgt maximal 100 nichtleere Zeilen mit bis zu 6.000 Zeichen Quellentext sowie Zeilennummern und Feldschema. Anbieter können dafür Kosten verrechnen.
5. „KI · prüfen“ oder „KI · Abweichung“ öffnen. Angezeigt werden die Zeile im Auszug und bei PDFs die verfügbare Seite. Vorschläge prüfen, bestätigen, verändern oder verwerfen. Ein wörtlicher Texttreffer garantiert keine sachlich richtige Zuordnung. Fehlende Angaben ergänzen. Der Verzeichnisbutton steht bei einem gültigen sammelbaren Zitat direkt unter „Weitere Angaben“. Er speichert nur auf Klick.
6. Optional die separate Freigabe zur Dokumentprüfung aktivieren. Dann werden bei „Fußnoten prüfen“ bis zu zwölf neue unklare Zitate mit jeweils maximal 500 Zeichen ohne weitere Rückfrage übermittelt. Für vertrauliche Dokumente ausgeschaltet lassen. RIS und EUR-Lex sind davon getrennt.

Die neue Oberfläche speichert keinen persönlichen Schlüssel dauerhaft. Beim Start entfernt sie den alten Claude-Schlüssel aus dem lokalen Speicher dieser Website, sofern zugänglich. Vor dem Update gegebenenfalls den eigenen Schlüssel im Passwortmanager sichern. Nach einem Neuladen erneut eingeben. Ein direkter Browserzugriff bietet keinen Schutz vor bösartigen Skripten im selben Kontext. Für Tests nur eingeschränkte Schlüssel mit Kostenlimit verwenden. Kein Schlüssel gehört ins Repository oder in die ZIP.

OpenAI, Mistral und kompatible Dienste verwenden Chat Completions, Gemini die OpenAI-kompatible Google-Schnittstelle und Claude die Messages-Schnittstelle. Modelle ohne passende Schnittstelle und Server ohne erlaubten Browserzugriff können scheitern. Die optionale lokale Lab-Anwendung ist ein eigener Testweg.

## Erst- und Folgezitate in 1.5

Unter **Erfassen** das Zitat erstellen und die Einfügemarke im Haupttext setzen. Bei unterstützten Literaturformen erscheint über dem Erstzitat eine Empfehlung. Die beiden Einfügetasten bleiben verfügbar. Ändert sich die Empfehlung unmittelbar vor dem Einfügen, die Auswahl bei Bedarf mit einem zweiten Klick bestätigen.

Unter **Prüfen → Fußnoten prüfen** zeigt „Erst- und Folgezitate“ die Reihenfolge unabhängig vom Quellenabgleich. Ein zugeordnetes Werk kann im Quellenabgleich noch offen sein. Über **Fn** zur Stelle springen. **Übernehmen** ändert nur den angezeigten Beleg. Anschließend wird die Reihenfolge lokal neu geprüft. Bei fehlendem Vollbeleg zuerst diesen ergänzen. Nach manuellen Änderungen die Prüfung neu starten. „Offen“ zeigt auch ungeklärte Belege, für die keine Korrektur angeboten wird.

Für einen Test in einem leeren Dokument drei echte Word-Fußnoten in dieser Reihenfolge erstellen. Die Beispiele sind frei erfunden.

1. Berger, Das Rücktrittsrecht, Zak 2024, 118 (120).
2. Berger, Zak 2024, 118 (121).
3. Vgl. Berger, Das Rücktrittsrecht, Zak 2024, 118 (124).

Nur bei Fn 3 sollte eine Kürzung vorgeschlagen werden. Nach Übernahme muss „Vgl. Berger, Zak 2024, 118 (124).“ stehen. Die Empfehlung an einer Position vor Fn 1 und hinter Fn 3 sollte sich unterscheiden, wenn derselbe Aufsatz im Formular erfasst wurde.

## Speichern mit 1.6

**Erstes Öffnen nach dem Update.** In „Bibliothek“ steht unter „Dieses Dokument“ der Speicherstatus. Bei einem neuen Dokument ist die Liste leer. Bisher lokal gespeicherte Quellen bleiben im selben Word-Profil unter „Persönliche Bibliothek“. Dort mit „Ins Verzeichnis“ die gewünschten Quellen ins Dokument übernehmen. Bei einem Geräte- oder Profilwechsel vorher eine JSON-Sicherung anlegen.

**Im Dokument.** „Zum Verzeichnis hinzufügen“ und erfolgreich über et owl. eingefügte Literatur- und Judikaturfußnoten ergänzen die Dokumentquellen. Die Liste gehört zur Word-Datei und ist mit ihr teilbar. Sie enthält bibliografische Angaben, keine hochgeladenen PDF-Dateien oder API-Schlüssel. Auch Quellen, die noch nicht im Text stehen, können enthalten sein. Vor Weitergabe die Liste prüfen. Nach „Im Dokument hinterlegt“ die Word-Datei speichern. Bei einer Fehlermeldung unter „Bibliothek“ die Sicherung exportieren, bevor du die Datei schließt.

**Verzeichnisse.** Einmal unter „Verzeichnisse“ die gewünschte Liste ins Dokument einfügen. Ab dann wird dieser Block bei Änderungen der Dokumentquellen aktualisiert. Eine erneute Betätigung aktualisiert den gleichen Block. Alte Textlisten aus 1.5 bleiben unverändert. Neue Liste zunächst separat einfügen und vergleichen. Ein von Hand geänderter oder duplizierter Block wird bei erkanntem Konflikt übersprungen. Zurücksetzen durch Entfernen des gesamten Blocks einschließlich Inhaltssteuerelement und erneutes Einfügen. Eigene Ergänzungen vorher sichern. Beim Löschen einer Fußnote direkt in Word die ungenutzte Quelle bei Bedarf auch aus der Dokumentliste entfernen.

**Wiederherstellung.** „Vorige Fassung wiederherstellen“ stellt nach Bestätigung die zuletzt lokal gesicherte Version der Dokumentquellen wieder her. Die Schaltfläche erscheint, wenn die Sicherung zur geöffneten Revision passt. Auf diesem Gerät bleibt eine vorige Fassung im lokalen Speicher. Beim Leeren des Speichers geht sie verloren. Die Wiederherstellung verändert keine Fußnoten. „Sicherung speichern“ exportiert die aktuellen Dokumentquellen separat. „Sicherung oder Zotero-Export laden“ ergänzt die bestehende Liste.

**Persönliche Bibliothek.** „Lokal merken“ kopiert eine Quelle in die persönliche Sammlung. Entfernen in einer Sammlung löscht die Kopie in der anderen nicht. „Bibliothek sichern“ und „Bibliothek laden“ übertragen die persönliche Sammlung als JSON. Diese Dateien sind unverschlüsselt. Wähle einen privaten Speicherort.

**Optionaler Abgleich.** Eine gemeinsam genutzte Word-Datei transportiert beim Speichern die darin hinterlegten Dokumentquellen. Für die persönliche Sammlung ist bei unterstützter Dateischnittstelle „Dateiabgleich einrichten“ verfügbar. Auf dem ersten Gerät eine neue JSON-Datei im eigenen synchronisierten Ordner anlegen. Auf weiteren Geräten nach Abschluss der Synchronisation „Verbinden“ wählen. Lokale Änderungen werden während der Sitzung in die verbundene Datei geschrieben. Externe Änderungen mit „Zusammenführen“ einlesen. Geänderte Fassungen können nebeneinander bestehen. Löschungen werden beim Zusammenführen nicht auf andere Geräte übertragen. Nicht gleichzeitig auf zwei Geräten bearbeiten. „Trennen“ beendet den Abgleich. Bei jedem Neustart erneut verbinden. Ohne die Dateischnittstelle die beiden Bibliotheksknöpfe zum Export und Import verwenden.
