// Generate indexable localized reference sections of the original interactive wiki.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {renderCatalogue} from './seo-catalogue-snapshot.mjs';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8').replace(/\r\n/g,'\n');
const json=p=>JSON.parse(read(p));
function renderSections(shell,copy,registry,packs,rawCaps,baseCaps,caps,shinySource,only=null,catalogues={}){
 const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
 const decode=s=>s.replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">");
 const langs=registry.languages.filter(l=>l.enabled),ids=langs.map(l=>l.id),sections=Object.keys(copy);
 const root=shell.match(/<link href="([^"]+)" rel="canonical">/)?.[1],title=decode(shell.match(/<title>([^<]+)<\/title>/)?.[1]||""),description=decode(shell.match(/<meta name="description" content="([^"]+)">/)?.[1]||"");
 if(!root||!title||!description)throw Error("Missing wiki metadata");
 const route=(section,id)=>id+"/"+section+"/";
 function one(s,needle,repl){let n=0;const out=s.replace(needle,(...args)=>{n++;return typeof repl==="function"?repl(...args):repl;});if(n!==1)throw Error("Expected one section replacement: "+needle+" got "+n);return out;}
 function meta(s,key,value){return one(s,new RegExp('(<meta '+key+' content=")[^"]+(")'),(_,a,b)=>a+esc(value)+b);}
 // Use the existing renderer and its translated strings; fail on unsupported DOM operations.
 class Node {
  constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.text="";}
  set textContent(value){this.text=String(value);this.children=[];}
  set className(value){this.attrs.class=value;}
  set id(value){this.attrs.id=value;}
  set scope(value){this.attrs.scope=value;}
  set tabIndex(value){this.attrs.tabindex=String(value);}
  setAttribute(name,value){this.attrs[name]=String(value);}
  append(...nodes){this.children.push(...nodes);}
  replaceChildren(...nodes){this.children=nodes;this.text="";}
  createTHead(){const n=new Node("thead");this.append(n);return n;}
  createTBody(){const n=new Node("tbody");this.append(n);return n;}
  insertRow(){const n=new Node("tr");this.append(n);return n;}
  html(){return "<"+this.tag+Object.entries(this.attrs).filter(([,v])=>v!=="").map(([k,v])=>' '+k+'="'+esc(v)+'"').join("")+">"+esc(this.text)+this.children.map(n=>n.html()).join("")+"</"+this.tag+">";}
 }
 const outputs={},urls=[];
 for(const section of sections){
  if(only&&only!==section)continue;
  if(Object.keys(copy[section]).length!==ids.length||ids.some(l=>!copy[section][l]))throw Error("Section locale mismatch "+section);
  for(const {id,locale} of langs){
   const c=copy[section][id],url=root+route(section,id);
   let snapshot,tabTitle;
   if(section==="shiny-rates"){
    const messages=packs[id].messages,panel=new Node("main"),tab=new Node("a");
    const document={getElementById:name=>{if(name!=="shiny-rates")throw Error("Unexpected ID "+name);return panel;},querySelector:selector=>{if(selector!=='[data-tab="shiny-rates"]')throw Error("Unexpected selector "+selector);return tab;},createElement:tag=>new Node(tag)};
    const BB2_I18N={locale,t(key,params={}){if(typeof messages[key]!=="string")throw Error("Missing "+id+" translation "+key);return messages[key].replace(/\{(\w+)\}/g,(_,p)=>{if(!(p in params))throw Error("Missing parameter "+p);return String(params[p]);});}};
    new Function("document","BB2_I18N",shinySource)(document,BB2_I18N);
    snapshot=panel.children.map(n=>n.html()).join("");tabTitle=messages["shiny_rates.title"];
    if((snapshot.match(/<tbody>[\s\S]*?<\/tbody>/)?.[0].match(/<tr(?:\s|>)/g)||[]).length!==10||(snapshot.match(/<thead>[\s\S]*?<\/thead>/)?.[0].match(/<th(?:\s|>)/g)||[]).length!==13)throw Error("Invalid shiny table "+id);
   }else if(section==="level-caps"){
    const labels=id==="fr"?{}:{...baseCaps,...caps[id]};
    const badge=n=>({fr:n+" badge"+(n===1?"":"s"),en:n+" badge"+(n===1?"":"s"),it:n+" medagli"+(n===1?"a":"e"),es:n+" medalla"+(n===1?"":"s"),ja:"バッジ"+n+"個"}[id]);
    snapshot=rawCaps.replace(/(<(?:h2|span|b)\b[^>]*?) data-bb2-i18n="(\d+)"([^>]*>)([^<]*)/g,(_,a,k,b,v)=>{if(id!=="fr"&&typeof labels[k]?.text!=="string")throw Error("Missing cap translation "+id+" "+k);return a+b+(id==="fr"?v:esc(labels[k].text));})
     .replace(/(<span class="lcstage">)([1-8]) badges?(<\/span>)/g,(_,a,n,b)=>a+esc(badge(Number(n)))+b);
    tabTitle=id==="fr"?"Limites de niveau":labels["68518"].text;
    if((snapshot.match(/<li>/g)||[]).length!==10)throw Error("Invalid cap count "+id);
   }else if(catalogues[section]?.[id]){
    const result=catalogues[section][id];snapshot=result.html;tabTitle=result.title;
   }else throw Error("Unknown section "+section);
   const alternates=ids.map(l=>`<link rel="alternate" hreflang="${l}" href="${root+route(section,l)}" data-bb2-dex-alternate>`).concat(`<link rel="alternate" hreflang="x-default" href="${root+route(section,"en")}" data-bb2-dex-alternate>`).join("\n");
   const links=langs.map(l=>`<a href="${route(section,l.id)}" lang="${l.id}" hreflang="${l.id}">${esc(l.name)}</a>`).join(" · ");
   let html=one(shell,'<html lang="fr">',`<html lang="${id}" data-bb2-guide-title="${esc(title)}" data-bb2-guide-description="${esc(description)}" data-bb2-guide-url="${root}">`);
   html=one(html,'<meta charset="utf-8">','<meta charset="utf-8">\n<base href="../../" data-bb2-profile-base>');
   html=one(html,/<title>[^<]+<\/title>/,"<title>"+esc(c.title)+"</title>");
   html=meta(html,'name="description"',c.description);html=meta(html,'property="og:title"',c.title);html=meta(html,'property="og:description"',c.description);html=meta(html,'property="og:url"',url);
   html=one(html,/<link href="[^"]+" rel="canonical">/,'<link href="'+url+'" rel="canonical">\n'+alternates);
   html=one(html,/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/,(_,a,data,b)=>a+JSON.stringify({...JSON.parse(data),name:c.title,description:c.description,url,inLanguage:id})+b);
   html=one(html,'<main id="wild" role="tabpanel"></main>','<main id="wild" role="tabpanel" hidden></main>');
   html=one(html,new RegExp('<main hidden(?:="")? id="'+section+'" role="tabpanel"></main>'),'<main id="'+section+'" role="tabpanel">'+snapshot+'</main>');
   html=one(html,'aria-controls="wild" aria-selected="true"','aria-controls="wild" aria-selected="false"');
   html=one(html,new RegExp('(<a href="fr/'+section+'/" aria-controls="'+section+'" aria-selected=")false("[^>]*>)[^<]+((?:<span>\\d+</span>)?</a>)'),(_,a,b,d)=>a+'true'+b+esc(tabTitle)+d);
   for(const [,s] of shell.matchAll(/<a href="fr\/([a-z-]+)\/" aria-controls="\1"/g))html=one(html,'<a href="fr/'+s+'/" aria-controls="'+s+'"','<a href="'+route(s,id)+'" aria-controls="'+s+'"');
   html=one(html,/<a href="#dex" aria-controls="dex"/,'<a href="'+(id==="fr"?"pokedex/":id+"/pokedex/")+'" aria-controls="dex"');
   html=one(html,/(<select id="bb2-language"[^>]*>)[\s\S]*?(<\/select>)/,(_,a,b)=>a+ids.map(l=>'<option value="'+l+'"'+(l===id?' selected':'')+'>'+l.toUpperCase()+'</option>').join("")+b);
   html=html.replace(/(<[^>]+data-for="wild"[^>]*)(>)/g,(all,a,b)=>/\bhidden(?:\s|=|$)/.test(a)?all:a+" hidden"+b);
   html=one(html,"</head><body>",'<noscript><style>#bb2-data-status{display:none!important}</style></noscript>\n</head><body>\n<noscript><nav>'+links+'</nav></noscript>');
   outputs["docs/"+route(section,id)+"index.html"]=html;urls.push(url);
  }
 }
 return {outputs,urls};
}
function updateSitemap(s,urls){
 const wanted=new Set(urls);
 const clean=s.replace(/\s*<url>\s*<loc>([^<]+)<\/loc>\s*<\/url>/g,(all,url)=>wanted.has(url)?'':all);
 const marker=/(\n  <url>\n    <loc>https:\/\/b4yaa\.github\.io\/boundless-black-2\/docs\/fr\/<\/loc>)/;
 if(!marker.test(clean))throw Error("Missing guide sitemap marker");
 return clean.replace(marker,"\n"+urls.map(u=>"  <url>\n    <loc>"+u+"</loc>\n  </url>").join("\n")+"$1");
}
const copy=JSON.parse(read('docs/js/navigation.js').match(/\/\* BB2_SEO_SECTION_COPY \*\/ (\{[^\n]+\}) \/\* END_BB2_SEO_SECTION_COPY \*\//)[1]);
const registry=json('docs/i18n/languages.json');
const langs=registry.languages.filter(l=>l.enabled);
const packs=Object.fromEntries(langs.map(l=>[l.id,json('docs/'+l.ui.path)]));
const caps=Object.fromEntries(langs.filter(l=>l.sections).map(l=>[l.id,json('docs/'+l.sections['level-caps'].path)]));
const catalogueIds=['trainers','key-items','legendaries'];
const sources=Object.fromEntries(catalogueIds.map(s=>[s,read('docs/fragments/'+s+'.html')]));
const enRuntime=json('docs/i18n/en-runtime.json');
const frZones=json('docs/data/explore-zones.json');
const localizedZones={en:enRuntime.zones,es:json('docs/i18n/es/runtime.json').zones,ja:json('docs/i18n/ja/runtime.json').zones};
const zoneNames=Object.fromEntries(langs.map(l=>{
 const list=l.id==='fr'?frZones:l.id==='it'?enRuntime.zones.map(z=>({...z,name:packs.it.domains.locations[z.name]||z.name})):localizedZones[l.id];
 assert(list.length===frZones.length&&list.every((z,i)=>z.id===frZones[i].id),'Catalogue zone identity mismatch '+l.id);
 return [l.id,Object.fromEntries(frZones.map((z,i)=>[z.name,list[i].name]))];
}));
const dex=Object.fromEntries(langs.map(l=>[l.id,json('docs/'+(l.catalogue?.path||'i18n/'+l.id+'/dex.json'))]));
const basePatches={trainers:json('docs/i18n/en-trainers.json'),'key-items':json('docs/i18n/en-key-items.json'),legendaries:enRuntime.patches};
const trainerGrids=json('docs/data/trainer-presentation.json').sections.trainers.statGrids;
const catalogues=Object.fromEntries(catalogueIds.map(section=>[section,Object.fromEntries(langs.map(l=>{
 const entry=l.sections?.[section==='legendaries'?'core':section];
 const overlay=entry?json('docs/'+entry.path):{};
 return [l.id,renderCatalogue(section,l.id,copy[section][l.id],sources[section],{
  pack:packs[l.id],enUi:enRuntime.ui,basePatches:basePatches[section],overlay,dex:dex[l.id],frDex:dex.fr,enDex:dex.en,zoneNames:zoneNames[l.id],trainerGrids
 })];
}))]));
const {outputs,urls}=renderSections(read('docs/index.html'),copy,registry,packs,read('docs/fragments/level-caps.html'),json('docs/i18n/en-level-caps.json'),caps,read('docs/js/shiny-rates.js'),null,catalogues);
outputs['sitemap.xml']=updateSitemap(read('sitemap.xml'),urls);
const mode=process.argv[2]||'--check';
assert(['--check','--write'].includes(mode),'Usage: node tools/build-seo-sections.mjs [--check|--write]');
for(const [file,content] of Object.entries(outputs)){
 const dest=path.join(root,file);
 if(mode==='--write'){fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,content,'utf8');}
 else assert.equal(read(file),content,'Stale generated file '+file+'; run node tools/build-seo-sections.mjs --write');
}
console.log('OK: '+Object.keys(copy).length*langs.length+' localized original wiki section routes, reciprocal hreflang, canonicals, sitemap.');
for(const id of catalogueIds){const result=catalogues[id].fr;console.log(id+': '+result.count+' records per language; '+result.omitted+' deliberately omitted from the SEO summary.');}
