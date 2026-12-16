// Kleine DOM- und Word-Simulation, ohne echte Nutzerdaten und ohne Netz.
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import {webcrypto} from "node:crypto";
const html=fs.readFileSync("docs/taskpane.html","utf8");
const js=html.slice(html.lastIndexOf("<script>")+8,html.lastIndexOf("</script>"));
new vm.Script(js);
function teil(a,b){const i=js.indexOf(a),j=js.indexOf(b,i);assert.ok(i>=0&&j>i);return js.slice(i,j);}
const ids=new Map(),api=[],events={},lokal=new Map();
class Feld{
  constructor(tag){this.tag=tag;this.children=[];this.value=this.textContent="";this.isConnected=true;}
  set id(v){ids.set(v,this);}
  append(...els){this.children.push(...els);}
  replaceChildren(...els){this.children=els;}
  remove(){this.isConnected=false;} after(){} focus(){} select(){} scrollIntoView(){}
  addEventListener(name,fn){events[name]=fn;}
  setAttribute(name,value){this[name]=value;}
  add(o){this.append(o);}
  click(){return this.onclick(this);}
  all(){return [this,...this.children.flatMap(e=>e instanceof Feld?e.all():[])];}
  querySelectorAll(s){return this.all().filter(t=>t.tag===s||"."+t.className===s);}
  querySelector(s){return this.querySelectorAll(s)[0]||null;}
}
const get=id=>ids.get(id);
for(const m of html.matchAll(/<([a-z0-9]+)\b[^>]*\sid="([\w-]+)"[^>]*>/g)){
  const e=new Feld(m[1]);e.id=m[2];e.hidden=m[0].includes(" hidden");
}
get("checkPane").append(new Feld("h2"));
const document={getElementById:get,createElement:t=>new Feld(t),addEventListener(){},execCommand:()=>true};
let daten=null,ausfall=true;
const noten=["Löw, Kreditbearbeitungsgebühr als Nebenleistung? Zak 2025/196, 127.","RIS-Justiz RS1234567.","EuGH C-558/16, Mahnkopf, ECLI:EU:C:2018:138, Rn 2."];
const word={run:fn=>fn({sync:async()=>{},document:{
 settings:{getItemOrNullObject:()=>({isNullObject:!daten,value:daten,load(){}}),add:(k,v)=>daten=v},
 body:{footnotes:{load(){},items:noten.map(text=>({body:{text}}))}}
}})};
const ctx=vm.createContext({document,URL,console,Word:word,crypto:webcrypto,AbortSignal,AbortController,setTimeout,clearTimeout,Option:class{},TextEncoder,
 localStorage:{getItem:k=>lokal.get(k),setItem:(k,v)=>lokal.set(k,v)},
 window:{addEventListener(){},scrollTo(){},Office:{context:{ui:{openBrowserWindow:u=>api.push(u)},requirements:{isSetSupported:()=>true}}}},
 fetch:async u=>{
   api.push(new URL(u).hostname);
   if(ausfall)throw Error("Offline");
   return {ok:true,text:async()=>'<meta name="ECLI" content="ECLI:EU:C:2018:138">62016CJ0558'};
 }});
ctx.Office=ctx.window.Office;
const run=s=>vm.runInContext(s,ctx);
run(teil("const dienste =","// ---------- 9.")+js.slice(js.indexOf("// Nur die verwendete Sammlung"))+
  '\nlet currentPane=1;function showPane(n){Recherche.schliessen();currentPane=n;} verzeichnisseZeigen=()=>{};kettenZeigen=()=>{};');
const R=run("Recherche"),panel=get("recherche"),liste=get("prueferListe");
const click=async(el,text)=>{
 const b=el.all().find(x=>x.textContent===text||x["aria-label"]===text);
 assert.ok(b,text+" fehlt: "+el.all().map(x=>x.textContent).join(" | "));
 await b.click();
};
R.verbinden();
assert.equal(R.url("javascript:alert(1)"),"");
assert.equal(R.url("https://a:b@example.com/"),"");
assert.equal(R.url("http://example.com/"),"");
assert.equal(R.vorschlag("Geheimer Schriftsatz").text,"");
assert.equal(R.vorschlag("ecolex 2020/54").dienst,"MANZ RDB");
assert.equal(R.vorschlag("SWK 2020/54").dienst,"Linde Digital");
assert.equal(R.ordnen(["Google","Google","__proto__"]).length,6);
assert.equal(R.sucheURL("Lexis 360",'Löw „Zak 2025/196“'),'https://360.lexisnexis.at/search/L%C3%B6w%20%22Zak%202025%2F196%22');
await click(get("reihenfolge"),"Lexis 360 nach unten");
assert.equal(JSON.parse(lokal.get("etowl.suchziele.v1"))[0],"MANZ RDB");
run('mappe.aktiv=true;mappe.stand={id:dokId(),rev:null,quellen:[]}');
await run('prueferStarten(element("prueferStart"))');
assert.equal(run("pruefErgebnis.length"),3,get("prueferMeldung").textContent);
assert.equal(run('pruefErgebnis[1].ausfall'),"RIS");
assert.equal(run('pruefErgebnis[2].ausfall'),"EUR-Lex");
ausfall=false;
await click(liste.children[2],"Erneut versuchen");
assert.equal(api.filter(x=>x==="data.bka.gv.at").length,1);
assert.ok(run('pruefErgebnis[2].ris'));
await click(liste,"Bei Lexis 360 suchen");
assert.equal(get("suchtext").value,'Löw "Zak 2025/196"');
assert.equal(get("suchziel").value,"Lexis 360");
await click(panel,"Kein Treffer oder Zugang?");
await click(panel,"Kein Treffer");
assert.equal(get("suchtext").value,"Zak 2025/196");
await click(panel,"Suchziel ändern");
get("suchziel").value="MANZ RDB";get("suchziel").onchange();
await click(panel,"Kopieren und RDB öffnen");
assert.equal(api.at(-1),"https://rdb.manz.at/");
await click(panel,"Fundstelle prüfen");
const haken=panel.querySelectorAll("input");
haken[1].checked=true;haken[1].onchange();
assert.equal(haken[0].checked,true);
get("direktlink").value="https://rdb.manz.at/test";
await click(panel,"Prüfstand speichern");
assert.ok(daten,panel.all().map(x=>x.textContent).join(" "));
assert.ok(!daten.includes(noten[0]),"Keine vollständige Fußnote in den Einstellungen");
R.laden(JSON.parse(daten).pruefung);
assert.match(R.protokollText(),/Fundstelle bestätigt · Inhalt offen/);
assert.match(R.protokollText(),/et owl\. 1\.8/);
assert.match(R.protokollText(),/https:\/\/rdb.manz.at\/test/);
assert.ok(run("pruefErgebnis[0].werk"));
const lib=new Feld("div");
R.bibliothek(lib,run('eintraegeAus(pruefErgebnis[0].werk)'));
await click(lib,"Original öffnen");
assert.equal(api.at(-1),"https://rdb.manz.at/test");
noten[0]=noten[0].replace("127","128");
await R.abgleichen();
assert.match(R.protokollText(),/Zitat geändert/);
assert.doesNotMatch(R.protokollText(),/Fundstelle bestätigt/);
const ctrl=new AbortController();ctrl.abort();
assert.equal((await ctx.dokumentPruefen(noten,ctrl.signal)).length,0);
console.log("Recherche, Reihenfolge, Ausfälle, Einzelwiederholung, Link, Prüfstand, Änderung und Abbruch bestanden.");
