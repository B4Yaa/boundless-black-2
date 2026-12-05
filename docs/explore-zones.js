
(() => {
'use strict';
const data=BB2_LANG==='en'&&window.BB2_EN?.zones?window.BB2_EN.zones:window.BB2_EXPLORE_ZONES;
const wild=document.getElementById('wild');
if(!wild||!data)return;
const routes=[...wild.querySelectorAll(':scope > .route')];
if(routes.length!==data.length)return;
const trainers=[...document.querySelectorAll('#trainers .trainer')];
const tms=[...document.querySelectorAll('#tms .tm-row')];
const legends=[...document.querySelectorAll('#legendaries .legend')];
const STORAGE='bb2-fr-explore-v1';
let progress={};let persistent=true;
try{const raw=JSON.parse(localStorage.getItem(STORAGE)||'{}');if(raw&&typeof raw==='object'&&!Array.isArray(raw))progress=raw;}catch(e){persistent=false;}
const el=(tag,cls,text)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(text!==undefined)a.textContent=text;return a;};
const btn=(text,cls='ex-btn')=>{const b=el('button',cls,text);b.type='button';return b;};
const norm=x=>String(x||'').normalize('NFC').trim().toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,' ');
const dex=JSON.parse(document.getElementById('dexdata').textContent).mons;
const dexNames=new Map(dex.flatMap(m=>[m.n,m.frName].filter(Boolean).map(n=>[norm(n),m.k])));
const keyForName=n=>dexNames.get(norm(n))||null;
const phases={pre:BB2_T("Unys · Avant la Ligue"),post:BB2_T("Unys · Après la Ligue"),johto:'Johto'};
const categoryNames={wild:BB2_T("Pokémon sauvages"),trainers:BB2_T("Dresseurs"),items:BB2_T("Objets"),tms:BB2_T("CT/CS"),legends:BB2_T("Légendaires")};
const main=el('main','ex-main');main.id='explore-zone';main.hidden=true;wild.after(main);
let active=null, saved=null, onlyMissing=false, controls=new Map(), units=[], panels={}, summary=null, pageScroll=0;
function save(){
 try{localStorage.setItem(STORAGE,JSON.stringify(progress));persistent=true;}catch(e){persistent=false;}
 window.dispatchEvent(new Event('bb2-zone-progress'));
 if(summary){summary.status.hidden=persistent;summary.status.textContent=persistent?'':BB2_T("Stockage indisponible : la progression reste disponible uniquement pendant cette visite.");}
}
const manualDone=k=>progress[k]===true;
const autoDone=k=>{
 if(k.startsWith('wild:'))
  return !!window.bb2Profile?.isWildCaught(zoneDex.get(k));

 if(k.startsWith('trainer:'))
  return !!window.bb2Profile?.isTrainerDefeated(k);

 return false;
};
const done=k=>manualDone(k)||autoDone(k);
function wildKey(d,row){
 const n=row.querySelector('.name');
 // A form explicitly named by the guide is distinct, even where the dex key points to the base species.
 return 'wild:'+d.id+':'+norm(n?.dataset.bb2Fr||n?.textContent);
}
function wildKeys(i){return [...new Set([...routes[i].querySelectorAll('.method ol > li')].map(r=>wildKey(data[i],r)))];}
const keySets=data.map((d,i)=>[...new Set([...wildKeys(i),...['trainers','items','tms','legends'].flatMap(c=>d[c].filter(x=>!x.optional).map(x=>x.key))])]);
// Existing storage keys and objective counters remain unchanged.
const zoneDex=new Map();
routes.forEach((route,i)=>route.querySelectorAll('.method ol > li').forEach(row=>{
 const n=row.querySelector('.name'),k=keyForName(n?.dataset.bb2Fr||n?.textContent)||n?.dataset.obtainKey;
 if(k)zoneDex.set(wildKey(data[i],row),k);
}));
for(const d of data)for(const r of d.legends){const k=keyForName(legends[r.ref]?.querySelector('.lname')?.dataset.bb2Fr||legends[r.ref]?.querySelector('.lname')?.textContent);if(k)zoneDex.set(r.key,k);}
const trackedTrainerKeys=new Set(data.flatMap(d=>d.trainers.filter(t=>!t.optional).map(t=>t.key)));
window.bb2ExploreProgress={
 getTrainerState:key=>trackedTrainerKeys.has(key)?{done:done(key),automatic:autoDone(key),manual:manualDone(key)}:null,
 setTrainerManual:(key,value)=>{
  if(!trackedTrainerKeys.has(key))return false;
  if(value)progress[key]=true;else delete progress[key];
  save();refresh();refreshLaunchers();return true;
 },
 getStats:()=>({complete:keySets.filter(ks=>ks.length&&ks.every(done)).length,total:keySets.length}),
 getTrainerStats:()=>{
  const keys=[...new Set(data.flatMap(d=>
   d.trainers.filter(t=>!t.optional).map(t=>t.key)
  ))];

  return {
   complete:keys.filter(done).length,
   automatic:keys.filter(autoDone).length,
   total:keys.length
  };
 },
 getCaptured:()=>[...new Set([...zoneDex].filter(([key])=>manualDone(key)).map(([,k])=>k))]
};
const launchers=[];
function refreshLaunchers(){
 launchers.forEach((b,i)=>{
  const ks=keySets[i],n=ks.filter(done).length;
  b.textContent=(ks.length>0&&n===ks.length?BB2_T("✓ Zone complétée"):BB2_T("Explorer la zone"))+' · '+n+'/'+ks.length;
  b.classList.toggle('ex-complete',ks.length>0&&n===ks.length);
  b.setAttribute('aria-label',BB2_T("Explorer ")+data[i].name+(data[i].parts>1?BB2_T(" – secteur ")+data[i].part:'')+' : '+n+BB2_T(" objectifs sur ")+ks.length);
 });
}
routes.forEach((r,i)=>{
 const b=btn(BB2_T("Explorer la zone"),'ex-launch');r.querySelector('header').append(b);
 launchers.push(b);b.addEventListener('click',()=>open(i,b));
});
refreshLaunchers();
function bindCheck(key,label,unit,cat){
 const wrap=el('label','ex-check'),input=el('input');input.type='checkbox';input.checked=done(key);
 input.setAttribute('aria-label',label);
 wrap.append(input);if(label&&cat!=='wild')wrap.append(el('span','',label));
 if(!controls.has(key))controls.set(key,[]);
 controls.get(key).push(input);
 input.addEventListener('change',()=>{
  if(input.checked)progress[key]=true;else delete progress[key];
  save();refresh();
 });
 units.push({key,unit,cat});return wrap;
}
function cleanClone(source){
 const c=source.cloneNode(true);
 for(const n of [c,...c.querySelectorAll('*')]){
  n.removeAttribute('data-doc-search-hidden');n.removeAttribute('data-obtain-route');
  if(n.id)n.removeAttribute('id');
 }
  c.querySelectorAll('.bb2-tracker-cell').forEach(n=>n.remove());
 c.classList.remove('bb2-tracker-done','bb2-tracker-status-hidden');
 c.hidden=false;c.removeAttribute('data-phase');
 return c;
}
function headerNote(d){
 const p=el('p','ex-note',BB2_T("Les objectifs indiqués « secteur général » sont communs aux fiches du même lieu : le guide ne précise pas toujours l’étage ou la salle. Ils sont synchronisés entre ces fiches."));
 if(!['trainers','items','tms','legends'].some(c=>d[c].some(x=>x.shared)))p.hidden=true;
 return p;
}
function sharedNote(r){
 return el('p','ex-shared', BB2_T("Secteur général · ")+r.place);
}
function addPanel(cat,body){
 const box=el('details','ex-panel');box.open=cat==='wild';
 const head=el('summary','ex-panel-head');head.append(el('strong','',categoryNames[cat]));
 const count=el('span','ex-panel-count');head.append(count);box.append(head,body);main.append(box);
 panels[cat]={box,count,body};return box;
}
function wildPanel(i,d){
 const grid=el('div','ex-wild-grid');
 const clone=cleanClone(routes[i].querySelector('.methods'));
 // Preserve season headings and show all season variants in the detailed view.
 const seasons=[BB2_T("Printemps"),BB2_T("Été"),BB2_T("Automne"),BB2_T("Hiver")];
 for(const n of clone.querySelectorAll('[data-seasons]')){
  const labels=n.dataset.seasons.split(' ').map(x=>seasons[+x]).filter(Boolean);
  n.removeAttribute('data-seasons');n.hidden=false;
  if(n.matches('li')&&labels.length&&labels.length<4){
   n.querySelector('.name')?.append(el('small','ex-season',' · '+labels.join(', ')));
  }
 }
 const originalRows=[...routes[i].querySelectorAll('.method ol > li')];
 const clonedRows=[...clone.querySelectorAll('.method ol > li')];
 clonedRows.forEach((row,j)=>{
  const key=wildKey(d,originalRows[j]);const name=originalRows[j].querySelector('.name')?.textContent.trim()||'Pokémon';
  row.append(bindCheck(key,BB2_T("Marquer ")+name+BB2_T(" comme capturé"),row,'wild'));
 });
 grid.append(clone);addPanel('wild',grid);
}
function trainerPanel(d){
 if(!d.trainers.length)return;
 const grid=el('div','ex-trainer-grid');
 for(const r of d.trainers){
  if(!trainers[r.ref])continue;
  const card=el('div','ex-objective ex-trainer');
  if(r.shared)card.append(sharedNote(r));
  const clone=cleanClone(trainers[r.ref]);
  card.append(clone);
  card.append(bindCheck(r.key,BB2_T("Dresseur battu"),card,'trainers'));grid.append(card);
 }
 addPanel('trainers',grid);
}
function itemPanel(d){
 if(!d.items.length)return;
 const grid=el('div','ex-item-grid');
 // Keep the checklist separate from repeatable and shop sources.
 const optional=el('div','ex-item-grid ex-optional-grid');
 for(const r of d.items){
  const card=el('article','ex-objective ex-item');
  const head=el('div','ex-item-head');
  const icon=el('span','ex-item-icon');
  if(r.icon){const im=el('img');im.src=r.icon;im.alt='';im.loading='lazy';icon.append(im);}
  const title=el('div','');title.append(el('strong','',r.title),el('small','ex-muted',r.method+(r.quantity>1?' · ×'+r.quantity:'')));
  head.append(icon,title);card.append(head);
  if(r.shared)card.append(sharedNote(r));
  if(!r.guides?.length)card.append(el('p','ex-muted',r.place));
  for(const g of r.guides||[]){
   const detail=el('div','ex-item-source');
   if(g.condition)detail.append(el('strong','ex-condition',g.condition));
   detail.append(el('p','',g.text));
   if(g.image){const img=el('img','ex-shot');img.src=g.image;img.alt=BB2_T("Emplacement : ")+r.title;img.loading='lazy';detail.append(img);}
   card.append(detail);
  }
  if(r.optional){card.append(el('small','ex-muted',BB2_T("Source facultative · hors progression")));optional.append(card);}
  else{card.append(bindCheck(r.key,BB2_T("Objet récupéré"),card,'items'));grid.append(card);}
 }
 const body=el('div','ex-panel-body');body.append(grid);
 if(optional.childElementCount){
  const extra=el('details','ex-optional');extra.append(el('summary','', BB2_T("Achats et objets renouvelables (")+optional.childElementCount+')'),optional);
  body.append(extra);
 }
 addPanel('items',body);
}
function tmPanel(d){
 if(!d.tms.length)return;
 const grid=el('div','ex-item-grid');
 for(const r of d.tms){
  const card=el('article','ex-objective ex-item');
  const head=el('div','ex-item-head');
  const icon=el('span','ex-item-icon');
  const old=tms[r.ref]?.querySelector('.kicon img');if(old)icon.append(old.cloneNode(true));
  const title=el('div');title.append(el('strong','',r.title),el('small','ex-muted',r.method));
  head.append(icon,title);card.append(head);
  if(r.shared)card.append(sharedNote(r));
  card.append(el('p','',r.detail),bindCheck(r.key,BB2_T("CT/CS récupérée"),card,'tms'));
  grid.append(card);
 }
 addPanel('tms',grid);
}
function legendPanel(d){
 if(!d.legends.length)return;
 const grid=el('div','ex-legend-grid legends');
 for(const r of d.legends){
  const source=legends[r.ref];if(!source)continue;
  const card=cleanClone(source);card.classList.add('ex-objective');
  if(r.shared)card.append(sharedNote(r));
  card.append(bindCheck(r.key,BB2_T("Pokémon capturé"),card,'legends'));grid.append(card);
 }
 addPanel('legends',grid);
}
function refresh(){
 if(active===null)return;
 for(const [k,inputs] of controls)for(const input of inputs){
  input.checked=done(k);
  input.disabled=autoDone(k)&&!manualDone(k);
  if(k.startsWith('trainer:')){
    const automatic=autoDone(k);
    const label=BB2_T("Dresseur battu");
    const detail=BB2_LANG==='en'
     ?'Confirmed by the imported save'
     :'Confirmé par la sauvegarde importée';

    input.title=automatic?detail:'';
    input.setAttribute('aria-label',
     automatic?label+' — '+detail:label);

    if(input.nextElementSibling){
     input.nextElementSibling.textContent=
      label+(automatic?' · Auto':'');
    }
   }else{
    input.title=input.disabled?BB2_T("Capturé dans le Pokédex"):(autoDone(k)?BB2_T("Capture également confirmée dans le Pokédex"):'');
   }
 }
 for(const u of units){
  const k=zoneDex.get(u.key);
  if(k&&(u.cat==='wild'||u.cat==='legends')){
   const target=u.cat==='wild'?u.unit.querySelector('.name'):u.unit.querySelector('.lname');
   if(target){
    let badge=target.querySelector('.pf-zone-owned');
    if(!badge){badge=el('small','pf-zone-owned');target.append(badge);}
    const status=(u.cat==='wild'&&done(u.key))?'':(window.bb2Profile?.zoneStatus(k)||'');
    badge.textContent=status;badge.hidden=!status;
   }
  }
  u.unit.classList.toggle('ex-done',done(u.key));
  u.unit.hidden=onlyMissing&&done(u.key);
 }
 // Hide empty encounter methods while filtering, but preserve alternate-method explanations otherwise.
 for(const m of main.querySelectorAll('.ex-wild-grid .method')){
  const rows=[...m.querySelectorAll('ol > li')];
  m.hidden=onlyMissing&&rows.length>0&&rows.every(r=>r.hidden);
 }
 for(const cat of Object.keys(panels)){
  const keys=[...new Set(units.filter(u=>u.cat===cat).map(u=>u.key))],n=keys.filter(done).length;
  // Hide the entire completed category, not just its individual objectives.
  // Categories containing only optional information remain accessible.
  panels[cat].box.hidden=onlyMissing&&keys.length>0&&n===keys.length;
  panels[cat].count.textContent=n+' / '+keys.length;
  const stat=summary.stats.querySelector('[data-stat="'+cat+'"]');
  if(stat)stat.querySelector('strong').textContent=n+' / '+keys.length;
 }
 const keys=keySets[active],n=keys.filter(done).length,percent=keys.length?Math.round(n/keys.length*100):0;
 summary.pct.textContent=percent+' %';summary.bar.value=percent;
 summary.bar.setAttribute('aria-label',BB2_T("Progression de la zone : ")+percent+' %');
 summary.number.textContent=n+' / '+keys.length+BB2_T(" objectifs terminés")+(keys.length&&n===keys.length?BB2_T(" · Zone complétée !"):'');
 refreshLaunchers();
}
function open(i,button){
 if(active!==null)return;
 active=i;onlyMissing=false;controls=new Map();units=[];panels={};
 const d=data[i];saved={x:wild.scrollLeft,y:window.scrollY,focus:button,bars:[...document.querySelectorAll('[data-for]')].map(a=>[a,a.hidden])};
 // Keep source elements untouched (including search and story filters).
 wild.hidden=true;for(const [a] of saved.bars)a.hidden=true;
 main.replaceChildren();main.hidden=false;
 const top=el('div','ex-top'),back=btn(BB2_T("← Retour aux rencontres sauvages"));back.addEventListener('click',()=>close(true));top.append(back);
 const heading=el('h1','',d.name+(d.parts>1?BB2_T(" · Secteur ")+d.part+'/'+d.parts:''));
 top.append(heading,el('p','ex-muted',phases[routes[i].dataset.phase]||''));main.append(top);
 const dashboard=el('section','ex-dashboard');
 const line=el('div','ex-progress-head');const pct=el('strong','ex-pct');line.append(el('strong','',BB2_T("Progression de la zone")),pct);
 const bar=el('progress','ex-progress');bar.max=100;
 const number=el('p','ex-muted'),stats=el('div','ex-stats');
 dashboard.append(line,bar,number,stats);main.append(dashboard);
 const actions=el('div','ex-actions'),label=el('label','ex-toggle'),missing=el('input');missing.type='checkbox';
 label.append(missing,el('span','',BB2_T("Masquer les objectifs terminés")));
 missing.addEventListener('change',()=>{onlyMissing=missing.checked;refresh();});
 const reset=btn(BB2_T("Réinitialiser la zone"),'ex-btn ex-reset');
 reset.addEventListener('click',()=>{
  if(!confirm(BB2_T("Réinitialiser les coches manuelles de cette fiche ? Les captures confirmées dans le Pokédex resteront cochées. Les objectifs partagés avec d’autres secteurs seront également réinitialisés.")))return;
  for(const k of keySets[i])delete progress[k];save();refresh();
 });
 actions.append(label,reset);main.append(actions,headerNote(d));
 wildPanel(i,d);trainerPanel(d);itemPanel(d);tmPanel(d);legendPanel(d);
 for(const cat of Object.keys(panels)){
  const a=el('div','ex-stat');a.dataset.stat=cat;a.append(el('span','ex-muted',categoryNames[cat]),el('strong'));stats.append(a);
 }
 const status=el('p','ex-save');main.append(status);
 summary={pct,bar,number,stats,status};save();refresh();
 window.scrollTo(0,0);back.focus({preventScroll:true});
}
function close(restore){
 if(active===null)return;
 const old=saved;main.hidden=true;main.replaceChildren();active=null;saved=null;summary=null;
 for(const [a,hidden] of old.bars)a.hidden=hidden;
 wild.hidden=false;
 if(restore){
  const snap=wild.style.scrollSnapType;wild.style.scrollSnapType='none';
  wild.scrollLeft=old.x;window.scrollTo(0,old.y);
  requestAnimationFrame(()=>{wild.scrollLeft=old.x;window.scrollTo(0,old.y);wild.style.scrollSnapType=snap;old.focus.focus({preventScroll:true});window.dispatchEvent(new Event('resize'));});
 }
}
document.addEventListener('click',e=>{
 const tab=e.target.closest('[data-tab]');
 if(active!==null&&tab){
  if(tab.dataset.tab==='wild'){e.preventDefault();e.stopImmediatePropagation();close(true);}
  else close(false);
 }
},true);
document.addEventListener('keydown',e=>{if(active!==null&&e.key==='Escape'){e.preventDefault();close(true);}});
window.addEventListener('bb2-profile-progress',()=>{refreshLaunchers();refresh();});
 window.dispatchEvent(new Event('bb2-zone-progress'));
window.addEventListener('storage',e=>{if(e.key===STORAGE){try{progress=JSON.parse(e.newValue||'{}')||{};}catch{}refreshLaunchers();refresh();window.dispatchEvent(new Event('bb2-zone-progress'));}});
})();
