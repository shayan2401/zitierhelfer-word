
import assert from "node:assert/strict";
const {chromium}=await import(process.env.PLAYWRIGHT||"playwright");
const browser=await chromium.launch({executablePath:process.env.CHROME});
try {
  const p=await browser.newPage({acceptDownloads:true,viewport:{width:320,height:780}});
  p.setDefaultTimeout(4000);
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  await p.route(/^https?:/i,route=>route.abort());
  await p.route("https://test.invalid/",r=>r.fulfill({path:"quelle/zitierhelfer12.html",contentType:"text/html"}));
  await p.goto("https://test.invalid/");
  await p.selectOption("#art","buch");
  if(!await p.isVisible("#beispiel"))await p.click("#extras summary");
  await p.click("#beispiel");
  await p.evaluate(()=>{
    document.execCommand=cmd=>{
      const c=new DataTransfer();
      document.dispatchEvent(new ClipboardEvent(cmd,{clipboardData:c}));
      window.kopie=[c.getData("text/html"),c.getData("text/plain")];
      return true;
    };
  });
  await p.click("[data-kopiert=erst]");
  const [html,text]=await p.evaluate(()=>window.kopie);
  assert.match(html,/<i>Deixler-Hübner<\/i>/);
  assert.match(html,/<sup>13<\/sup>/);
  assert.equal(text,await p.innerText("#erst"));
  await p.click("#sammeln");
  await p.reload();await p.click("#tab2");
  const liste=p.locator("#literaturListe .eintrag");
  assert.equal(await liste.count(),1);
  await p.fill("#suche","unauffindbar");
  assert.equal(await liste.count(),0);
  await p.fill("#suche","Deixler");
  await liste.getByText("Neu zitieren").click();
  assert.equal(await p.inputValue("#feld-auflage"),"13");
  await p.click("#tab2");await p.fill("#suche","");
  await liste.getByText("Bearbeiten").click();
  await p.fill("#feld-jahr","2020");
  await p.click("#sammeln");
  assert.equal(await liste.count(),1);
  assert.match(await liste.innerText(),/2020/);
  // Den tatsächlich erzeugten Sicherungs-Blob vor der Browserübergabe prüfen.
  await p.evaluate(()=>{
    window.showSaveFilePicker=async()=>{ throw new DOMException("Test","SecurityError") };
    const erzeuge=URL.createObjectURL.bind(URL);
    URL.createObjectURL=blob=>{window.sicherung=blob;return erzeuge(blob)};
  });
  const dl=p.waitForEvent("download");
  await p.click("#tab2");await p.click("#sichern");
  assert.equal((await dl).suggestedFilename(),"zitierhelfer-sicherung.json");
  const daten=JSON.parse(await p.evaluate(()=>window.sicherung.text()));
  assert.equal(daten.length,1);
  await liste.getByText("Entfernen").click();
  assert.equal(await liste.count(),0);
  const laden=async arr=>{
    await p.evaluate(()=>element("sicherungMeldung").textContent="");
    await p.setInputFiles("#datei",{name:"Quellen.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(arr))});
    await p.waitForFunction(()=>element("sicherungMeldung").textContent.length>0);
  };
  await laden([...daten,...daten]);
  await laden(daten);
  assert.equal(await p.evaluate(()=>sammlung.length),1);
  await laden([{type:"book",title:"Beispiel",author:[{family:"Testname"}],issued:{"date-parts":[[2021]]}}]);
  assert.equal(await liste.count(),2);
  // Den Dateidialog durch einen privaten Browser-Dateihandle ersetzen.
  await p.evaluate(async()=>{
    const root=await navigator.storage.getDirectory();
    window.dateiProbe=await root.getFileHandle("test.json",{create:true});
    window.showSaveFilePicker=async()=>window.dateiProbe;
    await sicherungSpeichern();
  });
  const gespeichert=async()=>JSON.parse(await p.evaluate(async()=>{
    await schreibKette;
    return (await window.dateiProbe.getFile()).text();
  }));
  assert.equal((await gespeichert()).length,2);
  await p.evaluate(()=>dateiSpeichernWaehlen());
  assert.equal((await gespeichert()).length,2);
  await p.click("#leeren");
  assert.equal(await liste.count(),2);
  await p.click("#leeren");
  assert.equal(await liste.count(),0);
  assert.equal((await gespeichert()).length,0);
  await p.click("#tab0");await p.click("#textToggle");await p.fill("#import","Entscheidungskette\nFundstelle RS1234567\nRechtssatz Muster");
  await p.click("#importieren");
  assert.equal(await p.inputValue("#feld-rs"),"RS1234567");
  const [lexis,ris]=await p.evaluate(()=>{
    function probe(titel,zeilen) {
      const z=zeilen.map(text=>({text,glatt:text}));
      return dateiDeuten({titel,dateiname:"probe.pdf",zeilen:z,seiten:[z],ausBild:false});
    }
    return [probe("§ 3 ABGB | Lexis 360",["Muster 3. Aufl Mai 2021","§ 3 ABGB"]),
            probe("RIS",["Gericht","OGH","Geschäftszahl","1 Ob 60/07s","Entscheidungsdatum","26.06.2007"])];
  });
  assert.equal(lexis.w.stelle,"§ 3 ABGB");
  assert.equal(ris.w.zahl,"1 Ob 60/07s");
  assert.equal(ris.w.datum,"26.6.2007");
  assert.deepEqual(errors,[]);
  console.log("Offline, Kopierformate, Sammlung, Bearbeiten, Suche, Sicherung, Dubletten, Zotero, RDB, Lexis und RIS bestanden");
} finally { await browser.close(); }
