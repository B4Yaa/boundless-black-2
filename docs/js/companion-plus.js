/* Companion Plus: local PC viewer, backup manager, share card and navigation QoL. */
(()=>{'use strict';
const lang=['fr','en','it','es','ja'].indexOf(window.BB2_LANG),t=k=>BB2PlusLabels[k][lang<0?1:lang],fmt=n=>Number(n).toLocaleString(BB2_I18N.locale);
const D=BB2Core.getDex(),by=new Map(D.mons.map(m=>[m.k,m])),base=new Map(D.mons.filter(m=>m.k.endsWith('-0')).map(m=>[+m.k.split('-')[0],m]));
const profile=window.bb2Profile,el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;};
const btn=(txt,fn,cls='cp-btn')=>{const b=el('button',cls,txt);b.type='button';b.addEventListener('click',fn);return b;};
const read=(k,fallback)=>{try{return JSON.parse(localStorage.getItem(k)||'null')??fallback;}catch{return fallback;}};
const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true;}catch{return false;}};
const normalSprite=k=>profile.getNormalSprite?.(k)||document.querySelector('#dex tr[data-k="'+CSS.escape(k)+'"] .dic img')?.getAttribute('src')||(k==='201-0'?'img/e7e31d15dd2e945e.png':'');
function sprite(m,onFallback){const i=el('img','plus-sprite');i.alt='';i.loading='lazy';const paths=BB2Storage.boxSpritePaths(m,normalSprite,by);let index=0;const next=()=>{if(index<paths.length){const src=paths[index++],fallback=BB2Storage.boxSpriteIsFallback(m,normalSprite,src);i.title=fallback?t('spriteFallback'):'';onFallback?.(fallback);i.src=src;}else{i.removeEventListener('error',next);i.removeAttribute('src');i.title=t('spriteFallback');onFallback?.(true);}};i.addEventListener('error',next);next();return i;}
const entry=m=>BB2Storage.boxEntry(m,by);
const name=m=>m.egg?t('egg'):BB2Storage.boxName(m,by,t('formIndex'))||t('unknown')+' #'+(m.id??m.key);
const chip=i=>{const n=el('span','type',D.types[i]);n.style.setProperty('--t',D.colours[i]);return n;};
function dialog(title,wide=false){const d=el('dialog','cp-dialog plus-dialog'+(wide?' plus-wide':''));d.setAttribute('aria-label',title);const h=el('div','cp-dialog-head'),close=btn('✕',()=>d.close());close.setAttribute('aria-label',t('close'));h.append(el('h2','',title),close);d.append(h);document.body.append(d);d.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();e.preventDefault();d.close();}});d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();return d;}
function download(blob,name){const url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
const livingWorkerURL=new URL('living-dex-worker.js?v=9eaed7adce5ac8e4',document.currentScript?.src||new URL('js/companion-plus.js',document.baseURI)).href;
const boxStateKey='bb2-box-view-v1';let namesPromise;
function loadNames(){if(!namesPromise)namesPromise=BB2_DATA.entry(window.BB2_TEAM_NAMES).catch(()=>null);return namesPromise;}
function boxes(){const d=dialog(t('boxes'),true),bar=el('div','cp-controls plus-box-controls'),select=el('select','cp-input'),q=el('input','cp-input'),shiny=el('input'),label=el('label','plus-check'),info=el('p','cp-muted'),grid=el('div','plus-box-grid'),detail=el('section','plus-mon-detail'),sortNote=el('p','cp-muted');let sorted=false,selected=null,names=null;const saved=read(boxStateKey,{});select.setAttribute('aria-label',t('box'));select.append(new Option(t('all'),'all'),...Array.from({length:40},(_,i)=>new Option(t('box')+' '+(i+1),String(i))));select.value=[...select.options].some(o=>o.value===saved.box)?saved.box:'0';q.type='search';q.placeholder=t('search');q.setAttribute('aria-label',t('search'));q.value=typeof saved.q==='string'?saved.q.slice(0,200):'';shiny.type='checkbox';shiny.checked=saved.shiny===true;label.append(shiny,t('shiny'));const sort=btn(t('sort'),()=>{sorted=!sorted;selected=null;sort.textContent=t(sorted?'original':'sort');render();});sort.setAttribute('aria-pressed','false');bar.append(select,q,label,sort,btn(t('living'),livingDex,'cp-btn plus-living-btn'));d.append(bar,info,sortNote,grid,detail);
 function field(label,value){const p=el('div','plus-field');p.append(el('small','cp-muted',label),el('strong','',value??'—'));return p;}
 function renderDetail(m){detail.replaceChildren();detail.hidden=!m;if(!m)return;const title=el('div','plus-detail-title'),spriteNote=el('p','cp-muted',t('spriteFallback'));spriteNote.hidden=true;if(!m.egg)title.append(sprite(m,fallback=>{spriteNote.hidden=!fallback;}));title.append(el('h3','',name(m)+(m.shiny?' ★':'')));detail.append(title,el('p','cp-muted',t('box')+' '+(m.box+1)+' · '+(m.slot+1)));if(m.egg)return;detail.append(spriteNote);const data=entry(m),rom=names?.[BB2_I18N.usesEnglishData?'en':'fr'],rawItem=rom?.items?.[m.heldItem],rawNature=rom?.natures?.[m.nature];const fields=el('div','plus-fields');fields.append(field(t('nature'),rawNature?(BB2_I18N.usesEnglishData?BB2_I18N.t('trainers.nat_'+rawNature.toLowerCase()):rawNature):'#'+m.nature),field(t('ability'),(D.abilities[m.ability]?.[0]||'#'+m.ability)+(m.hiddenAbility?' · '+BB2_T('Caché'):'')),field(t('item'),rawItem?BB2_I18N.domain('items',rawItem,rawItem):m.heldItem?'#'+m.heldItem:'—'),field(t('exp'),fmt(m.exp)));if(m.nickname)fields.append(field(name(m),m.nickname));detail.append(fields);const types=el('div','cp-pills');(data?.t||[]).forEach(i=>types.append(chip(i)));detail.append(types);const table=el('table','cp-table'),h=el('tr');for(const s of ['',[BB2_T('PV')],[BB2_T('Att.')],[BB2_T('Déf.')],[BB2_T('Att. Spé.')],[BB2_T('Déf. Spé.')],[BB2_T('Vit.')]].flat())h.append(el('th','',s));table.append(h);for(const [k,vals] of [['IV',m.ivs],['EV',m.evs]]){const r=el('tr');r.append(el('th','',k));(vals||[]).forEach(v=>r.append(el('td','',String(v))));table.append(r);}detail.append(table,el('h3','',t('moves')));const moves=el('div','cp-pills');for(const id of m.moves||[])moves.append(el('span','plus-move',D.moves[id]?.[0]||'#'+id));detail.append(moves);}
 function render(){const data=profile.getStorageView();for(let i=0;i<40;i++){const title=!sorted&&data?.boxNames?.[i];select.options[i+1].textContent=title&&title.startsWith(`${i+1} | `)?title:t('box')+' '+(i+1)+(title?' · '+title:'');}sort.setAttribute('aria-pressed',String(sorted));sortNote.textContent=sorted?t('sortNote'):'';sortNote.hidden=!sorted;if(!selected)detail.hidden=true;if(!data){grid.replaceChildren();detail.hidden=true;selected=null;info.textContent=t('noSave');sort.disabled=true;return;}const eggs=data.boxEggs.map(m=>({...m,egg:true})),mons=data.boxMons,partial=data.boxesRead!==40||data.unrecognized>0;sort.disabled=partial;const all=sorted?BB2Storage.sortPreview(mons,eggs,by):[...mons,...eggs];const b=select.value==='all'?null:+select.value;const filtered=!!q.value.trim()||shiny.checked;const matches=m=>(!shiny.checked||m.shiny)&&Number.isFinite(BB2Search.score([name(m),m.nickname,entry(m)?.d,...BB2Search.aliases('pokemon',entry(m)?.k||m.key)].filter(Boolean).join(' '),q.value));const current=all.filter(m=>(b===null||m.box===b)&&matches(m));info.textContent=fmt(all.length)+' / 1 200 '+t('occupied')+(partial?' · '+t('partial'):'')+(!profile.getLatestSave()&&!profile.getLiveState?.()?' · '+t('fresh'):'');
  function card(m,slot){const c=el('button','plus-slot');c.type='button';if(!m){c.disabled=true;c.append(el('span','plus-slot-number',String(slot+1)),el('span','cp-muted',t('empty')));return c;}c.setAttribute('aria-label',name(m)+' · '+t('box')+' '+(m.box+1)+' · '+(m.slot+1));c.append(el('span','plus-slot-number',b===null?(m.box+1)+' / '+(m.slot+1):String(m.slot+1)));if(m.egg)c.append(el('span','plus-egg','◉'));else c.append(sprite(m));c.append(el('strong','',name(m)+(m.shiny?' ★':'')));if(!m.egg)c.append(el('small','cp-muted','#'+(entry(m)?.d??m.id)));c.addEventListener('click',()=>{selected=m;grid.querySelectorAll('[aria-pressed=true]').forEach(x=>x.setAttribute('aria-pressed','false'));c.setAttribute('aria-pressed','true');renderDetail(m);detail.scrollIntoView({block:'nearest'});});c.setAttribute('aria-pressed',String(selected?.box===m.box&&selected?.slot===m.slot));return c;}
  // Keep unchanged sprites, focus and layout across live PC updates.
  const previous=Array.from(grid.children);
  let index=0;
  function place(m,slot){
   const old=previous[index++],key=JSON.stringify([b,slot,m]);
   if(old?.slotKey===key){
    if(m)old.setAttribute('aria-pressed',String(selected?.box===m.box&&selected?.slot===m.slot));
    return;
   }
   const next=card(m,slot);next.slotKey=key;
   if(old)old.replaceWith(next);else grid.append(next);
  }
  if(b!==null&&!filtered){const slots=new Map(current.map(m=>[m.slot,m]));for(let i=0;i<30;i++)place(slots.get(i),i);}else for(const m of current)place(m,m.slot);
  for(;index<previous.length;index++)previous[index].remove();
  if(!current.length&&filtered)grid.append(el('p','cp-muted',t('none')));if(selected){const before=selected;selected=all.find(m=>m.box===selected.box&&m.slot===selected.slot)||null;if(JSON.stringify(before)!==JSON.stringify(selected))renderDetail(selected);}}
 const change=()=>{write(boxStateKey,{box:select.value,q:q.value,shiny:shiny.checked});selected=null;render();};select.addEventListener('change',change);q.addEventListener('input',change);shiny.addEventListener('change',change);const update=()=>{if(d.open){if(!profile.getLiveState?.())selected=null;render();}};addEventListener('bb2-profile-progress',update);d.addEventListener('close',()=>{removeEventListener('bb2-profile-progress',update);},{once:true});loadNames().then(n=>{names=n;if(d.open&&selected)renderDetail(selected);});render();}
// Explicit export only. Never write back to the imported file, Auto-Sync or Live Sync.
function livingDex(){
 const d=dialog(t('living')),warning=el('p','plus-living-warning',t('livingWarning')),note=el('p','cp-muted',t('livingRules')),
 source=el('p','plus-living-source'),file=el('input','cp-input plus-living-file'),confirmed=el('input'),confirmLabel=el('label','plus-check'),status=el('p','cp-muted'),results=el('div','plus-living-results');
 file.type='file';file.accept='.sav,.dsv,.srm';file.hidden=true;file.setAttribute('aria-label',t('livingChooseFile'));
 const fileRow=el('div','plus-living-file-row'),fileName=el('span','plus-living-file-name',t('livingNoFile')),choose=btn(t('livingChooseFile'),()=>file.click(),'cp-btn plus-living-file-button');
 fileName.setAttribute('aria-live','polite');fileRow.append(choose,fileName,file);
 const updateFileName=()=>{fileName.textContent=file.files?.[0]?.name||t('livingNoFile');};confirmed.type='checkbox';confirmLabel.append(confirmed,t('livingConfirm'));status.setAttribute('role','status');
 let snapshot=null,worker=null,epoch=0,timeout=null,abort=null;
 const cleanup=()=>{if(worker){worker.terminate();worker=null;}clearTimeout(timeout);abort=null;};
 const cancel=()=>{epoch++;if(abort)abort(Error('cancelled'));cleanup();};
 const reset=()=>{cancel();confirmed.checked=false;results.replaceChildren();status.textContent='';analyze.disabled=true;};
 const showSource=()=>{source.textContent=snapshot?`${snapshot.name} · ${new Date(snapshot.modified).toLocaleString(BB2_I18N.locale)}`:t('livingFresh');};
 const imported=btn(t('livingImported'),()=>{const latest=profile.getLatestSave();if(!latest||profile.getLiveState?.()){snapshot=null;reset();showSource();status.textContent=t('livingLive');return;}reset();file.value='';updateFileName();snapshot={name:latest.file.name,modified:latest.file.lastModified,bytes:latest.bytes,imported:latest};showSource();});
 const analyze=btn(t('livingAnalyze'),async()=>{
  if(!snapshot||!confirmed.checked)return;const current=snapshot;
  if(current.imported&&(profile.getLatestSave()!==current.imported||profile.getLiveState?.())){reset();snapshot=null;showSource();status.textContent=t(profile.getLiveState?.()?'livingLive':'livingStale');return;}
  cancel();const run=epoch;analyze.disabled=true;results.replaceChildren();status.textContent=t('loading');
  try{
   if(!/\.(sav|dsv|srm)$/i.test(current.name))throw Error('format');
   const bytes=current.bytes?new Uint8Array(current.bytes).slice():new Uint8Array(await current.file.arrayBuffer());
   if(run!==epoch||!d.open)return;
   if(![1048576,1048698].includes(bytes.length)||(/\.dsv$/i.test(current.name)!==(bytes.length===1048698)))throw Error('format');
   const map=profile.getLivingCatalogue();
   const original=bytes.slice();worker=new Worker(livingWorkerURL);const w=worker;
   const response=await new Promise((resolve,reject)=>{abort=reject;w.onmessage=e=>resolve(e.data);w.onerror=()=>reject(Error('worker'));timeout=setTimeout(()=>reject(Error('timeout')),30000);w.postMessage({bytes,mapping:map},[bytes.buffer]);});
   if(run!==epoch||!d.open)return;cleanup();if(response.error)throw Error(response.error+(response.detail?' '+response.detail:''));
   const s=response.summary,fields=el('div','plus-fields');
   for(const [key,value] of [['livingTotal',s.total],['livingUnique',`${s.unique} / ${s.limit}`],['livingMissing',s.missing],['livingShiny',s.shiny],['livingExtras',`${s.extras} / ${s.capacity}`],['livingMoved',s.moved]]){const f=el('div','plus-field');f.append(el('small','cp-muted',t(key)),el('strong','',String(value)));fields.append(f);}results.append(fields);
   const previewLabel=el('label','plus-living-preview-label',t('livingPreview')),previewSelect=el('select','cp-input'),previewGrid=el('div','plus-box-grid plus-living-grid');
   previewLabel.append(previewSelect);previewSelect.setAttribute('aria-label',t('livingPreview'));
   response.boxNames.forEach((title,i)=>previewSelect.append(new Option(title,String(i))));
   const showPreview=()=>{previewGrid.replaceChildren();const b=+previewSelect.value;for(let i=0;i<30;i++){const pos=b*30+i,m=response.layout[pos],c=el('div','plus-slot'+(m?.overflow?' plus-living-overflow':''));c.append(el('span','plus-slot-number',response.targets[pos]?'#'+String(response.targets[pos].dex).padStart(3,'0')+(response.targets[pos].key.endsWith('-0')?'':' · '+(by.get(response.targets[pos].key)?.n||response.targets[pos].key)):String(i+1)));if(m){if(m.egg)c.append(el('span','plus-egg','◉'));else c.append(sprite(m));c.append(el('strong','',name(m)+(m.shiny?' ★':'')));if(!m.egg)c.append(el('small','cp-muted','#'+m.dex));if(m.overflow)c.append(el('small','plus-living-overflow-label',t('livingOverflowSlot')));}else c.append(el('span','cp-muted',response.targets[pos]?(by.get(response.targets[pos].key)?.n||t('empty'))+' · '+t('empty'):t('empty')));previewGrid.append(c);}};
   previewSelect.addEventListener('change',showPreview);results.append(previewLabel,el('p','cp-muted',t('livingRangeNote')),previewGrid);showPreview();
   const format=el('select','cp-input'),formatLabel=el('label','plus-living-preview-label',t('livingFormat'));format.append(new Option('.sav — RAW','.sav'),new Option('.dsv — DeSmuME','.dsv'),new Option('.srm — RetroArch','.srm'));format.value=current.name.match(/\.(sav|dsv|srm)$/i)[0].toLowerCase();formatLabel.append(format);
   const exportBtn=btn(t('livingExport'),()=>{if(current.imported&&(profile.getLatestSave()!==current.imported||profile.getLiveState?.())){reset();snapshot=null;showSource();status.textContent=t(profile.getLiveState?.()?'livingLive':'livingStale');return;}download(new Blob([format.value==='.dsv'?response.dsv:response.sav],{type:'application/octet-stream'}),current.name.replace(/\.(sav|dsv|srm)$/i,'-living-dex'+format.value));},'cp-btn plus-living-btn');
   if(s.overflow){const check=el('input'),l=el('label','plus-check');check.type='checkbox';l.append(check,t('livingAcceptOverflow'));exportBtn.disabled=true;check.addEventListener('change',()=>exportBtn.disabled=!check.checked);results.insertBefore(el('p','plus-living-warning',t('livingOverflow').replace('{n}',fmt(s.overflow))),previewLabel);results.insertBefore(l,previewLabel);}
   const actions=el('div','cp-controls');actions.append(btn(t('livingBackup'),()=>download(new Blob([original],{type:'application/octet-stream'}),current.name.replace(/\.(sav|dsv|srm)$/i,'-original.$1'))),exportBtn);results.append(formatLabel,actions,el('p','cp-muted',t('livingReady')));status.textContent='';analyze.disabled=!confirmed.checked;
  }catch(e){if(run!==epoch)return;cleanup();if(!d.open)return;status.textContent=t('livingError')+' ('+String(e.message).slice(0,100)+')';analyze.disabled=!confirmed.checked;}
 });
 file.addEventListener('change',()=>{reset();updateFileName();const f=file.files?.[0];snapshot=f?{name:f.name,modified:f.lastModified,file:f}:null;showSource();});
 confirmed.addEventListener('change',()=>{if(!confirmed.checked){cancel();results.replaceChildren();status.textContent='';}analyze.disabled=!snapshot||!confirmed.checked;});
 d.addEventListener('close',cancel,{once:true});
 const available=profile.getLatestSave();imported.disabled=!available||!!profile.getLiveState?.();
 d.append(warning,note,source,imported,fileRow,confirmLabel,analyze,status,results);
 if(available&&!profile.getLiveState?.())snapshot={name:available.file.name,modified:available.file.lastModified,bytes:available.bytes,imported:available};else if(profile.getLiveState?.())status.textContent=t('livingLive');
 showSource();analyze.disabled=true;
}
// Only record transitions from the same trainer. No party data, file contents
// or raw live payloads are persisted. A new session starts with a baseline.
const historyCache=new Map();
let previous=null,historyLocal=true;
const historyKey=id=>'bb2-sync-log-v1:'+id;
function logFor(id){
 if(!historyCache.has(id)){
  const rows=read(historyKey(id),[]);
  historyCache.set(id,Array.isArray(rows)?rows.filter(r=>r&&typeof r.key==='string'&&Number.isFinite(r.at)).slice(0,200):[]);
 }
 return historyCache.get(id);
}
function logChanges(id,source,keys){
 if(!id||!keys.length)return;
 const at=Date.now(),rows=[...keys.slice(0,200).map(key=>({at,source,key})),...logFor(id)].slice(0,200);
 historyCache.set(id,rows);
 historyLocal=write(historyKey(id),rows);
 dispatchEvent(new Event('bb2-log-updated'));
}
function observeSync(source){
 const id=profile.syncIdentity(),explore=window.bb2ExploreProgress;
 if(!id||!explore){previous=null;return;}
 const keys=explore.syncKeys();
 for(const n of profile.syncCaught())keys.add('dex:'+n);
 // A transiently empty live pocket must not turn old items into new
 // pickups when the disk takes over. This set only deduplicates the log.
 if(previous?.id!==id){previous={id,keys};return;}
 const fresh=[];
 for(const key of keys)if(!previous.keys.has(key)){
  previous.keys.add(key);fresh.push(key);
 }
 if(source)logChanges(id,source,fresh);
}
addEventListener('bb2-save-cleared',()=>{previous=null;dispatchEvent(new Event('bb2-log-updated'));});
addEventListener('bb2-zone-progress',()=>observeSync(null));
addEventListener('bb2-live-applied',()=>observeSync('live'));
addEventListener('bb2-save-applied',e=>{
 // The file watcher can run underneath an unsaved live overlay.
 if(!profile.getLiveState())observeSync(e.detail?.source||'auto');
});
addEventListener('bb2:ready',()=>observeSync(null),{once:true});
function showHistory(){
 const d=dialog(t('history')),list=el('div','plus-log'),notice=el('p','cp-muted');
 const sourceName={live:'Live Sync',auto:'Auto-Sync',manual:t('imported'),copy:t('manualCopy'),automatic:t('autoCopy')};
 const clear=btn(t('eraseHistory'),()=>{
  const id=profile.syncIdentity();
  if(!id||!confirm(t('eraseHistory')+' ?'))return;
  historyCache.set(id,[]);historyLocal=write(historyKey(id),[]);render();
 });
 d.append(notice,list,clear);
 let loading=false,shownId;
 function render(){
  if(!d.open)return;
  shownId=profile.syncIdentity();
  const rows=shownId?logFor(shownId):[];
  notice.textContent=historyLocal?t('historyHint'):t('storageFail');
  clear.hidden=!rows.length;
  list.replaceChildren();
  if(!rows.length)list.append(el('p','cp-muted',t('noHistory')));
  if(!loading&&rows.some(r=>r.key.startsWith('trainer:'))&&!BB2Lazy.isLoaded('trainers')){
   loading=true;BB2Lazy.ensure('trainers').then(render).catch(()=>{loading=false;});
  }
  for(const {key,at,source} of rows){
   const kind=key.split(':')[0],row=el('article','plus-log-row');
   const label={dex:'caughtEvent',zone:'finished',trainer:'won',tm:'got',item:'got'}[kind];
   const name=kind==='dex'?base.get(Number(key.slice(4)))?.n:kind==='backup'?t('backupOk'):window.bb2ExploreProgress.syncName(key);
   row.append(el('strong','',label?t(label)+' · '+name:name),
    el('small','cp-muted',new Date(at).toLocaleString(BB2_I18N.locale)+' · '+(sourceName[source]||'')));
   list.append(row);
  }
 }
 const identityChange=()=>{if(shownId!==profile.syncIdentity())render();};
 addEventListener('bb2-log-updated',render);addEventListener('bb2-profile-progress',identityChange);
 d.addEventListener('close',()=>{removeEventListener('bb2-log-updated',render);removeEventListener('bb2-profile-progress',identityChange);},{once:true});
 render();
}
// Default to local backups of validated files. Preserve explicit opt-outs.
const backupKey='bb2-backups-enabled-v1';let auto=read(backupKey,true)===true,backupStatus='',queue=Promise.resolve();
function backup(snapshot,source){
 const progress=!profile.getLiveState()&&snapshot===profile.getLatestSave()?profile.getRunSummary().overallPercent:null;
 const task=queue.then(async()=>{
  try{
   const added=await BB2Storage.add({...snapshot,progress});
   backupStatus=t(added?'backupOk':'duplicate');backupAlert.hidden=true;
   if(added)logChanges(snapshot.decoded?.shadowIdentity,source,['backup']);
  }catch(e){warn(e);}
  dispatchEvent(new Event('bb2-backups-updated'));
 });
 queue=task.catch(()=>{});return task;
}
const backupAlert=el('p','plus-backup-error');
backupAlert.hidden=true;backupAlert.setAttribute('role','alert');
function warn(e){
 backupStatus=t(e?.message==='PIN_LIMIT'?'pinLimit':'backupError');
 backupAlert.textContent=backupStatus;backupAlert.hidden=false;
}
function automatic(snapshot){if(auto&&snapshot)return backup(snapshot,'automatic');}
addEventListener('bb2-save-applied',()=>automatic(profile.getLatestSave()));
automatic(profile.getLatestSave());
function backups(){
 const d=dialog(t('backups'),true),label=el('label','plus-check'),toggle=el('input');
 const status=el('p','cp-muted'),list=el('div','plus-backup-list'),controls=el('div','cp-controls plus-copy-controls');
 const filter=el('select','cp-input');filter.setAttribute('aria-label',t('allTrainers'));
 status.setAttribute('role','status');
 toggle.type='checkbox';toggle.checked=auto;label.append(toggle,t('automatic'));
 let token=0,records=[],selected='',zipping=false,creating=false;
 const visible=()=>records.filter(r=>!selected||r.identity===selected);
 const now=btn(t('backupNow'),async()=>{
  const file=profile.getLatestSave();if(!file)return;
  creating=true;now.disabled=true;
  try{await backup(file,'copy');}finally{creating=false;now.disabled=!profile.getLatestSave();}
 });
 const zip=btn(t('zip'),async()=>{
  zipping=true;zip.disabled=true;
  try{download(await BB2Storage.backupZip(visible()),'BB2-backups.zip');}
  catch{status.textContent=t('backupError');}
  finally{zipping=false;zip.disabled=!visible().length;}
 });
 controls.append(label,now,filter,zip);
 d.append(el('p','cp-muted',t('backupNote')),controls,status,list,el('p','cp-muted',t('backupWarn')));
 toggle.addEventListener('change',()=>{
  auto=toggle.checked;
  if(!write(backupKey,auto)){auto=false;toggle.checked=false;warn();}
  if(auto)automatic(profile.getLatestSave());render();
 });
 const oldStats=new Map();
 function describe(r,s){
  const parts=[new Date(r.created).toLocaleString(BB2_I18N.locale),fmt(r.blob.size)+' B'];
  if(s){
   if(Number.isFinite(r.progress))parts.push(t('progress')+' '+r.progress.toLocaleString(BB2_I18N.locale,{maximumFractionDigits:1})+' %');
   if(Number.isInteger(s.caught))parts.push('Pokédex '+fmt(s.caught)+' / '+fmt(base.size));
   const b=n=>Number.isInteger(n)?n+'/8':'—';
   parts.push(t('badges')+' · '+BB2_T('Unys')+' '+b(s.unova)+' · Johto '+b(s.johto),t('league')+' '+s.leagues+'/2');
   if(s.playTime)parts.push(t('time')+' '+s.playTime.hours+'h '+String(s.playTime.minutes).padStart(2,'0')+'m');
  }
  return parts.join(' · ');
 }
 async function paint(){
  const seq=++token;
  list.replaceChildren();
  zip.textContent=t(selected?'zipOne':'zip');zip.disabled=zipping||!visible().length;
  if(!visible().length)list.append(el('p','cp-muted',t('noBackup')));
  const legacy=[];
  for(const r of visible()){
   const row=el('div','plus-backup-row'),text=el('div'),detail=el('small','cp-muted',describe(r,r.stats||oldStats.get(r.id)));
   text.append(el('strong','',(r.pinned?'★ ':'')+r.trainer+' · '+r.name),detail);
   if(!r.stats&&!oldStats.has(r.id))legacy.push([r,detail]);
   const pin=btn(t(r.pinned?'unpin':'pin'),async()=>{
    pin.disabled=true;
    try{await BB2Storage.pin(r.id,!r.pinned);await render();}
    catch{status.textContent=t('backupError');pin.disabled=false;}
   });
   pin.setAttribute('aria-pressed',String(!!r.pinned));
   const dl=btn(t('download'),()=>download(r.blob,r.name.replace(/\.(sav|dsv|srm)$/i,'')+'-backup-'+new Date(r.created).toISOString().replace(/[:.]/g,'-')+'.'+r.name.split('.').pop()));
   const del=btn(t('delete'),async()=>{
    if(!confirm(t('confirmDelete')))return;
    try{await BB2Storage.remove(r.id);await render();}catch{status.textContent=t('backupError');}
   });
   row.append(text,pin,dl,del);list.append(row);
  }
  // Existing copies stay byte-identical. Decode older metadata on demand only.
  for(const [r,detail] of legacy){
   if(seq!==token||!d.open)return;
   try{
    const stats=BB2Storage.backupStats(await profile.readBackup(r.blob));
    oldStats.set(r.id,stats);detail.textContent=describe(r,stats);
   }catch{detail.textContent+=' · '+t('unknown');}
   await new Promise(resolve=>setTimeout(resolve,0));
  }
 }
 filter.addEventListener('change',()=>{selected=filter.value;paint();});
 async function render(){
  const seq=++token;now.disabled=creating||!profile.getLatestSave();zip.disabled=true;
  status.textContent=backupStatus||(!profile.getLatestSave()?t('fresh'):'');
  try{
   const result=await BB2Storage.list();if(!d.open||seq!==token)return;
   records=result;
   const people=new Map();
   for(const r of records)if(!people.has(r.identity))people.set(r.identity,r.trainer+(r.stats?.trainerId!=null?' · #'+r.stats.trainerId:''));
   if(!people.has(selected))selected='';
   filter.replaceChildren();
   for(const [id,title] of [['',t('allTrainers')],...people]){
    const option=el('option','',title);
    option.value=id;filter.append(option);
   }
   filter.value=selected;
   paint();
  }catch{if(d.open&&seq===token){warn();status.textContent=backupStatus;}}
 }
 const update=()=>render();addEventListener('bb2-backups-updated',update);addEventListener('bb2-save-applied',update);
 d.addEventListener('close',()=>{removeEventListener('bb2-backups-updated',update);removeEventListener('bb2-save-applied',update);},{once:true});
 render();
}
// Shareable PNG: drawn locally from a consistent profile snapshot, never trainer ID or save bytes.
function image(src){return new Promise(resolve=>{if(!src)return resolve(null);const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>resolve(null);i.src=src;});}
async function monImage(m){for(const src of BB2Storage.boxSpritePaths(m,normalSprite,by)){const result=await image(src);if(result)return result;}return null;}
// A dedicated shiny-only view of the actual team and PC, using the existing box cards.
function chooseFavorites(candidates,initial,store,onDone){
 const d=dialog(t('chooseFavorites'),true),bar=el('div','cp-controls plus-favorite-controls'),q=el('input','cp-input'),count=el('strong','plus-favorite-count'),status=el('p','cp-muted'),grid=el('div','plus-box-grid plus-favorite-grid');let selected=[...initial];
 q.type='search';q.placeholder=t('search');q.setAttribute('aria-label',t('search'));
 const clear=btn(t('favoriteClear'),()=>change([])),done=btn(t('favoriteDone'),()=>d.close());bar.append(q,count,clear,done);d.append(el('p','cp-muted',t('favoriteHint')),bar,status,grid);status.setAttribute('role','status');
 const cards=new Map();
 function update(){count.textContent=selected.length+' / '+BB2Storage.MAX_FAVORITES;clear.disabled=!selected.length;for(const [key,c] of cards){const n=selected.indexOf(key);c.button.setAttribute('aria-pressed',String(n>=0));c.button.disabled=n<0&&selected.length>=BB2Storage.MAX_FAVORITES;c.mark.textContent=n>=0?'★ '+(n+1):'☆';}}
 function change(next){if(!store(next)){status.textContent=t('favoriteError');return;}selected=next;status.textContent='';update();}
 function render(){cards.clear();grid.replaceChildren();const results=candidates.filter(m=>Number.isFinite(BB2Search.score([name(m),m.nickname,entry(m)?.d,...BB2Search.aliases('pokemon',entry(m)?.k||m.key)].filter(Boolean).join(' '),q.value)));
  for(const m of results){const c=el('button','plus-slot plus-favorite-slot'),mark=el('span','plus-favorite-mark');c.type='button';c.setAttribute('aria-label',name(m));mark.setAttribute('aria-hidden','true');c.append(mark,sprite(m),el('strong','',name(m)),el('small','cp-muted',m.source==='team'?t('team')+' · '+(m.slot+1):t('box')+' '+(m.box+1)+' · '+(m.slot+1)));cards.set(m.key,{button:c,mark});c.addEventListener('click',()=>{if(selected.includes(m.key))change(selected.filter(k=>k!==m.key));else if(selected.length<BB2Storage.MAX_FAVORITES)change([...selected,m.key]);});grid.append(c);}
  if(!results.length)grid.append(el('p','cp-muted',t(candidates.length?'none':'favoriteNoOwned')));update();}
 q.addEventListener('input',render);d.addEventListener('close',()=>onDone(selected),{once:true});render();return d;
}
function share(){const d=dialog(t('share'),true),data=profile.getStorageView();if(!data){d.append(el('p','cp-muted',t('noSave')));return;}const snap=profile.getCompanionSnapshot(),s=snap.summary,team=(profile.getTeam()||[]).slice(0,6),candidates=BB2Storage.favoriteCandidates(team,data.boxMons,by),identity=data.identity||snap.identity,favoriteKey=identity?'bb2-shiny-favorites-v1:'+identity:null;let selected=BB2Storage.favoriteSelection(favoriteKey?read(favoriteKey,[]):[],candidates),shiny=[];const canvas=el('canvas','plus-share-canvas'),status=el('p','cp-muted',t('loading')),label=el('label','plus-check'),showName=el('input');showName.type='checkbox';showName.checked=true;label.append(showName,t('name'));const save=btn(t('png'),()=>canvas.toBlob(blob=>{if(blob)download(blob,'BB2-profile.png');else status.textContent=t('imageError');},'image/png'));save.disabled=true;const controls=el('div','cp-controls plus-share-controls'),pick=btn(t('chooseFavorites'),()=>{chooseFavorites(candidates,selected,next=>!!favoriteKey&&write(favoriteKey,next),next=>{if(!d.open)return;selected=next;refreshFavorites();});});pick.disabled=!favoriteKey;if(!favoriteKey)pick.title=t('favoriteIdentity');controls.append(label,pick);d.append(el('p','cp-muted',t('shareNote')),controls,status,canvas,save);
 const palette=getComputedStyle(document.documentElement),color=(k,f)=>palette.getPropertyValue(k).trim()||f;const bg=color('--bg','#15181d'),card=color('--card','#20242c'),ink=color('--ink','#edf2f8'),muted=color('--muted','#a7b3c3'),accent=color('--accent','#69aaff'),line=color('--line','#343b47');
 canvas.width=1200;canvas.height=1120;const c=canvas.getContext('2d');const box=(x,y,w,h,fill=card)=>{c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,14);c.fill();};const text=(v,x,y,size=24,col=ink,weight=600,max=1120)=>{c.font=weight+' '+size+'px system-ui, sans-serif';c.fillStyle=col;c.textBaseline='middle';let str=String(v??'—');while(c.measureText(str).width>max&&str.length>1)str=str.slice(0,-2)+'…';c.fillText(str,x,y);};const draw=(img,x,y,w,h)=>{if(!img)return;const scale=Math.min(w/img.width,h/img.height);c.imageSmoothingEnabled=false;c.drawImage(img,x+(w-img.width*scale)/2,y+(h-img.height*scale)/2,img.width*scale,img.height*scale);};let assets;
 // Canvas equivalents of the profile's 24px SVG icons; no external image/font dependency.
 const iconPaths=Object.fromEntries(Object.entries({"user":"M9 8a3 3 0 1 0 6 0a3 3 0 1 0 -6 0 M5 21v-2a7 7 0 0 1 14 0v2","upload":"M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4","check":"M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0 M8 12l3 3 5-6","eye":"M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z M9 12a3 3 0 1 0 6 0a3 3 0 1 0 -6 0","badge":"M7 8a5 5 0 1 0 10 0a5 5 0 1 0 -10 0 M8 12l-2 9 6-3 6 3-2-9","clock":"M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0 M12 6v6l4 2","compass":"M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0 M16 8l-2 6-6 2 2-6 6-2Z","sparkles":"m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5L12 2Z M20 2v4m-2-2h4","layers":"m12 3 9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 16l9 5 9-5","star":"m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-2.9-5.6 2.9 1.1-6.2L3 9.6l6.2-.9L12 3Z","money":"M3 7h17a1 1 0 0 1 1 1v11H5a2 2 0 0 1-2-2V7Zm0 0 14-4v4M21 11h-5a2 2 0 0 0 0 4h5","item":"M4 7 12 3l8 4v10l-8 4-8-4V7Zm0 0 8 4 8-4M12 11v10M8 5l8 4","team":"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M22 21v-2a4 4 0 0 0-3-3.87M5 7a4 4 0 1 0 8 0 4 4 0 1 0-8 0M16 3.13a4 4 0 0 1 0 7.75"}).map(([k,v])=>[k,new Path2D(v)]));
 const gold='#f3cc68';
 function pictogram(k,x,y,size=20,col=accent){c.save();c.translate(x,y);c.scale(size/24,size/24);c.strokeStyle=col;c.lineWidth=1.7;c.lineCap='round';c.lineJoin='round';c.stroke(iconPaths[k]);c.restore();}
 function leagueChip(label,on,x,y,col,fill){c.save();c.globalAlpha=on?1:.45;const w=57,h=31;c.beginPath();c.roundRect(x,y,w,h,15);c.fillStyle=on?fill:card;c.fill();c.strokeStyle=on?col:muted;c.lineWidth=1.4;c.stroke();c.font='800 18px system-ui, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle=on?col:muted;c.fillText(label,x+w/2,y+h/2);c.restore();}

 function paint(){if(!assets)return;c.fillStyle=bg;c.fillRect(0,0,1200,1120);box(24,24,1152,140);text('BOUNDLESS BLACK 2',48,58,25,accent,800);const trainerName=showName.checked?data.trainer:t('share');text(trainerName,48,101,39,ink,800,600);const leagueX=48+Math.min(600,c.measureText(String(trainerName??'—')).width)+18;leagueChip('U★',s.leagues.unova===true,leagueX,85,'#ffd770','rgba(255,215,112,.12)');leagueChip('J★',s.leagues.johto===true,leagueX+65,85,'#7ec9ff','rgba(126,201,255,.14)');text(t('progress'),850,57,20,muted);text(s.overallPercent.toLocaleString(BB2_I18N.locale,{maximumFractionDigits:2})+' %',850,101,38,accent,800,280);box(48,135,1104,10,line);box(48,135,1104*Math.max(0,Math.min(1,s.overallPercent/100)),10,accent);
  const time=s.playTime?`${s.playTime.hours}h ${String(s.playTime.minutes).padStart(2,'0')}m`:'—';const ratio=(a,b)=>fmt(a)+' / '+fmt(b);const stats=[[t('caught'),ratio(s.caught,s.caughtTotal)],[t('seen'),ratio(snap.seen.length,s.caughtTotal)],[t('shiny'),ratio(snap.confirmedShiny.length,s.caughtTotal)],[t('legend'),ratio(s.legendary,s.legendTotal)],[t('forms'),ratio(s.forms,s.formTotal)],[t('trainers'),ratio(s.trainers,s.trainerTotal)],[t('items'),ratio(s.items,s.itemTotal)],[t('zones'),ratio(s.zones,s.zoneTotal)],[t('badges'),ratio(s.badges,16)],[t('league'),ratio(Number(s.leagues.unova)+Number(s.leagues.johto),2)],[t('time'),time],[t('money'),s.money==null?'—':fmt(s.money)]];
  const statIcons=['check','eye','sparkles','star','layers','check','item','compass','badge','star','clock','money'];stats.forEach(([label,value],i)=>{const x=24+(i%4)*291,y=180+Math.floor(i/4)*96;box(x,y,279,84);pictogram(statIcons[i],x+14,y+13,20,i===2?gold:accent);text(label,x+42,y+23,18,muted,600,223);text(value,x+14,y+55,28,ink,750,251);});
  box(24,474,1152,110);pictogram('badge',44,484,22);text(t('badges'),74,495,20,muted);let j=0;for(const r of ['u','j'])for(let i=0;i<8;i++){const x=48+j++*70;c.globalAlpha=(snap.badgeMasks[r]&(1<<i))?1:.18;draw(assets.badges[r][i],x,510,54,60);c.globalAlpha=1;}
  box(24,598,1152,210);pictogram('team',44,610,24);text(t('team'),76,622,22,accent,750);team.forEach((m,i)=>{const x=42+i*188;box(x,643,176,145,bg);draw(assets.team[i],x+36,649,104,96);text(name(m)+(m.shiny?' ★':''),x+8,756,17,ink,700,160);text(m.level?'Lv. '+m.level:'',x+8,777,15,muted);});
  box(24,822,1152,235);pictogram('sparkles',44,837,24,gold);text(t('showcase')+' · '+fmt(shiny.length),76,849,22,accent,750);if(!shiny.length)text(t('favoriteEmpty'),76,930,19,muted,500);shiny.forEach((m,i)=>{const x=42+(i%6)*188,y=870+Math.floor(i/6)*83;draw(assets.shiny[i],x,y,72,70);text(name(m),x+75,y+30,15,ink,600,102);});text('b4yaa.github.io/boundless-black-2',44,1090,19,muted,500);status.textContent='';save.disabled=false;}
 let revision=0;const fixedAssets=Promise.all([Promise.all(team.map(monImage)),Promise.all(['u','j'].map(r=>Promise.all((window.BB2_BADGE_IMAGES?.[r]||[]).map(image))))]);
 function refreshFavorites(){const token=++revision,chosen=selected.map(k=>candidates.find(m=>m.key===k)).filter(Boolean);pick.textContent=t('chooseFavorites')+' ('+chosen.length+'/'+BB2Storage.MAX_FAVORITES+')';assets=null;save.disabled=true;status.textContent=t('loading');Promise.all([fixedAssets,Promise.all(chosen.map(monImage))]).then(([[team,badges],images])=>{if(!d.open||token!==revision)return;shiny=chosen;assets={team,shiny:images,badges:{u:badges[0],j:badges[1]}};paint();}).catch(()=>{if(d.open&&token===revision)status.textContent=t('imageError');});}
 showName.addEventListener('change',paint);refreshFavorites();}
const tools=document.querySelector('.cp-profile-tools');tools.append(btn(t('boxes'),boxes),btn(t('backups'),backups),btn(t('share'),share),btn(t('history'),showHistory),backupAlert);
// Tab ordering: move the original links, never duplicate them or their listeners.
{
 const nav=document.querySelector('.tabs'),key='bb2-tab-order-v1';
 const groups=[...nav.querySelectorAll(':scope > .tabgroup')];
 const links=[...nav.querySelectorAll('[data-tab]:not([data-tab="profile"])')];
 const defaults=links.map(n=>n.dataset.tab),byId=new Map(links.map(n=>[n.dataset.tab,n]));
 const homes=new Map(links.map(n=>[n,n.parentElement]));
 const mobile=document.querySelector('.tabselect');
 const mobileGroups=mobile?[...mobile.querySelectorAll(':scope > optgroup')]:[];
 const mobileOptions=new Map(mobile?[...mobile.options].map(n=>[n.value,n]):[]);
 const mobileHomes=new Map([...mobileOptions.values()].map(n=>[n,n.parentElement]));
 let order=BB2Storage.normalizeTabOrder(read(key,[]),defaults),gesture=null,marked=null,ghost=null,suppressClick=false;
 const reset=btn('↺',()=>{clearDrag();order=[...defaults];write(key,order);render();(links.find(n=>n.getAttribute('aria-selected')==='true')||links[0])?.focus({preventScroll:true});},'plus-tab-reset');
 reset.title=t('tabReset');reset.setAttribute('aria-label',t('tabReset'));reset.hidden=true;nav.append(reset);
 function render(){
  const custom=order.some((k,i)=>k!==defaults[i]);
  const selected=mobile?.value;
  if(custom){
   // A free order can mix categories, so don't attach misleading category labels.
   for(const k of order)nav.insertBefore(byId.get(k),groups[0]);
   if(mobile){for(const k of order){const opt=mobileOptions.get(k);if(opt)mobile.append(opt);}for(const g of mobileGroups)g.remove();}
  }else{
   for(const n of links)homes.get(n).append(n);
   if(mobile){for(const g of mobileGroups)mobile.append(g);for(const opt of mobileOptions.values())mobileHomes.get(opt).append(opt);}
  }
  nav.classList.toggle('plus-custom-order',custom);
  for(const g of groups)g.classList.toggle('plus-tab-group-hidden',custom);
  reset.hidden=!custom;
  if(mobile)mobile.value=selected;
  window.dispatchEvent(new Event('resize'));
 }
 function commit(source,target,after){const next=BB2Storage.moveTab(order,source,target,after);if(next.every((k,i)=>k===order[i]))return false;order=next;write(key,order);render();return true;}
 function tabAt(e){const n=e.target?.closest?.('[data-tab]');return n&&byId.get(n.dataset.tab)===n?n:null;}
 function clearMark(){marked?.classList.remove('plus-drop-before','plus-drop-after');marked=null;}
 // Use a pointer gesture instead of HTML link drag-and-drop: no URL preview,
 // text selection or native drag image, even when starting on a label/count.
 function clearDrag(){
  clearMark();ghost?.remove();ghost=null;
  const previous=gesture;gesture=null;
  if(previous){previous.node.classList.remove('plus-tab-dragging');if(nav.hasPointerCapture(previous.id))nav.releasePointerCapture(previous.id);}
  nav.classList.remove('plus-tab-reordering');
 }
 function makeGhost(n,r){
  const g=document.createElement('div'),style=getComputedStyle(n);
  g.className='plus-tab-ghost';g.setAttribute('aria-hidden','true');
  for(const child of n.childNodes)g.append(child.cloneNode(true));
  for(const k of ['fontFamily','fontSize','fontWeight','lineHeight','padding','borderRadius','color','letterSpacing'])g.style[k]=style[k];
  if(style.backgroundColor!=='rgba(0, 0, 0, 0)'&&style.backgroundColor!=='transparent')g.style.backgroundColor=style.backgroundColor;
  g.style.width=r.width+'px';g.style.height=r.height+'px';
  const spans=n.querySelectorAll('span');g.querySelectorAll('span').forEach((span,i)=>{const cs=getComputedStyle(spans[i]);for(const k of ['display','fontSize','opacity','marginLeft'])span.style[k]=cs[k];});
  document.body.append(g);return g;
 }
 function destination(x,y){
  const r=nav.getBoundingClientRect();if(x<r.left||x>r.right||y<r.top||y>r.bottom)return null;
  const hit=tabAt({target:document.elementFromPoint(x,y)});if(hit){const t=hit.getBoundingClientRect();return {node:hit,after:x>=t.left+t.width/2};}
  // Allow drops in the small gaps between buttons or over a category label.
  const visible=links.map(node=>({node,r:node.getBoundingClientRect()})).filter(({r:t})=>t.width&&t.right>r.left&&t.left<r.right);
  let nearest=null,distance=Infinity;
  for(const {node,r:t} of visible){const d=Math.hypot(Math.max(t.left-x,x-t.right,0),Math.max(t.top-y,y-t.bottom,0));if(d<distance){nearest={node,after:x>=t.left+t.width/2};distance=d;}}
  return nearest;
 }
 function updateDrag(e){
  ghost.style.transform=`translate3d(${e.clientX-gesture.offsetX}px,${e.clientY-gesture.offsetY}px,0)`;
  clearMark();const target=destination(e.clientX,e.clientY);if(!target||target.node===gesture.node)return;
  marked=target.node;marked.classList.add(target.after?'plus-drop-after':'plus-drop-before');
 }
 for(const n of links){n.draggable=false;n.classList.add('plus-tab-sortable');n.title=t('tabDrag');n.setAttribute('aria-keyshortcuts','Alt+ArrowLeft Alt+ArrowRight');}
 nav.addEventListener('dragstart',e=>{if(tabAt(e))e.preventDefault();});
 // A new physical click clears the previous drag guard. Keyboard activation is unaffected.
 window.addEventListener('pointerdown',()=>{suppressClick=false;},true);
 nav.addEventListener('pointerdown',e=>{
  const n=tabAt(e);if(!n||!e.isPrimary||e.button!==0||e.pointerType==='touch'||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
  clearDrag();const r=n.getBoundingClientRect();gesture={node:n,id:e.pointerId,x:e.clientX,y:e.clientY,offsetX:e.clientX-r.left,offsetY:e.clientY-r.top,active:false};
 });
 window.addEventListener('pointermove',e=>{
  if(!gesture||gesture.id!==e.pointerId)return;
  if(!(e.buttons&1)){clearDrag();return;}
  if(!gesture.active){
   if(Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)<5)return;
   gesture.active=true;suppressClick=true;window.getSelection()?.removeAllRanges();
   ghost=makeGhost(gesture.node,gesture.node.getBoundingClientRect());
   gesture.node.classList.add('plus-tab-dragging');nav.classList.add('plus-tab-reordering');
   nav.setPointerCapture(e.pointerId);
  }
  e.preventDefault();updateDrag(e);
 },{passive:false});
 window.addEventListener('pointerup',e=>{
  if(!gesture||gesture.id!==e.pointerId)return;
  const active=gesture.active,source=gesture.node.dataset.tab,target=active?destination(e.clientX,e.clientY):null;
  clearDrag();if(active&&target)commit(source,target.node.dataset.tab,target.after);
 });
 window.addEventListener('pointercancel',e=>{if(gesture?.id===e.pointerId)clearDrag();});
 nav.addEventListener('lostpointercapture',e=>{if(gesture?.id===e.pointerId)clearDrag();});
 window.addEventListener('blur',clearDrag);
 window.addEventListener('keydown',e=>{if(e.key==='Escape'&&gesture?.active){e.preventDefault();clearDrag();}});
 nav.addEventListener('click',e=>{if(suppressClick&&e.detail!==0){e.preventDefault();e.stopImmediatePropagation();suppressClick=false;}},true);
 nav.addEventListener('keydown',e=>{const n=tabAt(e);if(!n||!e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();const delta=e.key==='ArrowLeft'?-1:1,target=order[order.indexOf(n.dataset.tab)+delta];if(target&&commit(n.dataset.tab,target,delta>0))n.focus({preventScroll:true});});
 render();
}
const top=btn('↑',()=>window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}),'cp-btn plus-top');top.setAttribute('aria-label',t('top'));top.title=t('top');document.body.append(top);const updateTop=()=>{top.hidden=window.scrollY<500;};addEventListener('scroll',updateTop,{passive:true});updateTop();
})();
