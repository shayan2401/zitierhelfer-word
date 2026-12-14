# et owl. für Word · 1.3

## Update für deinen Mac

1. Die ZIP entpacken. Auf [GitHub im Ordner docs](https://github.com/shayan2401/zitierhelfer-word/upload/main/docs) nur die Datei `docs/taskpane.html` hochladen. Der Name muss genau `taskpane.html` bleiben. Auf **Commit changes** klicken. Die Icons sind unverändert. Das Add-in wird über GitHub Pages öffentlich bereitgestellt.
2. Die [Word-Adresse](https://shayan2401.github.io/zitierhelfer-word/taskpane.html?v=130) prüfen. Im normalen Browser fehlt die Word-Verbindung erwartungsgemäß. Unter dem Zahnrad darf es keine Farbauswahl geben. Falls dort noch die alte Version erscheint, den Abschluss von Pages unter **Actions** prüfen.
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

Nur freigegebene Testdaten einsetzen. Der Dokumentabgleich kann Kennungen an RIS und EUR-Lex senden. Der manuelle Onlineabgleich kann auch Crossref verwenden. Ein hinterlegter Claude-Schlüssel ermöglicht die Übertragung von Textauszügen zur KI-Erkennung. Für Tests ohne diese KI den Schlüssel leer lassen. Der lokale OpenAI-Testserver ist kein Bestandteil des Word-Hosts.

[Microsoft für Mac](https://learn.microsoft.com/en-us/office/dev/add-ins/testing/sideload-an-office-add-in-on-mac) · [Microsoft für Windows](https://learn.microsoft.com/en-us/office/dev/add-ins/testing/create-a-network-shared-folder-catalog-for-task-pane-and-content-add-ins)
