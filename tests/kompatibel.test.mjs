import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {PNG}=require("pngjs");
function bildvergleich(a,b) {
  const x=PNG.sync.read(a), y=PNG.sync.read(b);
  assert.deepEqual([x.width,x.height],[y.width,y.height]);
  let anders=0;
  // Winzige Kanalabweichungen an geglätteten Rundungen ignorieren.
  for(let i=0;i<x.data.length;i+=4){
    for(let k=0;k<4;k++)if(Math.abs(x.data[i+k]-y.data[i+k])>3){anders++;break}
  }
  assert.equal(anders,0,"Abweichende Pixel: "+anders);
}
const pw = await import(process.env.PLAYWRIGHT || "playwright");
const html = fs.readFileSync("docs/taskpane.html","utf8");
const manifest = fs.readFileSync("manifest.xml","utf8");
assert.doesNotMatch(html,/farbwahl|prefers-color-scheme|data-farbe|zitierhelfer-farbe/);
assert.equal(manifest.match(/taskpane\.html\?v=130"/g)?.length,3);
const panes=["capture","checkPane","library","lists"];
const profiles=["1.1","1.3","1.4","1.5","offline","delayed","broken","storage","legacy"];
async function check(engine){
  const executablePath={chromium:process.env.CHROME,webkit:process.env.WEBKIT}[engine];
  const channel=["chrome","msedge"].includes(engine)?engine:undefined;
  const browser=await (channel?pw.chromium:pw[engine]).launch({executablePath,channel});
  console.log(engine,browser.version());
  try {
    for(const mode of profiles){
      const p=await browser.newPage({viewport:{width:384,height:1024},colorScheme:"dark",reducedMotion:"reduce"});
      const errors=[];
      p.on("pageerror",e=>errors.push(e.message));
      p.setDefaultTimeout(5000);
      await p.addInitScript(mode=>{
        if(mode==="storage")Object.defineProperty(window,"localStorage",{get(){throw new Error("blocked")}});
        if(mode==="legacy"){
          window.matchMedia=()=>({matches:false,addListener(){}});
          Element.prototype.replaceChildren=undefined;
          Object.hasOwn=undefined;
          window.structuredClone=undefined;
          String.prototype.matchAll=undefined;
          window.DecompressionStream=undefined;
        }
      },mode);
      const level=Number(mode)||1.5;
      await p.route("**/*",route=>{
        const url=route.request().url();
        if(url==="https://owl.invalid/")return route.fulfill({contentType:"text/html",body:html});
        if(!url.includes("appsforoffice.microsoft.com")||mode==="offline")return route.abort();
        return route.fulfill({contentType:"text/javascript",body:`
          window.Office={HostType:{Word:"Word"},context:{requirements:{isSetSupported:(s,v)=>s==="WordApi"&&Number(v)<=${level}}},
          onReady(fn){if("${mode}"==="broken")throw Error("Office");
          window.connect=()=>fn({host:"Word"});if("${mode}"!=="delayed")window.connect()}};
          window.Word={run:()=>Promise.reject(Error("Abbruch"))};`});
      });
      try{
        await p.goto("https://owl.invalid/");
        assert.equal(await p.evaluate(()=>window.owlBereit),true,errors.join(","));
        assert.equal(await p.isVisible("#startInfo"),["offline","storage","broken"].includes(mode));
        for(const i of [1,2,3,0]){
          await p.click("#tab"+i);
          assert.equal(await p.getAttribute("#tab"+i,"aria-current"),"page");
          assert.ok(await p.isVisible("#"+panes[i]));
        }
        await p.click("#gear");assert.ok(await p.isVisible("#settings"));await p.click("#gear");
        if(mode==="delayed")await p.evaluate(()=>window.connect());
        const connected=!["offline","broken"].includes(mode);
        await p.click("#tab1");
        await p.evaluate(()=>document.dispatchEvent(new Event("paste")));
        assert.equal(await p.isVisible("#manuell"),!connected||level<1.5);
        assert.equal(await p.isVisible("#pruefer"),connected);
        assert.equal(await p.locator("#checkPane h2:visible").count(),1);
        await p.click("#tab0");
        await p.selectOption("#art","aufsatz");
        await p.click("#extras summary");await p.click("#beispiel");await p.click("#extras summary");
        const btn=p.locator("[data-fussnote=erst]");
        assert.equal(await btn.isVisible(),connected);
        if(connected)assert.equal(await btn.isEnabled(),level>=1.5);
        if(mode==="legacy"){
          await p.evaluate(()=>dateienAnnehmen([new File(["x"],"x.pdf",{type:"application/pdf"})]));
          assert.match(await p.innerText("#importMeldung"),/Text einfügen/);
          await p.click("#tab2");await p.click("#tab0");
        }
        if(mode==="1.5"){
          await p.evaluate(async()=>{await document.fonts.ready;document.activeElement.blur();scrollTo(0,0)});
          await p.mouse.move(0,0);
          const dark=await p.screenshot({animations:"disabled",caret:"hide"});
          await p.emulateMedia({colorScheme:"light"});
          const light=await p.screenshot({animations:"disabled",caret:"hide"});
          bildvergleich(dark,light);
          if(process.env.REFERENZ && engine==="chromium"){
            for(const [k,v] of Object.entries({autor:"Muster",titel:"Die Haftung beim Kauf",zeitschrift:"Zak",jahr:"2025",anfang:"27",seite:"29"}))await p.fill("#feld-"+k,v);
            await p.evaluate(()=>{document.activeElement.blur();scrollTo(0,0)});
            bildvergleich(fs.readFileSync("tests/referenz-384.png"),await p.screenshot({animations:"disabled",caret:"hide"}));
          }
          await btn.click();
          await p.waitForFunction(()=>document.querySelector("[data-fussnote=erst]").textContent.includes("Abbruch"));
          assert.ok(await btn.isEnabled());
        }
        assert.deepEqual(errors,[]);
        console.log("OK",engine,mode);
      }catch(e){console.error(engine,mode,errors,e.message.slice(0,280));process.exitCode=1}
      finally{await p.close()}
    }
  }finally{await browser.close()}
}
for(const engine of (process.env.ENGINES||"chromium,webkit,firefox").split(","))await check(engine);
