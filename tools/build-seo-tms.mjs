// Build standalone, script-free TM/HM location reference pages from the existing catalogue.
import fs from 'node:fs';
import {renderInteractiveEntry} from './seo-interactive-entry.mjs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8').replace(/\r\n/g,'\n');
const json=p=>JSON.parse(read(p));
const copy={"fr":["CT et CS — lieux d’obtention","Toutes les 194 CT et 7 CS de Pokémon Boundless Black 2 : capacités et lieux d’obtention.","Les emplacements précis signalés comme candidats restent à confirmer en jeu. Consultez le catalogue interactif pour les prix, conditions, détails et filtres.","Ouvrir le catalogue interactif","Documentation","CT — Capsules Techniques","CS — Capsules Secrètes","Carte d’Unys et de Johto","Langues"],"en":["TM and HM locations","All 194 TMs and 7 HMs in Pokémon Boundless Black 2: moves and where to find them.","Locations marked as candidates still need in-game confirmation. See the interactive catalogue for prices, requirements, detailed directions and filters.","Open the interactive catalogue","Documentation","TMs — Technical Machines","HMs — Hidden Machines","Unova and Johto maps","Languages"],"it":["MT e MN — luoghi di ottenimento","Tutte le 194 MT e 7 MN di Pokémon Boundless Black 2: mosse e luoghi di ottenimento.","Le posizioni indicate come candidate devono essere confermate in gioco. Consulta il catalogo interattivo per prezzi, requisiti, dettagli e filtri.","Apri il catalogo interattivo","Documentazione","MT — Macchine Tecniche","MN — Macchine Nascoste","Mappe di Unima e Johto","Lingue"],"es":["MT y MO — ubicaciones","Las 194 MT y 7 MO de Pokémon Boundless Black 2: movimientos y lugares de obtención.","Las ubicaciones indicadas como candidatas aún deben confirmarse en el juego. Consulta el catálogo interactivo para ver precios, requisitos, detalles y filtros.","Abrir el catálogo interactivo","Documentación","MT — Máquinas Técnicas","MO — Máquinas Ocultas","Mapas de Teselia y Johto","Idiomas"],"ja":["わざマシン・ひでんマシンの入手場所","Pokémon Boundless Black 2のわざマシン194個とひでんマシン7個。技と入手場所を掲載。","「候補」と書かれた場所は、まだゲーム内での確認が必要です。価格・条件・詳しい場所・絞り込みはインタラクティブ一覧で確認できます。","インタラクティブ一覧を開く","攻略Wiki","わざマシン","ひでんマシン","イッシュ・ジョウト地方のマップ","言語"]};
const fallback={"en":{"Aquatube — porte":"Marine Tube — door","Pont Ferroviaire":"Tubeline Bridge","Route 39 — Ferme Meumeu":"Route 39 — Moomoo Farm"},"it":{"Aquatube — porte":"Tunnel Marino — porta","Pont Ferroviaire":"Ponte Ferrovia","Route 39 — Ferme Meumeu":"Percorso 39 — Fattoria Mumu","Ranch d’Amaillide":"Fattoria di Venturia","Z.I. d’Ondes-sur-Mer":"Zona industriale di Zondopoli","Acajou — repaire de la Team Flare":"Mogania — covo del Team Flare","Casino secret de Volucité":"Casinò segreto di Austropoli","Souterrain de Doublonville":"Sotterraneo di Fiordoropoli"},"es":{"Aquatube — porte":"Acuatúnel — puerta","Pont Ferroviaire":"Puente Axial","Route 39 — Ferme Meumeu":"Ruta 39 — Granja Mu-Mu"},"ja":{"Aquatube — porte":"マリンチューブ — 扉","Pont Ferroviaire":"シリンダーブリッジ","Route 39 — Ferme Meumeu":"39番道路 — モーモー牧場"}};
const style=JSON.parse(read('tools/build-seo-map.mjs').match(/const style=([^\n]+);/)[1]);
function renderTM(source,registry,patches,dex,copy,fallback,style,shell){
 const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
 const decode=s=>s.replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi,(a,k)=>k[0]==="#"?String.fromCodePoint(k[1].toLowerCase()==="x"?parseInt(k.slice(2),16):Number(k.slice(1))):({amp:"&",lt:"<",gt:">",quot:'"',apos:"'",nbsp:" "}[k.toLowerCase()]??a)).trim();
 const key=a=>a.match(/data-bb2-i18n="(\d+)"/)?.[1];
 const rows=[...source.matchAll(/<div class="kirow tm-row" data-code="([^"]+)" data-kind="([^"]+)">([\s\S]*?)(?=<div class="kirow tm-row"|<\/section>)/g)].map(m=>{
  const title=m[3].match(/<b\b([^>]*)>([^<]*)<\/b>/);if(!title)throw Error("Missing machine title "+m[1]);
  const sources=[...m[3].matchAll(/<div class="tm-source"[^>]*>([\s\S]*?)<\/div>/g)].map(s=>{
   const method=s[1].match(/<span class="tm-method"([^>]*)>([^<]*)<\/span>/),location=s[1].match(/<strong\b([^>]*)>([^<]*)<\/strong>([\s\S]*?)<\/span>\s*$/);
   if(!method||!location)throw Error("Unrecognized machine source "+m[1]);
   return {method:{key:key(method[1]),fr:decode(method[2])},location:{key:key(location[1]),fr:decode(location[2])}};
  });
  if(!sources.length)throw Error("No source "+m[1]);return {code:m[1],kind:m[2],title:{key:key(title[1]),fr:decode(title[2])},sources};
 });
 const tm=rows.filter(r=>r.kind==="CT"),hm=rows.filter(r=>r.kind==="CS"),count=rows.reduce((n,r)=>n+r.sources.length,0);
 if(rows.length!==201||tm.length!==194||hm.length!==7||new Set(rows.map(r=>r.code)).size!==201||count!==(source.match(/class="tm-source"/g)||[]).length)throw Error("Machine coverage mismatch");
 const enMoves=new Map(Object.entries(dex.en.moves).map(([k,v])=>[v,k])),langs=registry.languages.filter(l=>l.enabled),base="https://b4yaa.github.io/boundless-black-2/docs/",outputs={},urls=[];
 for(const l of langs){
  const id=l.id,[heading,desc,intro,open,guide,tmLabel,hmLabel,mapLabel,languages]=copy[id],url=base+id+"/tms/",title="Pokémon Boundless Black 2 — "+heading;
  const local=(node,location=false)=>{if(id==="fr")return node.fr;const custom=location&&fallback[id]?.[node.fr];if(custom)return custom;const translated=patches[id][node.key]?.text;if(translated)return translated;const r=node.fr.match(/^Route (\d+)$/);if(location&&r)return id==="ja"?r[1]+"番道路":id==="it"?"Percorso "+r[1]:id==="es"?"Ruta "+r[1]:node.fr;throw Error("Missing machine translation "+id+" "+node.fr);};
  const titleFor=r=>{if(id!=="it"||patches.it[r.title.key]?.text)return local(r.title);const en=patches.en[r.title.key]?.text,move=en?.replace(/^(?:TM|HM)\s*\d+\s*/,""),it=dex.it.moves[enMoves.get(move)];if(!it)throw Error("Missing Italian move "+r.code);return (r.kind==="CT"?"MT":"MN")+r.code.slice(2)+" "+it;};
  const candidate=/candidat|à confirmer|non confirm|non vérifi/i;
  const table=(a,label)=>`<section><h2>${esc(label)} (${a.length})</h2><dl class="machines">${a.map(r=>`<div data-machine="${r.code}"><dt>${esc(titleFor(r))}</dt><dd><ul>${r.sources.map(s=>`<li>${esc(local(s.method))} — ${esc(local(s.location,true))}</li>`).join("")}</ul></dd></div>`).join("")}</dl></section>`;
  const alts=langs.map(x=>`<link rel="alternate" hreflang="${x.id}" href="${base+x.id}/tms/">`).join("\n")+"\n"+`<link rel="alternate" hreflang="x-default" href="${base}en/tms/">`;
  const langLinks=langs.map(x=>`<a href="../../${x.id}/tms/" hreflang="${x.id}" lang="${x.id}"${x.id===id?' aria-current="page"':""}>${esc(x.name)}</a>`).join("");
  const interactive=`../../?lang=${id}#tms`;
  const html=`<!doctype html>\n<html lang="${id}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${url}">\n${alts}\n<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><style>${style}.machines{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr));gap:12px}.machines>div{border:1px solid var(--line);border-radius:8px;padding:12px}.machines dt{font-weight:700}.machines dd{margin:4px 0 0}.machines ul{margin:0;padding-left:20px}</style></head><body><header><strong>Boundless Black 2</strong><a href="../">${esc(guide)}</a><a href="../map/">${esc(mapLabel)}</a><nav aria-label="${esc(languages)}">${langLinks}</nav></header><main><h1>${esc(heading)} — Boundless Black 2</h1><p>${esc(intro)}</p><a class="cta" href="${interactive}">${esc(open)}</a>${table(tm,tmLabel)}${table(hm,hmLabel)}<a class="cta" href="${interactive}">${esc(open)}</a></main><footer><a href="../">${esc(guide)}</a></footer></body></html>\n`;
  if((html.match(/data-machine=/g)||[]).length!==201||(html.match(/<li>/g)||[]).length!==count||/<script\b/i.test(html))throw Error("Machine output contract "+id);
  outputs["docs/"+id+"/tms/index.html"]=renderInteractiveEntry(shell,registry,id,"tms","tms",html);urls.push(url);
 }
 return {outputs,urls,count};
}
function updateSitemap(s,urls){const wanted=new Set(urls);const clean=s.replace(/\s*<url>\s*<loc>([^<]+)<\/loc>\s*<\/url>/g,(a,u)=>wanted.has(u)?"":a);const marker="\n  <url>\n    <loc>https://b4yaa.github.io/boundless-black-2/docs/fr/map/</loc>";if(!clean.includes(marker))throw Error("Missing map sitemap marker");return clean.replace(marker,"\n"+urls.map(u=>"  <url>\n    <loc>"+u+"</loc>\n  </url>").join("\n")+marker);}
const registry=json('docs/i18n/languages.json');
const patches={en:json('docs/i18n/en-runtime.json').patches,it:json('docs/i18n/it/core.json'),es:json('docs/i18n/es/core.json'),ja:json('docs/i18n/ja/sections/core.json')};
const dex={en:json('docs/i18n/en/dex.json'),it:json('docs/i18n/it/dex.json')};
const {outputs,urls,count}=renderTM(read('docs/fragments/tms.html'),registry,patches,dex,copy,fallback,style,read('docs/index.html'));
outputs['sitemap.xml']=updateSitemap(read('sitemap.xml'),urls);
const mode=process.argv[2]||'--check';
assert(['--check','--write'].includes(mode));
for(const [file,content] of Object.entries(outputs)){const dest=path.join(root,file);if(mode==='--write'){fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,content,'utf8');}else assert.equal(read(file),content,'Stale generated file '+file);}
console.log('OK: '+urls.length+' TM/HM pages, 201 machines and '+count+' acquisition sources per language, original wiki runtime and indexable snapshots.');
