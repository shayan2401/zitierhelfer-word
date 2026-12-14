import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import vm from "node:vm";
const html=readFileSync("docs/taskpane.html","utf8");
const auszug=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
const Z=vm.runInNewContext(auszug("// ---------- 1. KLEINE HELFER","// ---------- 9.")+
  auszug("// ---------- 11. ZITAT-PRÜFER","function prueferVerbinden")+
  "\n;({ARTEN,eintraegeAus,formPruefen,zitateTeilen,zitatEntscheidungLesen,kiAnfrage})");
const A=Z.ARTEN;
const beispiel=art=>Object.fromEntries(A[art].felder.map(([k,,v])=>[k,v]));
assert.equal(A.gesetz.erst({titel:"PostG 1997",stamm:"BGBl. I Nr. 18/1998",idf:""}),"PostG 1997 BGBl I 1998/18");
assert.equal(A.verordnung.warne({nummer:"4/2015"}),"");
assert.match(A.verordnung.warne({nummer:"4/2016"}),/2016\/4/);
assert.equal(A.verordnung.folge(beispiel("verordnung")),"EU-ErbrechtsVO (EU) 650/2012 ABl L 2012/201, 107");
assert.equal(A.richtlinie.folge({...beispiel("richtlinie"),kurzname:"AufnahmeRL",nummer:"2013/33/EU",abl:"2013/180",seite:"96"}),"AufnahmeRL 2013/33/EU ABl L 2013/180, 96");
assert.match(A.richtlinie.erst(beispiel("richtlinie")),/vom 20\. Mai 2019/);
assert.match(A.verordnung.erst(beispiel("verordnung")),/vom 4\. Juli 2012/);
for (const datum of ["01.12.2015","1. 12. 2015","1.12.2015"]) {
  const text=A.entscheidung.erst({gericht:"OGH verstSen",datum,zahl:"6 Ob 179/14p",fundstellen:""});
  assert.equal(text,"OGH verstSen 1.12.2015, 6 Ob 179/14p");
  const teile=Z.zitateTeilen("OGH verstSen "+datum+", 6 Ob 179/14p.");
  assert.equal(teile.length,1);
  assert.equal(Z.zitatEntscheidungLesen(teile[0]).w.zahl,"6 Ob 179/14p");
}
assert.match(Z.kiAnfrage({seiten:[]}).system,/Christandl/);
console.log("Christandl-Rückumstellung bestanden");
