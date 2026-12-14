// Generate localized entry points for the existing wiki, with a data-backed zone directory before hydration.
// The original wild encounter fragment replaces the directory during normal startup.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8').replace(/\r\n/g,'\n');
const json=p=>JSON.parse(read(p));
function renderGuides(shell,copy,registry,fr,en,it,es,ja){
 const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
 const decode=s=>s.replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">");
 const langs=Object.keys(copy),enabled=registry.languages.filter(l=>l.enabled).map(l=>l.id);
 if(langs.length!==enabled.length||langs.some(l=>!enabled.includes(l)))throw Error("Guide locale mismatch");
 const root=shell.match(/<link href="([^"]+)" rel="canonical">/)?.[1],title=decode(shell.match(/<title>([^<]+)<\/title>/)?.[1]||""),description=decode(shell.match(/<meta name="description" content="([^"]+)">/)?.[1]||"");
 if(!root||!title||!description)throw Error("Guide metadata missing");
 const urls=Object.fromEntries(langs.map(l=>[l,root+l+"/"]));
 if(!fr.length||[en.zones,es.zones,ja.zones].some(z=>z.length!==fr.length||z.some((a,i)=>a.id!==fr[i].id)))throw Error("Localized zone identity mismatch");
 const zones={fr,en:en.zones,it:en.zones.map(z=>({...z,name:it.domains.locations[z.name]})),es:es.zones,ja:ja.zones};
 const outputs={};
 function one(s,needle,repl){let n=0;const out=s.replace(needle,(...args)=>{n++;return typeof repl==="function"?repl(...args):repl;});if(n!==1)throw Error("Expected one guide replacement: "+needle+" got "+n);return out;}
 function meta(s,key,value){return one(s,new RegExp('(<meta '+key+' content=")[^"]+(")'),(_,a,b)=>a+esc(value)+b);}
 for(const id of langs){
  const c=copy[id],dex=id==="fr"?"pokedex/":id+"/pokedex/";
  const alternate=langs.map(l=>`<link rel="alternate" hreflang="${l}" href="${urls[l]}" data-bb2-dex-alternate>`).concat(`<link rel="alternate" hreflang="x-default" href="${urls.en}" data-bb2-dex-alternate>`).join("\n");
  const languageLinks=langs.map(l=>`<a href="${l}/" lang="${l}" hreflang="${l}">${esc(copy[l].name)}</a>`).join(" · ");
  if(zones[id].some(z=>typeof z.name!=="string"||!z.name.trim()))throw Error("Missing zone name "+id);
  const items=zones[id].map(z=>`<li data-seo-zone="${esc(z.id)}">${esc(z.name)}${z.parts>1?" ("+z.part+"/"+z.parts+")":""}</li>`).join("\n");
  const content=`<section data-bb2-guide-snapshot><h1>${esc(c.heading)}</h1><p>${esc(c.intro)}</p><nav aria-label="${esc(c.languages)}">${languageLinks}</nav><h2>${esc(c.links)}</h2><ul><li><a href="${dex}">${esc(c.dex)}</a></li><li><a href="profile/?lang=${id}">${esc(c.profile)}</a></li><li><a href="calc/?lang=${id}">${esc(c.calc)}</a></li></ul><h2>${esc(c.zones)} (${zones[id].length})</h2><ul>${items}</ul></section>`;
  let html=one(shell,'<html lang="fr">',`<html lang="${id}" data-bb2-guide-title="${esc(title)}" data-bb2-guide-description="${esc(description)}" data-bb2-guide-url="${root}">`);
  html=one(html,'<meta charset="utf-8">','<meta charset="utf-8">\n<base href="../" data-bb2-profile-base>');
  html=one(html,/<title>[^<]+<\/title>/,"<title>"+esc(c.title)+"</title>");
  html=meta(html,'name="description"',c.description);html=meta(html,'property="og:title"',c.title);html=meta(html,'property="og:description"',c.description);html=meta(html,'property="og:url"',urls[id]);
  html=one(html,/<link href="[^"]+" rel="canonical">/,'<link href="'+urls[id]+'" rel="canonical">\n'+alternate);
  html=one(html,/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/,(_,a,data,b)=>a+JSON.stringify({...JSON.parse(data),name:c.title,description:c.description,url:urls[id],inLanguage:id})+b);
  html=one(html,'<main id="wild" role="tabpanel"></main>','<main id="wild" role="tabpanel">'+content+'</main>');
  html=one(html,/<a href="#dex" aria-controls="dex"/,'<a href="'+dex+'" aria-controls="dex"');
  for(const section of ['shiny-rates','level-caps'])html=one(html,'<a href="fr/'+section+'/" aria-controls="'+section+'"','<a href="'+id+'/'+section+'/" aria-controls="'+section+'"');
  html=one(html,/(<select id="bb2-language"[^>]*>)[\s\S]*?(<\/select>)/,(_,a,b)=>a+langs.map(l=>'<option value="'+l+'"'+(l===id?' selected':'')+'>'+l.toUpperCase()+'</option>').join("")+b);
  html=one(html,"</head><body>",'<noscript><style>#bb2-data-status{display:none!important}</style></noscript>\n</head><body>');
  outputs["docs/"+id+"/index.html"]=html;
 }
 return {outputs,urls,count:fr.length};
}
const updateSitemap=(s,urls)=>{
 const clean=s.replace(/\s*<url>\s*<loc>https:\/\/b4yaa\.github\.io\/boundless-black-2\/docs\/(?:fr|en|it|es|ja)\/<\/loc>\s*<\/url>/g,"");
 const marker=/(\n  <url>\n    <loc>https:\/\/b4yaa\.github\.io\/boundless-black-2\/docs\/pokedex\/<\/loc>)/;
 if(!marker.test(clean))throw Error("Missing Pokédex sitemap marker");
 return clean.replace(marker,"\n"+Object.values(urls).map(u=>"  <url>\n    <loc>"+u+"</loc>\n  </url>").join("\n")+"$1");
};
const match=read('docs/js/navigation.js').match(/\/\* BB2_SEO_GUIDE_COPY \*\/ (\{[^\n]+\}) \/\* END_BB2_SEO_GUIDE_COPY \*\//);
assert(match,'Missing shared guide SEO copy');
const {outputs,urls,count}=renderGuides(read('docs/index.html'),JSON.parse(match[1]),json('docs/i18n/languages.json'),json('docs/data/explore-zones.json'),json('docs/i18n/en-runtime.json'),json('docs/i18n/it/ui.json'),json('docs/i18n/es/runtime.json'),json('docs/i18n/ja/runtime.json'));
outputs['sitemap.xml']=updateSitemap(read('sitemap.xml'),urls);
const mode=process.argv[2]||'--check';
assert(['--check','--write'].includes(mode),'Usage: node tools/build-seo-guide.mjs [--check|--write]');
for(const [file,content] of Object.entries(outputs)){
 const dest=path.join(root,file);
 if(mode==='--write'){fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,content,'utf8');}
 else assert.equal(read(file),content,'Stale generated file '+file+'; run node tools/build-seo-guide.mjs --write');
}
console.log('OK: five localized original wiki entry points, '+count+' zone IDs per language, self canonicals, reciprocal hreflang, sitemap.');
