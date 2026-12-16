import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
const html=fs.readFileSync("docs/taskpane.html","utf8");
const js=html.slice(html.lastIndexOf("<script>")+8,html.lastIndexOf("</script>"));
new vm.Script(js);
assert.match(html,/id="nurAZR" checked/);
const teil=(von,bis)=>js.slice(js.indexOf(von),js.indexOf(bis,js.indexOf(von)));
for(const mit of [false,true]){
  const aufrufe=[];
  const felder=Object.fromEntries([...html.matchAll(/<[^>]*\sid="([\w-]+)"[^>]*>/g)].map(([tag,id])=>[id,{
    checked:tag.includes(" checked"),hidden:tag.includes(" hidden"),value:"",click(){return this.onclick()}
  }]));
  const ctx=vm.createContext({URL,console,AbortSignal,AbortController,setTimeout,clearTimeout,document:{getElementById:id=>felder[id]},
    fetch:async (url,opt)=>{
      aufrufe.push(new URL(url).hostname);
      if(url.startsWith("https://api.openai.com/")){
        assert.equal(JSON.parse(opt.body).messages.at(-1).content,"1. Testquelle");
        const content=JSON.stringify({art:"aufsatz",fields:[{key:"autor",value:"Testquelle",line:1}]});
        return {ok:true,json:async()=>({choices:[{message:{content}}]})};
      }
      return {ok:true,json:async()=>({OgdSearchResult:{OgdDocumentResults:{OgdDocumentReference:[]}}}),
        text:async()=>'<meta name="ECLI" content="ECLI:EU:C:2018:138">62016CJ0558'};
    }});
  vm.runInContext(teil("const dienste =","// ---------- 9.")+
    teil("const laborKI =", 'element("import").addEventListener("paste"')+
    fs.readFileSync("quelle/word/pruefer.js","utf8"),ctx);
  const run=code=>vm.runInContext(code,ctx);
  const waehlen=wert=>{
    felder.mitKI.checked=wert;felder.nurAZR.checked=!wert;
    felder.zitierwahl.onchange();
  };
  waehlen(true);
  assert.equal(felder.einrichten.hidden,false);
  assert.equal(felder.kiKnopf.hidden,true);
  felder.kiAktiv.checked=true;
  felder.anbieter.value="openai";
  felder.anbieter.selectedOptions=[{textContent:"OpenAI"}];
  felder.kiSchluessel.value="test";
  felder.modell.value="test";
  run('zuletztGelesen={seiten:[[{text:"Testquelle"}]]}');
  felder.pruefKI.checked=true;
  waehlen(true);
  assert.equal(felder.kiKnopf.hidden,false);
  felder.kiKnopf.click();
  assert.equal(felder.freigabe.hidden,false);
  waehlen(false);
  assert.equal(felder.freigabe.hidden,true);
  assert.equal(felder.kiKnopf.hidden,true);
  assert.equal(felder.pruefKI.checked,true);
  await felder.sendenKI.click();
  felder.pruefKI.checked=false;
  waehlen(mit);
  assert.equal(felder.pruefKI.checked,false);
  assert.deepEqual(aufrufe,[]);
  const ergebnis=await run('dokumentPruefen(["RIS-Justiz RS1234567.","EuGH C-558/16, Mahnkopf, ECLI:EU:C:2018:138, Rn 2.","Muster, Beispiel zur Haftung, Zak 2025, 27"])');
  assert.equal(ergebnis[1].ris.text,"ECLI:EU:C:2018:138");
  assert.deepEqual(aufrufe.sort(),["data.bka.gv.at","eur-lex.europa.eu"]);
  if(mit){
    run("formularWerte=()=>({}); vorschlagKI=e=>globalThis.vorschlag=e");
    felder.kiKnopf.click();
    assert.equal(aufrufe.length,2);
    await felder.sendenKI.click();
    assert.equal(aufrufe[2],"api.openai.com");
    assert.ok(ctx.vorschlag,felder.importMeldung.textContent);
    assert.equal(ctx.vorschlag.w.autor,"Testquelle");
  }
}
console.log("Zitierwahl, Auszug, getrennte Freigabe und simulierte RIS-/EUR-Lex-Abfragen bestanden.");
