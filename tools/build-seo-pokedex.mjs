// Generate indexable entries for the ORIGINAL interactive wiki, never a separate simplified UI.
// The pre-rendered table is replaced by the existing loader, preserving all runtime behavior.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8').replace(/\r\n/g,'\n');
function renderAll(shell,fragment,game,labels,registry,copy){
 const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
 const decode=s=>s.replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">");
 const langs=Object.keys(copy);
 const guideCanonical=shell.match(/<link href="([^"]+)" rel="canonical">/)?.[1];
 const guideTitle=decode(shell.match(/<title>([^<]+)<\/title>/)?.[1]||"");
 const guideDescription=decode(shell.match(/<meta name="description" content="([^"]+)">/)?.[1]||"");
 if(!guideCanonical||!guideTitle||!guideDescription)throw Error("Missing guide metadata");
 const route=id=>id==="fr"?"pokedex/":id+"/pokedex/";
 const urls=Object.fromEntries(langs.map(id=>[id,guideCanonical+route(id)]));
 const enabled=registry.languages.filter(l=>l.enabled).map(l=>l.id);
 if(langs.length!==enabled.length||langs.some(id=>!enabled.includes(id)))throw Error("SEO language registry mismatch");
 const sourceRows=new Map([...fragment.matchAll(/<tr\b[^>]*data-k="([^"]+)"[^>]*>[\s\S]*?<\/tr>/g)].map(m=>[m[1],m[0]]));
 const by=new Map(game.mons.map(m=>[m.k,m]));
 if(sourceRows.size!==game.mons.length||by.size!==game.mons.length)throw Error("Source row/catalogue mismatch");
 const baseArceus=by.get("493-0"),fairy=by.get("493-17"),normal=by.get("970-0");
 if(!baseArceus||!fairy||!normal)throw Error("Missing type-change source");
 const expanded=game.mons.slice(),derived=[];
 for(let t=1;t<=16;t++){
  const k="493-"+t,model=by.get("970-"+t);
  if(!model||model.t[0]!==t||by.has(k))throw Error("Invalid Arceus type "+t);
  derived.push({...baseArceus,k,t:[t],derivedType:t,model:model.k});
 }
 expanded.splice(expanded.indexOf(fairy),0,...derived);
 const species=new Set(expanded.map(m=>m.d)).size;
 const outputs={};
 function one(s,pattern,repl){
  let count=0;const out=s.replace(pattern,(...args)=>{count++;return typeof repl==="function"?repl(...args):repl;});
  if(count!==1)throw Error("Expected one match: "+pattern+"; got "+count);
  return out;
 }
 function meta(s,key,value){return one(s,new RegExp('(<meta '+key+' content=")[^"]+(")'),(_,a,b)=>a+esc(value)+b);}
 for(const id of langs){
  const c=copy[id],dict=labels[id],base=labels[registry.languages.find(l=>l.id===id).base];
  if(dict?.schema!==1||base?.schema!==1)throw Error("Missing language catalogue "+id);
  const name=k=>dict.pokemon?.[k]||base.pokemon[k],type=t=>dict.types?.[t]||base.types[t];
  const rows=expanded.map(m=>{
   let row=sourceRows.get(m.derivedType?"493-0":m.k);
   let label=name(m.k);
   if(m.derivedType){
    const model=name(m.model),normalName=name(normal.k),baseName=name(baseArceus.k);
    label=model&&normalName&&baseName&&model.includes(normalName)?model.replace(normalName,baseName):baseName+" ("+type(m.derivedType)+")";
    row=one(row,/data-k="493-0"/,'data-k="'+m.k+'"');
    row=one(row,/<img\b[^>]*>/,img=>img.replace(/src="[^"]+"/,'src="img/storage-forms/'+m.k+'.png"').replace(/height="\d+"/,'height="60"').replace(/width="\d+"/,'width="60"'));
   }
   if(!row||!label||m.t.some(t=>!type(t)||!game.colours[t])||m.s.length!==6||m.s.some(v=>!Number.isInteger(v)))throw Error("Invalid localized row "+id+" "+m.k);
   row=one(row,/(<td class="dnm"[^>]*>)[^<]*/,(_,a)=>a+esc(label));
   row=one(row,/(<td class="dty">)[\s\S]*?(<\/td>)/,(_,a,b)=>a+m.t.map(t=>'<span class="type" style="--t:'+esc(game.colours[t])+'">'+esc(type(t))+'</span>').join(" ")+b);
   let stat=0;row=row.replace(/(<td class="dst">)[^<]+(<\/td>)/g,(_,a,b)=>a+m.s[stat++]+b);
   if(stat!==6)throw Error("Invalid stat row "+m.k);
   row=one(row,/(<td class="dbs">)[^<]+(<\/td>)/,(_,a,b)=>a+m.s.reduce((a,b)=>a+b,0)+b);
   row=row.replace(/(<small\b[^>]*>)(?:Méga|Mega)(<\/small>)/g,(_,a,b)=>a+esc(c.mega)+b);
   // Only the pre-rendered snapshot is simplified: the original data loader replaces it with the unchanged interactive fragment.
   return row.replace(/ data-(?:q|bb2-i18n)="[^"]*"/g,"");
  }).join("\n");
  let dex=one(fragment,/<tbody>[\s\S]*?<\/tbody>/,"<tbody>\n"+rows+"\n</tbody>");
  dex=one(dex,/<thead>[\s\S]*?<\/thead>/,header=>{
   let i=0;const result=header.replace(/(<th\b[^>]*>)[\s\S]*?(<\/th>)/g,(_,a,b)=>a+esc(c.headers[i++])+b);
   if(i!==c.headers.length)throw Error("Unexpected table headers");return result;
  });
  dex=one(dex,/<input\b[^>]*id="dexq"[^>]*>/,tag=>tag.replace(/aria-label="[^"]*"/,'aria-label="'+esc(c.search)+'"').replace(/placeholder="[^"]*"/,'placeholder="'+esc(c.search)+'"'));
  const prefix=id==="fr"?"../":"../../";
  const alternates=langs.map(l=>`<link rel="alternate" hreflang="${l}" href="${urls[l]}" data-bb2-dex-alternate>`).concat(`<link rel="alternate" hreflang="x-default" href="${urls.en}" data-bb2-dex-alternate>`).join("\n");
  let html=one(shell,'<html lang="fr">',`<html lang="${id}" data-bb2-guide-title="${esc(guideTitle)}" data-bb2-guide-description="${esc(guideDescription)}" data-bb2-guide-url="${guideCanonical}">`);
  html=one(html,'<meta charset="utf-8">','<meta charset="utf-8">\n<base href="'+prefix+'" data-bb2-profile-base>');
  html=one(html,/<title>[^<]+<\/title>/,"<title>"+esc(c.title)+"</title>");
  html=meta(html,'name="description"',c.description);html=meta(html,'property="og:title"',c.title);html=meta(html,'property="og:description"',c.description);html=meta(html,'property="og:url"',urls[id]);
  html=one(html,/<link href="[^"]+" rel="canonical">/,'<link href="'+urls[id]+'" rel="canonical">\n'+alternates);
  html=one(html,/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/,(_,a,data,b)=>a+JSON.stringify({...JSON.parse(data),name:c.title,description:c.description,url:urls[id],inLanguage:id})+b);
  html=one(html,'<main id="wild" role="tabpanel"></main>','<main id="wild" role="tabpanel" hidden></main>');
  const heading='<h1 data-for="dex" style="position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0">'+esc(c.heading)+'</h1>';
  html=one(html,'<main hidden="" id="dex" role="tabpanel"></main>',heading+'<main id="dex" role="tabpanel">'+dex+'</main>');
  html=one(html,'aria-controls="wild" aria-selected="true"','aria-controls="wild" aria-selected="false"');
  html=one(html,'aria-controls="dex" aria-selected="false"','aria-controls="dex" aria-selected="true"');
  html=one(html,/(<a href="#dex" aria-controls="dex"[^>]*>Pokédex<span>)\d+(<\/span>)/,(_,a,b)=>a+expanded.length+b);
  html=one(html,/<a href="#dex" aria-controls="dex"/,'<a href="'+route(id)+'" aria-controls="dex"');
  for(const [,section] of shell.matchAll(/<a href="fr\/([a-z-]+)\/" aria-controls="\1"/g))html=one(html,'<a href="fr/'+section+'/" aria-controls="'+section+'"','<a href="'+id+'/'+section+'/" aria-controls="'+section+'"');
  html=one(html,/(<select id="bb2-language"[^>]*>)[\s\S]*?(<\/select>)/,(_,a,b)=>a+langs.map(l=>'<option value="'+l+'"'+(l===id?' selected':'')+'>'+l.toUpperCase()+'</option>').join("")+b);
  // Without JS, show the original table rather than the normal boot overlay. With JS, the existing loader and styling are unchanged.
  const languageLinks=langs.map(l=>'<a href="'+route(l)+'" lang="'+l+'" hreflang="'+l+'">'+esc(copy[l].name)+'</a>').join(" · ");
  html=one(html,"</head><body>",'<noscript><style>#bb2-data-status{display:none!important}</style></noscript>\n</head><body>\n<noscript><nav>'+languageLinks+'</nav></noscript>');
  const count=[...html.matchAll(/<tr\b[^>]*data-k="([^"]+)"/g)];
  if(count.length!==expanded.length||new Set(count.map(m=>m[1])).size!==expanded.length)throw Error("Rendered row mismatch "+id);
  outputs["docs/"+route(id)+"index.html"]=html;
 }
 return {outputs,urls,species,count:expanded.length};
}
const source=read('docs/js/navigation.js');
const match=source.match(/\/\* BB2_SEO_DEX_COPY \*\/ (\{[^\n]+\}) \/\* END_BB2_SEO_DEX_COPY \*\//);
assert(match,'Missing shared Pokédex SEO copy');
const copy=JSON.parse(match[1]);
const registry=JSON.parse(read('docs/i18n/languages.json'));
const game=JSON.parse(read('docs/data/dex-game.json'));
const labels=Object.fromEntries(registry.languages.filter(l=>l.enabled).map(l=>[l.id,JSON.parse(read('docs/'+(l.catalogue?.path||'i18n/'+l.id+'/dex.json')))]));
const {outputs,urls,species,count}=renderAll(read('docs/index.html'),read('docs/fragments/dex.html'),game,labels,registry,copy);
const sitemap=read('sitemap.xml');
const oldSitemap=sitemap.replace(/\s*<url>\s*<loc>https:\/\/b4yaa\.github\.io\/boundless-black-2\/docs\/(?:[a-z]{2}\/)?pokedex\/<\/loc>\s*<\/url>/g,'');
// Keep the Pokédex group before the later adventure, machine and map groups.
// A fresh sitemap without those groups can still be bootstrapped at its end.
const dexMarker=/\n  <url>\n    <loc>https:\/\/b4yaa\.github\.io\/boundless-black-2\/docs\/(?:fr|en|it|es|ja)\/(?:secrets|story-guide|tms|map)\/<\/loc>/;
const dexEntries=Object.values(urls).map(url=>'  <url>\n    <loc>'+url+'</loc>\n  </url>').join('\n');
const newSitemap=dexMarker.test(oldSitemap)?oldSitemap.replace(dexMarker,m=>'\n'+dexEntries+m):oldSitemap.replace(/\s*<\/urlset>\s*$/,'\n'+dexEntries+'\n</urlset>\n');
assert(newSitemap.includes('</urlset>'),'Invalid sitemap');
outputs['sitemap.xml']=newSitemap;
const mode=process.argv[2]||'--check';
assert(['--write','--check'].includes(mode),'Usage: node tools/build-seo-pokedex.mjs [--write|--check]');
for(const [file,content] of Object.entries(outputs)){
 const dest=path.join(root,file);
 if(mode==='--write'){fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,content,'utf8');}
 else assert.equal(read(file),content,'Stale generated file '+file+'; run node tools/build-seo-pokedex.mjs --write');
}
console.log('OK: five original interactive Pokédex entry points, '+species+' species, '+count+' pre-rendered entries including 16 Arceus forms, self canonicals, reciprocal hreflang, sitemap.');
