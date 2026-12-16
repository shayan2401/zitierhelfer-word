// Lokaler Index pro Durchlauf. Fundstellen sind keine Werkidentität.
function belegText(html) {
  const box=document.createElement("span");
  box.innerHTML=html;
  return box.textContent;
}
function werkNorm(s) {
  return s.normalize("NFC").replace(/\s+/g," ").trim().toLowerCase();
}
function belegTeile(text) {
  let tiefe=0, start=0, teile=[];
  for(let i=0;i<=text.length;i++){
    const c=text[i];
    if(c==="("||c==="[") tiefe++;
    if(c===")"||c==="]") tiefe=Math.max(0,tiefe-1);
    if(i===text.length||(!tiefe&&c===";")){
      const raw=text.slice(start,i).replace(/^[\s\u0002]*(?:\d{1,3}\)\s*|\d{1,3}\s+(?=[A-ZÄÖÜ]))?/,"").replace(/^[\s\u0002]*(?:(?:vgl\.?|siehe|s\.|auch|ebenso|so)\s+)*/i,"").trim().replace(/\.$/,"");
      if(raw) teile.push(raw);
      start=i+1;
    }
  }
  return teile;
}
function belegBasis(raw){
  const m=raw.match(/\s+(\(\d+[\w –.,-]*\)|(?:§§?|Art\.?)\s*\d.*|(?:Rz|Rn\.?|S\.|Rz\.)\s*\d[\w\s.,–/-]*|\d+[a-z]?(?:\s+ff?)?)$/);
  if(!m || /^\(\d{4}\)$/.test(m[1])) return [raw,""];
  return [raw.slice(0,m.index),m[1]];
}
function werkLesen(raw){
  const s=raw.replace(/\s+/g," ");
  if(/^(?:OGH|VfGH|VwGH|EuGH|OLG|RIS|BGH|LG|EGMR|§|Art\b)/i.test(s)) return;
  let m=s.match(/^([\p{L}][\p{L}.'’/ -]{0,65}), (.+), ([\p{L}][\p{L}.-]{1,24}) (\d{4}(?:\/\d+)?), (\d+)(?: \((\d+[\w .,–-]*)\))?$/u);
  if(m) return {art:"aufsatz",w:{autor:m[1],titel:m[2],zeitschrift:m[3],jahr:m[4],anfang:m[5],seite:m[6]||""}};
  m=s.match(/^([\p{L}][\p{L}.'’/ -]{0,65}?)(?: in (.+?) \(Hrsg\))?, (.+?) \((\d{4})\) (.+)$/u);
  if(!m||belegBasis(s)[0]!==s.slice(0,-m[5].length-1)) return;
  const kbb=m[2]&&/^Kommentar zum ABGB\d*$/.test(m[3]);
  return {art:kbb?"kbb":m[2]?"kommentar":"buch",w:{autor:m[1],hrsg:m[2]||"",titel:m[3],kurztitel:"",auflage:kbb?m[3].slice(18):"",jahr:m[4],stelle:m[5]}};
}
function kettenAnalyse(texte, bestand=sammlung, wahl=new Map()){
  const index=new Map(), werke=new Map(), erste=new Map(), fund=[];
  function eintragen(q){
    if(!q||!q.w||!q.w.autor||!ARTEN[q.art]?.folge) return;
    const w={...q.w}, art=q.art;
    if("stelle" in w) w.stelle="";
    if("seite" in w) w.seite="";
    let lang,kurz;
    try{
      lang=belegText(ARTEN[art].erst(w)).trim();
      kurz=belegText(ARTEN[art].folge(w)).trim();
    }catch(_){return;}
    const id=werkNorm(lang);
    if(!lang||!kurz||id===werkNorm(kurz)) return;
    if(!werke.has(id)) werke.set(id,{art,w,lang,kurz,id});
    for(const [form,voll] of [[lang,true],[kurz,false]]){
      const key=werkNorm(form);
      if(!index.has(key)) index.set(key,new Map());
      index.get(key).set(id,voll);
    }
  }
  bestand.forEach(eintragen);
  texte.forEach((text,i)=>belegTeile(text).forEach(raw=>{
    eintragen(werkLesen(raw));
    fund.push({raw,fn:i+1,n:fund.length});
  }));
  for(const f of fund){
    let [basis,pin]=belegBasis(f.raw);
    if(index.has(werkNorm(f.raw))) {basis=f.raw;pin="";}
    const ids=index.get(werkNorm(basis));
    if(!ids){
      if(/^(?:vgl\.? |siehe )?(?:[\p{L}./’-]+, )?[\p{L}.-]+ \d{4}\/\d+(?:,|$)/iu.test(f.raw)) f.hinweis="Fundstelle ohne eindeutiges Werk";
      if(/^[\p{L}][\p{L}.'’/ -]{0,65}, (?:[\p{L}.-]+ \d{4}(?:\/\d+)?, \d+|.+ (?:Rz|Rn\.?) \d+)|^[\p{L}./’-]+ in [\p{L}./’0-9 -]+(?:, .+)? §\s*\d.+Rz \d+/u.test(f.raw)&&!/^(?:OGH|VfGH|VwGH|EuGH|OLG|RIS|BGH|LG|EGMR)\b/.test(f.raw))
        f.hinweis="Kein eindeutiger Vollbeleg";
      continue;
    }
    const id=ids.size===1?[...ids.keys()][0]:wahl.get(f.n);
    if(!ids.has(id)){
      f.optionen=[...ids.keys()].map(k=>werke.get(k));
      f.hinweis="Mehrere Werke passen";continue;
    }
    const q=werke.get(id), voll=ids.get(id);
    f.id=id; f.voll=voll; f.erste=erste.get(id)?.fn;
    if(!f.erste) erste.set(id,f);
    if(voll&&!erste.get(id).voll){f.hinweis="Zuerst den Erstbeleg vervollständigen";continue;}
    if(voll===!f.erste) continue;
    const w={...q.w};
    if("seite" in w && /^\(.+\)$/.test(pin)) w.seite=pin.slice(1,-1);
    else if("stelle" in w && pin&&!pin.startsWith("(")) w.stelle=pin;
    else if(pin||"stelle" in w){f.hinweis="Fundstelle prüfen";continue;}
    if(voll&&index.get(werkNorm(q.kurz)).size>1){f.hinweis="Kurzform mehrdeutig";continue;}
    const schema=ARTEN[q.art];
    const vorher=belegText((voll?schema.erst:schema.folge)(w));
    if(werkNorm(vorher)!==werkNorm(f.raw)){f.hinweis="Schreibweise prüfen";continue;}
    f.html=(voll?schema.folge:schema.erst)(w);
    f.neu=belegText(f.html).trim();
    f.hinweis=voll?"Folgezitat empfohlen":"Erstzitat erforderlich";
  }
  return fund;
}

async function notenLesen(ctx){
  const noten=ctx.document.body.footnotes;
  noten.load("items/body/text");
  await ctx.sync();
  return noten.items;
}
async function ketteAktion(texte,fn,f){
  return Word.run(async ctx=>{
    const noten=await notenLesen(ctx);
    function validieren(){
      if(noten.length!==texte.length||noten.some((n,i)=>n.body.text!==texte[i]))
        throw Error("Dokument geändert. Bitte erneut prüfen.");
    }
    validieren();
    const note=noten[fn-1];
    if(!f){note.reference.select();await ctx.sync();return;}
    if(f.raw.length>250||/[\r\n^]/.test(f.raw)) throw Error("Bitte diese Stelle von Hand ändern.");
    const hits=note.body.search(f.raw,{matchCase:true,matchWildcards:false});
    hits.load("items/text");
    ctx.document.body.footnotes.load("items/body/text");
    await ctx.sync();
    validieren();
    if(hits.items.length!==1||hits.items[0].text!==f.raw) throw Error("Treffer nicht eindeutig. Bitte von Hand ändern.");
    const box=document.createElement("span");
    box.innerHTML=f.html;
    let range=hits.items[0], mode="Replace";
    for(const s of stuecke(box)){
      range=range.insertText(s.text,mode);
      range.font.italic=s.i;range.font.superscript=s.sup;
      mode="After";
    }
    await ctx.sync();
    return (await notenLesen(ctx)).map(n=>n.body.text);
  });
}
function kettenZeigen(texte,wahl=new Map(),filter="Hinweise"){
  const ziel=element("ketten"), start=element("prueferStart");
  const alle=kettenAnalyse(texte,sammlung,wahl), erkannt=alle.filter(f=>f.id), probleme=alle.filter(f=>f.hinweis);
  ziel.replaceChildren();ziel.hidden=!alle.length;
  function feld(tag,text,parent=ziel){
    const x=document.createElement(tag);x.textContent=text;parent.append(x);return x;
  }
  feld("strong","Erst- und Folgezitate");
  feld("p",erkannt.length+" zugeordnet · "+probleme.length+" Hinweise · "+alle.filter(f=>!f.id&&!f.hinweis).length+" weitere Belege ohne Zuordnung");
  const status=feld("p",""); status.setAttribute("role","status");
  const auswahl=feld("select","");
  auswahl.setAttribute("aria-label","Zitate filtern");
  for(const name of ["Hinweise","Erstzitate","Folgezitate","Offen","Alle"]) auswahl.add(new Option(name,name));
  auswahl.value=filter;auswahl.onchange=()=>kettenZeigen(texte,wahl,auswahl.value);
  const liste=alle.filter(f=>filter==="Alle"||(filter==="Hinweise"?f.hinweis:filter==="Offen"?!f.id:f.id&&!!f.erste===(filter==="Folgezitate")));
  let pos=0;
  function mehr(){
    for(const f of liste.slice(pos,pos+25)){
      const row=feld("article","");
      function taste(text,fn,fix=false){
        const b=feld("button",text,row);b.className="leise";
        b.onclick=async()=>{
          if(start.disabled)return;
          start.disabled=true; b.disabled=true;
          try{
            const neu=await ketteAktion(texte,fn,fix?f:null);
            if(neu){
              pruefErgebnis=[];protokollZeigen([]);
              element("prueferMeldung").textContent="Fn "+fn+" geändert. Zitatfolge lokal neu geprüft. Für den Quellenabgleich erneut prüfen.";
              kettenZeigen(neu);empfehlungPlanen();
            }
          }catch(e){status.textContent=e.message;status.scrollIntoView({block:"nearest"});}
          finally{start.disabled=false;b.disabled=false;}
        };
      }
      feld("strong",f.hinweis||(f.id?(f.erste?"Folgezitat":"Erstzitat"):"Manuell prüfen"),row);
      if(f.neu) row.append(diffView(f.raw,f.raw,f.neu));
      else feld("p",f.raw,row).className="beleg";
      if(f.optionen){
        const s=feld("select","",row);s.setAttribute("aria-label","Werk für Fn "+f.fn);
        s.add(new Option("Werk zuordnen",""));
        f.optionen.forEach(q=>s.add(new Option(q.lang,q.id)));
        s.onchange=()=>{wahl.set(f.n,s.value);kettenZeigen(texte,wahl,filter);};
      }
      taste("Fn "+f.fn,f.fn);
      if(f.erste)taste("Erste Stelle · Fn "+f.erste,f.erste);
      if(f.neu)taste("Übernehmen",f.fn,true);
    }
    pos+=25;
    if(pos<liste.length){const b=feld("button","Weitere anzeigen");b.className="leise";b.onclick=()=>{b.remove();mehr();};}
  }
  mehr();
}

let ratAktiv=false,ratTimer,ratVersion=0;
function ratVerbinden(){
  ratAktiv=true;
  try{Office.context.document.addHandlerAsync(Office.EventType.DocumentSelectionChanged,empfehlungPlanen);}catch(_){}
  empfehlungPlanen();
}
async function ratLesen(ctx,q){
  const noten=await notenLesen(ctx);
  const cursor=ctx.document.getSelection().getRange("Start");
  const lagen=noten.map(n=>n.reference.compareLocationWith(cursor));
  await ctx.sync();
  const texte=[];
  for(let i=0;i<lagen.length;i++){
    if(["Before","AdjacentBefore"].includes(lagen[i].value)) texte.push(noten[i].body.text);
    else if(!["After","AdjacentAfter"].includes(lagen[i].value)) return "";
  }
  const voll=belegText(ARTEN[q.art].erst(q.w));
  const result=kettenAnalyse([...texte,voll],[q,...sammlung]);
  const end=result[result.length-1];
  if(end?.hinweis==="Zuerst den Erstbeleg vervollständigen")return "Ersten Beleg in Fn "+end.erste+" vervollständigen.";
  if(!end?.id||end.fn!==texte.length+1||end.hinweis&&!end.neu||result.some(f=>f.optionen?.some(o=>o.id===end.id)))return "Zuordnung offen · bitte Zitatform prüfen.";
  return end.erste?"Folgezitat empfohlen · erste Stelle in Fn "+end.erste:"Erstzitat empfohlen · kein früherer Beleg erkannt.";
}
function empfehlungPlanen(){
  const box=element("rat"), q=aktuellesZitat, version=++ratVersion;
  box.hidden=true;clearTimeout(ratTimer);
  if(!ratAktiv||!q?.w.autor||!ARTEN[q.art].folge)return;
  ratTimer=setTimeout(async()=>{
    try{
      const text=await Word.run(ctx=>ratLesen(ctx,q));
      if(version===ratVersion&&q===aktuellesZitat&&text){box.textContent=text;box.hidden=false;}
    }catch(_){}
  },250);
}
