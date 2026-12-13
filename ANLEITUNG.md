# Zitierhelfer als Word-Add-in

Die Seitenleiste ist der Zitierhelfer 12 (mit KI-Erkennung), unverändert, plus drei Knöpfe, die nur in Word erscheinen:

- **Als Fußnote einfügen** (beim Erstzitat und beim Folgezitat): setzt an der Cursorstelle eine Fußnote mit dem angezeigten Zitat, Namen kursiv, Auflage hochgestellt, Punkt am Ende. Du siehst das Zitat vorher und entscheidest selbst, ob du klickst.
- **Ins Dokument einfügen** (beim Literatur- und beim Judikaturverzeichnis): schreibt das Verzeichnis ab dem Absatz, in dem der Cursor steht.

Fußnoten über Add-ins brauchen Microsoft 365 (Word für Windows ab Version 2210, Word für Mac ab 16.67) oder Word im Web. Bei älteren Versionen ist der Knopf grau; dann „Kopieren“ verwenden.

## 1. Einmal einrichten (Hosting)

Word lädt Add-ins nur von einer HTTPS-Adresse. Der Ordner `docs/` wird dort veröffentlicht, zum Beispiel mit GitHub Pages:
`https://shayan2401.github.io/zitierhelfer-word/taskpane.html`.

Danach das Manifest für diese Adresse bauen:

    node bauen.mjs ../knowledge/zitierhelfer12.html https://shayan2401.github.io/zitierhelfer-word

Das schreibt `docs/taskpane.html` und `manifest.xml`.

## 2. In Word laden (Sideloading)

**Word im Web:** Dokument öffnen, Start > Add-ins > Weitere Einstellungen > „Mein Add-In hochladen“ > `manifest.xml` wählen. Das gilt nur für diesen Browser; nach dem Löschen des Browser-Caches oder in einem anderen Browser erneut hochladen.

**Word für Mac:** `manifest.xml` in diesen Ordner kopieren (im Finder: Gehe zu > Gehe zum Ordner, Ordner `wef` anlegen, falls er fehlt):

    ~/Library/Containers/com.microsoft.Word/Data/Documents/wef

Word neu starten, dann Start > Add-ins > Zitierhelfer wählen.

**Word für Windows:**
1. Einen Ordner anlegen, zB `C:\Zitierhelfer`, `manifest.xml` hineinlegen.
2. Ordner freigeben: Rechtsklick > Eigenschaften > Freigabe > Freigabe… > dich selbst eintragen > Freigeben. Den angezeigten Netzwerkpfad (zB `\\MEINPC\Zitierhelfer`) kopieren.
3. Word > Datei > Optionen > Trust Center > Einstellungen für das Trust Center > Vertrauenswürdige Add-In-Kataloge: den Netzwerkpfad bei „Katalog-URL“ einfügen, „Katalog hinzufügen“, Häkchen bei „Im Menü anzeigen“, OK.
4. Word neu starten. Start > Add-ins > Erweitert > „Freigegebener Ordner“ > Zitierhelfer > Hinzufügen.

Danach steht auf der Registerkarte **Start** ein Knopf **Zitierhelfer** (§), der die Seitenleiste öffnet.

## 3. Neue Version des Zitierhelfers übernehmen

    node bauen.mjs ../knowledge/zitierhelfer13.html https://shayan2401.github.io/zitierhelfer-word

und `docs/` neu veröffentlichen. Das Manifest bleibt gleich, in Word ist nichts zu tun. (Nur wenn sich `manifest.xml` ändert, muss das Add-in in Word neu geladen und der Office-Cache geleert werden.) Bricht `bauen.mjs` mit „Stelle … gefunden“ ab, hat sich eine Stelle im Zitierhelfer geändert, an der die Word-Knöpfe hängen.

Die KI-Erkennung kommt über den Zitierhelfer selbst mit: Was im HTML steckt, steckt auch in der Seitenleiste. Braucht sie eine Verbindung ins Internet, muss sie im `connect-src` der Content-Security-Policy des Zitierhelfers stehen; `bauen.mjs` übernimmt diese und ergänzt nur Microsofts Office-Skript.

## Prüfen

    node ../knowledge/tests/christandl.test.mjs docs/taskpane.html
    node ../knowledge/tests/zitate.test.mjs docs/taskpane.html
    node ../knowledge/tests/erkennung.test.mjs docs/taskpane.html
    node ../knowledge/tests/ki.test.mjs docs/taskpane.html
    node tests/word.test.mjs          # braucht Playwright und Chrome; Word wird nachgebaut

## Gut zu wissen

- Die Sammlung (Verzeichnisse) liegt im Speicher der Seitenleiste, getrennt von der Browser-Version. Übertragen: im Browser „Sicherung speichern“, in Word „Sicherung oder Zotero-Export laden“.
- Die Sperre ins Internet bleibt: Die Seitenleiste darf nur Microsofts Office-Skript laden, sonst nichts.
