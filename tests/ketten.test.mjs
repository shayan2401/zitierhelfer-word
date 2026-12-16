import assert from "node:assert/strict";
import fs from "node:fs";
const pw=await import(process.env.PLAYWRIGHT||"playwright");
const engine=process.argv[2]||"chromium";
const b=await pw[engine].launch({executablePath:engine==="chromium"?process.env.CHROME:engine==="webkit"?process.env.WEBKIT:undefined});
try{
const p=await b.newPage({viewport:{width:390,height:1110}});
p.setDefaultTimeout(5000);
const errors=[];
p.on("pageerror",e=>errors.push(e.message));
await p.route(/^https?:/,r=>r.request().url().includes("appsforoffice.microsoft.com")?r.fulfill({contentType:"text/javascript",body:
'window.Office={HostType:{Word:"Word"},context:{requirements:{isSetSupported:()=>true}},onReady:f=>setTimeout(()=>f({host:"Word"}))};'}):r.abort());
await p.goto(new URL("../docs/taskpane.html",import.meta.url).href);
const lang="Berger, Das Rücktrittsrecht, Zak 2024, 118",kurz="Berger, Zak 2024, 118";
await p.evaluate(async ({lang,kurz})=>{
  function check(x,msg){if(!x)throw Error(msg)}
  for(let i=1;i<=120;i++){
    const a=lang+" ("+i+")",c=kurz+" ("+i+")";
    const r=kettenAnalyse([lang,"Vgl. "+a+"; "+c+"."]);
    check(r[1].neu===c&&!r[2].hinweis,"Folge "+i);
    check(kettenAnalyse([c,lang])[0].neu===a,"Erst "+i);
  }
  for(const n of [10,100,500,1000]){
    const a=kettenAnalyse(Array(n).fill(lang));
    check(a.filter(f=>f.neu===kurz).length===n-1,"Last "+n);
  }
  check(!kettenAnalyse([kurz,lang])[1].neu,"Einzigen Vollbeleg behalten");
  const heft=lang.replace("2024","2024/83");
  check(kettenAnalyse(["12) "+heft,heft])[1].neu===kurz.replace("2024","2024/83"),"Heftnummer");
  const buch="Huber, Kaufrecht3 (2022) Rz 8";
  check(kettenAnalyse([buch,buch.replace("8","11")])[1].neu==="Huber, Kaufrecht3 Rz 11","Buch");
  check(!kettenAnalyse([buch,buch.replace("3","4")])[1].neu,"Auflage");
  const komm="Mayr in Huber (Hrsg), Kommentar zum ABGB7 (2023) § 932 ABGB Rz 3";
  check(kettenAnalyse([komm,komm])[1].neu==="Mayr in KBB7 § 932 ABGB Rz 3","KBB");
  check(kettenAnalyse([lang,lang.replace("Das","Ein"),kurz])[2].optionen.length===2,"Ambiguität");
  check(!kettenAnalyse([kurz])[0].neu,"Unbekannt");
  check(!kettenAnalyse(["OGH 3. 4. 2020, 1 Ob 2/20a"])[0].hinweis,"Judikatur");
  window.notes=[lang+" (120).",kurz+" (121).","Vgl. "+lang+" (124).",buch,buch.replace("8","17")];
  window.cursor=2;
  window.Word={run:async fn=>fn({sync:async()=>{},document:{
    getSelection:()=>({getRange:()=>({}),insertFootnote(){
      window.runs=[];
      return {body:{paragraphs:{getLast:()=>({insertText(t){runs.push(t);return {font:{}}}})}}};
    }}),
    body:{footnotes:{load(){},items:notes.map((_,i)=>({
      reference:{compareLocationWith:()=>({value:i<cursor?"Before":"After"}),select(){window.nav=i}},
      body:{get text(){return notes[i]},search(raw){
        let start=notes[i].indexOf(raw);
        const hit={text:raw,font:{},insertText(t,m){notes[i]=notes[i].slice(0,start)+t+notes[i].slice(start+(m==="Replace"?raw.length:0));start+=t.length;return hit}};
        return {load(){},items:Array(notes[i].split(raw).length-1).fill(hit)};
      }}
    }))}}
  }})};
  const q=werkLesen(lang);
  check((await Word.run(c=>ratLesen(c,q))).startsWith("Folge"),"Cursor nach");
  cursor=0;check((await Word.run(c=>ratLesen(c,q))).startsWith("Erst"),"Cursor vor");
  const alt=notes.slice();alt[0]="anders";
  check(await ketteAktion(alt,3,kettenAnalyse(notes)[2]).then(()=>false,()=>true),"Veraltet");
  const doppelt=[lang,lang+"; "+lang],orig=notes;
  window.notes=doppelt;
  check(await ketteAktion(doppelt,2,kettenAnalyse(notes)[1]).then(()=>false,()=>true),"Doppelt");
  window.notes=orig;
},{lang,kurz});
await p.evaluate(({lang,kurz})=>{
  window.cursor=2;
  aktuellesZitat=werkLesen(lang);
  element("erst").textContent=lang;element("folge").textContent=kurz;
  element("erstBox").hidden=false;
  empfehlungPlanen();
},{lang,kurz});
await p.waitForFunction(()=>!element("rat").hidden&&element("rat").textContent.includes("Folgezitat"));
await p.evaluate(()=>alsFussnote(document.querySelector("[data-fussnote=folge]")));
assert.equal(await p.evaluate(()=>runs.join("")),kurz);
await p.click("#tab1");await p.click("#prueferStart");
await p.waitForSelector("#ketten article");
if(process.env.PREVIEW){
  await p.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>setTimeout(r,350));scrollTo(0,0)});
  await p.screenshot({path:process.env.PREVIEW});
}
await p.locator("#ketten article").first().getByText("Erste Stelle · Fn 1").click();
assert.equal(await p.evaluate(()=>nav),0);
await p.locator("#ketten article").first().getByText("Übernehmen").click();
assert.equal(await p.evaluate(()=>notes[2]),"Vgl. "+kurz+" (124).");
assert.equal(await p.locator("#ketten article").count(),1);
if(process.env.LOCAL_EXTRACTS){
 const files=JSON.parse(fs.readFileSync(process.env.LOCAL_EXTRACTS));
 console.log(await p.evaluate(files=>files.map(lines=>{
 const a=kettenAnalyse(lines);
 const pairs=a.filter(f=>f.id&&f.voll).map(f=>kettenAnalyse([f.raw,f.raw]));
 if(pairs.some(pair=>!pair[1]?.neu||kettenAnalyse([pair[0].raw,pair[1].neu])[1].hinweis))throw Error("Wiederholung");
 return [lines.length,a.length,a.filter(f=>f.id).length,a.filter(f=>f.hinweis).length,a.filter(f=>f.neu).length];
 }),files));
}
assert.deepEqual(errors,[]);
console.log(engine,"OK");
}finally{await b.close()}
