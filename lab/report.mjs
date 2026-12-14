import fs from 'node:fs';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const euro=n=>n.toLocaleString('de-AT',{minimumFractionDigits:2,maximumFractionDigits:5})+' €';
const date=t=>new Date(t).toLocaleString('de-AT',{timeZone:'Europe/Vienna',dateStyle:'medium',timeStyle:'short'});
const count=rows=>rows.filter(r=>r.ok===true).length+' / '+rows.filter(r=>r.ok!==null).length;
const state=r=>!r?'–':r.ok===null?'Ungeprüft':r.ok?'Bestanden':'Offen';
const badge=r=>'<span class="'+(r?.ok?'yes':r?.ok===false?'no':'')+'">'+state(r)+'</span>';
export function report(history,out){
  const h=history.at(-1), c=h.candidate, rows=h.baseline;
  const week=history.filter(r=>Date.parse(h.date)-Date.parse(r.date)<604800000);
  const spend=week.reduce((n,r)=>n+r.cost,0);
  const recurring=rows.filter(r=>!r.ok&&r.ok!==null&&week.filter(x=>x.baseline.some(b=>b.id===r.id&&b.reason===r.reason)).length>1);
  const summary=week.length+' Läufe in 7 Tagen · '+recurring.length+' wiederkehrende Fehler · '+euro(spend)+' KI-Kosten inkl. Reservierungen';
  fs.writeFileSync(out+'/woche.md','# Legal Code Lab · '+date(h.date)+'\n\n'+summary+'\n\n'+week.map(r=>'- '+date(r.date)+' · Bestand '+count(r.baseline)+' · Vorschlag '+count(r.candidate.after||[])+' · '+euro(r.cost)).join('\n')+'\n\nWiederkehrende Fälle · '+(recurring.map(r=>r.id).join(', ')||'keine')+'\n');
  fs.writeFileSync(out+'/index.html',`<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Legal Code Lab · Prüfbericht</title>
<style>
*{box-sizing:border-box}body{margin:0 auto;padding:0 5vw 60px;max-width:1180px;background:#fafaf7;color:#192f3b;font:15px/1.5 system-ui,sans-serif;font-variant-numeric:tabular-nums}
header,.row,nav{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
header{border-bottom:2px solid;padding:21px 0}header strong{letter-spacing:-.4px;font-size:19px}
small,p,td:last-child{color:#51616a}h1{font:normal clamp(31px,5vw,49px)/1.1 Georgia,serif;letter-spacing:-1px;margin:34px 0 8px}h2{font-size:20px;margin:0}p{margin:6px 0 18px}
nav{display:grid;grid-template-columns:repeat(4,1fr);margin:26px 0 34px;border-block:1px solid #bec7c8;padding:18px 0}
nav b{display:block;font:normal 30px Georgia,serif}nav small{display:block;margin-bottom:6px}.row{margin:28px 0 10px}
input,select{background:white;border:1px solid #aeb9bd;color:inherit;font:inherit;padding:7px;border-radius:4px;max-width:100%}input{width:160px}
table{width:100%;border-collapse:collapse;font-size:14px;text-align:left}th,td{padding:10px 8px;border-bottom:1px solid #dfe4e4;vertical-align:top}th{background:#e8eeed;font-size:13px}td:first-child{font-weight:550}
.yes{color:#076749}.no{color:#a03919}section{overflow:auto}summary{cursor:pointer;font-weight:600;padding:14px 0}details{border-bottom:1px solid #bec7c8}footer{margin-top:22px;font-size:13px}
@media(max-width:680px){nav{grid-template-columns:1fr 1fr}td,th{padding:8px 4px}table{font-size:13px}header{gap:4px}.cases th:last-child,.cases td:last-child{display:none}.mobile{display:block!important}}.mobile{display:none}
</style>
<header><strong>Legal Code &nbsp;/&nbsp; Lab</strong><small>${date(h.date)} · Wien</small></header>
<h1>Prüfung der Quellenerkennung</h1>
<p>${c.approved?'Änderung zur Durchsicht bereit. Die Produktversion blieb unverändert.':'Keine Änderung zur Übernahme freigegeben.'} ${rows.filter(r=>r.private).length} lokale Dateien · ${rows.filter(r=>!r.private).length} synthetische Fälle einschließlich Negativtests.</p>
<nav>${[['Bestand',count(rows)],['Vorschlag',c.after?count(c.after):'–'],['Regressionen im Vorschlag',c.regressions?.length??'–'],['KI-Budget im Lauf',euro(h.cost)]].map(([label,n])=>'<div><small>'+label+'</small><b>'+n+'</b></div>').join('')}</nav>
${h.lost.length||h.missing.length?'<p class="no">Neu fehlerhaft oder entfernt · '+esc([...h.lost,...h.missing].join(', '))+'</p>':''}
<div class="row"><h2>Testfälle</h2><div><input id="q" aria-label="Testfälle suchen" placeholder="Suchen"> <select aria-label="Filter" id="f"><option value="">Alle Fälle</option><option value="open">Noch offen</option><option value="gain">Verbessert</option><option value="control">Kontrollfälle</option><option value="local">Lokale Dateien</option></select></div></div>
<section><table class="cases"><thead><tr><th>Fall</th><th>Bestand</th><th>Vorschlag</th><th>Befund im Bestand</th></tr></thead><tbody>
${rows.map((r,i)=>{
const a=c.after?.[i],reason=esc(r.reason||r.kind);
return `<tr data-group="${r.control?'control':''} ${r.private?'local':''} ${!(a||r).ok?'open':!r.ok?'gain':''}"><td>${esc(r.id)}${r.control?' <small>· Kontrolle</small>':''}<small class="mobile">${reason}</small></td><td>${badge(r)}</td><td>${badge(a)}</td><td>${reason}</td></tr>`}).join('')}
</tbody></table></section>
<p><small>Geprüft werden die hinterlegten Sollfelder. Ein korrekt abgewiesener Treffer zählt als bestandener Negativtest. Fälle ohne Sollwerte zählen nicht zur Quote.</small></p>
<details><summary>Build und Regressionstests · ${count(h.checks)} im Bestand</summary>
<table><tr><th>Prüfung</th><th>Bestand</th><th>Vorschlag</th></tr>${h.checks.map((t,i)=>'<tr><td>'+esc(t.name)+'</td><td>'+badge(t)+'</td><td>'+badge(c.tests?.[i])+'</td></tr>').join('')}</table></details>
<details open><summary>Verbesserungsvorschläge</summary>
${h.plans.map(p=>'<b>'+esc(p.model)+'</b> · '+esc(p.plan.join(' + ')||'Kein Vorschlag')+' · '+(p.gain||0)+' verbessert · '+euro(p.eur||0)+'<p>'+esc(p.note)+'</p>').join('')}</details>
<details><summary>Wochenbericht</summary><p>${summary}</p>${week.slice().reverse().map(r=>date(r.date)+' · '+count(r.baseline)+' bestanden · '+euro(r.cost)+'<br>').join('')}</details>
<footer>Christandl 2026 · Quellstand ${h.source.slice(0,12)} · Word simuliert · keine Prüfung in Safari</footer>
<script>
const q=document.querySelector('#q'),f=document.querySelector('#f');
q.oninput=f.onchange=()=>document.querySelectorAll('tbody tr[data-group]').forEach(r=>r.hidden=!r.textContent.toLowerCase().includes(q.value.toLowerCase())||!r.dataset.group.includes(f.value));
</script></html>`);
}
