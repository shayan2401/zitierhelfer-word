import assert from "node:assert/strict";
import fs from "node:fs";
const pw=await import(process.env.PLAYWRIGHT||"playwright");
const engine=process.argv[2]||"chromium";
const b=await pw[engine].launch({executablePath:engine==="chromium"?process.env.CHROME:engine==="webkit"?process.env.WEBKIT:undefined});
try{
const html=fs.readFileSync("docs/taskpane.html","utf8");
const p=await b.newPage({viewport:{width:390,height:1030}});
p.setDefaultTimeout(5000);
const fehler=[];p.on("pageerror",e=>fehler.push(e.message));
const stub=`
window.Office={HostType:{Word:"Word"},context:{requirements:{isSetSupported:()=>true}},onReady:f=>f({host:"Word"})};
const key="test-doc-"+location.search;
window.cc=[];
window.fileText="[]";
window.showSaveFilePicker=async()=>{};
window.showOpenFilePicker=async()=>[{
 name:"Test.json",requestPermission:async()=>"granted",
 getFile:async()=>({text:async()=>window.fileText}),
 createWritable:async()=>({write:async data=>window.fileText=data,close:async()=>{}})
}];
window.Word={run:async fn=>fn({sync:async()=>{},document:{
 settings:{
  getItemOrNullObject(){const value=localStorage.getItem(key);return {isNullObject:value===null,value,load(){}}},
  add(k,v){if(window.fail)throw Error("read only");localStorage.setItem(key,v)}
 },
 contentControls:{load(){},items:cc},
 body:{footnotes:{load(){},items:[]}},
 getSelection:()=>({getRange(){return {}},insertFootnote(){return {body:{paragraphs:{getLast:()=>({insertText:()=>({font:{}})})}}}},
 paragraphs:{getLast:()=>({insertParagraph:()=>({insertContentControl(){
  const item={tag:"",load(){},insertHtml(html){const d=document.createElement("div");d.innerHTML=html;this.text=Array.from(d.children,x=>x.textContent).join(" ")},insertText(s){this.text=s}};
  cc.push(item);return item;
 }})})}})
}})};
`;
await p.route("**/*",route=>{
 const url=route.request().url();
 if(url.startsWith("https://owl.invalid/"))return route.fulfill({contentType:"text/html",body:html});
 if(url.includes("appsforoffice.microsoft.com"))return route.fulfill({contentType:"text/javascript",body:stub});
 return route.abort();
});
async function open(doc){
 await p.goto("https://owl.invalid/?"+doc);
 await p.waitForFunction(()=>window.owlDokument);
}
await open("A");
await p.selectOption("#art","buch");
if(!await p.isVisible("#beispiel"))await p.click("#extras summary");
await p.click("#beispiel");await p.click("#erstellen");
await p.click("[data-fussnote=erst]");
await p.waitForFunction(()=>mappe.stand.quellen.length===1);
await p.evaluate(()=>mappe.folge);
await p.click("#tab3");await p.click("[data-indokument=literatur]");
await p.evaluate(()=>mappe.folge);
assert.equal(await p.evaluate(()=>cc.length),1);
await p.evaluate(async()=>{
 const q=kopie(sammlung[0]);q.w.titel="Vertragsrecht";q.w.autor="Berger";
 dokumentErgaenzen([q]);await mappe.folge;
});
assert.match(await p.evaluate(()=>cc[0].text),/Vertragsrecht/);
await p.click("#tab2");await p.getByText("Lokal merken",{exact:true}).first().click();
await p.click("#ablageDok summary");
if(process.env.PREVIEW)await p.screenshot({path:process.env.PREVIEW});
await p.getByText("Dateiabgleich einrichten").click();
await p.getByText("Verbinden",{exact:true}).click();
await p.evaluate(()=>dateiFolge);
assert.equal(await p.evaluate(()=>JSON.parse(fileText).length),1);
await p.evaluate(async()=>{
 const q=kopie(sammlung[0]);q.w.autor="Extern";
 fileText=JSON.stringify([q]);
 privatSchreiben(sammlung);await dateiFolge;
});
assert.equal(await p.evaluate(()=>JSON.parse(fileText)[0].w.autor),"Extern");
await p.getByText("Zusammenführen",{exact:true}).click();
await p.evaluate(()=>dateiFolge);
assert.equal(await p.evaluate(()=>JSON.parse(fileText).length),3);
await p.getByText("Trennen",{exact:true}).click();
await p.evaluate(async()=>{
 cc[0].text="Eigener Text";
 dokumentErgaenzen([{typ:"judikatur",gericht:"OGH",zahl:"1 Ob 2/20a",datum:"1.2.2021",fundstellen:""}]);
 await mappe.folge;
});
assert.equal(await p.evaluate(()=>cc[0].text),"Eigener Text");
assert.match(await p.innerText("#dokStatus"),/Manuell/);
await p.evaluate(async()=>{
  await registerEinsetzen(document.querySelector("[data-indokument=judikatur]"));
});
assert.match(await p.evaluate(()=>cc[1].text),/1 Ob 2/);
await open("B");
assert.deepEqual(await p.evaluate(()=>[sammlung.length,mappe.privat.length]),[0,3]);
await p.click("#tab2");await p.click("#ablageDok summary");await p.click("#privatListe button");
await p.evaluate(()=>mappe.folge);
await open("A");
assert.equal(await p.evaluate(()=>sammlung.length),3);
await p.click("#tab2");await p.click("#vorstand");await p.click("#vorstand");
await p.evaluate(()=>mappe.folge);
assert.equal(await p.evaluate(()=>mappe.stand.quellen.length),2);
await open("B");
assert.equal(await p.evaluate(()=>sammlung.length),1);
await p.evaluate(async()=>{
 window.fail=true;sammlung=[];sammlungSpeichern();await mappe.folge;
});
assert.equal(await p.evaluate(()=>mappe.stand.quellen.length),1);
await p.evaluate(async()=>{
 window.fail=false;
 const s=JSON.parse(localStorage.getItem(key));s.rev=dokId();localStorage.setItem(key,JSON.stringify(s));
 sammlungSpeichern();await mappe.folge;
});
assert.match(await p.textContent("#dokStatus"),/Andere Fassung/);
assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem(key)).quellen.length),1);
await p.goto("https://owl.invalid/?C");
await p.waitForFunction(()=>window.owlDokument);
await p.evaluate(async()=>{
  for(let i=0;i<8;i++){
    dokumentErgaenzen([{typ:"judikatur",gericht:"OGH",zahl:"1 Ob "+(i+1)+"/20a",datum:"1.2.2021",fundstellen:""}]);
  }
  await mappe.folge;
});
assert.deepEqual(await p.evaluate(()=>[mappe.stand.quellen.length,backupLesen().length]),[8,7]);
await p.evaluate(()=>localStorage.setItem(key,"invalid"));
await p.reload();
await p.waitForFunction(()=>mappe.blockiert);
assert.equal(await p.evaluate(()=>{sammlungSpeichern();return localStorage.getItem(key)}),"invalid");
assert.deepEqual(fehler,[]);
console.log(engine,"Speicherung OK");
}finally{await b.close()}
