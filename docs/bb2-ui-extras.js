/* Shared UI enhancements; no changes to save decoding or storage format. */
(()=>{
'use strict';
const en=window.BB2_LANG==='en', tr=(fr,english)=>en?english:fr;
const el=(tag,cls,txt)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(txt!==undefined)a.textContent=txt;return a;};
const btn=(txt,cls='pf-btn')=>{const b=el('button',cls,txt);b.type='button';return b;};
function miniProfile(){
 const old=document.querySelector('[data-tab="profile"]'), top=document.querySelector('.topbar'), tabs=top?.querySelector('.tabs');
 if(!old||!top||!tabs)throw Error('Profile navigation not found');
 const card=btn('','bb2-mini-profile');
 const info=el('span','bb2-mini-info'), name=el('strong','bb2-mini-name'), label=el('span','bb2-mini-label');
 const portrait=el('span','bb2-mini-portrait'), image=el('img'), unknown=el('span','bb2-mini-unknown');
 image.alt='';
 unknown.innerHTML='<svg viewBox="0 0 48 56" aria-hidden="true"><path fill="currentColor" d="M17 4h15v5h5v15h-5v7H16v-7h-5V10h6zM14 33h20l8 13h-9v8h-8v-9h-3v9h-8v-8H6z"/><text x="24" y="24" fill="#e3e8ef" text-anchor="middle" font-size="17" font-weight="bold">?</text></svg>';
 portrait.append(image,unknown);info.append(name,label);card.append(info,portrait);
 card.addEventListener('click',()=>{old.click();scrollTo(0,0);});
 top.append(card);
 const group=old.closest('.tabgroup');
 (group?.querySelectorAll('[data-tab]').length===1?group:old).classList.add('bb2-old-profile');
 function refresh(){
  const player=window.bb2Profile?.getTrainerIdentity?.();
  const gender=player?.gender, sprite=gender===0?'img/8776ba3b37487c22.png':gender===1?'img/56274f41b5e0b89a.png':null;
  card.dataset.gender=sprite?(gender===1?'female':'male'):'unknown';
  name.textContent=player?(player.name||tr('Dresseur','Trainer')):tr('Profil','Profile');
  label.textContent=player?tr('Profil','Profile'):tr('Connecter une sauvegarde','Connect a save');
  image.hidden=!sprite;unknown.hidden=!!sprite;
  if(sprite){if(image.getAttribute('src')!==sprite)image.src=sprite;image.alt=gender===0?tr('Mélis','Nate'):tr('Écho','Rosa');}
  else image.removeAttribute('src');
  card.setAttribute('aria-label',tr('Ouvrir mon profil','Open my profile'));
 }
 new MutationObserver(()=>card.setAttribute('aria-current',old.getAttribute('aria-selected')==='true'?'page':'false')).observe(old,{attributes:true,attributeFilter:['aria-selected']});
 card.setAttribute('aria-current',old.getAttribute('aria-selected')==='true'?'page':'false');
 window.addEventListener('bb2-profile-progress',refresh);refresh();
}
const shards={"CT100":["Papeloa","Humilau City","jaunes","yellow",10],"CT101":["Arpentières","Lentimas Town","bleus","blue",6],"CT105":["Maillard","Nacrene City","verts","green",12],"CT106":["Maillard","Nacrene City","verts","green",12],"CT107":["Papeloa","Humilau City","jaunes","yellow",6],"CT110":["Arpentières","Lentimas Town","bleus","blue",10],"CT111":["Papeloa","Humilau City","jaunes","yellow",10],"CT113":["Maillard","Nacrene City","verts","green",10],"CT115":["Maillard","Nacrene City","verts","green",10],"CT117":["Arpentières","Lentimas Town","bleus","blue",10],"CT118":["Maillard","Nacrene City","verts","green",12]};
function shardSources(){
 const select=document.getElementById('tm-method');
 if(!select)throw Error('TM method filter not found');
 const option=el('option','',tr('Tessons','Shards'));option.value='Tessons';select.append(option);
 for(const [code,[cityFr,cityEn,colorFr,colorEn,cost]] of Object.entries(shards)){
  const body=document.querySelector('#tms [data-code="'+code+'"] .tm-info');
  if(!body)throw Error('Missing TM '+code);
  const line=el('div','tm-source bb2-shard-source');line.dataset.method='Tessons';
  const tag=el('span','tm-method',tr('Tessons','Shards')), detail=el('span','tm-location');
  detail.append(el('strong','',tr(cityFr,cityEn)),document.createTextNode(en?' — Move Tutor — '+cost+' '+colorEn+' shards.':' — Maître des capacités — '+cost+' tessons '+colorFr+'.'));
  line.append(tag,detail);body.append(line);
 }
 select.dispatchEvent(new Event('change'));
}
function compactTrainers(){
 const root=document.getElementById('trainers'), search=document.getElementById('search-trainers'), api=window.bb2ExploreProgress;
 const zones=en&&window.BB2_EN?.zones?window.BB2_EN.zones:window.BB2_EXPLORE_ZONES;
 if(!root||!search||!api?.getTrainerState||!zones)throw Error('Trainer tracking data not found');
 const cards=[...root.querySelectorAll('.trainer')], refs=new Map(),allyRefs=new Set(api.getAllyTrainerRefs());
 for(const zone of zones)for(const t of zone.trainers||[]){
  if(t.optional||allyRefs.has(t.ref))continue;
  if(!refs.has(t.ref))refs.set(t.ref,new Set());refs.get(t.ref).add(t.key);
 }
 for(const [ref,key] of Object.entries(api.getExtraTrainerRefs())){
  const i=Number(ref);if(!refs.has(i))refs.set(i,new Set());refs.get(i).add(key);
 }
 const allKeys=new Set([...refs.values()].flatMap(s=>[...s]));
 if(cards.length!==771||allKeys.size!==758)throw Error('Unexpected trainer mapping '+cards.length+'/'+allKeys.size);
 const tools=el('div','bb2-tracker-tools'),toggle=btn(tr('Masquer les équipes','Hide teams'),'pf-btn bb2-tracker-toggle'),controls=el('div','bb2-tracker-filters');
 toggle.setAttribute('aria-pressed','false');
 const select=el('select','bb2-tracker-select');
 select.setAttribute('aria-label',tr('Statut du combat','Battle status'));
 for(const [value,label] of [['all',tr('Tous','All')],['done',tr('Battus','Defeated')],['missing',tr('Non battus','Not defeated')],['auto',tr('Automatiques','Automatic')],['manual',tr('Cochés manuellement','Manually checked')]]){
  const option=el('option','',label);option.value=value;select.append(option);
 }
 const count=el('strong','bb2-tracker-count'),stale=el('span','bb2-tracker-stale',tr('Réimportez la sauvegarde','Reimport the save'));stale.hidden=true;controls.append(select,count,stale);tools.append(toggle,controls);search.append(tools);
 controls.hidden=true;
 const entries=[],groups=new Map();
 
 for(const [ref,card] of cards.entries()){
  const group=card.closest('.place');
  if(!groups.has(group)){
   const badge=el('small','bb2-tracker-group-count');
   group.querySelector(':scope > h2').append(badge);groups.set(group,{badge,entries:[]});
  }
  if(allyRefs.has(ref)){card.classList.add('bb2-tracker-ally');continue;}
  const keys=[...(refs.get(ref)||[])], key=keys.length===1?keys[0]:null;
  const who=card.querySelector(':scope > .who');if(!who)throw Error('Trainer header missing '+ref);
  const cell=el('label','bb2-tracker-cell'),hint=el('small','bb2-tracker-hint'),input=el('input');input.type='checkbox';
  input.setAttribute('aria-label',tr('Dresseur battu','Trainer defeated'));
  if(key){cell.append(hint,input);input.addEventListener('change',()=>{api.setTrainerManual(key,input.checked);refresh();});}
  else {hint.textContent='—';hint.title=tr('Combat ou variante hors du suivi actuel','Battle or variant outside current tracking');cell.append(hint);}
  who.append(cell);
  const entry={card,key,input,hint};entries.push(entry);
  groups.get(group).entries.push(entry);
 }
 let compact=false, pending=false;
 function nativeVisible(e){return !e.card.hidden&&!e.card.hasAttribute('data-doc-search-hidden');}
 function refresh(){
  const mode=select.value;
  for(const e of entries){
   const status=e.key?api.getTrainerState(e.key):null;
   if(status){
    e.input.checked=status.done;e.input.disabled=status.automatic&&!status.manual;
    const source=status.automatic?'Auto':status.manual?tr('Manuel','Manual'):'';
    e.hint.textContent=source;
    e.input.title=status.automatic?tr('Confirmé par la sauvegarde','Confirmed by the save'):'';
   }
   e.card.classList.toggle('bb2-tracker-done',!!status?.done);
   const visible=mode==='all'||(mode==='done'&&status?.done)||(mode==='missing'&&status&&!status.done)||(mode==='auto'&&status?.automatic)||(mode==='manual'&&status?.manual);
   e.card.classList.toggle('bb2-tracker-status-hidden',compact&&!visible);
  }
  for(const [group,g] of groups){
   const keys=[...new Set(g.entries.map(e=>e.key).filter(Boolean))];
   const complete=keys.filter(k=>api.getTrainerState(k)?.done).length;
   g.badge.textContent=keys.length?complete+' / '+keys.length:'';
   group.classList.toggle('bb2-tracker-group-empty',compact&&!g.entries.some(e=>nativeVisible(e)&&!e.card.classList.contains('bb2-tracker-status-hidden')));
  }
  const s=api.getTrainerStats();count.textContent=s.complete+' / '+s.total+tr(' dresseurs battus',' trainers defeated');
  stale.hidden=window.bb2Profile?.trainerDataStatus?.()!=='stale';
 }
 function schedule(){if(!pending){pending=true;requestAnimationFrame(()=>{pending=false;refresh();});}}
 function setCompact(value){
  compact=!!value;root.classList.toggle('bb2-compact',compact);toggle.textContent=compact?tr('Afficher les équipes','Show teams'):tr('Masquer les équipes','Hide teams');
  toggle.setAttribute('aria-pressed',String(compact));controls.hidden=!compact;root.scrollLeft=0;refresh();window.dispatchEvent(new Event('resize'));
 }
 toggle.addEventListener('click',()=>setCompact(!compact));select.addEventListener('change',refresh);
 new MutationObserver(schedule).observe(root,{subtree:true,attributes:true,attributeFilter:['hidden','data-doc-search-hidden']});
 window.bb2CompactTrainers={open:()=>{
  document.querySelector('[data-tab="trainers"]')?.click();
  document.querySelector('[data-phase-pick="all"]')?.click();
  const boss=document.getElementById('boss-only');if(boss?.getAttribute('aria-pressed')==='true')boss.click();
  const q=document.getElementById('search-q-trainers');if(q){q.value='';q.dispatchEvent(new Event('input',{bubbles:true}));}
  select.value='all';setCompact(true);scrollTo(0,0);
 }};
 window.addEventListener('bb2-zone-progress',refresh);window.addEventListener('bb2-profile-progress',refresh);refresh();
}
function init(){for(const fn of [miniProfile,compactTrainers]){try{fn();}catch(e){console.error('BB2 UI:',fn.name,e);}}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
