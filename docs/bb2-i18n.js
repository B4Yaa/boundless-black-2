/* V4 language registry, keyed messages and legacy FR/EN catalogue adapter.
 * Language selection never changes save/progress keys. Third-party packs inherit English.
 */
(function(){
 'use strict';
 const KEY='bb2-language-v1';
 const own=(obj,key)=>obj!=null&&Object.prototype.hasOwnProperty.call(obj,key);
 const lookup=(obj,key,fallback)=>own(obj,key)&&typeof obj[key]==='string'?obj[key]:fallback;
 const initialBrowser=(navigator.language||navigator.languages?.[0]||'en').split('-')[0].toLowerCase();
 let registry, current={id:initialBrowser==='fr'?'fr':'en',locale:initialBrowser==='fr'?'fr-FR':'en-GB',base:initialBrowser==='fr'?'fr':'en'};
 let basePack={}, pack={};
 const missing=new Set();
 const startup={
  'loading.retry':['Réessayer','Retry'],
  'loading.unable_to_load_the_documentation':['Impossible de charger la documentation. ','Unable to load the documentation. '],
  'loading.loading_documentation':['Chargement de la documentation…','Loading documentation…'],
  'loading.open_the_documentation_via_http_node_tools_serve_local_mjs_from_t':['Ouvrez la documentation via HTTP : node tools/serve-local.mjs depuis le dépôt.','Open the documentation via HTTP: node tools/serve-local.mjs from the repository.']
 };
 window.BB2_LANG=current.id;
 function selectLanguage(config){
  if(config.schema!==1||!Array.isArray(config.languages))throw Error('Invalid language registry');
  const enabled=config.languages.filter(l=>l.enabled===true);
  if(new Set(config.languages.map(l=>l.id)).size!==config.languages.length||
     !enabled.some(l=>l.id===config.default)||!enabled.some(l=>l.id==='fr')||!enabled.some(l=>l.id==='en'))throw Error('Invalid language registry');
  for(const l of enabled){
   if(!/^[a-z]{2}(?:-[a-zA-Z0-9]+)*$/.test(l.id)||!['fr','en'].includes(l.base)||!l.ui)throw Error('Invalid language: '+l.id);
   Intl.getCanonicalLocales(l.locale);
  }
  registry=config;
  const url=new URL(location.href);
  let saved;try{saved=localStorage.getItem(KEY);}catch{}
  const explicit=url.searchParams.get('lang');
  current=[explicit,saved,initialBrowser,config.default].map(id=>enabled.find(l=>l.id===id)).find(Boolean);
  if(explicit===current.id){try{localStorage.setItem(KEY,current.id);}catch{}}
  window.BB2_LANG=current.id;
  return current;
 }
 async function load(store,entry,onSelected){
  selectLanguage(await store.entry(entry));
  // Start language-specific catalogue requests while the UI packs download.
  const selected=onSelected?.();
  const base=registry.languages.find(l=>l.id===current.base);
  const [packs,result]=await Promise.all([Promise.all([store.entry(base.ui),store.entry(current.ui)]),selected]);
  [basePack,pack]=packs;
  if(!basePack.messages||!pack.messages)throw Error('Invalid UI dictionary: '+current.id);
  return result;
 }
 function t(key,params={}){
  const fallback=lookup(basePack.messages,key,startup[key]?.[current.base==='en'?1:0]??key);
  if(!own(pack.messages,key)&&current.id!==current.base)missing.add('messages:'+key);
  const text=lookup(pack.messages,key,fallback);
  return text.replace(/\{([a-zA-Z][a-zA-Z0-9_]*)\}/g,(all,k)=>own(params,k)?String(params[k]):all);
 }
 function domain(category,english,french=english){
  if(current.base==='fr')return french;
  if(category==='locations')english=english.replace(/^Chenal (17|21|40|41)$/, 'Route $1');
  return lookup(pack.domains?.[category],english,english);
 }
 function mapText(fr){
  return lookup(pack.map,fr,lookup(basePack.map,fr,fr));
 }
 function legacy(text){
  if(typeof text!=='string')return text;
  if(current.base==='fr')return lookup(pack.ui,text,text);
  return lookup(pack.ui,text,lookup(window.BB2_EN?.ui,text,text));
 }
 function changeLanguage(value){
  if(!registry?.languages.some(l=>l.id===value&&l.enabled))return;
  try { localStorage.setItem(KEY,value); } catch {}
  const next=new URL(location.href);
  if(next.searchParams.has('lang')){
   next.searchParams.set('lang',value);
   try { history.replaceState(null,'',next.href); location.reload(); return; } catch {}
   location.href=next.href;return;
  }
  try { if(localStorage.getItem(KEY)===value){location.reload();return;} } catch {}
  next.searchParams.set('lang',value);location.href=next.href;
 }
 function overlayPatches(base,overlay){
  // Sparse, reviewed translations. Preserve the existing slot and attribute schema.
  if(!overlay)return base;
  for(const [id,fields] of Object.entries(overlay)){
   if(!own(base,id)||!fields||typeof fields!=='object'||Array.isArray(fields))throw Error('Unknown translation slot: '+id);
   for(const [field,value] of Object.entries(fields)){
    if(!own(base[id],field)||typeof value!=='string')throw Error('Invalid translation field: '+id+'/'+field);
    base[id][field]=value;
   }
  }
  return base;
 }
 async function sectionPatches(store,id,base){
  const entry=current.sections?.[id];
  return entry?overlayPatches(base,await store.entry(entry)):base;
 }
 function translateScope(scope,skipDexRows=false){
  if(current.base!=='en')return;
  const data=window.BB2_EN;
  if(!data)throw Error('Missing base language catalogue');
  const deferredTable=skipDexRows?document.querySelector('.dextable tbody'):null;
  for(const node of scope.querySelectorAll('[data-bb2-i18n]')){
   if(deferredTable?.contains(node))continue;
   const fields=data.patches[Number(node.dataset.bb2I18n)];
   if(!fields)continue;
   for(const [field,value] of Object.entries(fields)){
    if(field==='text'){
     if(node.firstChild?.nodeType===Node.TEXT_NODE)node.firstChild.nodeValue=value;
     else node.insertBefore(document.createTextNode(value),node.firstChild);
    }else if(field==='tail'){
     if(node.nextSibling?.nodeType===Node.TEXT_NODE)node.nextSibling.nodeValue=value;
     else node.parentNode?.insertBefore(document.createTextNode(value),node.nextSibling);
    }else node.setAttribute(field,value);
   }
  }
 }
 let dexRowsReady=false;
 function prepareDexRows(){
  if(dexRowsReady)return;
  const table=document.querySelector('.dextable tbody');
  if(!table||!window.BB2DexCatalogue)return;
  translateScope(table);
  window.BB2DexCatalogue.syncRows(document,BB2Core.getDex());
  dexRowsReady=true;
 }
 function applyLanguage(){
  translateScope(document,true);
  document.documentElement.lang=current.id;
  const dex=document.getElementById('dexdata');
  if(current.base==='en'&&dex&&window.BB2_EN?.dex&&window.BB2_DEX!==window.BB2_EN.dex)dex.textContent=JSON.stringify(window.BB2_EN.dex);
  // The table is translated and synchronized immediately before its first use.
  const select=document.getElementById('bb2-language');
  if(select){
   select.replaceChildren(...registry.languages.filter(l=>l.enabled).map(l=>{
    const option=document.createElement('option');option.value=l.id;option.textContent=l.label;option.title=l.name;return option;
   }));
   select.value=current.id;select.addEventListener('change',()=>changeLanguage(select.value));
  }
 }
 window.BB2_I18N=Object.freeze({
  load,t,domain,mapText,sectionPatches,
  get catalogueEntry(){return current.catalogue??null;},
  get runtimeEntry(){return current.runtime??null;},
  get locale(){return current.locale;},get usesEnglishData(){return current.base==='en';},
  get missing(){return [...missing];}
 });
 window.BB2_T=legacy;
 window.BB2_translateScope=translateScope;
 window.BB2_applyLanguage=applyLanguage;
 window.BB2_prepareDexRows=prepareDexRows;
})();
