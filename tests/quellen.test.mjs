import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
const {chromium}=await import(process.env.PLAYWRIGHT||"playwright");
const browser=await chromium.launch({executablePath:process.env.CHROME});
try{
 const p=await browser.newPage({viewport:{width:390,height:1030}});
 p.setDefaultTimeout(6000);
 const errors=[];
 p.on("pageerror",e=>errors.push(e.message));
 await p.route(/^https?:/,r=>r.abort());
 await p.setContent("<p>Lexis 360®</p><p>OGH Volltexte</p><p>OGH 3Ob15/22z</p><p>OGH · 3Ob15/22z · 2.4.2023</p>");
 const pdf=await p.pdf();
 await p.goto(pathToFileURL("quelle/zitierhelfer12.html").href);
 await p.setInputFiles('#dateiWahl',{name:'Probe.pdf',mimeType:'application/pdf',buffer:pdf});
 await p.waitForFunction(()=>document.querySelector('#feld-zahl')?.value==='3 Ob 15/22z');
 await p.click('#erstellen');
 assert.equal(await p.innerText('#erst'),'OGH 2.4.2023, 3 Ob 15/22z.');
 await p.click("#textToggle");const input=async lines=>{await p.fill('#import',lines.join('\n'));await p.click('#importieren')};
 await input(['Zak 2025 Heft 3','Inhaltsverzeichnis','Kern, Neue Fristen, Zak 2025/17, 18','Berger, Das Erbrecht, Zak 2025/18, 19']);
 await p.selectOption('#auswahlBeitrag','1');
 assert.equal(await p.inputValue('#feld-autor'),'Berger');
 await input(['Lexis 360®','Zak - Zivilrecht aktuell','Neue Fragen zur Gewährleistung','Thema · Mag. Anna Beispiel · Zak 2025/14 · Zak 2025, 27 · Heft 2']);
 assert.equal(await p.inputValue('#feld-autor'),'Beispiel');
 await p.fill('#feld-seite','29');await p.click('#erstellen');
 assert.match(await p.innerText('#erst'),/27 \(29\)/);
 assert.ok(await p.isHidden('#beitraege'));
 assert.equal(await p.evaluate(()=>kennungen("ISBN 978-3-16-148410-0").isbn),'9783161484100');
 assert.equal(await p.evaluate(()=>kennungen("ISBN 978-3-16-148410-2").isbn),null);
 assert.equal(await p.evaluate(()=>belegteFelder({art:"buch",fields:[{key:"jahr",value:"2009",line:1}]},["2026"])),null);
 for(const width of [320,390,620]){
  await p.setViewportSize({width,height:1100});
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }
 assert.deepEqual(errors,[]);
 if(process.env.VORSCHAU){
  await p.setViewportSize({width:400,height:1120});
  await p.evaluate(()=>{document.activeElement.blur();scrollTo(0,0)});
  await p.mouse.move(0,0);
  await p.waitForTimeout(350);
  await p.screenshot({path:process.env.VORSCHAU});
 }
 console.log("PDF, Heftauswahl, Text, Kennungen und Feldbelege bestanden");
}finally{await browser.close()}
