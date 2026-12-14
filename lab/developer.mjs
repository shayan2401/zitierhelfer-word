// Reviewed building blocks only. Model responses never become executable code.
function lexisOGH(d) {
  const lines = d.zeilen.map(z => z.glatt);
  if (lines[0] !== "Lexis 360") return null;
  const m = lines[1]?.match(/^OGH (\d{1,2})\.\s?(\d{1,2})\.\s?((?:19|20)\d\d), (\d{1,2} ?(?:Ob|ObA|ObS|Os) ?\d{1,5}\/\d\d[a-z]?)$/);
  if (!m || lines.slice(2).some(t => /^OGH \d/.test(t))) return null;
  const [,day,month,year,gz] = m;
  const date = new Date(Date.UTC(+year,+month-1,+day));
  if (date.getUTCDate() !== +day || date.getUTCMonth() !== +month-1) return null;
  return {art:"entscheidung",w:{gericht:"OGH",zahl:zahlSchreiben(gz),datum:datumKurz(m[0]),fundstellen:""},
    offen:[["fundstellen","Bitte Fundstellen im Original prüfen."]]};
}
function zakArtikel(d) {
  const lines = d.seiten.flat().map(z => z.glatt);
  if (lines[0] !== "Lexis 360" || lines.filter(t=>/Zak \d{4}\//.test(t)).length !== 1) return null;
  const m = lines[1]?.match(/^([\p{L}-]{2,45}), (.{3,180}), Zak ((?:19|20)\d{2})\/\d+, (\d{1,5})$/u);
  if (!m) return null;
  return {art:"aufsatz",w:{autor:m[1],titel:m[2],zeitschrift:"Zak",jahr:m[3],anfang:m[4],seite:""},
    offen:[["seite","Bitte Fundstelle und zitierte Seite prüfen."]]};
}
export const blocks = {lexisOGH,zakArtikel,labelled};
export function develop(html, names, templates=[]) {
  const anchor = "  return null;\n}\n\n// Wörter, bei denen die Texterkennung";
  if(html.split(anchor).length !== 2) throw Error("Import-Schnittstelle geändert");
  const parts = names.map(name=>{
    if(!Object.hasOwn(blocks,name)) throw Error("Unbekannter Baustein");
    const args=name==='labelled'?'d, '+JSON.stringify(templates):'d';
    return '  {\n    const result = ('+blocks[name].toString()+')('+args+');\n    if (result) return d.ausBild ? unsicheresMarkieren(d, result) : result;\n  }';
  });
  return html.replace(anchor,()=>parts.join('\n')+'\n'+anchor);
}

// Infer labelled fields from synthetic examples. No literal document values enter the patch.
const required={
  buch:['autor','titel','jahr'],aufsatz:['autor','titel','zeitschrift','jahr','anfang'],
  entscheidung:['gericht','datum','zahl']
};
export function infer(entries){
  const templates=[];
  for(const c of entries){
    if(c.group!=='cases'||c.file||!Object.hasOwn(required,c.expect?.art)) continue;
    const art=c.expect.art, labels={};
    for(const field of required[art]){
      const matches=c.lines.filter(t=>/^[\p{L} .-]{2,30}: .+$/u.test(t)&&t.split(': ').slice(1).join(': ')===c.expect[field]);
      if(matches.length===1) labels[field]=matches[0].split(': ')[0]+': ';
    }
    const values=Object.values(labels);
    if(new Set(values).size===required[art].length) templates.push({art,labels});
  }
  return templates;
}
function labelled(d,templates){
  const lines=d.zeilen.slice(0,12).map(z=>z.glatt);
  for(const {art,labels} of templates){
    const w=Object.fromEntries(ARTEN[art].felder.map(([k])=>[k,'']));
    for(const [key,prefix] of Object.entries(labels)){
      const matches=lines.filter(t=>t.startsWith(prefix));
      if(matches.length===1) w[key]=matches[0].slice(prefix.length).trim();
    }
    if(!Object.keys(labels).every(k=>w[k]&&w[k].length<=240)) continue;
    if(art==='entscheidung'){
      if(w.gericht!=='OGH'||!datumGueltig(w.datum)||w.zahl.match(GESCHAEFTSZAHL)?.[0]!==w.zahl) continue;
      w.zahl=zahlSchreiben(w.zahl);w.datum=datumKurz(w.datum);
    }else if(!/^(19|20)\d\d$/.test(w.jahr)||(art==='aufsatz'&&!/^\d{1,5}$/.test(w.anfang))) continue;
    return {art,w,offen:[['','Aus beschrifteten Feldern übernommen. Bitte im Original überprüfen.']]};
  }
  return null;
}
