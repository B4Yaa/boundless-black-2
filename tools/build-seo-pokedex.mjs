// Generate the five static Pokédex reference pages from the same data used by the interactive wiki.
// No gameplay data or storage keys are modified. Run after changes to the Pokédex or translations.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8').replace(/\r\n/g,'\n');
function renderAll(game,labels,registry){
 const site="https://b4yaa.github.io/boundless-black-2/";
 const langs=["fr","en","it","es","ja"];
 const copy={
 fr:{name:"Français",title:"Pokémon Boundless Black 2 — Pokédex, types et statistiques",heading:"Pokédex de Pokémon Boundless Black 2",desc:"Consultez les Pokémon et leurs formes, leurs types et statistiques de base dans Boundless Black 2. Accédez aux fiches détaillées et aux lieux de capture.",intro:"Liste complète des espèces et formes répertoriées dans les données du wiki. Retrouvez les types et statistiques de base propres à Boundless Black 2. Sélectionnez un Pokémon pour accéder à sa fiche interactive, ses capacités, ses évolutions et ses lieux de capture lorsqu'ils sont connus.",guide:"Ouvrir le wiki interactif",home:"Accueil",profile:"Profil et progression",languages:"Langues du Pokédex",search:"Rechercher un Pokémon, un numéro ou un type",count:"entrées",species:"espèces",forms:"formes et espèces",stats:["N°","Pokémon","Types","PV","Att.","Déf.","Att. Spé.","Déf. Spé.","Vit.","Total"],note:"Wiki communautaire non officiel. Les statistiques sont celles de notre catalogue de données du jeu, et non celles des jeux Pokémon principaux.",empty:"Aucun Pokémon trouvé."},
 en:{name:"English",title:"Pokémon Boundless Black 2 Pokédex — Types & Base Stats",heading:"Pokémon Boundless Black 2 Pokédex",desc:"Browse all Pokémon and forms in Boundless Black 2, compare types and base stats, and open detailed entries with moves, evolutions and known locations.",intro:"Browse every species and form listed in the wiki's game data. Compare types and base stats specific to Boundless Black 2. Open a Pokémon's interactive entry for moves, evolutions and known encounter locations.",guide:"Open the interactive wiki",home:"Home",profile:"Profile and progress tracker",languages:"Pokédex languages",search:"Search Pokémon, number or type",count:"entries",species:"species",forms:"species and forms",stats:["No.","Pokémon","Types","HP","Atk","Def","Sp. Atk","Sp. Def","Spe","Total"],note:"Unofficial community wiki. Stats reflect our game data catalogue, not the main-series Pokémon games.",empty:"No Pokémon found."},
 it:{name:"Italiano",title:"Pokémon Boundless Black 2 — Pokédex, tipi e statistiche",heading:"Pokédex di Pokémon Boundless Black 2",desc:"Consulta Pokémon e forme di Boundless Black 2, confronta tipi e statistiche base e apri le schede con mosse, evoluzioni e luoghi di cattura noti.",intro:"Consulta tutte le specie e le forme presenti nei dati del wiki. Confronta tipi e statistiche base di Boundless Black 2. Apri la scheda interattiva di un Pokémon per scoprire mosse, evoluzioni e luoghi di cattura noti.",guide:"Apri il wiki interattivo",home:"Home",profile:"Profilo e progressi",languages:"Lingue del Pokédex",search:"Cerca Pokémon, numero o tipo",count:"voci",species:"specie",forms:"specie e forme",stats:["N°","Pokémon","Tipi","PS","Att.","Dif.","Att. Sp.","Dif. Sp.","Vel.","Totale"],note:"Wiki non ufficiale della community. Le statistiche provengono dal nostro catalogo dei dati di gioco, non dai giochi Pokémon della serie principale.",empty:"Nessun Pokémon trovato."},
 es:{name:"Español",title:"Pokémon Boundless Black 2 — Pokédex, tipos y estadísticas",heading:"Pokédex de Pokémon Boundless Black 2",desc:"Consulta los Pokémon y formas de Boundless Black 2, sus tipos y estadísticas base, y abre las fichas con movimientos, evoluciones y ubicaciones conocidas.",intro:"Consulta todas las especies y formas registradas en los datos de la wiki. Compara los tipos y estadísticas base de Boundless Black 2. Abre la ficha interactiva de un Pokémon para ver sus movimientos, evoluciones y ubicaciones conocidas.",guide:"Abrir la wiki interactiva",home:"Inicio",profile:"Perfil y progreso",languages:"Idiomas de la Pokédex",search:"Buscar Pokémon, número o tipo",count:"entradas",species:"especies",forms:"especies y formas",stats:["N.º","Pokémon","Tipos","PS","At.","Def.","At. Esp.","Def. Esp.","Vel.","Total"],note:"Wiki no oficial de la comunidad. Las estadísticas proceden de nuestro catálogo de datos del juego, no de los juegos principales de Pokémon.",empty:"No se encontraron Pokémon."},
 ja:{name:"日本語",title:"Pokémon Boundless Black 2 ポケモン図鑑・タイプ・種族値",heading:"Boundless Black 2 ポケモン図鑑",desc:"Boundless Black 2のポケモンとフォルムを一覧で確認。タイプや種族値を比較し、技・進化・判明している出現場所の詳細情報を閲覧できます。",intro:"攻略Wikiのゲームデータに収録されているポケモンとフォルムの一覧です。Boundless Black 2でのタイプと種族値を比較できます。ポケモン名を選択すると、技・進化・判明している出現場所などの詳細ページを開けます。",guide:"攻略Wikiを開く",home:"ホーム",profile:"プロフィール・進捗管理",languages:"図鑑の言語",search:"ポケモン名・図鑑番号・タイプで検索",count:"件",species:"種類",forms:"フォルムを含む項目",stats:["No.","ポケモン","タイプ","HP","攻撃","防御","特攻","特防","素早さ","合計"],note:"非公式のコミュニティ攻略Wikiです。種族値は本Wikiのゲームデータに基づいており、ポケモン本編のデータとは異なる場合があります。",empty:"該当するポケモンが見つかりません。"}
 };
 const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
 const path=id=>id==="fr"?"docs/pokedex/":`docs/${id}/pokedex/`;
 const urls=Object.fromEntries(langs.map(id=>[id,site+path(id)]));
 if(!Array.isArray(game.mons)||!game.mons.length)throw Error("Missing Pokédex data");
 const keys=new Set(game.mons.map(m=>m.k));
 if(keys.size!==game.mons.length)throw Error("Duplicate Pokédex keys");
 const species=new Set(game.mons.map(m=>m.d)).size;
 const enabled=registry.languages.filter(l=>l.enabled).map(l=>l.id);
 if(langs.some(id=>!enabled.includes(id)))throw Error("Missing enabled language");
 const outputs={};
 for(const id of langs){
  const c=copy[id],dict=labels[id],prefix=id==="fr"?"../":"../../";
  if(!dict||dict.schema!==1)throw Error("Invalid translation: "+id);
  const rows=game.mons.map(m=>{
   const name=dict.pokemon[m.k],types=m.t.map(t=>dict.types[t]);
   if(!name||types.some(t=>typeof t!=="string"||!t)||!Array.isArray(m.s)||m.s.length!==6||m.s.some(v=>!Number.isInteger(v)))throw Error("Invalid localized row "+id+" "+m.k);
   const detail=prefix+"?lang="+id+"#dex/"+encodeURIComponent(m.k);
   return `<tr data-key="${esc(m.k)}"><td>${esc(m.d)}</td><th scope="row"><a href="${esc(detail)}">${esc(name)}</a></th><td>${esc(types.join(" / "))}</td>${m.s.map(v=>`<td>${v}</td>`).join("")}<td>${m.s.reduce((a,b)=>a+b,0)}</td></tr>`;
  }).join("\n");
  const alternate=langs.map(l=>`<link rel="alternate" hreflang="${l}" href="${urls[l]}">`).concat(`<link rel="alternate" hreflang="x-default" href="${urls.en}">`).join("\n");
  const links=langs.map(l=>`<a href="${prefix+(l==="fr"?"pokedex/":l+"/pokedex/")}" lang="${l}" hreflang="${l}"${l===id?' aria-current="page"':''}>${esc(copy[l].name)}</a>`).join(" ");
  const schema=JSON.stringify({"@context":"https://schema.org","@type":"WebPage",name:c.heading,description:c.desc,url:urls[id],inLanguage:id,isPartOf:{"@type":"WebSite",name:"Boundless Black 2 Wiki",url:site}}).replace(/</g,"\\u003c");
  outputs[path(id)+"index.html"]=`<!doctype html>
<html lang="${id}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(c.title)}</title>
<meta name="description" content="${esc(c.desc)}">
<link rel="canonical" href="${urls[id]}">
${alternate}
<meta property="og:type" content="website">
<meta property="og:site_name" content="Boundless Black 2 Wiki">
<meta property="og:title" content="${esc(c.title)}">
<meta property="og:description" content="${esc(c.desc)}">
<meta property="og:url" content="${urls[id]}">
<meta property="og:image" content="${site}preview.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${prefix}img/ae391b597d2758a3.png">
<link rel="stylesheet" href="${prefix}seo-catalogue.css">
<script type="application/ld+json">${schema}</script>
<script src="${prefix}js/seo-catalogue.js" defer></script>
<script src="${prefix}js/stats.js" defer></script>
</head>
<body>
<header><nav class="site-nav"><a href="${prefix}../">${esc(c.home)}</a><a href="${prefix}?lang=${id}#dex">${esc(c.guide)}</a><a href="${prefix}profile/?lang=${id}">${esc(c.profile)}</a></nav></header>
<main>
<h1>${esc(c.heading)}</h1>
<p class="intro">${esc(c.intro)}</p>
<p class="counts">${species.toLocaleString(id)} ${esc(c.species)} · ${game.mons.length.toLocaleString(id)} ${esc(c.forms)}</p>
<nav class="languages" aria-label="${esc(c.languages)}">${links}</nav>
<p><a class="primary" href="${prefix}?lang=${id}#dex">${esc(c.guide)}</a></p>
<div id="catalogue-filter" hidden><label for="catalogue-search">${esc(c.search)}</label><input id="catalogue-search" type="search" autocomplete="off"><output id="catalogue-count" aria-live="polite" data-label="${esc(c.count)}"></output></div>
<p id="catalogue-empty" hidden>${esc(c.empty)}</p>
<div class="table-wrap" tabindex="0" role="region" aria-label="${esc(c.heading)}">
<table>
<thead><tr>${c.stats.map(h=>`<th scope="col">${esc(h)}</th>`).join("")}</tr></thead>
<tbody>
${rows}
</tbody>
</table>
</div>
<p class="note">${esc(c.note)}</p>
</main>
<footer><a href="${prefix}?lang=${id}#dex">Boundless Black 2 Wiki</a> · <a href="${prefix}../credits/">Credits</a></footer>
</body>
</html>
`;
 }
 return {outputs,urls,species,count:game.mons.length};
}
const registry=JSON.parse(read('docs/i18n/languages.json'));
const game=JSON.parse(read('docs/data/dex-game.json'));
const labels=Object.fromEntries(registry.languages.filter(l=>l.enabled).map(l=>[l.id,JSON.parse(read('docs/'+(l.catalogue?.path||'i18n/'+l.id+'/dex.json')))]));
const {outputs,urls,species,count}=renderAll(game,labels,registry);
const sitemap=read('sitemap.xml');
const oldSitemap=sitemap.replace(/\s*<url>\s*<loc>https:\/\/b4yaa\.github\.io\/boundless-black-2\/docs\/(?:[a-z]{2}\/)?pokedex\/<\/loc>\s*<\/url>/g,'');
const newSitemap=oldSitemap.replace(/\s*<\/urlset>\s*$/,'\n'+Object.values(urls).map(url=>'  <url>\n    <loc>'+url+'</loc>\n  </url>').join('\n')+'\n</urlset>\n');
assert(newSitemap.includes('</urlset>'),'Invalid sitemap');
outputs['sitemap.xml']=newSitemap;
const mode=process.argv[2]||'--check';
assert(['--write','--check'].includes(mode),'Usage: node tools/build-seo-pokedex.mjs [--write|--check]');
for(const [file,content] of Object.entries(outputs)){
 const dest=path.join(root,file);
 if(mode==='--write'){fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,content,'utf8');}
 else assert.equal(read(file),content,'Stale generated file '+file+'; run node tools/build-seo-pokedex.mjs --write');
}
console.log('OK: five localized Pokédex pages, '+species+' species, '+count+' entries per page, self canonicals, reciprocal hreflang, sitemap.');
