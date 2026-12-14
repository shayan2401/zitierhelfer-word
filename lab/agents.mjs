import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
export const htmlPath='quelle/zitierhelfer12.html';
export const hash=s=>createHash('sha256').update(s).digest('hex');
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
export function library(){
  const local='lab/local';
  fs.mkdirSync(local,{recursive:true});
  const entries=['cases','control'].flatMap(group=>read('lab/'+group+'.json').map(c=>({...c,group,file:null})));
  const files=fs.readdirSync(local).filter(f=>/\.(pdf|jpg|jpeg|png|txt)$/i.test(f));
  for(const name of files.sort()){
    const file=local+'/'+name;
    if(!fs.lstatSync(file).isFile()) throw Error('Nur reguläre Dateien erlaubt');
    const ref=file+'.json';
    const meta=fs.existsSync(ref)?read(ref):{};
    entries.push({file,id:'lokal-'+hash(fs.readFileSync(file)).slice(0,12),group:meta.control?'control':'local',expect:meta.expect});
  }
  if(new Set(entries.map(c=>c.id)).size!==entries.length) throw Error('Doppelte Testfälle oder identische lokale Dateien');
  for(const c of entries){
    if(c.expect===undefined && c.file) continue;
    if(c.expect!==null && (!c.expect?.art || !Object.values(c.expect).every(v=>typeof v==='string'))) throw Error('Ungültiger Sollwert '+c.id);
  }
  return entries;
}
export async function sourceAgent(entries){
  const {chromium}=await import(process.env.PLAYWRIGHT||'playwright');
  const browser=await chromium.launch({executablePath:process.env.CHROME});
  try {
    const p=await browser.newPage();
    await p.route(/^https?:/,r=>r.abort());
    await p.goto(pathToFileURL(htmlPath).href);
    for(const c of entries){
      if(!c.file || /\.txt$/i.test(c.file)){
        const lines=c.file?fs.readFileSync(c.file,'utf8').split(/\r?\n/):c.lines;
        const zeilen=lines.filter(t=>t.trim()).map(text=>({text,glatt:text.trim().replace(/\s+/g,' '),groesse:12,stuecke:[]}));
        c.doc={titel:c.title||'',dateiname:c.filename||c.file?.split('/').pop()||'test.pdf',seiten:[zeilen],zeilen,ausBild:false};
      }else{
        try{
          await p.evaluate(()=>{document.querySelector('#lab-file')?.remove();const i=document.createElement('input');i.type='file';i.id='lab-file';document.body.append(i)});
          await p.setInputFiles('#lab-file',resolve(c.file));
          c.doc=await p.evaluate(async()=>{
            const f=document.querySelector('#lab-file').files[0];
            return /\.pdf$/i.test(f.name)?pdfLesen(f):bildLesen(f);
          });
        }catch{c.decodeError=true}
      }
    }
  }finally{await browser.close()}
}
export function diagnose(c,got,wrong){
  if(c.decodeError) return 'Datei konnte nicht gelesen werden';
  if(!c.doc?.zeilen.length) return 'Kein Text extrahiert';
  if(c.expect===undefined) return 'Sollwerte fehlen';
  if(!wrong.length) return '';
  if(c.expect===null) return 'Falscher Treffer';
  if(got) return 'Abweichung bei '+wrong.join(', ');
  if(c.expect.art==='heft') return 'Mehrere Beiträge erfordern eine Auswahl';
  if(c.expect.art==='entscheidung') return 'Entscheidungskopf nicht zugeordnet';
  if(c.expect.zeitschrift==='Zak') return 'Zak-Fundstelle nicht zugeordnet';
  return 'Kein passendes Importmuster';
}
export function legalAgent(c,got){
  if(c.expect===undefined) return [];
  if(c.expect===null) return got?['art']:[];
  return Object.keys(c.expect).filter(k=>got?.[k]!==c.expect[k]);
}
export async function testAgent(dir,entries){
  const {chromium}=await import(process.env.PLAYWRIGHT||'playwright');
  const browser=await chromium.launch({executablePath:process.env.CHROME});
  try{
    const p=await browser.newPage();
    await p.route(/^https?:/,r=>r.abort());
    await p.goto(pathToFileURL(resolve(dir,htmlPath)).href);
    const results=[];
    for(const c of entries){
      let got=null,failed=!!c.decodeError;
      try{
        if(!failed) got=await p.evaluate(d=>{
          const e=dateiDeuten(d);
          if(e?.art==="heft")return {art:"heft",beitraege:String(e.items.length)};
          if(!e) return null;
          const a=ARTEN[e.art];
          const w={...Object.fromEntries(a.felder.map(([k])=>[k,''])),...e.w};
          return {...w,art:e.art,erst:a.erst(w),folge:a.folge?.(w)??''};
        },c.doc);
      }catch{failed=true}
      const wrong=legalAgent(c,got);
      const reason=failed?'Lesen oder Auswertung fehlgeschlagen':diagnose(c,got,wrong);
      results.push({id:c.id,control:c.group==='control',private:!!c.file,kind:got?.art||'–',
        ok:failed?false:c.expect===undefined?null:!reason,reason,wrong,failed,
        fingerprint:hash(JSON.stringify([c.expect,c.doc,got]))});
    }
    return results;
  }finally{await browser.close()}
}
export function review(before,after,suites){
  const regressions=before.filter((b,i)=>{
    const a=after[i];
    return !a || a.id!==b.id || a.failed || (b.ok===true && !a.ok) ||
      (b.ok===null && a.fingerprint!==b.fingerprint) || a.wrong.some(k=>!b.wrong.includes(k));
  }).map(b=>b.id);
  const improved=after.filter((a,i)=>a.ok && before[i]?.ok===false).map(a=>a.id);
  const approved=!!improved.length && !regressions.length && after.every(a=>!a.control||a.ok) &&
    suites.length>0 && suites.every(s=>s.ok);
  return {approved,regressions,improved};
}
