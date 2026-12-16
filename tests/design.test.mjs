import fs from 'node:fs';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import './vorschau.mjs';
const pw=await import(process.env.PLAYWRIGHT||'playwright');
const dir='lab/out/design';
fs.mkdirSync(dir,{recursive:true});
for(const engine of (process.env.ENGINES||'chromium,webkit,firefox').split(',')){
 const channel=['msedge','chrome'].includes(engine)?engine:undefined;
 const browser=await pw[channel?'chromium':engine].launch({channel,executablePath:engine==="chromium"?process.env.CHROME:undefined});
 try{
  const p=await browser.newPage({viewport:{width:390,height:780},reducedMotion:'reduce'});
  p.setDefaultTimeout(9000);
  const errors=[];
  p.on('pageerror',e=>errors.push(String(e)));
  await p.route('https://**',r=>r.abort());
  await p.goto(pathToFileURL('lab/out/et-owl-1.8-Vorschau.html').href);
  await p.waitForSelector('#protokollAnsehen');
  const btn=name=>p.getByRole('button',{name,exact:true});
  async function screen(name){
   await p.evaluate(()=>document.fonts.ready);
   for(const width of [280,320,360,390,480]){
    await p.setViewportSize({width,height:780});
    const layout=await p.evaluate(()=>{
      const body=getComputedStyle(document.body);
      const rect=document.querySelector('header').getBoundingClientRect();
      return {breite:document.documentElement.scrollWidth,bg:body.backgroundColor,innen:rect.width,
        fonts:[...document.fonts].filter(f=>f.status==="loaded").map(f=>f.family),farbe:body.getPropertyValue("--sekundaer").trim()};
    });
    assert.ok(layout.breite<=width,engine+" "+name+" "+width+"px");
    assert.equal(layout.bg,"rgb(250, 249, 245)");
    assert.equal(layout.farbe,"#484640");
    if(width!==390)continue;
    assert.ok(Math.abs(layout.innen-338)<1);
    assert.ok(layout.fonts.includes("OwlUI")&&layout.fonts.includes("OwlMark"));
    await p.evaluate(()=>{scrollTo(0,0);document.activeElement?.blur()});
    await p.mouse.move(0,0);
    for(const colorScheme of ["light","dark"]){
     await p.emulateMedia({colorScheme});
     await p.screenshot({path:dir+"/"+engine+"-"+name+"-"+colorScheme+".png",fullPage:true,animations:"disabled",caret:"hide"});
    }
   }
   await p.setViewportSize({width:390,height:780});
  }
  await screen("01-pruefung");
  assert.ok(await p.locator(".pruefung > a").evaluateAll(links=>links.length>=2&&links.every(link=>{
   const next=link.nextElementSibling;
   return !next||next.getBoundingClientRect().top>=link.getBoundingClientRect().bottom+6;
  })),engine+" Abstand zwischen Quellenlink und Folgeaktion");
  await btn("Bei Lexis 360 suchen").click();
  assert.equal(await p.inputValue("#suchtext"),'Löw "Zak 2025/196"');
  await screen("03-lexis");
  await p.selectOption("#suchziel","MANZ RDB");
  await screen("03-rdb");
  await btn("Kein Treffer oder Zugang?").click();
  await btn("Kein Treffer").click();
  await screen("08-treffer");
  await btn("Suchziel ändern").click();
  await btn("Kein Treffer oder Zugang?").click();
  await btn("Kein Zugang").click();
  await screen("08-zugang");
  await btn("Fundstelle prüfen").click();
  await p.getByLabel("Fundstelle stimmt überein").check();
  await p.fill("#direktlink","https://rdb.manz.at/test");
  await p.check("#auchBibliothek");
  await screen("04-pruefen");
  await btn("Prüfstand speichern").click();
  await p.getByText("Fundstelle bestätigt · Inhalt offen",{exact:true}).waitFor();
  await screen("04-status");
  await btn("Zurück zur Prüfung").click();
  await btn("Prüfprotokoll ansehen").click();
  await p.waitForSelector("#prueferKopieren");
  await screen("07-protokoll");
  await p.click("#tab2");await p.waitForSelector(".quellLink");await screen("05-bibliothek");
  await p.click("#tab3");await screen("07-verzeichnisse");
  await p.click("#tab0");await screen("02-azr");
  await p.check("#mitKI");await screen("02-ki");
  await p.click("#gear");await p.click("#reihenfolge summary");await screen("06-reihenfolge");
  await btn("Lexis 360 nach unten").click();
  assert.match(await p.locator('#reihenfolge li').first().innerText(),/MANZ RDB/);
  await p.click("#tab1");await p.click("#demo");
  await p.getByText("Zitat geändert · Offen",{exact:true}).waitFor();
  await screen("09-geaendert");
  assert.deepEqual(errors,[]);
  console.log(engine,"Layout und Recherche erfolgreich");
 }finally{await browser.close();}
}
