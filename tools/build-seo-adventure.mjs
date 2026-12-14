// Build Secrets and Story Guide routes using existing localized wiki data and runtime.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {renderInteractiveEntry} from './seo-interactive-entry.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8').replace(/\r\n/g,'\n');
const json=p=>JSON.parse(read(p));
function renderAdventureEntries(shell,registry,copy,rawSecrets,patches,storyBrowser,storyView,renderInteractiveEntry){
 const esc=s=>String(s??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
 const require=(v,m)=>{if(!v)throw Error(m)};
 const w={};new Function("window",storyBrowser)(w);new Function("window",storyView)(w);
 const api=w.BB2StoryGuide,langs=registry.languages.filter(l=>l.enabled),outputs={},urls=[];
 const visible=api.sideActivities.filter(a=>["quest","encounter","gift"].includes(a.type)&&a.completion!=="informational"&&a.id!=="pwt-shop");
 const root=shell.match(/<link href="([^"]+)" rel="canonical">/)[1];
 for(const {id} of langs){
  const trans=w.BB2StoryView.translator(api,id);
  const localSecrets=id==="fr"?rawSecrets:rawSecrets.replace(/<([a-z][a-z0-9]*)\b([^>]*\bdata-bb2-i18n="(\d+)"[^>]*)>([^<]*)/gi,(_,tag,attrs,key,original)=>{
   const p={...patches.en[key],...patches[id]?.[key]};require(Object.keys(p).length,"Missing secret translation "+id+" "+key);
   if(p.alt!==undefined)attrs=attrs.replace(/\balt="[^"]*"/,'alt="'+esc(p.alt)+'"');
   if(p.text!==undefined)original=esc(p.text);
   return "<"+tag+attrs+">"+original;
  });
  const chapters=new Map();
  for(const raw of api.catalogue){
   const r=trans.row(raw);require(r.objective&&r.location,"Missing story translation "+id+" "+raw.id);
   if(!chapters.has(raw.group))chapters.set(raw.group,{title:trans.chapter(raw.group,raw.groupTitle),rows:[]});
   chapters.get(raw.group).rows.push(`<li data-story-step="${esc(raw.id)}"><strong>${esc(r.objective)}</strong> — ${esc(r.location)}${r.guidance?`<p>${esc(r.guidance)}</p>`:""}</li>`);
  }
  const main=[...chapters.values()].map(g=>`<section class="sg-panel"><h3>${esc(g.title)}</h3><ol>${g.rows.join("")}</ol></section>`).join("");
  const side=visible.map(raw=>{const r=trans.side(raw);require(r.title&&r.location,"Missing side title "+id+" "+raw.id);return `<li data-story-side="${esc(raw.id)}"><strong>${esc(r.title)}</strong> — ${esc(r.location)}${r.unlock?`<p>${esc(r.unlock)}</p>`:""}${r.condition?`<p>${esc(r.condition)}</p>`:""}</li>`;}).join("");
  for(const s of ["secrets","story-guide"]){
   const c=copy[s][id],url=root+id+"/"+s+"/";
   const snapshot=s==="secrets"?`<h1>${esc(c.tab)} — Boundless Black 2</h1>${localSecrets}`:`<h1>${esc(c.tab)} — Boundless Black 2</h1><p>${esc(c.description)}</p><h2>${esc(c.main)}</h2>${main}<section class="sg-panel"><h2>${esc(c.side)}</h2><ul>${side}</ul></section>`;
   require(s==="secrets"?(snapshot.match(/<article class="secret legend">/g)||[]).length===6:(snapshot.match(/data-story-step=/g)||[]).length===api.catalogue.length,"Snapshot count "+s+" "+id);
   const ref=`<title>${esc(c.title)}</title><meta name="description" content="${esc(c.description)}"><main>${snapshot}</main>`;
   const html=renderInteractiveEntry(shell,registry,id,s,s,ref,c.tab);
   require(html.includes('href="'+url+'" rel="canonical"')&&html.includes('data-seo-interactive="'+s+'"')&&html.includes('aria-controls="'+s+'" aria-selected="true"'),"Entry route contract "+s+" "+id);
   require((html.match(/data-bb2-dex-alternate/g)||[]).length===langs.length+1,"Alternates "+s+" "+id);
   outputs["docs/"+id+"/"+s+"/index.html"]=html;urls.push(url);
  }
 }
 return {outputs,urls,mainCount:api.catalogue.length,sideCount:visible.length};
}
function updateSitemap(s,urls){
 const wanted=new Set(urls),clean=s.replace(/\s*<url>\s*<loc>([^<]+)<\/loc>\s*<\/url>/g,(a,u)=>wanted.has(u)?"":a);
 const marker="\n  <url>\n    <loc>https://b4yaa.github.io/boundless-black-2/docs/fr/tms/</loc>";
 if(!clean.includes(marker))throw Error("Missing TM sitemap marker");
 return clean.replace(marker,"\n"+urls.map(u=>"  <url>\n    <loc>"+u+"</loc>\n  </url>").join("\n")+marker);
}
const copy=JSON.parse(read('docs/js/navigation.js').match(/\/\* BB2_SEO_ADVENTURE_COPY \*\/ (\{[^\n]+\}) \/\* END_BB2_SEO_ADVENTURE_COPY \*\//)[1]);
const patches={en:json('docs/i18n/en-runtime.json').patches,it:json('docs/i18n/it/core.json'),es:json('docs/i18n/es/core.json'),ja:json('docs/i18n/ja/sections/core.json')};
const {outputs,urls,mainCount,sideCount}=renderAdventureEntries(read('docs/index.html'),json('docs/i18n/languages.json'),copy,read('docs/fragments/secrets.html'),patches,read('docs/story-guide-browser.js'),read('docs/story-guide-view.js'),renderInteractiveEntry);
outputs['sitemap.xml']=updateSitemap(read('sitemap.xml'),urls);
const mode=process.argv[2]||'--check';
assert(['--check','--write'].includes(mode));
for(const [file,content] of Object.entries(outputs)){
 const dest=path.join(root,file);
 if(mode==='--write'){fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,content,'utf8');}
 else assert.equal(read(file),content,'Stale generated file '+file);
}
console.log('OK: '+urls.length+' localized Secrets and Story Guide routes; 6 secret encounters, '+mainCount+' main story steps, '+sideCount+' visible side activities per language.');
