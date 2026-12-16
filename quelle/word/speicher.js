// Nur die verwendete Sammlung gehört in die Word-Datei. Der persönliche
// Bestand bleibt lokal. Jede Änderung wird mit der gelesenen Revision verglichen.
const mappe={aktiv:false,privat:[],stand:null,folge:Promise.resolve(),nummer:0};
const dokKey="etowl.sources.v1", privatKey="zitierhelfer-sammlung";
function dokId(){
  return Array.from(crypto.getRandomValues(new Uint32Array(4)),x=>x.toString(16).padStart(8,"0")).join("");
}
function kopie(v){return JSON.parse(JSON.stringify(v));}
function eindeutigeQuellen(neu,alt){
  const gesehen=new Set(alt.map(z=>JSON.stringify(z)));
  return kopie(neu).filter(z=>{
    const key=JSON.stringify(z);
    if(gesehen.has(key))return false;
    gesehen.add(key);return true;
  });
}
function sichereListe(roh){
  if(!Array.isArray(roh)||sammlungPruefen(roh).length!==roh.length)
    throw Error("Ungültige Sammlung. Es wurde nichts übernommen.");
  return roh.map(z=>{
    if(z.typ==="literatur")return {typ:z.typ,art:z.art,w:Object.fromEntries(ARTEN[z.art].felder.map(([k])=>[k,z.w[k]]))};
    const out={};
    for(const k of ["typ","gericht","zahl","datum","fundstellen","name","gk","ecli"])
      if(typeof z[k]==="string"||k==="gk"&&typeof z[k]==="boolean")out[k]=z[k];
    return out;
  });
}
async function standLesen(ctx){
  const setting=ctx.document.settings.getItemOrNullObject(dokKey);
  setting.load("value");await ctx.sync();
  if(setting.isNullObject)return null;
  const s=JSON.parse(setting.value);
  if(s?.v!==1||!(/^[a-f0-9]{32}$/).test(s.id)||!(/^[a-f0-9]{32}$/).test(s.rev))
    throw Error("Unbekannte Dokumentversion.");
  s.quellen=sichereListe(s.quellen);
  return s;
}
function dokMeldung(text,erneut=false){
  element("dokStatus").textContent=text;
  element("nochmal").hidden=!erneut;
}
function dokAnsicht(){
  verzeichnisseZeigen();
  if(currentPane===3)drawIndex(kind);
  empfehlungPlanen();
}
function dokumentErgaenzen(neu){
  const zusatz=eindeutigeQuellen(neu,sammlung);
  if(!zusatz.length)return;
  sammlung.push(...zusatz);
  sammlungSpeichern();dokAnsicht();
}
function privatLesen(){
  return sichereListe(JSON.parse(localStorage.getItem(privatKey)||"[]"));
}
function privatSchreiben(werte,entfernen=false){
  try{
    const alt=privatLesen();
    const neu=entfernen?alt.filter(z=>JSON.stringify(z)!==JSON.stringify(werte[0])):alt.concat(eindeutigeQuellen(werte,alt));
    localStorage.setItem(privatKey,JSON.stringify(neu));
    mappe.privat=neu;privatZeigen();abgleichPlanen();
    element("privatStatus").textContent=entfernen?"Entfernt.":"Lokal gespeichert.";
    return true;
  }catch(_){element("privatStatus").textContent="Lokaler Speicher nicht verfügbar oder ungültig. Bitte Sicherung exportieren.";return false;}
}
function privatTaste(parent,werte){
  const b=document.createElement("button");b.className="leise";b.textContent="Lokal merken";
  b.onclick=()=>{b.textContent=privatSchreiben(werte)?"Lokal gemerkt":"Speichern fehlgeschlagen";};
  parent.append(b);
}
function privatZeigen(){
  const target=element("privatListe"),such=element("privatSuche").value.trim().toLowerCase();
  target.replaceChildren();
  for(const z of mappe.privat){
    const text=z.typ==="literatur"?belegText(ARTEN[z.art].erst(z.w)):[z.gericht,z.datum,z.zahl].join(" ");
    if(!text.toLowerCase().includes(such))continue;
    const p=document.createElement("p"),titel=document.createElement("span");
    if(z.typ==="literatur")titel.innerHTML=ARTEN[z.art].erst(z.w);else titel.textContent=text;
    p.append(titel);
    const add=document.createElement("button"),del=document.createElement("button");
    add.className=del.className="leise";add.textContent="Ins Verzeichnis";del.textContent="Entfernen";
    add.onclick=()=>{dokumentErgaenzen([z]);add.textContent="Im Verzeichnis";};
    del.onclick=()=>{
      if(del.textContent==="Entfernen"){del.textContent="Wirklich entfernen?";return;}
      privatSchreiben([z],true);
    };
    p.append(add,del);target.append(p);
  }
  if(!target.children.length)target.textContent=such?"Keine Treffer.":"Über „Lokal merken“ Quellen hier ablegen.";
}
function privatVerbinden(){
  element("privatSuche").oninput=privatZeigen;
  element("privatExport").onclick=()=>dateiAnbieten("et-owl-bibliothek.json",JSON.stringify(mappe.privat,null,2));
  element("privatImport").onclick=()=>element("privatDatei").click();
  element("privatDatei").onchange=async e=>{
    const f=e.target.files[0];if(!f)return;
    try{privatSchreiben(sichereListe(JSON.parse(await f.text())));}
    catch(_){element("privatStatus").textContent="Keine gültige Bibliothek.";}
    e.target.value="";
  };
  privatZeigen();
}
function backupKey(){return "etowl.previous."+mappe.stand.id;}
function backupLesen(){
  try{
    const backup=JSON.parse(localStorage.getItem(backupKey()));
    if(backup&&backup.fuer===mappe.stand.rev)return sichereListe(backup.quellen);
  }catch(_){}
  return null;
}
async function dokumentStart(){
  if(typeof Word==="undefined"||!Word.run)return;
  const alt=sammlung,bereich=element("ablageDok");
  document.body.inert=true;
  try{
    const wert=await Word.run(ctx=>ctx.document.settings?.getItemOrNullObject?standLesen(ctx):Promise.resolve(undefined));
    if(wert===undefined){bereich.hidden=false;bereich.querySelector("details").hidden=true;dokMeldung("Nur lokale Sammlung. Diese Word-Version bietet keinen Dokumentspeicher.");return;}
    mappe.privat=alt;
    Recherche.laden(wert?.pruefung);
    mappe.stand=wert||{id:dokId(),rev:null,quellen:[]};
    sammlung=kopie(mappe.stand.quellen);bearbeitet=null;
    mappe.aktiv=window.owlDokument=true;bereich.hidden=false;
    privatVerbinden();abgleichAktivieren();dokAnsicht();
    element("vorstand").hidden=!backupLesen();
    element("vorstand").onclick=()=>{
      const vorher=backupLesen();
      if(!vorher)return;
      const b=element("vorstand");
      if(!b.dataset.ok){b.dataset.ok="1";b.textContent="Durch vorige Fassung ersetzen ("+vorher.length+")?";return;}
      bearbeitet=null;sammlung=vorher;sammlungSpeichern();dokAnsicht();
    };
    element("nochmal").onclick=sammlungSpeichern;
    dokMeldung(wert?"Aus der Word-Datei geladen.":"Neue Quellen werden im Dokument abgelegt.");
  }catch(_){
    sammlung=[];mappe.blockiert=true;bereich.hidden=false;
    dokMeldung("Word-Speicher nicht lesbar. Änderungen nur temporär. Sicherung exportieren und neu öffnen.");
    dokAnsicht();
  }finally{document.body.inert=false;}
}
function dokumentSpeichern(){
  if(!mappe.aktiv)return !!mappe.blockiert;
  schreibKette=schreibKette.then(inDateiSchreiben);
  const daten=sichereListe(kopie(sammlung)),listen=registerDaten(),nr=++mappe.nummer;
  const b=element("vorstand");delete b.dataset.ok;b.hidden=true;b.textContent="Vorige Fassung wiederherstellen";
  dokMeldung("Speichere …");
  mappe.folge=mappe.folge.then(async()=>{
    const vorher=mappe.stand;
    const neu=await Word.run(async ctx=>{
      const aktuell=await standLesen(ctx);
      if((aktuell?.rev||null)!==vorher.rev)throw Error("Andere Fassung erkannt. Sicherung exportieren und Dokument neu öffnen.");
      const stand={v:1,id:vorher.id,rev:dokId(),quellen:daten,pruefung:vorher.pruefung};
      ctx.document.settings.add(dokKey,JSON.stringify(stand));
      await ctx.sync();return stand;
    });
    mappe.stand=neu;
    let meldung="Im Dokument hinterlegt. Word-Datei speichern.";
    try{
      localStorage.setItem(backupKey(),JSON.stringify({fuer:neu.rev,quellen:vorher.quellen}));
      if(nr===mappe.nummer)b.hidden=false;
    }catch(_){meldung+=" Lokale Sicherung nicht verfügbar.";}
    try{await registerAktualisieren(listen);}
    catch(e){meldung+=" Verzeichnis prüfen. "+e.message;}
    if(nr===mappe.nummer)dokMeldung(meldung);
  }).catch(e=>{if(nr===mappe.nummer)dokMeldung("Nicht gespeichert. "+e.message,true);});
  return true;
}

// Nur vom Add-in angelegte Blöcke anfassen. Der Fingerabdruck dient zur
// Erkennung manueller Textänderungen, nicht als Sicherheitsmerkmal.
function registerDaten(){
  return {literatur:literaturverzeichnis(),judikatur:judikaturverzeichnis()};
}
function registerText(text){return text.replace(/\s+/g," ").trim();}
function registerHash(text){
  let h=2166136261;
  for(const c of registerText(text))h=Math.imul(h^c.codePointAt(0),16777619);
  return (h>>>0).toString(16);
}
function registerPrefix(art){return "etowl:"+mappe.stand.id+":"+art+":";}
function registerHtml(liste){
  return liste.map((e,i)=>(i&&liste[i-1].gruppe!==e.gruppe?"<p>&nbsp;</p>":"")+"<p>"+e.html+"</p>").join("");
}
async function registerAktualisieren(listen,einsetzen){
  return Word.run(async ctx=>{
    const sam=ctx.document.contentControls;
    sam.load("items/tag,items/text");await ctx.sync();
    const aktuell=await standLesen(ctx);
    if(aktuell?.rev!==mappe.stand.rev)throw Error("Fassung geändert. Neu öffnen.");
    const updates=[],konflikte=[];
    for(const art of Object.keys(listen)){
      if(einsetzen&&einsetzen!==art)continue;
      const prefix=registerPrefix(art),liste=listen[art];
      const treffer=sam.items.filter(c=>c.tag?.startsWith(prefix));
      let cc=treffer[0];
      if(treffer.length>1||cc&&cc.tag!==prefix+registerHash(cc.text)){
        konflikte.push(art);continue;
      }
      if(!cc){
        if(!einsetzen||!liste.length)continue;
        const absatz=ctx.document.getSelection().paragraphs.getLast().insertParagraph("","After");
        cc=absatz.insertContentControl();
        cc.title=art==="literatur"?"Literaturverzeichnis":"Judikaturverzeichnis";
      }else if(registerText(cc.text)===registerText(liste.map(e=>belegText(e.html)).join(" ")))continue;
      if(liste.length)cc.insertHtml(registerHtml(liste),"Replace");
      else cc.insertText("","Replace");
      cc.load("text");updates.push([cc,prefix]);
    }
    if(updates.length){
      await ctx.sync();
      for(const [cc,prefix] of updates)cc.tag=prefix+registerHash(cc.text);
      await ctx.sync();
    }
    if(konflikte.length)throw Error("Manuell geändertes oder doppeltes Verzeichnis blieb erhalten ("+konflikte.join(", ")+").");
  });
}
async function registerEinsetzen(knopf){
  if(knopf.disabled)return;
  knopf.disabled=true;
  const alt=knopf.textContent;
  mappe.folge=mappe.folge.then(()=>registerAktualisieren(registerDaten(),knopf.dataset.indokument))
    .then(()=>{knopf.textContent="Verzeichnis aktuell";})
    .catch(e=>{knopf.textContent=e.message;dokMeldung(e.message);});
  await mappe.folge;knopf.disabled=false;
  setTimeout(()=>knopf.textContent=alt,4500);
}

// Opt-in über einen vom Nutzer gewählten synchronisierten Ordner.
// Pro Sitzung nur eine Datei. Externe Änderungen zuerst einlesen.
let bibliothekDatei=null, bibliothekVersion=null, dateiFolge=Promise.resolve();
function abgleichPlanen(lesen=false){
  const ziel=bibliothekDatei;
  if(!ziel)return Promise.resolve();
  dateiFolge=dateiFolge.then(async()=>{
    if(ziel!==bibliothekDatei)return;
    const datei=await ziel.getFile();
    const text=await datei.text();
    if(ziel!==bibliothekDatei)return;
    if(lesen){
      const fremd=sichereListe(JSON.parse(text));
      const lokal=privatLesen();
      const verbunden=lokal.concat(eindeutigeQuellen(fremd,lokal));
      localStorage.setItem(privatKey,JSON.stringify(verbunden));
      mappe.privat=verbunden;privatZeigen();bibliothekVersion=text;
    }
    if(text!==bibliothekVersion)throw Error("Datei geändert. Bitte zuerst „Zusammenführen“ wählen.");
    const neu=JSON.stringify(privatLesen(),null,2);
    if(neu!==text){
      const strom=await ziel.createWritable();
      if(ziel!==bibliothekDatei||(await (await ziel.getFile()).text())!==text){
        await strom.abort();throw Error("Abgleich abgebrochen. Datei wurde geändert.");
      }
      await strom.write(neu);await strom.close();
      if(ziel===bibliothekDatei)bibliothekVersion=neu;
    }
    if(ziel===bibliothekDatei)element("privatStatus").textContent="Abgeglichen mit "+ziel.name+".";
  }).catch(e=>{element("privatStatus").textContent="Nicht abgeglichen. "+e.message;});
  return dateiFolge;
}
function abgleichAktivieren(){
  if(!window.showOpenFilePicker||!window.showSaveFilePicker)return;
  const box=document.createElement("details"),summary=document.createElement("summary");
  summary.textContent="Dateiabgleich einrichten";box.append(summary);
  const info=document.createElement("p");
  info.textContent="Wähle eine eigene Bibliotheksdatei im synchronisierten Ordner. Alle persönlichen Quellen werden dort gespeichert. Andere Geräte vor dem Bearbeiten zusammenführen. Verbindung gilt bis zum Schließen.";
  box.append(info);
  element("privatStatus").before(box);
  function knopf(text,aktion){
    const b=document.createElement("button");b.className="leise";b.textContent=text;
    b.onclick=async()=>{try{await aktion();}catch(e){if(e.name!=="AbortError")element("privatStatus").textContent=e.message;}};
    box.append(b);return b;
  }
  const opts={types:[{description:"et owl. Bibliothek",accept:{"application/json":[".json"]}}]};
  const neu=knopf("Neue Datei",async()=>{
    const ziel=await window.showSaveFilePicker({...opts,suggestedName:"et-owl-bibliothek.json"});
    if((await ziel.getFile()).size)throw Error("Vorhandene Datei bitte über „Verbinden“ laden.");
    verbinden(ziel,false);
  });
  const laden=knopf("Verbinden",async()=>{
    const [ziel]=await window.showOpenFilePicker(opts);
    if(await ziel.requestPermission({mode:"readwrite"})!=="granted")throw Error("Keine Schreibfreigabe.");
    verbinden(ziel,true);
  });
  const ab=knopf("Zusammenführen",()=>abgleichPlanen(true));
  const aus=knopf("Trennen",()=>{verbinden(null,false);element("privatStatus").textContent="Verbindung getrennt.";});
  function verbinden(ziel,lesen){
    bibliothekDatei=ziel;bibliothekVersion=lesen?null:"";
    ab.hidden=aus.hidden=!ziel;neu.hidden=laden.hidden=!!ziel;
    if(ziel)abgleichPlanen(lesen);
  }
  verbinden(null,false);
}
