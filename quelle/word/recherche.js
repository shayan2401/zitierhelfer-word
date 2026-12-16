// Externe Suche ist immer eine Nutzeraktion. Keine Treffer aus dem Browser ableiten.
const Recherche = (() => {
  const ziele = {
    "Lexis 360": ["https://360.lexisnexis.at/search/", /\b(Zak|RdW|ARD|ÖStZ|JusIT)\b/i],
    "MANZ RDB": ["https://rdb.manz.at/", /(ÖJZ|ecolex|JBl|ABGB-ON|KBB|EvBl|ZVR)/i, true],
    "Linde Digital": ["https://linda.lindeverlag.at/", /\b(SWK|ASoK|SWI|BFGjournal)\b/i, true],
    "Google Scholar": ["https://scholar.google.com/scholar?q=", /\bdoi\b|10\.\d{4,9}\//i],
    "Google Books": ["https://books.google.com/books?q=", /ISBN|\(\d{4}\)/],
    "Google": ["https://www.google.com/search?q=", null]
  };
  const key="etowl.suchziele.v1";
  let reihe=Object.keys(ziele), akte={stellen:{},links:{}}, zeit="", snapshot=[], lauf=null;
  const panel=element("recherche"), haupt=element("pruefer");
  haupt.after(panel);
  const dom=(parent,tag,text="",cls="")=>{
    const e=document.createElement(tag); e.textContent=text;
    if(cls)e.className=cls;
    parent.append(e);return e;
  };
  function taste(parent,text,fn,cls=""){
    const b=dom(parent,"button",text,cls);
    b.onclick=async()=>{try{await fn(b);}catch(e){meldung(parent,e.message);}};
    return b;
  }
  function meldung(parent,text){
    if(parent.isConnected===false||parent.hidden)parent=panel.hidden?haupt:panel;
    let el=parent.querySelector(".rstatus");
    if(!el){el=dom(parent,"p","","rstatus");el.setAttribute("role","status");}
    el.textContent=text;
  }
  function url(v){
    try{
      const u=new URL(v);
      return u.protocol==="https:"&&!u.password&&!u.username&&u.href.length<=2048?u.href:"";
    }catch{return "";}
  }
  function oeffnen(v){
    const href=url(v);
    if(!href)throw Error("Bitte einen gültigen HTTPS-Link verwenden.");
    try{
      if(window.Office?.context?.ui?.openBrowserWindow && Office.context.requirements.isSetSupported("OpenBrowserWindowApi","1.1")){
        Office.context.ui.openBrowserWindow(href);return;
      }
    }catch{/* Link auch in Word im Web anbieten */}
    const a=dom(document.body,"a");a.href=href;a.rel="noopener noreferrer";a.target="_blank";a.click();a.remove();
  }
  function ordnen(liste){
    return [...new Set([...(Array.isArray(liste)?liste:[]),...Object.keys(ziele)])]
      .filter(n=>typeof n==="string"&&Object.hasOwnProperty.call(ziele,n));
  }
  function einstellungen(){
    try{reihe=ordnen(JSON.parse(localStorage.getItem(key)));}catch{}
    const d=dom(element("settings"),"details");d.id="reihenfolge";
    dom(d,"summary","Recherche");dom(d,"h3","Reihenfolge der Suchziele");
    dom(d,"p","Mit den Pfeilen verschiebst du einen Dienst nach oben oder unten.","grau");
    const l=dom(d,"ol");
    function zeichnen(){
      l.replaceChildren();
      reihe.forEach((name,i)=>{
        const li=dom(l,"li");dom(li,"span",String(i+1),"grau");dom(li,"span",name);
        for(const schritt of [-1,1]){
          const j=i+schritt;
          if(!reihe[j]){dom(li,"span");continue;}
          const b=taste(li,"",()=>{
            [reihe[i],reihe[j]]=[reihe[j],reihe[i]];
            zeichnen();
            const knoepfe=l.children[j].querySelectorAll("button");
            knoepfe[schritt<0?0:knoepfe.length-1].focus();
            try{localStorage.setItem(key,JSON.stringify(reihe));meldung(d,name+" auf Position "+(j+1));}
            catch{meldung(d,"Nur für diese Sitzung gespeichert.");}
          },schritt<0?"auf":"ab");
          b.setAttribute("aria-label",name+" nach "+(schritt<0?"oben":"unten"));
        }
      });
    }
    zeichnen();dom(d,"p","RIS und EUR-Lex bleiben unabhängig von dieser Reihenfolge aktiv.","grau");
  }
  function vorschlag(z){
    const fund=z.match(/(?:^|\s)(Zak|RdW|ARD|ÖJZ|JBl|ecolex|SWK|ASoK|SWI|ZVR|EvBl|ÖStZ|NZ)\s+(\d{4}(?:\/\d+|,\s*\d+)?)/i);
    const autor=z.match(/^([\p{L}.'’/-]{2,45}),/u)?.[1];
    const doi=z.match(/10\.\d{4,9}\/[^\s]+/)?.[0];
    const werk=werkLesen(z);
    const text=fund?((autor?autor+" ":"")+'"'+fund[1]+" "+fund[2]+'"'):
      doi|| (werk?[werk.w.autor,werk.w.titel,werk.w.jahr].join(" "):"");
    const dienst=reihe.find(n=>ziele[n][1]?.test(fund?.[1]||z))||reihe.find(n=>n.startsWith("Google"))||"Google";
    return {dienst,text};
  }
  function sucheURL(name,text){
    const [basis,,kopie]=ziele[name];
    const query=text.trim().replace(/[„“”«»]/g,'"');
    if(!query)throw Error("Suchtext eingeben.");
    return basis+(kopie?"":encodeURIComponent(query));
  }
  // Ein Werk kann mehrere Belegstellen haben. Der Direktlink gilt für das Werk.
  function werkId(q){
    if(!q?.w||!ARTEN[q.art])return "";
    const w={...q.w};
    for(const k of ["stelle","seite","rz","kurztitel"])if(k in w)w[k]="";
    return JSON.stringify([q.art,...ARTEN[q.art].felder.map(([k])=>werkNorm(String(w[k]||"")))]);
  }
  function zuordnung(p){
    const q=p.quelle||werkLesen(p.zitat)||werkLesen(p.zitat.replace(/([?!]) (Zak|RdW|ÖJZ|JBl|ecolex|SWK) /,"$1, $2 "));
    if(q?.w&&ARTEN[q.art]?.gruppe==="Literatur")return q;
    const treffer=sammlung.filter(t=>t.typ==="literatur"&&[ARTEN[t.art].erst,ARTEN[t.art].folge].some(f=>f&&werkNorm(belegText(f(t.w)))===werkNorm(p.zitat)));
    return treffer.length===1?treffer[0]:null;
  }
  function laden(d){
    if(!d)return;
    if(!d.stellen||!d.links||typeof d.stellen!=="object"||typeof d.links!=="object"||Array.isArray(d.stellen)||Array.isArray(d.links))throw Error("Ungültige Prüfstände.");
    for(const a of Object.values(d.stellen)){
      if(!a||typeof a.signatur!=="string"||a.werk!==true||typeof a.fund!=="boolean"||
        typeof a.inhalt!=="boolean"||(a.inhalt&&!a.fund))throw Error("Ungültiger Belegstatus.");
    }
    akte=kopie(d);
  }
  function stand(p){
    const a=akte.stellen[p.pos];
    return !p.geaendert&&p.signatur&&a?.signatur===p.signatur?a:null;
  }
  // Keine Kopie einer ganzen Fußnote in den Dokumenteinstellungen hinterlassen.
  async function signieren(liste){
    const hashes=new Map();
    for(const p of liste){
      if(!hashes.has(p.original)){
        if(!crypto.subtle){hashes.set(p.original,null);continue;}
        const bytes=new TextEncoder().encode(p.original);
        hashes.set(p.original,crypto.subtle.digest("SHA-256",bytes).then(b=>
          Array.from(new Uint8Array(b),n=>n.toString(16).padStart(2,"0")).join("")));
      }
    }
    for(const p of liste){
      const hash=await hashes.get(p.original);
      p.signatur=hash?hash+"/"+p.pos:"";
      p.vorher=!!akte.stellen[p.pos]&&!stand(p);
    }
  }
  function linkId(p){return werkId(p.werk)||"fn:"+p.signatur;}
  function direkt(p){return url(akte.links[linkId(p)]);}
  function format(d=new Date()){
    return new Intl.DateTimeFormat("de-AT",{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit",timeZoneName:"short"}).format(d);
  }
  function status(p){
    if(p.geaendert)return "Zitat geändert · Offen";
    const a=stand(p);
    if(p.vorher&&!a&&!p.ris)return "Zitat geändert · Offen";
    if(a?.fund)return "Fundstelle bestätigt · Inhalt "+(a.inhalt?"geprüft":"offen");
    if(a?.werk)return "Werk gefunden · Fundstelle offen";
    if(p.ausfall)return "Offen";
    if(pruefStatus(p)==="fehler")return "Fehler";
    if(p.ris)return (p.euLink?"EUR-Lex":"RIS")+" bestätigt";
    return pruefStatus(p)==="hinweis"?"Hinweis":"Offen";
  }
  function schliessen(){
    if(!panel||panel.hidden)return;
    panel.hidden=true;panel.replaceChildren();haupt.hidden=false;
    element("checkPane").querySelector("h2").hidden=false;
  }
  function seite(titel,zurueck=zurListe,txt="Zurück zur Prüfung"){
    if(currentPane!==1)showPane(1);
    haupt.hidden=true;element("checkPane").querySelector("h2").hidden=true;
    element("manuell").hidden=true;panel.hidden=false;panel.replaceChildren();
    taste(panel,txt,zurueck,"zurueck");
    const h=dom(panel,"h2",titel);h.tabIndex=-1;h.focus({preventScroll:true});window.scrollTo(0,0);
  }
  function zurListe(p){
    schliessen();protokollZeigen(pruefErgebnis);
    if(p)element("prueferListe").children[pruefErgebnis.indexOf(p)]?.scrollIntoView({block:"center"});
  }
  function zitat(parent,p){
    const z=dom(parent,"p","","werk");
    const a=p.zitat.match(/^[^,]{1,50},/);
    if(a&&!p.ris){dom(z,"i",a[0]);z.append(p.zitat.slice(a[0].length));}
    else z.textContent=p.zitat;
  }
  function feld(parent,name,id,wert,tag="input"){
    const label=dom(parent,"label",name);label.htmlFor=id;
    const e=dom(parent,tag);e.id=id;e.value=wert;return e;
  }
  async function kopieren(e){
    e.select();
    try{if(document.execCommand("copy"))return;}catch{}
    try{await navigator.clipboard.writeText(e.value);}
    catch{throw Error("Bitte den markierten Suchtext mit "+kurzTaste+" + C kopieren.");}
  }
  function suchen(p,s=vorschlag(p.zitat),fokus=false){
    seite("Quelle nachschlagen",()=>zurListe(p));dom(panel,"h3","Fußnote "+p.fn);zitat(panel,p);
    const q=feld(panel,"Suchtext","suchtext",s.text);
    q.maxLength=350;q.placeholder="Autor, Titel oder Fundstelle";q.autocomplete="off";
    const ziel=feld(panel,"Suchziel","suchziel","","select");
    reihe.forEach(n=>ziel.add(new Option(n,n)));ziel.value=s.dienst;
    const info=dom(panel,"p","","grau");
    const start=taste(panel,"",async()=>{
      s.text=q.value=q.value.trim().replace(/[„“”«»]/g,'"');
      const href=sucheURL(s.dienst,s.text);
      if(ziele[s.dienst][2])await kopieren(q);
      oeffnen(href);
      weiter.hidden=false;weiter.focus();
    },"haupt");
    const weiter=taste(panel,"Fundstelle prüfen",()=>bearbeiten(p,s.dienst));weiter.hidden=true;
    const row=dom(panel,"div","","aktionen");
    taste(row,"Suchtext kopieren",async()=>{await kopieren(q);meldung(panel,"Suchtext kopiert.");});
    taste(row,"Kein Treffer oder Zugang?",()=>{
      s.text=q.value;
      seite("Fußnote "+p.fn,()=>suchen(p,s),"Zurück zur Suche");zitat(panel,p);
      taste(panel,"Kein Treffer",()=>problem(p,s,false));
      taste(panel,"Kein Zugang",()=>problem(p,s,true));
    });
    ziel.onchange=()=>{
      s.dienst=ziel.value;
      const ersatz=ziele[s.dienst][2];
      start.textContent=ersatz?"Kopieren und "+(s.dienst==="MANZ RDB"?"RDB":s.dienst)+" öffnen":"Suche öffnen";
      info.textContent=ersatz?"Wir kopieren den Suchtext. Füge ihn mit Cmd + V (Mac) oder Strg + V (Windows) ins Suchfeld ein.":"Dein Browser öffnet die Suche. Für den Volltext brauchst du eventuell einen Zugang.";
      weiter.hidden=true;
    };
    q.oninput=()=>weiter.hidden=true;
    ziel.onchange();if(fokus)ziel.focus();
  }
  function problem(p,s,zugang){
    seite("Fußnote "+p.fn,()=>suchen(p,s),"Zurück zur Suche");zitat(panel,p);
    dom(panel,"h3",zugang?"Kein Zugang · Inhalt offen":"Kein Treffer · Fundstelle offen");
    dom(panel,"p",zugang?"Melde dich im Browser an oder wähle einen anderen Dienst. Wenn die Angaben sichtbar sind, kannst du die Fundstelle separat bestätigen.":"Versuche es nur mit der Fundstelle oder wähle ein anderes Suchziel.","grau");
    if(zugang)taste(panel,"Fundstelle prüfen",()=>bearbeiten(p,s.dienst));
    else{
      const q=feld(panel,"Suchtext","suchtext",s.text.replace(/^.*?"([^"]+)"$/,"$1"));
      q.maxLength=350;
      q.oninput=()=>s.text=q.value;
      s.text=q.value;
    }
    taste(panel,"Erneut bei "+s.dienst+" suchen",()=>{suchen(p,s);panel.querySelector(".haupt").click();},"haupt");
    taste(panel,"Suchziel ändern",()=>suchen(p,s,true));taste(panel,"Offen lassen",()=>zurListe(p));
  }
  async function lesen(){
    return Word.run(async ctx=>(await notenLesen(ctx)).map(f=>f.body.text));
  }
  async function aktuell(p){
    const neu=await lesen();
    const geaendert=p ? p.geaendert || neu[p.fn-1]!==p.original
      : neu.length!==snapshot.length || neu.some((t,i)=>t!==snapshot[i]);
    if(geaendert){
      markieren(neu);element("ketten").hidden=true;zurListe(p);throw Error("Dokument geändert. Bitte erneut prüfen.");
    }
  }
  // Mit derselben Revisionsprüfung wie bei der Sammlung, ohne Verzeichnisse umzuschreiben.
  async function speichern(p,wert,href,nurLink=false){
    if(!nurLink){
      if(!p.signatur)throw Error("Prüfstand nur in einer sicheren HTTPS-Umgebung verfügbar.");
      await aktuell(p);
    }
    const sichern=async()=>{
      const neu=kopie(akte),id=linkId(p);
      if(!nurLink){
        if(wert.werk)neu.stellen[p.pos]={...wert,fn:p.fn,signatur:p.signatur,id,zeit:format()};
        else delete neu.stellen[p.pos];
      }
      if(href)neu.links[id]=href;else delete neu.links[id];
      if(mappe.aktiv){
        const stand=await Word.run(async ctx=>{
          if(!nurLink){
            const noten=await notenLesen(ctx);
            if(noten[p.fn-1]?.body.text!==p.original)throw Error("Zitat geändert. Bitte erneut prüfen.");
          }
          const alt=await standLesen(ctx);
          if((alt?.rev||null)!==mappe.stand.rev)throw Error("Andere Fassung erkannt. Dokument neu öffnen.");
          const daten={...mappe.stand,v:1,rev:dokId(),pruefung:neu};
          ctx.document.settings.add(dokKey,JSON.stringify(daten));await ctx.sync();return daten;
        });
        mappe.stand=stand;dokMeldung("Im Dokument hinterlegt. Word-Datei speichern.");
      }
      akte=neu;verzeichnisseZeigen();
    };
    const job=mappe.folge.then(sichern);mappe.folge=job.catch(()=>{});await job;
  }
  function bearbeiten(p,dienst="",nurLink=false){
    const alt=stand(p)||{};
    seite(nurLink?"Direktlink":"Fußnote "+p.fn,nurLink?()=>showPane(2):()=>zurListe(p),nurLink?"Zurück zur Bibliothek":"Zurück zur Prüfung");
    zitat(panel,p);
    const werte={};
    if(!nurLink){
      dom(panel,"h3","Manuell geprüft","linie");
      for(const [k,text] of [["werk","Werk gefunden"],["fund","Fundstelle stimmt überein"],["inhalt","Aussage im Volltext geprüft"]]){
        const l=dom(panel,"label","","haken"),e=dom(l,"input");e.type="checkbox";e.checked=alt[k]===true;werte[k]=e;l.append(text);
        e.onchange=()=>{
          if(k==="werk"&&!e.checked)werte.fund.checked=werte.inhalt.checked=false;
          if(k==="fund"&&!e.checked)werte.inhalt.checked=false;
          if(werte.inhalt.checked)werte.fund.checked=true;
          if(werte.fund.checked)werte.werk.checked=true;
        };
      }
    }
    const input=feld(panel,"Direktlink zum Werk · optional","direktlink",direkt(p));
    input.type="url";input.placeholder="https://…";input.autocomplete="off";
    dom(panel,"p",mappe.aktiv?"Im Dokument sichtbar. Nur dauerhafte Links ohne persönliche Zugangsdaten speichern.":"Kein Dokumentspeicher. Änderungen gelten nur in dieser Sitzung.","grau");
    if(!nurLink&&p.werk&&mappe.aktiv&&!sammlung.some(q=>werkId(q)===werkId(p.werk))){
      const l=dom(panel,"label","","haken"),e=dom(l,"input");e.type="checkbox";e.id="auchBibliothek";
      l.append("Quelle in die Bibliothek übernehmen");
    }
    taste(panel,nurLink?"Link speichern":"Prüfstand speichern",async b=>{
      const href=url(input.value.trim());
      if(input.value.trim()&&!href){input.focus();throw Error("Bitte einen gültigen HTTPS-Link eingeben.");}
      b.disabled=true;
      const sammeln=element("auchBibliothek")?.checked;
      try{
        const wert={dienst:dienst||alt.dienst||""};
        for(const [k,e] of Object.entries(werte))wert[k]=e.checked;
        await speichern(p,wert,href,nurLink);
        if(sammeln){
          const neu=sichereListe(eintraegeAus(p.werk));
          dokumentErgaenzen(neu);await mappe.folge;
        }
        if(!b.isConnected)return;
        if(nurLink)showPane(2);
        else{p.vorher=false;details(p);}
      }finally{b.disabled=false;}
    },"haupt");
  }
  function details(p){
    if(p.geaendert)return zurListe(p);
    const a=stand(p);
    seite("Fußnote "+p.fn,()=>zurListe(p));zitat(panel,p);
    dom(panel,"h3",status(p),"linie");
    if(a)dom(panel,"p","Manuell geprüft am "+a.zeit+(mappe.aktiv?" · Word-Datei speichern.":" · Nur diese Sitzung."),"grau");
    const rows=[["AZR-Form",p.geaendert?"Offen":p.stufe==="ok"?"Geprüft":"Hinweise beachten"],
      ["Existenz",a?.werk||p.ris?"Bestätigt":"Offen"],["Fundstelle",a?.fund?"Bestätigt":"Offen"],["Inhalt",a?.inhalt?"Geprüft":"Offen"]];
    for(const [name,v] of rows){
      const row=dom(panel,"div","","paar");dom(row,"span",name);dom(row,"strong",v);
    }
    if(direkt(p))taste(panel,"Original öffnen",()=>oeffnen(direkt(p)));
    taste(panel,"Prüfstand ändern",()=>bearbeiten(p));
    taste(panel,"Zur Bibliothek",()=>showPane(2));
  }
  function bibliothek(parent,quellen){
    const q=quellen[0];if(q?.typ!=="literatur")return;
    const id=werkId(q),p={werk:q,zitat:belegText(ARTEN[q.art].erst(q.w))};
    const div=dom(parent,"div","","quellLink");
    if(direkt(p))taste(div,"Original öffnen",()=>oeffnen(direkt(p)));
    taste(div,direkt(p)?"Link ändern":"Link hinzufügen",()=>bearbeiten(p,"",true));
    const treffer=pruefErgebnis.find(t=>stand(t)?.id===id);
    if(treffer)dom(div,"p","Fn "+treffer.fn+" · "+status(treffer),"grau");
  }
  function aktionen(parent,p){
    if(p.geaendert){
      dom(parent,"p","Die vorherige Bestätigung gilt nicht mehr. Fundstelle und Inhalt sind wieder offen.","grau");
      taste(parent,"Geändertes Zitat prüfen",()=>element("prueferStart").click());return;
    }
    if(p.vorher&&!stand(p))dom(parent,"p","Der frühere Prüfstand gilt für diese Fassung nicht mehr.","grau");
    if(p.ausfall)taste(parent,"Erneut versuchen",b=>wiederholen(p,b));
    if(!p.ris&&!p.euLink&&!p.ausfall&&!zitatEntscheidungLesen(p.zitat)&&!/^RIS-Justiz/.test(p.zitat)){
      const row=dom(parent,"div","","aktionen");
      if(direkt(p))taste(row,"Original öffnen",()=>oeffnen(direkt(p)));
      else taste(row,"Bei "+vorschlag(p.zitat).dienst+" suchen",()=>suchen(p));
      taste(row,"Suchziel ändern",()=>suchen(p,undefined,true));
    }
    if(stand(p))taste(parent,"Details",()=>details(p));
    else if(!p.ausfall)taste(parent,"Manuell prüfen",()=>bearbeiten(p));
  }
  function bericht(){
    const n=pruefErgebnis.length,offen=pruefErgebnis.filter(p=>!stand(p)?.inhalt).length;
    const auto=pruefErgebnis.filter(p=>p.ris&&!p.geaendert).length;
    const manuell=pruefErgebnis.filter(p=>stand(p)?.werk&&!p.ris).length;
    return ["Prüfprotokoll",zeit+" · et owl. 1.8",n+(n===1?" Beleg":" Belege")+" · "+auto+" automatisch · "+manuell+" manuell"+(n-auto-manuell?" · "+(n-auto-manuell)+" offen":""),
      offen+(offen===1?" Inhalt offen":" Inhalte offen")];
  }
  function protokollText(){
    return bericht().concat(pruefErgebnis.map(p=>{
      const a=stand(p);
      const befunde=p.befunde.filter(t=>!a?.fund||!/^(Form geprüft|Existenz nicht geprüft)/.test(t));
      return ["","Fn "+p.fn+" · "+p.zitat,status(p),...befunde,
        p.ris&&p.ris.text,p.euLink||p.ris?.url,a&&("Manuell · "+a.zeit+" "+a.dienst),
        "Inhalt "+(a?.inhalt?"geprüft":"offen"),direkt(p)].filter(Boolean).join("\n");
    })).join("\n");
  }
  async function protokoll(){
    await aktuell();
    seite("Prüfprotokoll");
    bericht().slice(1).forEach((t,i)=>dom(panel,"p",t,i?"summe":"grau"));
    for(const p of pruefErgebnis){
      dom(panel,"h3","Fn "+p.fn+"    "+(p.euLink?"EU":p.ris||p.ausfall?"Judikatur":"Literatur"),"linie");
      zitat(panel,p);dom(panel,"p",status(p),"grau");
      for(const b of p.befunde)if(!stand(p)?.fund||!/^(Form geprüft|Existenz nicht geprüft)/.test(b))dom(panel,"p",b,"grau");
      if(!stand(p)?.fund)dom(panel,"p",stand(p)?.inhalt?"Inhalt geprüft":"Inhalt offen","grau");
      taste(panel,"Details",()=>details(p));
    }
    taste(panel,"Prüfprotokoll kopieren",async b=>{
      await aktuell();const text=protokollText();inZwischenablage(b,"<pre>"+sicher(text)+"</pre>",text);
    },"haupt").id="prueferKopieren";
  }
  function markieren(neu){
    for(const p of pruefErgebnis){
      if(neu[p.fn-1]===p.original)continue;
      p.geaendert=true;p.ris=null;p.euLink=null;p.quelle=null;p.ausfall=null;
      p.befunde=["Bisher: "+p.original,"Jetzt: "+(neu[p.fn-1]||"Fußnote entfernt")];
    }
  }
  async function abgleichen(){
    if(!pruefErgebnis.length||lauf||currentPane!==1)return;
    const alt=pruefErgebnis;
    try{
      const neu=await lesen();
      if(alt!==pruefErgebnis||lauf||currentPane!==1)return;
      if(neu.length!==snapshot.length||neu.some((t,i)=>t!==snapshot[i])){
        markieren(neu);zurListe();element("ketten").hidden=true;
        element("prueferMeldung").textContent="Dokument geändert. Bitte erneut prüfen.";
      }
    }catch{element("prueferMeldung").textContent="Dokumentstand nicht lesbar. Bitte erneut prüfen.";}
  }
  async function wiederholen(p,b){
    await aktuell(p);b.disabled=true;b.textContent="Abfrage läuft …";
    try{
      const ergebnis=await zitatPruefen(p.zitat,p.ki);
      await aktuell(p);
      if(!pruefErgebnis.includes(p))return;
      Object.assign(p,{ausfall:null},ergebnis);
      p.befunde.push(...p.zusatz);zeit=format();protokollZeigen(pruefErgebnis);
    }finally{b.disabled=false;b.textContent="Erneut versuchen";}
  }
  function verbinden(){
    einstellungen();
    const info=()=>element("dienstInfo").textContent="RIS und EUR-Lex prüfen Entscheidungen. "+
      (element("pruefKI").checked?"Die KI erhält bis zu zwölf unklare Zitate pro Lauf.":"KI für Fußnoten ist ausgeschaltet.");
    element("settings").addEventListener("change",info);
    element("entfernen").addEventListener("click",info);
    element("prueferStart").addEventListener("click",info);

    element("tab1").addEventListener("click",()=>{info();abgleichen();});
    window.addEventListener("focus",abgleichen);
    element("protokollAnsehen").onclick=()=>protokoll().catch(e=>element("prueferMeldung").textContent=e.message);
  }
  return {laden,verbinden,schliessen,aktionen,bibliothek,status,stand,zuordnung,lesen,markieren,format,
    ordnen,vorschlag,sucheURL,url,werkId,protokollText,abgleichen,
    signieren,
    get lauf(){return lauf;},set lauf(v){lauf=v;},
    fertig(texte){zeit=format();snapshot=texte.slice();}};
})();
document.addEventListener("DOMContentLoaded",Recherche.verbinden,{once:true});
