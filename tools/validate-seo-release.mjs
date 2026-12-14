// Final SEO release audit. Read-only, no dependencies or browser required.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read=p=>fs.readFileSync(path.join(root,p),'utf8').replace(/\r\n/g,'\n');
const exists=p=>fs.existsSync(path.join(root,p))&&fs.statSync(path.join(root,p)).isFile();
const hashes=new Map();const hash=p=>{if(!hashes.has(p))hashes.set(p,createHash('sha256').update(read(p)).digest('hex'));return hashes.get(p);};
const resolve=(base,ref)=>{const u=new URL(ref,new URL(base,'https://audit.test/'));if(u.origin!=='https://audit.test')throw Error('Unsafe local reference '+ref);return decodeURIComponent(u.pathname.slice(1));};
function auditSEO(read,exists,hash,resolve){
 const require=(v,m)=>{if(!v)throw Error(m)};
 const root="https://b4yaa.github.io/boundless-black-2/";
 const langs=JSON.parse(read("docs/i18n/languages.json")).languages.filter(l=>l.enabled).map(l=>l.id);
 const sections=["shiny-rates","level-caps","trainers","key-items","legendaries","map","tms","secrets","story-guide"];
 const dex=l=>"docs/"+(l==="fr"?"":l+"/")+"pokedex/";
 const routes=["","docs/","docs/calc/","docs/profile/",...langs.flatMap(l=>["docs/"+l+"/",dex(l),...sections.map(s=>"docs/"+l+"/"+s+"/")])];
 const locs=[...read("sitemap.xml").matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]);require(locs.length===routes.length&&new Set(locs).size===routes.length&&routes.every(r=>locs.includes(root+r)),"Sitemap routes or duplicate URLs");
 const tags=(html,name)=>[...html.matchAll(new RegExp("<"+name+"\\b[^>]*>","gi"))].map(m=>m[0]);
 const attr=(tag,k)=>tag.match(new RegExp("\\b"+k+'\\s*=\\s*(?:"([^"]*)"|\\\'([^\\\']*)\\\')','i'))?.slice(1).find(x=>x!==undefined);
 const checks=new Set(),titles=new Set();let assets=0,alternates=0,links=0;
 for(const route of routes){
  const file=route+"index.html",html=read(file),linkTags=tags(html,"link"),title=html.match(/<title>([^<]+)<\/title>/)?.[1],meta=tags(html,"meta");
  const canonical=linkTags.filter(t=>attr(t,"rel")==="canonical");require(canonical.length===1&&attr(canonical[0],"href")===root+route,"Canonical: "+file);
  require(title&&meta.some(t=>attr(t,"name")==="description"&&attr(t,"content")),"Missing SEO metadata: "+file);
  require(!meta.some(t=>["robots","googlebot"].includes(attr(t,"name"))&&/noindex/i.test(attr(t,"content")||"")),"Unexpected noindex: "+file);titles.add(title);
  const local=route.match(/^docs\/([a-z]{2})\/(.*)$/),lang=local?.[1]||(route==="docs/pokedex/"?"fr":null),slug=route==="docs/pokedex/"?"pokedex":local?.[2].replace(/\/$/,"")||"";
  if(lang){
   require(langs.includes(lang)&&html.match(/<html lang="([^"]+)"/)?.[1]===lang,"Language: "+file);
   const alts=linkTags.filter(t=>attr(t,"rel")==="alternate"&&attr(t,"hreflang"));require(alts.length===langs.length+1,"Hreflang count: "+file);
   for(const l of [...langs,"x-default"]){const target=l==="x-default"?"en":l,url=root+(slug==="pokedex"?dex(target):"docs/"+target+"/"+(slug?slug+"/":""));require(alts.some(t=>attr(t,"hreflang")===l&&attr(t,"href")===url),"Hreflang "+l+": "+file);alternates++;}
   const selected=slug==="pokedex"?"dex":slug==="map"?"carte":slug||"wild";
   const anchors=tags(html,"a");if(selected==="carte")require(anchors.some(t=>attr(t,"data-tab")==="carte"&&attr(t,"aria-current")==="page"),"Map selection: "+file);else require(anchors.some(t=>attr(t,"aria-controls")===selected&&attr(t,"aria-selected")==="true"),"Selected tab: "+file);
   if(!slug){const snap=html.match(/<section data-bb2-guide-snapshot>[\s\S]*?<\/ul>/)?.[0]||"";for(const s of sections){require(snap.includes('href="'+lang+'/'+s+'/"'),"Missing section index link: "+file+" "+s);links++;}}
   const panel=tags(html,"main").filter(t=>attr(t,"id")===selected);require(panel.length===1&&!/\shidden(?:[=\s>])/.test(panel[0]),"Visible panel: "+file);
  }
  const baseTag=tags(html,"base")[0],base=baseTag?resolve(route,attr(baseTag,"href")):route;
  for(const [name,key] of [["img","src"],["script","src"],["link","href"],["source","src"]]){
   for(const tag of tags(html,name)){
    const value=attr(tag,key);if(!value||/^(?:https?:|\/\/|data:|#|mailto:|blob:)/i.test(value))continue;
    const target=resolve(base,value.split(/[?#]/)[0]);require(exists(target),"Missing asset "+target+" in "+file);assets++;checks.add(target);
    const version=value.match(/[?&]v=([a-f0-9]{16})(?:&|$)/)?.[1];if(version&&/\.(?:js|css)$/.test(target))require(hash(target).slice(0,16)===version,"Stale asset version "+target+" in "+file);
   }
  }
 }
 return {pages:routes.length,localized:langs.length*(sections.length+2),alternates,links,assets,uniqueAssets:checks.size,uniqueTitles:titles.size};
}
const result=auditSEO(read,exists,hash,resolve);
console.log('OK: '+JSON.stringify(result));
if(process.argv.includes('--full')){
 for(const tool of ['update-assets-v6.mjs','build-seo-sections.mjs','build-seo-guide.mjs','build-seo-pokedex.mjs','build-seo-map.mjs','build-seo-tms.mjs','build-seo-adventure.mjs','test-seo-pokedex-routing.mjs',...Array.from({length:6},(_,i)=>'test-performance-v'+(i+1)+'.mjs')]){
  console.log('\\n--- '+tool+' ---');execFileSync(process.execPath,[path.join(root,'tools',tool)],{stdio:'inherit'});
 }
 console.log('OK: generated pages, routing and performance regression tests.');
}
