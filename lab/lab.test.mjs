import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {reserve,advise} from './openai.mjs';
import {review,legalAgent} from './agents.mjs';
import {develop} from './developer.mjs';
test('Durchlauf, Tag, Monat und Gesamtgrenze sperren vor dem Abruf',()=>{
  const day='2026-12-01';
  for(const [run,d,eur] of [['a',day,2],['b',day,5],['b','2026-12-02',50],['b','2025-01-01',150]]){
    assert.throws(()=>reserve([{run,day:d,eur}],'a',0.001,day),/Budget/);
  }
  assert.equal(reserve([],'a',2,day).pending,true);
});
test('Keine Freigabe bei Verlust, Testfehler, offenem Kontrollfall oder Stillstand',()=>{
  const ok={id:'a',ok:true,wrong:[]},bad={id:'a',ok:false,wrong:['zahl']};
  const b={...ok,id:'b'},lost={...bad,id:'b'};
  assert.ok(review([bad,b],[ok,b],[ok]).approved);
  assert.ok(!review([bad,b],[ok,lost],[ok]).approved);
  assert.ok(!review([bad],[ok],[bad]).approved);
  assert.ok(!review([ok],[ok],[ok]).approved);
  assert.ok(!review([bad,lost],[ok,{...lost,control:true}],[ok]).approved);
  assert.deepEqual(legalAgent({expect:{art:'buch',jahr:'2000'}},{art:'buch'}),['jahr']);
  assert.throws(()=>develop('  return null;\n}\n\n// Wörter, bei denen die Texterkennung',['constructor']));
});
test('OpenAI-Simulation schließt Originale und Kontrollen aus und lehnt fremde Bausteine ab',async()=>{
  fs.mkdirSync('lab/out',{recursive:true});
  const dir=fs.mkdtempSync('lab/out/mock-');
  const previous=process.env.OPENAI_API_KEY;
  process.env.OPENAI_API_KEY='test';
  try{
    const cases=[{group:'cases',lines:['synthetisch']},{group:'control',lines:['kontrolltext']},{group:'local',file:'privat.pdf',lines:['Originaltext']}];
    const query=plan=>advise(cases,cases.map(()=>({ok:false})),'run','gpt-6-luna',dir,async(url,{body})=>{
      assert.match(body,/synthetisch/);assert.doesNotMatch(body,/kontrolltext|Originaltext|privat.pdf/);
      assert.equal(JSON.parse(body).store,false);
      return Response.json({status:'completed',usage:{input_tokens:100,output_tokens:50},
        output:[{content:[{type:'output_text',text:JSON.stringify({plan,note:'Test'})}]}]});
    });
    assert.deepEqual((await query(['lexisOGH'])).plan,['lexisOGH']);
    await assert.rejects(query(['eval']),/ungültig/);
    const book=JSON.parse(fs.readFileSync(dir+'/kosten.json'));
    assert.equal(book.length,2);
    assert.ok(book.every(r=>!r.pending&&r.eur>0));
  }finally{
    fs.rmSync(dir,{recursive:true});
    if(previous===undefined)delete process.env.OPENAI_API_KEY;else process.env.OPENAI_API_KEY=previous;
  }
});
test('Lernt nur Feldbezeichnungen aus synthetischen Entwicklungsfällen', async()=>{
  const {infer}=await import('./developer.mjs');
  const data={lines:['Person: Testname','Werk: Testtitel','Jahr: 2020'],expect:{art:'buch',autor:'Testname',titel:'Testtitel',jahr:'2020'}};
  const examples=infer([{...data,group:'cases'},{...data,group:'control'},{...data,group:'local',file:'privat'}]);
  assert.deepEqual(examples,[{art:'buch',labels:{autor:'Person: ',titel:'Werk: ',jahr:'Jahr: '}}]);
});
