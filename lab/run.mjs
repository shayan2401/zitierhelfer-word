import fs from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {library,sourceAgent,testAgent,review,htmlPath,hash} from './agents.mjs';
import {advise,rates} from './openai.mjs';
import {develop,blocks,infer} from './developer.mjs';
import {report} from './report.mjs';
process.chdir(dirname(fileURLToPath(import.meta.url))+'/..');
const out='lab/out', flags=new Set(process.argv.slice(2));
const source=()=>fs.readFileSync(htmlPath,'utf8');
const read=f=>fs.existsSync(f)?JSON.parse(fs.readFileSync(f,'utf8')):[];
const save=(f,o)=>{fs.writeFileSync(f+'.tmp',JSON.stringify(o,null,2));fs.renameSync(f+'.tmp',f)};
const inputs=['quelle','tests','bauen.mjs','manifest.vorlage.xml','lab/cases.json','lab/control.json','lab/local'];
fs.mkdirSync(out,{recursive:true});
fs.mkdirSync('lab/local',{recursive:true});
function snapshot(){
  function scan(f){
    const s=fs.lstatSync(f);
    if(s.isSymbolicLink()) throw Error('Keine symbolischen Links im Testbestand');
    return s.isDirectory()?fs.readdirSync(f).sort().map(n=>scan(f+'/'+n)):[f,s.size,s.mtimeMs];
  }
  return hash(JSON.stringify([...inputs,...fs.readdirSync('lab').filter(n=>n.endsWith('.mjs')).map(n=>'lab/'+n)].map(scan)));
}
function copy(dir){
  fs.mkdirSync(dir,{recursive:true});
  for(const name of inputs.slice(0,4)) fs.cpSync(name,dir+'/'+name,{recursive:true});
}
function suites(dir) {
  const tests=[['bauen.mjs',htmlPath,'https://shayan2401.github.io/zitierhelfer-word'],
    ...['azr','zitate','ki'].map(n=>['quelle/tests/'+n+'.test.mjs','docs/taskpane.html']),
    ...['zitierstil','zitierwahl','recherche','bestand','import','word','oberflaeche','quellen','provider','ketten','speicher'].map(n=>['tests/'+n+'.test.mjs'])];
  if(fs.existsSync(dir+'/quelle/tests/lesedaten')&&fs.existsSync(dir+'/quelle/tests/erkennung-soll.json'))
    tests.push(['quelle/tests/erkennung.test.mjs','docs/taskpane.html']);
  const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>['PATH','HOME','TMPDIR','TEMP','SystemRoot','CHROME','PLAYWRIGHT','PLAYWRIGHT_BROWSERS_PATH','LD_LIBRARY_PATH'].includes(k)));
  return tests.map(args=>{
    const r=spawnSync(process.execPath,args,{cwd:dir,env,encoding:'utf8',timeout:120000});
    const ok=r.status===0;
    console.log(ok?'OK':'FEHLER',args[0]);
    if(!ok && !args[0].includes('erkennung')) console.error((r.stderr||r.stdout||String(r.error)).slice(-600));
    return {name:args[0],ok};
  });
}
function patch(oldDir,newDir){
  const r=spawnSync('git',['diff','--no-index','--',oldDir+'/'+htmlPath,newDir+'/'+htmlPath],{encoding:'utf8'});
  if(r.status!==1) throw Error('Kein Patch verfügbar');
  return r.stdout.replaceAll(oldDir+'/','').replaceAll(newDir+'/','');
}
async function run(){
  const lock=out+'/lock';
  fs.mkdirSync(lock);
  const temp=fs.mkdtempSync(out+'/work-');
  const cleanup=()=>{fs.rmSync(temp,{recursive:true,force:true});fs.rmSync(lock,{recursive:true,force:true})};
  const stop=()=>{cleanup();process.exit(130)};
  process.once('SIGINT',stop);
  process.once('SIGTERM',stop);
  try{
    const date=new Date().toISOString(), id=date.replace(/[:.]/g,'-');
    const beforeHash=snapshot(), original=source();
    const entries=library();
    await sourceAgent(entries);
    const base=temp+'/base', draft=temp+'/draft';
    copy(base);
    const baseline=await testAgent(base,entries);
    const checks=suites(base);
    const plans=[];
    if(flags.has('--ai')||flags.has('--compare')){
      for(const model of Object.keys(rates).slice(0,flags.has('--compare')?2:1)){
        try{plans.push(await advise(entries,baseline,id,model))}
        catch(error){console.error(model,error.message);plans.push({model,error:true,plan:[],note:'KI-Aufruf fehlgeschlagen. Kostenbuch prüfen.'});process.exitCode=1}
      }
    }
    const templates=infer(entries.filter((c,i)=>baseline[i].ok===false));
    const names=Object.keys(blocks).filter(n=>entries.some((c,i)=>c.group!=='control' && baseline[i].ok===false &&
      (n==='labelled'?templates.length:n==='lexisOGH'?c.expect?.art==='entscheidung':c.expect?.zeitschrift==='Zak')));
    plans.push({model:'Lokal',plan:names,note:'Regelbasierte Auswahl nach Fehlerklasse'});
    const cache=new Map();
    for(const plan of plans){
      if(!templates.length) plan.plan=plan.plan.filter(n=>n!=='labelled');
      if(!plan.plan.length) continue;
      const key=[...plan.plan].sort().join();
      if(!cache.has(key)){
        copy(draft);
        fs.writeFileSync(draft+'/'+htmlPath,develop(original,key.split(','),templates));
        const after=await testAgent(draft,entries);
        const tests=suites(draft);
        cache.set(key,{after,tests,...review(baseline,after,[...checks,...tests]),diff:patch(base,draft)});
      }
      const result=cache.get(key);
      plan.gain=result.improved.length;
      plan.pass=result.approved;
    }
    // Choose by development cases only. A failed control vetoes the winner.
    const score=x=>x.after.filter((a,i)=>!a.control&&a.ok&&!baseline[i].ok).length;
    const best=[...cache.values()].sort((a,b)=>score(b)-score(a))[0];
    if(snapshot()!==beforeHash) throw Error('Quellen während des Laufs geändert. Bitte erneut prüfen.');
    const {diff,...candidate}=best||{};
    const history=read(out+'/history.json');
    const previous=history.at(-1);
    const lost=baseline.filter(a=>a.ok===false&&previous?.baseline.some(b=>b.id===a.id&&b.ok)).map(a=>a.id);
    const missing=previous?.baseline.filter(b=>!baseline.some(a=>a.id===b.id)).map(b=>b.id)||[];
    if(lost.length||missing.length) candidate.approved=false;
    const cost=read(out+'/kosten.json').filter(x=>x.run===id).reduce((sum,x)=>sum+x.eur,0);
    const record={date,id,source:hash(original),baseline,checks,plans,candidate,lost,missing,cost};
    history.push(record);
    fs.rmSync(out+'/vorschlag.patch',{force:true});
    if(candidate.approved) fs.writeFileSync(out+'/vorschlag.patch',diff);
    save(out+'/history.json',history);
    report(history,out);
    console.log('Bericht:',resolve(out+'/index.html'),'Verbessert:',candidate.improved||[],'Zur Prüfung:',candidate.approved||false);
    for(const r of baseline.filter(x=>x.ok===false)) console.log(r.id,r.reason);
    if(checks.some(s=>!s.ok)||lost.length||missing.length||baseline.some(r=>r.failed||
      (r.ok===false && (r.private||flags.has('--strict')||!['lexis-ogh','zak-artikel','zak-heft','kontrolle-ogh','kontrolle-zak','etikett','kontrolle-etikett'].includes(r.id))))||
      best&&(!candidate.approved||candidate.tests.some(s=>!s.ok))) process.exitCode=1;
  }finally{process.off('SIGINT',stop);process.off('SIGTERM',stop);cleanup()}
}
if(flags.has('--watch')){
  // Changes to the running modules require a fresh Node process to load them.
  const childArgs=['lab/run.mjs',...process.argv.slice(2).filter(a=>a!=='--watch')];
  let last='',day='';
  for(;;){
    const state=snapshot(),today=new Date().toISOString().slice(0,10);
    if(state!==last||today!==day){
      const result=spawnSync(process.execPath,childArgs,{stdio:'inherit'});
      if(result.signal) break;
      if(result.status) console.error('Lauf mit Fehlern. Bitte Bericht und Konsole prüfen.');
      last=state;day=today;
    }
    await new Promise(r=>setTimeout(r,10000));
  }
}else await run();
