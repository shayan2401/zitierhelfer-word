// Erzeugt außerhalb von docs/ eine isolierte, netzfreie Ansicht des echten Builds.
import fs from 'node:fs';
const html=fs.readFileSync('docs/taskpane.html','utf8');
const demo=`
const beispiele=Array(13).fill("").concat([
 "Löw, Kreditbearbeitungsgebühr als Nebenleistung? Zak 2025/196, 127.",
 "RIS-Justiz RS1234567.",
 "EuGH C-558/16, Mahnkopf, ECLI:EU:C:2018:138, Rn 2."
]);
let teststand=null;
window.Office={HostType:{Word:"Word"},context:{requirements:{isSetSupported:()=>true},
 ui:{openBrowserWindow:url=>{window.geoeffnet=url;document.getElementById("demo").textContent="Vorschau · "+new URL(url).hostname+" würde geöffnet"}}},
 onReady:f=>f({host:"Word"})};
window.Word={run:async f=>f({sync:async()=>{},document:{
 contentControls:{load(){},items:[]},settings:{getItemOrNullObject:()=>({isNullObject:!teststand,value:teststand,load(){}}),add:(k,v)=>teststand=v},
 body:{footnotes:{load(){},items:beispiele.map(text=>({body:{text}}))}}
}})};
window.fetch=async url=>{
 await new Promise(r=>setTimeout(r,450));
 if(url.startsWith("https://eur-lex.europa.eu/"))return {ok:true,text:async()=>'<meta name="ECLI" content="ECLI:EU:C:2018:138">62016CJ0558'};
 if(url.startsWith("https://data.bka.gv.at/"))return {ok:true,json:async()=>({OgdSearchResult:{OgdDocumentResults:{OgdDocumentReference:[{Data:{Metadaten:{Allgemein:{DokumentUrl:"https://www.ris.bka.gv.at/"},Judikatur:{Justiz:{Rechtssatznummern:{item:"RS1234567"}}}}}}]}}})};
 throw Error("In der Vorschau deaktiviert.");
};
window.addEventListener("load",()=>{
 const b=document.createElement("button");b.id="demo";b.textContent="Demo · Beispieldaten · Änderung simulieren";
 b.onclick=()=>{beispiele[13]=beispiele[13].replace("127.","128.");Recherche.abgleichen();};
 document.body.append(b);
 document.getElementById("tab1").click();document.getElementById("prueferStart").click();
});
document.addEventListener("click",e=>{if(e.target.closest("a"))e.preventDefault();});
`;
const out=html.replace(/<script defer src="https:\/\/appsforoffice[^>]+><\/script>/,()=>'<script>'+demo+'</script>')
 .replace(/connect-src [^;]+;/,"connect-src 'none';")
 .replace('</style>','#demo{position:fixed;bottom:0;left:0;right:0;width:100%;margin:0;color:#faf9f5;background:#484640;font:14px var(--ui);z-index:10}body{padding-bottom:65px}</style>')
 .replaceAll("localStorage.","demoSpeicher.")
 .replace('<script>'+demo,'<script>const demoSpeicher={getItem:()=>null,setItem(){},removeItem(){}};'+demo);
fs.mkdirSync("lab/out",{recursive:true});
fs.writeFileSync("lab/out/et-owl-1.8-Vorschau.html",out);
