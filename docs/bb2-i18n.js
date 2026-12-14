/* V4 language registry, keyed messages and legacy FR/EN catalogue adapter.
 * Language selection never changes save/progress keys. Third-party packs inherit English.
 */
(function(){
 'use strict';
 const KEY='bb2-language-v1';
 const dexRoute=url=>url.pathname.match(/^(.*\/docs\/)(?:(fr|en|it|es|ja)\/)?pokedex\/(?:index\.html)?$/);
 const guideRoute=url=>url.pathname.match(/^(.*\/docs\/)(fr|en|it|es|ja)\/(?:index\.html)?$/);
 const sectionRoute=url=>url.pathname.match(/^(.*\/docs\/)(fr|en|it|es|ja)\/(shiny-rates|level-caps|trainers|key-items|legendaries|map|tms|secrets|story-guide)\/(?:index\.html)?$/);
 const routeLanguage=url=>{const m=dexRoute(url);return m?(m[2]||'fr'):(sectionRoute(url)?.[2]||guideRoute(url)?.[2]||null);};
 const own=(obj,key)=>obj!=null&&Object.prototype.hasOwnProperty.call(obj,key);
 const lookup=(obj,key,fallback)=>own(obj,key)&&typeof obj[key]==='string'?obj[key]:fallback;
 const initialBrowser=(navigator.language||navigator.languages?.[0]||'en').split('-')[0].toLowerCase();
 let registry, current={id:initialBrowser==='fr'?'fr':'en',locale:initialBrowser==='fr'?'fr-FR':'en-GB',base:initialBrowser==='fr'?'fr':'en'};
 let basePack={}, pack={};
 const missing=new Set();
 const startup={
  'loading.retry':['Réessayer','Retry',"再試行"],
  'loading.unable_to_load_the_documentation':['Impossible de charger la documentation. ','Unable to load the documentation. ',"攻略データを読み込めませんでした。 "],
  'loading.loading_documentation':['Chargement de la documentation…','Loading documentation…',"攻略データを読み込み中…"],
  'loading.open_the_documentation_via_http_node_tools_serve_local_mjs_from_t':['Ouvrez la documentation via HTTP : node tools/serve-local.mjs depuis le dépôt.','Open the documentation via HTTP: node tools/serve-local.mjs from the repository.',"HTTP経由で開いてください（リポジトリで node tools/serve-local.mjs を実行）。"]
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
  const explicit=routeLanguage(url)||url.searchParams.get('lang');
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
  let earlyJa=current.id==='ja';
  if(!registry){let saved;try{saved=localStorage.getItem(KEY);}catch{}const earlyURL=new URL(location.href),explicit=routeLanguage(earlyURL)||earlyURL.searchParams.get('lang');earlyJa=[explicit,saved,initialBrowser].find(id=>['fr','en','it','es','ja'].includes(id))==='ja';}
  const fallback=lookup(basePack.messages,key,startup[key]?.[earlyJa?2:current.base==='en'?1:0]??key);
  if(!own(pack.messages,key)&&current.id!==current.base)missing.add('messages:'+key);
  const text=lookup(pack.messages,key,fallback);
  return text.replace(/\{([a-zA-Z][a-zA-Z0-9_]*)\}/g,(all,k)=>own(params,k)?String(params[k]):all);
 }
 function domain(category,english,french=english){
  if(current.base==='fr')return french;
  if(category==='locations'){english=english.replace(/^Chenal (17|21|40|41)$/, 'Route $1');if(current.id==='ja'){const m=english.match(/^Route (\d+)$/i);if(m)return m[1]+'番道路';}}
  if(current.id==='ja'&&pack.jaAudit?.[category])return lookup(pack.jaAudit[category],english,lookup(pack.jaAudit[category],french,english));
  return lookup(pack.domains?.[category],english,current.id==='ja'?lookup(pack.domains?.[category+'Fr'],french,english):english);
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
  const route=dexRoute(next);
  if(route){
   next.pathname=route[1]+(value==='fr'?'':value+'/')+'pokedex/';
   next.searchParams.delete('lang');
   location.href=next.href;return;
  }
  const section=sectionRoute(next);
  if(section){
   next.pathname=section[1]+value+'/'+section[3]+'/';
   next.searchParams.delete('lang');
   location.href=next.href;return;
  }
  const guide=guideRoute(next);
  const legacy=next.pathname.match(/^(.*\/docs\/)(?:index\.html)?$/);
  if(guide||(legacy&&(!next.hash||next.hash==='#wild'))){
   next.pathname=(guide||legacy)[1]+value+'/';
   next.searchParams.delete('lang');
   location.href=next.href;return;
  }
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
 function jaDisplay(scope){
  if(current.id!=='ja')return;
  const D=pack.jaDisplay||{},items=pack.domains?.items||{},fr=pack.domains?.itemsFr||{},places=pack.domains?.locations||{},placesFr=pack.domains?.locationsFr||{},chars=pack.domains?.characters||{};
  const text=n=>n.textContent.trim(), hasJP=s=>/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(s);
  function first(n,value){const a=[...n.childNodes].find(x=>x.nodeType===3&&x.nodeValue.trim());if(a)a.nodeValue=value;else if(!n.children.length)n.textContent=value;}
  for(const n of scope.querySelectorAll('.site-links a, .tabs [data-tab], .tabs .tabgroup > span, .tabselect option, h1')){const a=[...n.childNodes].find(x=>x.nodeType===3&&x.nodeValue.trim());const s=a?.nodeValue.trim()||text(n);if(D[s])first(n,D[s]);}
  for(const n of scope.querySelectorAll('.item-card .kiwhere b')){const s=text(n);if(hasJP(s))continue;const t=items[s]||fr[s];if(t){const c=n.closest('.item-card');c.dataset.itemAliases=[c.dataset.itemAliases,s,t].filter(Boolean).join(' ');n.textContent=t;}}
  for(const n of scope.querySelectorAll('.item-source-label,.item-source-text,.item-locations li')){const s=text(n);if(hasJP(s))continue;const b=s.match(/^(\d+) badges?$/i);const core=s.endsWith('.')?s.slice(0,-1):s;const t=places[core]||placesFr[core];if(D[s])first(n,D[s]);else if(b)first(n,'バッジ'+b[1]+'個');else if(t)first(n,t+(s.endsWith('.')?'。':''));}
  for(const n of scope.querySelectorAll('.trainer .tname')){const s=text(n);if(hasJP(s))continue;if(chars[s]){if(!n.dataset.bb2Fr)n.dataset.bb2Fr=s;n.textContent=chars[s];}}
 }
 // Japanese-only presentation adapter for source nodes omitted by the legacy slot generator.
 // Exact aliases only; no substitutions in IDs, storage keys, filters, or gameplay data.
 function jaAuditDisplay(scope){
  if(current.id!=='ja')return;
  const a=pack.jaAudit||{},d=pack.domains||{},labels=pack.jaDisplay||{};
  const get=(map,s)=>lookup(map,s,undefined);
  const exact=(maps,s)=>{for(const map of maps){const v=get(map,s);if(v&&v!==s)return v;}};
  const place=s=>{const m=s.match(/^(?:Route|Chenal)\s+(\d+)(\.)?$/i);if(m)return m[1]+'番道路'+(m[2]?'。':'');const h=s.match(/^Route (\d+)\s*·\s*Trouée Cachée (\d+)$/);if(h)return h[1]+'番道路 · 隠し穴'+h[2];const q=s.match(/^Route (\d+)\s*·\s*(\d+) scripts distincts$/);if(q)return q[1]+'番道路 · '+q[2]+'か所';return exact([labels,d.locations,d.locationsFr],s);};
  const badge=s=>{const m=s.match(/^(\d+) badges?$/i);return m?'バッジ'+m[1]+'個':undefined;};
  const replace=(node,fn)=>{for(const child of node.childNodes){if(child.nodeType!==3)continue;const raw=child.nodeValue,s=raw.trim();if(!s)continue;const v=fn(s);if(v&&v!==s)child.nodeValue=raw.replace(s,v);}};
  const select=(sel,fn)=>{for(const n of scope.querySelectorAll(sel))replace(n,fn);};
  const pokemon=s=>exact([a.pokemon],s),type=s=>exact([a.types],s),item=s=>exact([d.items,d.itemsFr],s),move=s=>exact([a.moves],s);
  select('.lname, #wild .name, .warp-ride li span, #warp-ride li span, .poke .name, .poke .pname, .dextable .dnm, .sset > span',pokemon);
  for(const n of scope.querySelectorAll('img[alt]')){const s=n.alt.trim();const v=pokemon(s)||exact([d.characters,labels],s);if(v)n.alt=v;}
  select('.type, .tm-name > span',type);
  for(const n of scope.querySelectorAll('.dot[title]')){const v=type(n.title);if(v)n.title=v;replace(n.parentNode,move);}
  select('.held,.vn-held',item);
  select('.poke .fact',s=>{const v=exact([a.abilities,d.natures],s);if(v)return v;if(s.includes(' / ')){const x=s.split(' / ').map(t=>exact([a.abilities,d.natures],t)||t);if(x.join(' / ')!==s)return x.join(' / ');}});
  select('.tname',s=>exact([d.characters],s));
  select('.tclass,.vchip',s=>exact([labels,d.characters],s));
  select('.vchip',pokemon);
  select('#venues .cap',type);
  select('#venues h2,#venues h3.sport,#venues th,#venues td,#venues span',s=>exact([labels],s));
  select('#venues .tnames,#venues .snames p',s=>exact([labels],s));
  select('#venues .vchip,#venues td',s=>{const m=s.match(/^(Normal|Super) (\d+(?:-\d+|\+)?)$/);if(m)return (m[1]==='Normal'?'ノーマル':'スーパー')+' '+m[2];});
  select('footer,button.schip',s=>exact([labels],s));
  select('.lneeds,.lcstage,.item-source-label',badge);
  select('.lfacts dd,.route header h2,.place > h2,.tm-location strong,.item-locations li,.item-source-text',place);
  select('.tm-section b,.dextable th,#natures h1,#natures .nat-muted,.site-links a,.tabs a,.tabs .tabgroup > span,.bb2-mini-team,.vchip,.starter-bar > span',s=>exact([labels],s));
  select('[data-mode-pick]',s=>s==='Normal'?'ノーマル':exact([labels],s));
  for(const n of scope.querySelectorAll('[aria-label],[title],[placeholder]'))for(const k of ['aria-label','title','placeholder']){const s=n.getAttribute(k);if(!s)continue;const v=exact([labels],s);if(v)n.setAttribute(k,v);}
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
  jaDisplay(scope);
  jaAuditDisplay(scope);
 }
 let dexRowsReady=false;
 function prepareDexRows(){
  if(dexRowsReady)return;
  window.BB2_mountDexRows?.();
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
