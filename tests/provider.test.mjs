import assert from "node:assert/strict";
import fs from "node:fs";
const pw=await import(process.env.PLAYWRIGHT||"playwright");
const engine=process.env.PROVIDER_BROWSER||"chromium";
const browser=await pw[engine].launch({executablePath:{webkit:process.env.WEBKIT,chromium:process.env.CHROME}[engine]});
const headers={"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"POST,GET,OPTIONS"};
const txt="Muster\nBeispiel zur Haftung\nZak 2025, 27";
const answer={art:"aufsatz",fields:[["autor","Muster",1],["titel","Beispiel zur Haftung",2],["zeitschrift","Zak",3],["jahr","2025",3],["anfang","27",3],["seite","99",3]].map(([key,value,line])=>({key,value,line}))};
try {
 const p=await browser.newPage({viewport:{width:384,height:1100},reducedMotion:"reduce"});
 p.setDefaultTimeout(5000);
 const errors=[],calls=[];
 p.on("pageerror",e=>errors.push(e.message));
 let mode=200;
 await p.route("**/*",r=>{
   const req=r.request(),url=new URL(req.url());
   if(url.host==="owl.invalid")return r.fulfill({path:"docs/taskpane.html",contentType:"text/html"});
   if(url.host==="appsforoffice.microsoft.com")return r.fulfill({contentType:"text/javascript",body:'window.Office={HostType:{Word:"Word"},context:{requirements:{isSetSupported:()=>true}},onReady:f=>f({host:"Word"})}'});
   if(req.method()==="OPTIONS")return r.fulfill({headers,status:204});
   const data=req.postDataJSON();
   calls.push({url,headers:req.headers(),data});
   if(mode==="offline")return r.abort();
   const payload=mode==="bad"?"kein JSON":JSON.stringify(data&&JSON.stringify(data).includes("Liste liefere")?{zitate:[{...answer,nr:1,fields:answer.fields.map(f=>({...f,line:1}))}]}:answer);
   return r.fulfill({headers,status:typeof mode==="number"?mode:200,json:!data?{data:[{id:"test-model"}]}:url.host==="api.anthropic.com"?{stop_reason:"end_turn",content:[{type:"text",text:payload}]}:{choices:[{finish_reason:"stop",message:{content:payload}}]}});
 });
 await p.goto("https://owl.invalid/");
 await p.evaluate(()=>{localStorage.setItem("zitierhelfer-claude-schluessel","legacy-test")});
 await p.reload();
 assert.equal(await p.evaluate(()=>localStorage.getItem("zitierhelfer-claude-schluessel")),null);
 assert.deepEqual(await p.evaluate(()=>{
   const lines=[{text:"Dummy"},{text:"Muster 2028 31.2.2025 12345",seite:7}];
   const check=(art,key,value)=>pruefeKI({art,fields:[{key,value,line:2}]},lines);
   return [check("entscheidung","datum","31.2.2025"),check("entscheidung","zahl","Muster"),
     check("aufsatz","anfang","23"),check("unbekannt","autor","Muster"),
     check("aufsatz","autor","Muster").beleg.autor.seite];
 }),[null,null,null,null,7]);
 await p.click("#gear");await p.click("#kiBox summary");await p.check("#kiAktiv");
 for(const [id,host] of Object.entries({openai:"api.openai.com",anthropic:"api.anthropic.com",google:"generativelanguage.googleapis.com",mistral:"api.mistral.ai",eigen:"test.invalid"})){
   await p.selectOption("#anbieter",id);
   if(id==="eigen")await p.fill("#basis","https://test.invalid/v1");
   assert.equal(await p.inputValue("#kiSchluessel"),"");
   await p.fill("#kiSchluessel","mock-key");await p.click("#testen");
   await p.waitForFunction(()=>document.querySelector("#modelle").options.length===1);
   await p.fill("#modell","test-model");
   assert.equal(calls.at(-1).url.host,host);
   assert.ok(calls.at(-1).url.pathname.endsWith("/models"));
   assert.equal(calls.at(-1).headers[id==="anthropic"?"x-api-key":"authorization"],id==="anthropic"?"mock-key":"Bearer mock-key");
   if(process.env.SHOTS&&id==="openai")await shot("settings");
   await p.click("#tab0");
   await p.check("#mitKI");
   if(!await p.isVisible("#import"))await p.click("#textToggle");
   await p.evaluate(()=>felderZeigen());
   await p.fill("#import",txt);
   const count=calls.length;
   await p.click("#importieren");await p.click("#kiKnopf");
   assert.equal(calls.length,count);
   await p.click("#sendenKI");await p.waitForFunction(()=>!liestGerade);
   assert.equal(calls.length,count+1);
   assert.ok(calls.at(-1).url.pathname.endsWith(id==="anthropic"?"/messages":"/chat/completions"));
   assert.equal(calls.at(-1).data.model,"test-model");
   assert.equal(await p.inputValue("#feld-autor"),"Muster");
   assert.equal(await p.inputValue("#feld-seite"),"");
   assert.equal(await p.locator(".kiBeleg").count(),5);
   assert.ok(await p.evaluate(()=>document.querySelector("#sammeln").getBoundingClientRect().top<document.querySelector("#erstBox").getBoundingClientRect().top));
   await p.click(".kiBeleg summary");
   assert.match(await p.innerText(".kiBeleg p"),/Muster/);
   if(process.env.SHOTS&&id==="openai")await shot("fields");
   await p.click(".kiBeleg button");
   assert.equal(await p.locator(".kiBeleg").count(),4);
   await p.fill("#feld-autor","Eigener Wert");
   await p.click("#kiKnopf");await p.click("#sendenKI");await p.waitForFunction(()=>!liestGerade);
   assert.equal(await p.inputValue("#feld-autor"),"Eigener Wert");
   assert.match(await p.innerText(".kiBeleg summary"),/Abweichung/);
   await p.click("#gear");
   console.log(id,"OK");
 }
 const before=calls.length;
 await p.evaluate(()=>dokumentPruefen(["Muster, Beispiel zur Haftung, Zak 2025, 27"]));
 assert.equal(calls.length,before);
 await p.check("#pruefKI");
 const result=await p.evaluate(async()=>kiZerlegen(["Muster, Beispiel zur Haftung, Zak 2025, 27"],gespeicherterSchluessel()));
 assert.equal(result[0].w.jahr,"2025");
 await p.click("#tab0");
 for(const [failure,pattern] of [[401,/Zugriff/],[429,/Limit|limit/],[503,/503/],["bad",/ungültig/],["offline",/Verbindung/]]){
   mode=failure;await p.click("#kiKnopf");await p.click("#sendenKI");
   await p.waitForFunction(()=>!liestGerade);
   assert.match(await p.innerText("#importMeldung"),pattern);
   assert.equal(await p.inputValue("#feld-autor"),"Eigener Wert");
 }
 await p.click("#gear");
 assert.ok(!await p.evaluate(()=>JSON.stringify([localStorage,sessionStorage]).includes("mock-key")));
 await p.fill("#basis","http://test.invalid/v1");
 assert.equal(await p.inputValue("#kiSchluessel"),"");
 await p.fill("#kiSchluessel","mock-key");await p.click("#testen");
 assert.match(await p.innerText("#kiStatus"),/HTTPS/);
 await p.click("#entfernen");assert.equal(await p.inputValue("#kiSchluessel"),"");
 await p.reload();assert.equal(await p.inputValue("#kiSchluessel"),"");
 assert.deepEqual(errors,[]);
 console.log("OK Belege, Konflikte, Freigabe, Dokumentprüfung, Fehler und Sitzungsende");
 async function shot(name){
   await p.evaluate(async()=>{document.activeElement.blur();scrollTo(0,0);await document.fonts.ready});
   await p.mouse.move(0,0);await p.screenshot({path:process.env.SHOTS+"/"+name+".png",animations:"disabled",fullPage:true});
 }
}finally{await browser.close()}
