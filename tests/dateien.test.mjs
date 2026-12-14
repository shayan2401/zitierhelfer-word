import assert from "node:assert/strict";
const pw=await import(process.env.PLAYWRIGHT||"playwright");
const creator=await pw.chromium.launch({executablePath:process.env.CHROME});
let pdf;
try {
  const page=await creator.newPage();
  await page.setContent("<p>Lexis 360®</p><p>OGH Volltexte</p><p>OGH 3Ob15/22z</p><p>OGH · 3Ob15/22z · 2.4.2023</p>");
  pdf=await page.pdf();
} finally { await creator.close(); }
for (const name of (process.env.ENGINES||"chromium,webkit,firefox").split(",")) {
  const browser=await pw[name].launch({executablePath:{chromium:process.env.CHROME,webkit:process.env.WEBKIT}[name]});
  try {
    const p=await browser.newPage();
    const errors=[];
    p.on("pageerror",e=>errors.push(e.message));
    await p.route("https://**",route=>route.request().url()==="https://owl.invalid/"?
      route.fulfill({path:"docs/taskpane.html",contentType:"text/html"}):route.abort());
    await p.goto("https://owl.invalid/");
    await p.click("#tab2");
    await p.evaluate(bytes=>{
      const transfer=new DataTransfer();
      transfer.items.add(new File([Uint8Array.from(bytes)],"Test.pdf",{type:"application/pdf"}));
      const event=new Event("drop",{bubbles:true,cancelable:true});
      Object.defineProperty(event,"dataTransfer",{value:transfer});
      document.dispatchEvent(event);
    },[...pdf]);
    assert.ok(await p.isVisible("#capture"));
    try {
      await p.waitForFunction(()=>document.querySelector("#feld-zahl")?.value==="3 Ob 15/22z",null,{timeout:15000});
      console.log("OK",name,"PDF-Drop");
    }catch(e){console.error(name,await p.innerText("#importMeldung"),errors);process.exitCode=1}
    await p.evaluate(()=>dateienAnnehmen([new File(["invalid"],"broken.pdf",{type:"application/pdf"})]));
    assert.match(await p.innerText("#importMeldung"),/nicht öffnen/);
    await p.click("#tab1");await p.click("#tab0");
    const result=await p.evaluate(async()=>{
      const c=document.createElement("canvas");
      c.width=1500;c.height=240;
      const k=c.getContext("2d");
      k.fillStyle="white";k.fillRect(0,0,c.width,c.height);
      k.fillStyle="black";k.font="60px Arial";
      k.fillText("Literatur und Rechtsprechung",50,120);
      const data=await bildLesen(await new Promise(f=>c.toBlob(f)));
      return data.zeilen.map(z=>z.text).join(" ");
    });
    assert.match(result,/Literatur.*Rechtsprechung/i);
    assert.deepEqual(errors,[]);
    console.log("OK",name,"OCR");
  } catch(e){console.error(name,e.message.slice(0,280));process.exitCode=1}
  finally{await browser.close()}
}
