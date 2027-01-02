/* V6 startup: hydrate the required catalogues, mount secondary sections on demand. */
(() => {
  'use strict';
  const base = new URL('.', document.currentScript.src);
  const revision = 'refactor55';
  const status = document.getElementById('bb2-data-status');
  let en = false;
  // The manifest is always refreshed; immutable resource URLs use its hashes.
  // Concurrent requests for the same resource share one promise.
  const store = window.BB2Core.createDataStore(base);
  window.BB2_DATA = store;
  const lazy = new Set(['trainers','venues','key-items','level-caps','natures']);
  const loaded = new Set(), pending = new Map(), hooks = new Map(), mountErrors=new Map();
  let manifest, resolveBoot, rejectBoot;
  const booted = new Promise((resolve,reject)=>{resolveBoot=resolve;rejectBoot=reject;});
  // No unhandled rejection when startup fails before a lazy section is requested.
  booted.catch(()=>{});
  function onMount(id,fn) {
    if (!hooks.has(id)) hooks.set(id,[]);
    hooks.get(id).push(fn);
  }
  function showState(id,error,reload=false) {
    const target=document.getElementById(id);
    target.setAttribute('aria-busy',String(!error));
    const box=document.createElement('div');box.className='bb2-lazy-status';
    box.setAttribute('role',error?'alert':'status');
    box.textContent=error
      ? BB2_I18N.t("loading.unable_to_load_this_section")
      : BB2_I18N.t("loading.loading");
    if(error){
      const retry=document.createElement('button');retry.type='button';
      retry.textContent=BB2_I18N.t("loading.retry");
      retry.addEventListener('click',()=>reload?location.reload():ensure(id).catch(()=>{}));
      box.append(retry);
    }
    target.replaceChildren(box);
  }
  // All source sprites already use native lazy loading. Async decoding avoids
  // synchronously blocking paint when a large catalogue enters the viewport.
  function spriteHTML(html) {
    return html.replace(/<img\b[^>]*>/gi,tag=>/\bdecoding\s*=/i.test(tag)?tag:tag.replace(/<img\b/i,'<img decoding="async"'));
  }
  let trainerScript;
  function ensureTrainerScript(){
    if(window.BB2TrainerCatalogue)return Promise.resolve();
    if(!trainerScript){
      const original=document.getElementById("bb2-trainer-script").content.querySelector("script");
      trainerScript=execute(original).catch(error=>{trainerScript=null;throw error;});
    }
    return trainerScript;
  }
  function ensure(id) {
    if(!lazy.has(id)||loaded.has(id))return Promise.resolve();
    if(mountErrors.has(id))return Promise.reject(mountErrors.get(id));
    if(pending.has(id))return pending.get(id);
    let mounting=false;
    const task=booted.then(async()=>{
      showState(id,false);
      const usesTrainerCatalogue=id==='trainers'||id==='venues';
      const [html,patches,trainerCatalogue,trainerMeta,,nativeFacilities,nativeGroups,venueHTML,venuePatches]=await Promise.all([
        store.entry(manifest.sections[id],'text'),
        en ? store.entry(manifest.englishSections[id]).then(p=>BB2_I18N.sectionPatches(store,id,p)) : null,
        usesTrainerCatalogue ? store.entry(manifest.data.trainersVerified) : null,
        usesTrainerCatalogue ? store.entry(manifest.data.trainerPresentation) : null,
        usesTrainerCatalogue ? ensureTrainerScript() : null,
        usesTrainerCatalogue ? store.entry(manifest.data.facilitiesV110) : null,
        usesTrainerCatalogue ? store.entry(manifest.data.facilityGroupsV110) : null,
        id==='trainers' ? store.entry(manifest.sections.venues,'text') : null,
        id==='trainers'&&en ? store.entry(manifest.englishSections.venues).then(p=>BB2_I18N.sectionPatches(store,'venues',p)) : null
      ]);
      const target=document.getElementById(id);
      mounting=true;
      if(patches)Object.assign(window.BB2_EN.patches,patches);
      if(venuePatches)Object.assign(window.BB2_EN.patches,venuePatches);
      target.innerHTML=spriteHTML(html);
      const trainerPlan=trainerCatalogue?BB2TrainerCatalogue.prepare(target,id,trainerCatalogue,manifest.sections[id],manifest.englishSections[id],trainerMeta):null;
      window.BB2_translateScope(target);
      if(trainerPlan)BB2TrainerCatalogue.render(trainerPlan,BB2Core.getDex());
      // Preserve source indices for the calculator and translations. Hydrate only
      // Black City here, without mounting or modifying the independent Venues tab.
      if(id==='trainers'){
        const marker=venueHTML.indexOf('data-bb2-i18n="62586"');
        const start=venueHTML.lastIndexOf('<section',marker),end=venueHTML.indexOf('</section>',marker);
        if(marker<0||start<0||end<0)throw Error('Missing Black City section');
        const holder=document.createElement('div');
        holder.innerHTML=spriteHTML(venueHTML.slice(start,end+10));
        BB2TrainerCatalogue.appendTower(target,holder,trainerCatalogue,manifest.sections.venues,manifest.englishSections.venues,trainerMeta,nativeFacilities,nativeGroups);
        store.release(manifest.sections.venues);
      }
      for(const fn of hooks.get(id)||[]) await fn(target);
      if(id==='trainers')window.bb2Trainers?.mount?.(target);
      if(id==='venues')window.bb2Venues?.mount?.(target,nativeFacilities,nativeGroups);
      loaded.add(id);
      store.release(manifest.sections[id]);
      target.removeAttribute('aria-busy');
      target.dataset.bb2Loaded='true';
      // Restore saved horizontal scroll after content is present.
      try{const x=+localStorage.getItem('scroll:'+id);if(x&&!target.hidden)target.scrollLeft=x;}catch{}
      window.dispatchEvent(new Event('resize'));
      window.dispatchEvent(new CustomEvent('bb2:section-ready',{detail:{id}}));
    }).catch(error=>{
      console.error('[BB2 section '+id+']',error);
      if(mounting)mountErrors.set(id,error);
      showState(id,true,mounting);
      throw error;
    }).finally(()=>pending.delete(id));
    pending.set(id,task);
    return task;
  }
  window.BB2Lazy=Object.freeze({ensure,onMount,isLoaded:id=>!lazy.has(id)||loaded.has(id),isLazy:id=>lazy.has(id)});
  function domReady() {
    return document.readyState === 'loading'
      ? new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve, {once:true}))
      : Promise.resolve();
  }
  function execute(original) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      for (const attr of original.attributes) script.setAttribute(attr.name, attr.value);
      if (original.hasAttribute('src')) {
        script.async = false;
        script.onload = resolve;
        script.onerror = () => reject(new Error('Script unavailable: '+script.getAttribute('src')));
        document.body.append(script);
      } else {
        script.textContent = original.textContent;
        document.body.append(script);
        resolve();
      }
    });
  }
// BB2 type-change forms: existing storage identities, exposed as derived Pokédex entries.
function exposeArceusTypes(dex,doc,table=doc.querySelector('.dextable tbody')){
 const base=dex.mons.find(m=>m.k==='493-0'),fairy=dex.mons.find(m=>m.k==='493-17');
 const source=table?.querySelector('tr[data-k="493-0"]'),before=table?.querySelector('tr[data-k="493-17"]');
 if(!table||!source||!before||!base||!fairy)throw Error('Missing Arceus source rows');
 const newMons=[],newRows=[];
 for(let t=1;t<=16;t++){
  const k='493-'+t,model=dex.mons.find(m=>m.k==='970-'+t),normal=dex.mons.find(m=>m.k==='970-0');
  if(!model||!normal||model.t[0]!==t||dex.mons.some(m=>m.k===k))throw Error('Invalid type-form mapping '+k);
  // Reuse the game's localized naming convention already used for Silvally.
  const rename=(name,oldName,newName,fallback)=>name&&oldName&&newName&&name.includes(oldName)?name.replace(oldName,newName):fallback;
  const m={...base,k,t:[t],n:rename(model.n,normal.n,base.n,base.n+' ('+dex.types[t]+')')};
  if(base.frName)m.frName=rename(model.frName,normal.frName,base.frName,base.frName+' ('+dex.types[t]+')');
  if(base.enName)m.enName=rename(model.enName,normal.enName,base.enName,base.enName+' ('+dex.types[t]+')');
  newMons.push(m);
  const row=source.cloneNode(true);
  for(const node of [row,...row.querySelectorAll('[data-bb2-i18n]')])node.removeAttribute('data-bb2-i18n');
  row.dataset.k=k;row.dataset.q=[m.n,m.frName,m.enName,'Arceus',dex.types[t],dex.abilities[m.a[0]]?.[0]].filter(Boolean).join(' ').toLowerCase();
  row.querySelector('.dnm').textContent=m.n;
  const image=row.querySelector('.dic img');image.src='img/storage-forms/'+k+'.png';image.width=60;image.height=60;
  const chip=row.querySelector('.dty .type');chip.textContent=dex.types[t];chip.style.setProperty('--t',dex.colours[t]);
  newRows.push(row);
 }
 dex.mons.splice(dex.mons.indexOf(fairy),0,...newMons);
 before.before(...newRows);
 const count=doc.querySelector('.tabs [data-tab="dex"] span');if(count&&/^\s*1[\s\u00a0\u202f,.]?317\s*$/.test(count.textContent))count.textContent=String(dex.mons.length);
}

  // The generated Pokédex fragment contains a single tbody of complete keyed
  // rows. Keep its expensive row markup as text until the first Pokédex visit.
  // Validate against the ROM catalogue; if the generator changes, fall back
  // to the original eager parser rather than risk losing an entry or sprite.
  function splitDexRows(html,dex) {
    const body=html.match(/(<tbody(?:\s[^>]*)?>)([\s\S]*?)(<\/tbody>)/i);
    if(!body)return null;
    const rows=new Map(),sprites=new Map();
    for(const match of body[2].matchAll(/<tr\b[^>]*\bdata-k="([^"]+)"[^>]*>[\s\S]*?<\/tr>/gi)){
      const key=match[1],sprite=match[0].match(/class="dic"[^>]*>\s*<img\b[^>]*\bsrc="([^"]+)"/i);
      if(rows.has(key)||!sprite)return null;
      rows.set(key,match[0]);sprites.set(key,sprite[1]);
    }
    if(rows.size!==dex.mons.length||dex.mons.some(m=>!rows.has(m.k))||!rows.has('493-0')||!rows.has('493-17'))return null;
    return {shell:html.slice(0,body.index)+body[1]+body[3]+html.slice(body.index+body[0].length),body:body[2],rows,sprites};
  }
  function prepareDexShell(target,html,dex){
    const split=splitDexRows(html,dex);
    if(!split)return false;
    target.innerHTML=split.shell;
    const tbody=target.querySelector('.dextable tbody');
    if(!tbody)return false;
    // Only the two source rows are needed to create the derived Arceus types.
    // Reuse the existing audited construction, including all localized names.
    const sources=document.createElement('tbody');
    sources.innerHTML=split.rows.get('493-0')+split.rows.get('493-17');
    exposeArceusTypes(dex,document,sources);
    const derived=[...sources.querySelectorAll('tr[data-k]')].filter(row=>!split.rows.has(row.dataset.k));
    for(const row of derived)split.sprites.set(row.dataset.k,row.querySelector('.dic img').getAttribute('src'));
    let markup=split.body.replace(split.rows.get('493-17'),row=>derived.map(r=>r.outerHTML).join('')+row);
    window.BB2_DEX_SPRITES=split.sprites;
    window.BB2_mountDexRows=()=>{
      if(markup===null)return;
      tbody.innerHTML=markup;
      markup=null;
    };
    return true;
  }

  async function boot() {
    if (location.protocol === 'file:') {
      throw new Error(BB2_I18N.t("loading.open_the_documentation_via_http_node_tools_serve_local_mjs_from_t"));
    }
    status.textContent = BB2_I18N.t("loading.loading_documentation");
    manifest = await store.load('data/manifest.json', 'json', {fresh:true});
    if (manifest.schema !== 1 || manifest.revision !== revision) throw new Error('Incompatible data manifest');
    const sections = Object.entries(manifest.sections).filter(([id])=>!lazy.has(id));
    // Start language-independent downloads immediately, rather than waiting
    // for the registry and UI dictionaries to finish.
    const common = Promise.all([
      Promise.all(sections.map(async ([id, entry]) => [id, await store.entry(entry, 'text')])),
      store.entry(manifest.data.dexGame),
      store.entry(manifest.data.dexFr),
      store.entry(manifest.data.exploreZones),
      store.entry(manifest.data.wildGame),
      store.entry(manifest.data.itemsGame),
      store.entry(manifest.data.specialTutors),
      store.entry(manifest.data.wildHeldItems)
    ]);
    const localized = BB2_I18N.load(store,manifest.data.languages,async()=>{
      en=BB2_I18N.usesEnglishData;
      return Promise.all([
        en ? store.entry(manifest.data.dexEn) : null,
        BB2_I18N.catalogueEntry ? store.entry(BB2_I18N.catalogueEntry) : null,
        en ? store.entry(manifest.data.englishRuntime).then(async english=>{
          english.patches=await BB2_I18N.sectionPatches(store,'core',english.patches);
          return english;
        }) : null,
        BB2_I18N.runtimeEntry ? store.entry(BB2_I18N.runtimeEntry) : null
      ]);
    });
    const [[fragments,game,frLabels,zones,wildCatalogue,itemsCatalogue,specialTutors,wildHeldItems],
      [enLabels,overlay,english,localRuntime]]=await Promise.all([common,localized]);
    try{performance.mark("bb2-data-downloaded");}catch{}
    window.BB2_ITEMS_GAME=itemsCatalogue;
    if(wildHeldItems?.schema!==1||wildHeldItems.source.rom!==game.source.rom.sha256||wildHeldItems.source.wildSha256!==manifest.data.wildGame.sha256)throw Error("Invalid wild held-item catalogue");
    window.BB2_WILD_HELD=wildHeldItems;
    if(specialTutors?.schema!==1||specialTutors.rom!==game.source.rom.sha256)throw Error("Invalid special tutor catalogue");
    window.BB2_SPECIAL_TUTORS=specialTutors;
    window.BB2_ITEMS_MANIFEST=manifest.sections;
    window.BB2_TEAM_NAMES=manifest.data.teamNames;   // team.js: item, place and nature names, loaded only when a team is shown
    const dex=BB2DexCatalogue.create(game,en?enLabels:frLabels,frLabels,overlay);
    await domReady();
    // Resolve the asset base once, before inserting the large HTML catalogues.
    // In-place SEO navigation must never change relative resource resolution.
    const stableBase=new URL(base.href);
    stableBase.search=location.search;
    if(window.BB2_LANG)stableBase.searchParams.set('lang',window.BB2_LANG);
    let baseNode=document.querySelector('base[data-bb2-profile-base]');
    if(!baseNode){baseNode=document.createElement('base');baseNode.setAttribute('data-bb2-profile-base','');baseNode.href=stableBase.href;document.head.prepend(baseNode);}
    else baseNode.href=stableBase.href;
    let deferredDex=false;
    for (const [id, html] of fragments) {
      const target = document.getElementById(id);
      if (!target || target.tagName !== 'MAIN') throw new Error('Missing section: '+id);
      const markup=spriteHTML(html);
      if(id==='dex')deferredDex=prepareDexShell(target,markup,dex);
      if(id!=='dex'||!deferredDex)target.innerHTML=markup;
      store.release(manifest.sections[id]);
    }
    const wildPlan=BB2WildCatalogue.prepare(document.getElementById('wild'),wildCatalogue,manifest,game);
    BB2WildCatalogue.render(wildPlan);
    const dexNode = document.getElementById('dexdata');
    if (!dexNode || !Array.isArray(dex.mons) || !Array.isArray(zones)) throw new Error('Invalid catalogues');
    if(!deferredDex)exposeArceusTypes(dex,document);
    window.BB2_DEX = dex;
    dexNode.textContent = JSON.stringify(dex);
    window.BB2_EXPLORE_ZONES = zones;
    if (english) {
      if(localRuntime){
        const local=localRuntime;
        if(!Array.isArray(local.zones)||local.zones.length!==english.zones.length||local.zones.some((z,i)=>z.id!==english.zones[i].id))throw Error('Invalid localized zone catalogue');
        english.zones=local.zones;
        english.evoItems=local.evoItems;
        english.evoItemAliases=local.evoItemAliases;
      }
      english.dex=dex;
      window.BB2_EN = english;
    }
    try{performance.mark("bb2-catalogues-hydrated");}catch{}
    const template = document.getElementById('bb2-boot-scripts');
    const startup = Array.from(template.content.querySelectorAll('script'));
    template.remove();
    for (const script of startup) await execute(script);
    // Keep distribution notes separate from permanent progression objectives.
    const update=document.createElement('details');
    update.className='bb2-release-notes';
    const heading=document.createElement('summary');
    heading.textContent=BB2_I18N.t('update111.title');
    const notes=document.createElement('ul');
    for (const key of ['exp','network','gift','encounters','drives','moves','sync']) {
      const row=document.createElement('li');
      row.textContent=BB2_I18N.t('update111.'+key);
      notes.append(row);
    }
    update.append(heading,notes);
    document.getElementById('story-guide')?.prepend(update);
    resolveBoot();
    window.dispatchEvent(new Event('bb2:ready'));
    document.documentElement.dataset.bb2Ready = 'true';
    status.remove();
    try{
      performance.mark('bb2-ready');
      performance.measure('bb2-startup',{start:0,end:'bb2-ready'});
      performance.measure('bb2-data',{start:0,end:'bb2-data-downloaded'});
      performance.measure('bb2-hydration','bb2-data-downloaded','bb2-catalogues-hydrated');
      performance.measure('bb2-initialization','bb2-catalogues-hydrated','bb2-ready');
    }catch{}
    return true;
  }
  window.BB2_DATA_READY = boot().catch(error => {
    rejectBoot(error);
    console.error('[BB2 data loader]', error);
    status.setAttribute('role','alert');
    status.replaceChildren();
    const body = document.createElement('div');
    body.textContent = BB2_I18N.t("loading.unable_to_load_the_documentation") + error.message;
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = BB2_I18N.t("loading.retry");
    button.style.cssText = 'display:block;margin:16px auto;padding:8px 16px;cursor:pointer';
    button.addEventListener('click', () => location.reload());
    body.append(button);
    status.append(body);
    document.documentElement.dataset.bb2Ready = 'error';
    return false;
  });
})();
