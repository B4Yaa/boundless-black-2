// Generate localized entry points for the existing wiki, including a data-backed wild Pokémon directory before hydration.
// The original wild encounter fragment replaces the directory during normal startup.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8').replace(/\r\n/g,'\n');
const json=p=>JSON.parse(read(p));
function renderGuides(shell,copy,registry,fr,en,it,es,ja,wild,labels){
 const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
 const decode=s=>s.replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">");
 const langs=Object.keys(copy),enabled=registry.languages.filter(l=>l.enabled).map(l=>l.id);
 if(langs.length!==enabled.length||langs.some(l=>!enabled.includes(l)))throw Error("Guide locale mismatch");
 const root=shell.match(/<link href="([^"]+)" rel="canonical">/)?.[1],title=decode(shell.match(/<title>([^<]+)<\/title>/)?.[1]||""),description=decode(shell.match(/<meta name="description" content="([^"]+)">/)?.[1]||"");
 if(!root||!title||!description)throw Error("Guide metadata missing");
 const urls=Object.fromEntries(langs.map(l=>[l,root+l+"/"]));
 if(!fr.length||[en.zones,es.zones,ja.zones].some(z=>z.length!==fr.length||z.some((a,i)=>a.id!==fr[i].id)))throw Error("Localized zone identity mismatch");
 const zones={fr,en:en.zones,it:en.zones.map(z=>({...z,name:it.domains.locations[z.name]})),es:es.zones,ja:ja.zones};
 if(wild.schema!==1||wild.routes.length!==fr.length||wild.routes.some((r,i)=>r.index!==i||r.nameFr!==fr[i].name))throw Error("Wild encounter zone identity mismatch");
 const encounters=wild.routes.map(r=>{
  const keys=[...new Set(r.methods.flatMap(m=>m.rows.map(row=>row.key)))];
  if(!keys.length||keys.some(k=>!/^\d+-\d+$/.test(k)))throw Error("Invalid encounter keys in "+r.nameFr);
  return keys;
 });
 const encountersCopy={
  fr:["Pokémon sauvages par zone","Les Pokémon ci-dessous sont répertoriés dans les rencontres sauvages de chaque zone. Consultez les tableaux interactifs pour les méthodes, les niveaux, les saisons et les taux de rencontre."],
  en:["Wild Pokémon by location","The Pokémon below are listed in the wild encounters for each location. Use the interactive encounter tables for methods, levels, seasons and encounter rates."],
  it:["Pokémon selvatici per zona","I Pokémon qui elencati compaiono negli incontri selvatici di ogni zona. Consulta le tabelle interattive per metodi, livelli, stagioni e probabilità di incontro."],
  es:["Pokémon salvajes por zona","Los Pokémon de esta lista aparecen en los encuentros salvajes de cada zona. Consulta las tablas interactivas para ver los métodos, niveles, estaciones y probabilidades de encuentro."],
  ja:["エリア別の野生ポケモン","各エリアの野生ポケモンを掲載しています。出現方法・レベル・季節・出現率は攻略Wikiの出現表で確認できます。"]
 };
// Static-only encounter methods and reference links; never imported by the browser.
 const methodLabels={"fr":{"grass":"Hautes herbes","darkGrass":"Herbes doubles","rustlingGrass":"Herbes mouvantes, poussière, ombres","surf":"Surf","ripplingSurf":"Surf dans les remous","fish":"Pêche","ripplingFish":"Pêche dans les remous"},"en":{"grass":"Tall grass","darkGrass":"Dark grass","rustlingGrass":"Rustling grass, dust clouds, shadows","surf":"Surfing","ripplingSurf":"Surfing in rippling water","fish":"Fishing","ripplingFish":"Fishing in rippling water"},"it":{"grass":"Erba alta","darkGrass":"Erba scura","rustlingGrass":"Erba che si muove, nuvole di polvere, ombre","surf":"Surf","ripplingSurf":"Surf nei mulinelli","fish":"Pesca","ripplingFish":"Pesca nei mulinelli"},"es":{"grass":"Hierba alta","darkGrass":"Hierba oscura","rustlingGrass":"Hierba que se agita, nubes de polvo, sombras","surf":"Surf","ripplingSurf":"Surf en remolinos","fish":"Pesca","ripplingFish":"Pesca en remolinos"},"ja":{"grass":"草むら","darkGrass":"濃い草むら","rustlingGrass":"揺れる草むら・砂煙・影","surf":"なみのり","ripplingSurf":"水面の影（なみのり）","fish":"釣り","ripplingFish":"水面の影（釣り）"}};
 const methodPrefix={"fr":"Rencontres","en":"Encounters","it":"Incontri","es":"Encuentros","ja":"出現方法"};
 const sectionLabels={"fr":["Dresseurs et équipes","Objets et lieux d’obtention","Pokémon légendaires","Limites de niveau","Taux de shiny"],"en":["Trainers and teams","Items and locations","Legendary Pokémon","Level caps","Shiny rates"],"it":["Allenatori e squadre","Strumenti e luoghi","Pokémon leggendari","Limiti di livello","Probabilità shiny"],"es":["Entrenadores y equipos","Objetos y ubicaciones","Pokémon legendarios","Límites de nivel","Probabilidades shiny"],"ja":["トレーナーと手持ち","道具と入手場所","伝説のポケモン","レベル上限","色違い確率"]};
 const mapLabels={"fr":"Carte d’Unys et de Johto","en":"Unova and Johto maps","it":"Mappe di Unima e Johto","es":"Mapas de Teselia y Johto","ja":"イッシュ・ジョウト地方のマップ"};
 const tmLabels={"fr":"CT et CS — lieux d’obtention","en":"TM and HM locations","it":"MT e MN — luoghi di ottenimento","es":"MT y MO — ubicaciones","ja":"わざマシン・ひでんマシンの入手場所"};
 const adventureLabels={"fr":["Secrets","Guide de l’aventure"],"en":["Secrets","Adventure guide"],"it":["Segreti","Guida all’avventura"],"es":["Secretos","Guía de la aventura"],"ja":["隠し要素","冒険ガイド"]};
 const sections=["trainers","key-items","legendaries","level-caps","shiny-rates"];
 const outputs={};
 function one(s,needle,repl){let n=0;const out=s.replace(needle,(...args)=>{n++;return typeof repl==="function"?repl(...args):repl;});if(n!==1)throw Error("Expected one guide replacement: "+needle+" got "+n);return out;}
 function meta(s,key,value){return one(s,new RegExp('(<meta '+key+' content=")[^"]+(")'),(_,a,b)=>a+esc(value)+b);}
 for(const id of langs){
  const c=copy[id],dex=id==="fr"?"pokedex/":id+"/pokedex/";
  const alternate=langs.map(l=>`<link rel="alternate" hreflang="${l}" href="${urls[l]}" data-bb2-dex-alternate>`).concat(`<link rel="alternate" hreflang="x-default" href="${urls.en}" data-bb2-dex-alternate>`).join("\n");
  const languageLinks=langs.map(l=>`<a href="${l}/" lang="${l}" hreflang="${l}">${esc(copy[l].name)}</a>`).join(" · ");
  if(zones[id].some(z=>typeof z.name!=="string"||!z.name.trim()))throw Error("Missing zone name "+id);
  const dict=labels[id],base=labels[registry.languages.find(l=>l.id===id).base];
  if(dict?.schema!==1||base?.schema!==1)throw Error("Missing wild name catalogue "+id);
  const items=zones[id].map((z,i)=>{
   const links=encounters[i].map(k=>{
    const name=dict.pokemon?.[k]||base.pokemon?.[k];
    if(typeof name!=="string"||!name.trim())throw Error("Missing encounter name "+id+" "+k);
    return '<li><a href="'+dex+'#dex/'+k+'" data-seo-encounter="'+k+'">'+esc(name)+'</a></li>';
   }).join("");
   const kinds=[...new Set(wild.routes[i].methods.filter(m=>m.rows.length).map(m=>m.kind))];
   if(!kinds.length||kinds.some(k=>!methodLabels[id][k]))throw Error("Missing encounter method label "+id+" "+z.id);
   const summary=esc(methodPrefix[id]+": "+kinds.map(k=>methodLabels[id][k]).join(" · "));
   return '<section data-seo-zone="'+esc(z.id)+'"><h3>'+esc(z.name)+(z.parts>1?" ("+z.part+"/"+z.parts+")":"")+'</h3>'+summary+'<ul>'+links+'</ul></section>';
  }).join("\n");
  const sectionLinks=sections.map((s,i)=>`<li><a href="${id}/${s}/">${esc(sectionLabels[id][i])}</a></li>`).join("");
  const content=`<section data-bb2-guide-snapshot><h1>${esc(c.heading)}</h1><p>${esc(c.intro)}</p><nav aria-label="${esc(c.languages)}">${languageLinks}</nav><h2>${esc(c.links)}</h2><ul><li><a href="${dex}">${esc(c.dex)}</a></li><li><a href="profile/?lang=${id}">${esc(c.profile)}</a></li><li><a href="calc/?lang=${id}">${esc(c.calc)}</a></li>${sectionLinks}<li><a href="${id}/map/">${esc(mapLabels[id])}</a></li><li><a href="${id}/tms/">${esc(tmLabels[id])}</a></li><li><a href="${id}/secrets/">${esc(adventureLabels[id][0])}</a></li><li><a href="${id}/story-guide/">${esc(adventureLabels[id][1])}</a></li></ul><h2>${esc(encountersCopy[id][0])} (${zones[id].length})</h2><p>${esc(encountersCopy[id][1])}</p>${items}</section>`;
  let html=one(shell,'<html lang="fr">',`<html lang="${id}" data-bb2-guide-title="${esc(title)}" data-bb2-guide-description="${esc(description)}" data-bb2-guide-url="${root}">`);
  html=one(html,'<meta charset="utf-8">','<meta charset="utf-8">\n<base href="../" data-bb2-profile-base>');
  html=one(html,/<title>[^<]+<\/title>/,"<title>"+esc(c.title)+"</title>");
  html=meta(html,'name="description"',c.description);html=meta(html,'property="og:title"',c.title);html=meta(html,'property="og:description"',c.description);html=meta(html,'property="og:url"',urls[id]);
  html=one(html,/<link href="[^"]+" rel="canonical">/,'<link href="'+urls[id]+'" rel="canonical">\n'+alternate);
  html=one(html,/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/,(_,a,data,b)=>a+JSON.stringify({...JSON.parse(data),name:c.title,description:c.description,url:urls[id],inLanguage:id})+b);
  html=one(html,'<main id="wild" role="tabpanel"></main>','<main id="wild" role="tabpanel">'+content+'</main>');
  html=one(html,/<a href="#dex" aria-controls="dex"/,'<a href="'+dex+'" aria-controls="dex"');
  for(const [,section] of shell.matchAll(/<a href="fr\/([a-z-]+)\/" aria-controls="\1"/g))html=one(html,'<a href="fr/'+section+'/" aria-controls="'+section+'"','<a href="'+id+'/'+section+'/" aria-controls="'+section+'"');
  html=one(html,/(<select id="bb2-language"[^>]*>)[\s\S]*?(<\/select>)/,(_,a,b)=>a+langs.map(l=>'<option value="'+l+'"'+(l===id?' selected':'')+'>'+l.toUpperCase()+'</option>').join("")+b);
  html=one(html,"</head><body>",'<noscript><style>#bb2-data-status{display:none!important}</style></noscript>\n</head><body>');
  outputs["docs/"+id+"/index.html"]=html;
 }
 return {outputs,urls,count:fr.length,pairs:encounters.reduce((n,keys)=>n+keys.length,0)};
}
const updateSitemap=(s,urls)=>{
 const clean=s.replace(/\s*<url>\s*<loc>https:\/\/b4yaa\.github\.io\/boundless-black-2\/docs\/(?:fr|en|it|es|ja)\/<\/loc>\s*<\/url>/g,"");
 const marker=/(\n  <url>\n    <loc>https:\/\/b4yaa\.github\.io\/boundless-black-2\/docs\/pokedex\/<\/loc>)/;
 if(!marker.test(clean))throw Error("Missing Pokédex sitemap marker");
 return clean.replace(marker,"\n"+Object.values(urls).map(u=>"  <url>\n    <loc>"+u+"</loc>\n  </url>").join("\n")+"$1");
};
const match=read('docs/js/navigation.js').match(/\/\* BB2_SEO_GUIDE_COPY \*\/ (\{[^\n]+\}) \/\* END_BB2_SEO_GUIDE_COPY \*\//);
assert(match,'Missing shared guide SEO copy');
const registry=json('docs/i18n/languages.json');
const labels=Object.fromEntries(registry.languages.filter(l=>l.enabled).map(l=>[l.id,json('docs/'+(l.catalogue?.path||'i18n/'+l.id+'/dex.json'))]));
const {outputs,urls,count,pairs}=renderGuides(read('docs/index.html'),JSON.parse(match[1]),json('docs/i18n/languages.json'),json('docs/data/explore-zones.json'),json('docs/i18n/en-runtime.json'),json('docs/i18n/it/ui.json'),json('docs/i18n/es/runtime.json'),json('docs/i18n/ja/runtime.json'),json('docs/data/wild-game.json'),labels);
outputs['sitemap.xml']=updateSitemap(read('sitemap.xml'),urls);
const mode=process.argv[2]||'--check';
assert(['--check','--write'].includes(mode),'Usage: node tools/build-seo-guide.mjs [--check|--write]');
for(const [file,content] of Object.entries(outputs)){
 const dest=path.join(root,file);
 if(mode==='--write'){fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,content,'utf8');}
 else assert.equal(read(file),content,'Stale generated file '+file+'; run node tools/build-seo-guide.mjs --write');
}
console.log('OK: five localized original wiki entry points, '+count+' zone IDs and '+pairs+' unique zone/Pokédex associations per language, self canonicals, reciprocal hreflang, sitemap.');
