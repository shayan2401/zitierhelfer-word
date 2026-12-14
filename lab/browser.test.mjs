import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {sourceAgent,testAgent} from './agents.mjs';
const {chromium}=await import(process.env.PLAYWRIGHT||'playwright');
const dir=fs.mkdtempSync('lab/out/test-import-');
try{
  const b=await chromium.launch({executablePath:process.env.CHROME});
  try{
    const p=await b.newPage();
    await p.setContent('<p>Gericht</p><p>OGH</p><p>Geschäftszahl</p><p>2 Ob 143/19x</p><p>Entscheidungsdatum</p><p>01.04.2020</p>');
    await p.pdf({path:dir+'/test.pdf'});
    await p.goto(pathToFileURL('lab/out/index.html').href);
    for(const width of [320,390,1100]){
      await p.setViewportSize({width,height:820});
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    }
    await p.fill('#q','lexis-ogh');
    assert.equal(await p.locator('tr[data-group]:visible').count(),1);
    await p.fill('#q','');
    await p.selectOption('#f','control');
    assert.ok(await p.locator('tr[data-group]:visible').count()>=JSON.parse(fs.readFileSync('lab/control.json')).length);
  }finally{await b.close()}
  const entries=[{file:dir+'/test.pdf',id:'probe',expect:{art:'entscheidung',gericht:'OGH'}}];
  await sourceAgent(entries);
  const [result]=await testAgent('.',entries);
  assert.ok(result.ok,result.reason);
  console.log('PDF-Import und Berichtsfilter bestanden');
}finally{fs.rmSync(dir,{recursive:true})}
