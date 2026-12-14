import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
const {chromium} = await import(process.env.PLAYWRIGHT || "playwright");
const browser = await chromium.launch({executablePath:process.env.CHROME});
try {
  const p = await browser.newPage();
  const fehler = [];
  p.on("pageerror", e => fehler.push(e.message));
  await p.route("https://appsforoffice.microsoft.com/**", r => r.fulfill({contentType:"text/javascript", body:`
    window.Office={HostType:{Word:"Word"},context:{requirements:{isSetSupported:()=>true}},onReady:f=>setTimeout(()=>f({host:"Word"}))};
    window.note={text:"Buch Rn. 5.",load(){},search(alt){return {load(){},items:[{text:alt,insertText(neu,modus){
      if(modus==="Replace") note.text=note.text.replace(alt,neu);
    }}]}}};
    window.Word={run:f=>f({sync:async()=>{},document:{body:{footnotes:{load(){},items:[{body:note}]}}}})};
  `}));
  await p.route("https://eur-lex.europa.eu/**", r=>r.fulfill({headers:{"access-control-allow-origin":"*"},body:'<title>62016CJ0558</title><meta name="ECLI" content="ECLI:EU:C:2018:138">'}));
  await p.route("https://data.bka.gv.at/**", r=>r.abort());
  await p.goto(pathToFileURL("docs/taskpane.html").href);
  const original = JSON.parse(readFileSync(new URL("./felder-61f3ab3.json",import.meta.url)));
  assert.deepEqual(await p.evaluate(()=>JSON.parse(JSON.stringify({
    arten:ARTEN,auswahl:AUSWAHL,mehrzeilig:MEHRZEILIG
  }))),original);
  assert.equal(await p.locator("nav button").count(),4);
  await p.click("#tab1");await p.waitForSelector("#pruefer");
  await p.click("#tab2");
  for (const id of ["suche","literaturListe","judikaturListe","sichern","laden"])assert.ok(await p.isVisible("#"+id),id);
  await p.click("#tab0");
  await p.focus("#dateiKnopf");await p.keyboard.press("Tab");
  assert.equal(await p.evaluate(()=>document.activeElement.id),"textToggle");
  await p.keyboard.press("Enter");
  for(const id of ["ablage","dateiKnopf","import","importieren","art","felder"])assert.ok(await p.isVisible("#"+id),id);
  await p.click("#gear");
  await p.locator("#kiBox summary").focus();
  await p.keyboard.press("Enter");
  assert.ok(await p.isVisible("#kiSchluessel"));
  await p.keyboard.press("Enter");
  for (const breite of [280,320,360,400,480]) {
    await p.setViewportSize({width:breite,height:820});
    for(const farbe of ["hell","dunkel"]) {
      await p.emulateMedia({colorScheme:farbe==="hell"?"light":"dark"});
      await p.click("#tab0");
      assert.equal(await p.locator("#farbwahl").count(),0);
      assert.equal(await p.evaluate(()=>getComputedStyle(document.documentElement).colorScheme),"light");
      assert.equal(await p.evaluate(()=>getComputedStyle(document.body).backgroundColor),"rgb(250, 249, 245)");
      for(const [art,typ] of Object.entries(original.arten)){
        const felder=await p.evaluate(art=>{
          const auswahl=document.getElementById("art");
          auswahl.value=art;
          auswahl.dispatchEvent(new Event("change"));
          document.getElementById("beispiel").click();
          if(!document.getElementById("erst").offsetHeight || document.documentElement.scrollWidth>innerWidth)
            throw Error(art+" bei "+innerWidth+"px");
          return Array.from(document.querySelectorAll("#felder label"),label=>{
            const f=label.control;
            return [f.id.slice(5),label.textContent,f.value,f.required,f.offsetWidth>0];
          });
        },art);
        assert.deepEqual(felder,typ.felder.map(([id,label,wert,frei])=>[id,label,wert,frei!=="frei",true]),art);
      }
      await p.selectOption("#art","buch");
      if(!await p.isVisible("#beispiel"))await p.click("#extras summary");
      await p.click("#beispiel");
      await p.fill("#feld-autor","Mustermann");
      assert.match(await p.innerText("#erst"), /Mustermann/);
      if(process.env.BILDER) await p.screenshot({path:process.env.BILDER+"/"+farbe+breite+".png",fullPage:true});
    }
  }
  assert.deepEqual(await p.evaluate(()=>["29.2.2024","29.2.2025","31.4.2025","0.1.2025"].map(datumGueltig)),[true,false,false,false]);
  const teilen = z => p.evaluate(t=>zitateTeilen(t),z);
  assert.deepEqual(await teilen("OGH 1 Ob 1/20a, 2 Ob 2/21b."),["OGH 1 Ob 1/20a","OGH 2 Ob 2/21b"]);
  assert.deepEqual(await teilen("RIS-Justiz RS1234567, zuletzt OGH 26.6.2007, 1 Ob 60/07s."),["RIS-Justiz RS1234567","OGH 26.6.2007, 1 Ob 60/07s"]);
  assert.deepEqual(await teilen("Rabl, NZ 2020, 1 (5)."),["Rabl, NZ 2020, 1 (5)"]);
  assert.deepEqual(await teilen("VfGH 1.10.2020, G 1/2020, V 2/2020."),["VfGH 1.10.2020, G 1/2020, V 2/2020"]);
  assert.deepEqual(await p.evaluate(()=>["OGH 26.6.2007, 1 Ob 60/07s Rz 5","OGH 1 Ob 60/07s Pkt 3.2"].map(z=>{const e=zitatEntscheidungLesen(z);return [e.w.fundstellen,e.rest]})),[["", " Rz 5"],["", " Pkt 3.2"]]);
  await p.click("#tab0");await p.selectOption("#art","onlinekommentar");await p.click("#beispiel");await p.fill("#feld-stand","01.02.2020");await p.click("#erstellen");
  assert.match(await p.innerText("#erst"),/Stand 1\.2\.2020,/);
  await p.selectOption("#art","entscheidung");await p.click("#beispiel");await p.fill("#feld-zahl","2Ob143/19x");await p.click("#erstellen");
  assert.match(await p.innerText("#erst"),/^OGH 2 Ob 143\/19x SZ/);
  assert.deepEqual(await teilen("RIS-Justiz RS1234567; RS7654321, zuletzt OGH 1 Ob 60/07s."),["RIS-Justiz RS1234567","RIS-Justiz RS7654321","OGH 1 Ob 60/07s"]);
  const [eu,a,b] = await p.evaluate(()=>dokumentPruefen(["EuGH C-558/16, Mahnkopf, ECLI:EU:C:2018:138, Rn 2.","OGH 1.1.2020, 1 Ob 1/20a.","OGH 2.1.2020, 1 Ob 1/20a."]));
  assert.equal(eu.ris?.text,"ECLI:EU:C:2018:138");
  assert.equal(eu.stufe,"ok");
  assert.equal(a.ris,null);
  assert.match(b.befunde.join(" "),/Abweichendes Datum/);
  await p.click("#tab1");await p.click("#prueferStart");
  await p.evaluate(()=>note.text="Geändert");
  await p.click("#prueferListe button");
  assert.equal(await p.evaluate(()=>note.text),"Geändert");
  await p.evaluate(()=>note.text="Buch Rn. 5.");
  await p.click("#prueferListe button");
  assert.equal(await p.evaluate(()=>note.text),"Buch Rz 5.");
  assert.deepEqual(fehler,[]);
  console.log("Oberfläche, Beispiele, Mehrfachzitate, Online-Ausfall und Word-Korrektur bestanden.");
} finally { await browser.close(); }
