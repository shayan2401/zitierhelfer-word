import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
const { chromium } = await import(process.env.PLAYWRIGHT || "playwright");
const browser = await chromium.launch({executablePath:process.env.CHROME});
try {
  const p = await browser.newPage();
  await p.setContent("<title>Testquelle</title><p>Beispieltext zur lokalen Erkennung einer juristischen Quelle. OGH 2 Ob 143/19x</p>");
  const pdf = await p.pdf();
  await p.goto(pathToFileURL("quelle/zitierhelfer12.html").href);
  const text = await p.evaluate(async bytes=>{
    const d = await pdfLesen(new File([Uint8Array.from(bytes)],"Test.pdf"));
    return d.zeilen.map(z=>z.text).join(" ");
  }, [...pdf]);
  assert.match(text,/Beispieltext/);
  const bild = await p.evaluate(async()=>{
    const c=document.createElement("canvas");
    c.width=1500; c.height=240;
    const k=c.getContext("2d");
    k.fillStyle="white"; k.fillRect(0,0,c.width,c.height);
    k.fillStyle="black"; k.font="60px Arial";
    k.fillText("Literatur und Rechtsprechung",50,120);
    const d=await bildLesen(await new Promise(f=>c.toBlob(f)));
    return d.zeilen.map(z=>z.text).join(" ");
  });
  assert.match(bild,/Literatur.*Rechtsprechung/i);
  console.log("PDF und OCR mit synthetischen Testquellen bestanden.");
} finally { await browser.close(); }
