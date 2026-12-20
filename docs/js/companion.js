/* Companion tools. All data stays local; gameplay identities are catalogue keys. */
(function(root){
'use strict';
// Same attack/defence ordering and Gen 8 chart as the BB2 calculator adapter.
const CHART=[[1,1,1,1,1,0.5,1,0,0.5,1,1,1,1,1,1,1,1,1],[2,1,0.5,0.5,1,2,0.5,0,2,1,1,1,1,0.5,2,1,2,0.5],[1,2,1,1,1,0.5,2,1,0.5,1,1,2,0.5,1,1,1,1,1],[1,1,1,0.5,0.5,0.5,1,0.5,0,1,1,2,1,1,1,1,1,2],[1,1,0,2,1,2,0.5,1,2,2,1,0.5,2,1,1,1,1,1],[1,0.5,2,1,0.5,1,2,1,0.5,2,1,1,1,1,2,1,1,1],[1,0.5,0.5,0.5,1,1,1,0.5,0.5,0.5,1,2,1,2,1,1,2,0.5],[0,1,1,1,1,1,1,2,1,1,1,1,1,2,1,1,0.5,1],[1,1,1,1,1,2,1,1,0.5,0.5,0.5,1,0.5,1,2,1,1,2],[1,1,1,1,1,0.5,2,1,2,0.5,0.5,2,1,1,2,0.5,1,1],[1,1,1,1,2,2,1,1,1,2,0.5,0.5,1,1,1,0.5,1,1],[1,1,0.5,0.5,2,2,0.5,1,0.5,0.5,2,0.5,1,1,1,0.5,1,1],[1,1,2,1,0,1,1,1,1,1,2,0.5,0.5,1,1,0.5,1,1],[1,2,1,2,1,1,1,1,0.5,1,1,1,1,0.5,1,1,0,1],[1,1,2,1,2,1,1,1,0.5,0.5,0.5,2,1,1,0.5,2,1,1],[1,1,1,1,1,1,1,1,0.5,1,1,1,1,1,1,2,1,0],[1,0.5,1,1,1,1,1,2,1,1,1,1,1,2,1,1,0.5,0.5],[1,2,1,0.5,1,1,1,1,0.5,0.5,1,1,1,1,1,2,2,1]];
const norm=s=>String(s??'').normalize('NFKC').normalize('NFD').replace(/[\u0300-\u036f]/g,'').normalize('NFC').toLowerCase().replace(/œ/g,'oe').replace(/æ/g,'ae').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const effectiveness=(attack,types)=>[...new Set(types)].reduce((v,d)=>v*CHART[attack][d],1);
function coverage(team,moves){
 return CHART.map((_,t)=>{
  const multipliers=team.map(m=>effectiveness(t,m.types));
  const offense=team.filter(m=>m.moves.some(id=>{const move=moves[id];return move&&move[2]!==0&&effectiveness(move[1],[t])>1;})).length;
  return {type:t,weak:multipliers.filter(v=>v>1).length,resist:multipliers.filter(v=>v>0&&v<1).length,immune:multipliers.filter(v=>v===0).length,offense,multipliers};
 });
}
function rankZones(zones,caught,byKey,phase,season,badges=null){
 const result=[];
 for(const z of zones){
  if(phase!=='all'&&!z.phases.some(p=>phase==='post'?['pre','post'].includes(p):p===phase))continue;
  if(badges&&Number.isInteger(z.requiredBadges)&&z.requiredBadges>badges[z.region])continue;
  const ids=new Map();
  for(const r of z.encounters){const m=byKey.get(r.key);if(!m||caught.has(m.d)||r.done)continue;
   if(season!=='all'&&r.seasons.length&&!r.seasons.includes(season))continue;
   if(!ids.has(m.d))ids.set(m.d,r.key);
  }
  if(ids.size)result.push({...z,missing:[...ids.values()]});
 }
 return result.sort((a,b)=>b.missing.length-a.missing.length||a.index-b.index);
}
function journalDiff(previous,next){
 const additions=(a,b)=>{const old=new Set(a);return b.filter(x=>!old.has(x));};
 const delta={};for(const k of ['trainers','items','zones','legendary','forms']){const d=next.summary[k]-previous.summary[k];if(d)delta[k]=d;}
 const badges=[];for(const r of ['u','j'])for(let i=0;i<8;i++)if((next.badgeMasks[r]&(1<<i))&&!(previous.badgeMasks[r]&(1<<i)))badges.push(r+i);
 const caught=additions(previous.caught,next.caught),shiny=additions(previous.confirmedShiny,next.confirmedShiny);
 const removed=previous.caught.filter(id=>!next.caught.includes(id)).length;
 const leagues=['unova','johto'].filter(r=>next.summary.leagues[r]&&!previous.summary.leagues[r]);
 return {caught,shiny,badges,delta,removed,leagues};
}
const changed=d=>d.caught.length||d.shiny.length||d.badges.length||d.removed||d.leagues.length||Object.keys(d.delta).length;
function findCompareMons(mons,query,limit=40){
 const value=norm(query),tokens=value.split(' ').filter(Boolean);
 const score=m=>{const names=[m.n,m.frName,m.enName,...(root.BB2Search?.aliases('pokemon',m.k)||[])].filter(Boolean).map(norm),id=String(m.d);
  const fuzzy=root.BB2Search?root.BB2Search.score([...names,id].join(' '),value):tokens.every(token=>[...names,id].join(' ').includes(token))?0:Infinity;
  if(!Number.isFinite(fuzzy))return Infinity;
  if(fuzzy)return 10+fuzzy;
  if(id===value||names.includes(value))return 0;
  if(names.some(n=>n.startsWith(value)))return 1;
  return 2;
 };
 return mons.map(m=>({m,score:score(m)})).filter(x=>Number.isFinite(x.score)).sort((a,b)=>a.score-b.score).slice(0,limit).map(x=>x.m);
}
const api={CHART,norm,effectiveness,coverage,rankZones,journalDiff,changed,findCompareMons};
if(typeof document==='undefined'){root.BB2Companion=api;return;}
const D=BB2Core.getDex(),by=new Map(D.mons.map(m=>[m.k,m])),base=new Map(D.mons.filter(m=>m.k.endsWith('-0')).map(m=>[Number(m.k.split('-')[0]),m])),multi=new Set(D.mons.filter(m=>!m.k.endsWith('-0')).map(m=>m.d));
const t=k=>BB2_I18N.t('companion.'+k),fmt=n=>Number(n).toLocaleString(BB2_I18N.locale);
const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;};
const btn=(txt,fn,cls='cp-btn')=>{const b=el('button',cls,txt);b.type='button';b.addEventListener('click',fn);return b;};
const chip=i=>{const n=el('span','type',D.types[i]);n.style.setProperty('--t',D.colours[i]);return n;};
const tab=id=>document.querySelector('[data-tab="'+id+'"]')?.click();
const scroll=n=>{if(!n)return;n.style.scrollMarginTop=((document.querySelector('.topbar')?.offsetHeight||0)+100)+'px';n.scrollIntoView({block:'start',inline:'nearest'});};
function dexOpen(k){if(!by.has(k))return;tab('dex');window.bb2Profile.resetFilter();const q=document.getElementById('dexq');q.value='';q.dispatchEvent(new Event('input',{bubbles:true}));const row=document.querySelector('#dex tr[data-k="'+k+'"]');if(row&&row.getAttribute('aria-expanded')!=='true')row.click();scroll(row);}
window.bb2CompanionLinks={dexOpen,zoneOpen,trainerOpen(card){
 tab('trainers');window.bb2Trainers.revealCard(card);scroll(card);
}};
function monLink(k){const m=by.get(k);return btn(m?.n||k,()=>{document.querySelector('dialog.cp-dialog[open]')?.close();dexOpen(k);},'cp-link');}
function zoneOpen(i,explore=false,key){tab('wild');const r=window.bb2Wild.revealZone(i);if(explore)window.bb2ExploreProgress.open(i,key);else scroll(r);}
function dialog(title){
 const d=el('dialog','cp-dialog');d.setAttribute('aria-label',title);
 const head=el('div','cp-dialog-head'),h=el('h2','',title),close=btn('✕',()=>d.close());close.setAttribute('aria-label',t('close'));head.append(h,close);d.append(head);document.body.append(d);
 // The zone's Escape handler must not also close the underlying zone.
 d.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();e.preventDefault();d.close();}});
 d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();return d;
}
function typeTable(list){
 const team=list.map(m=>({types:by.get(m.key)?.t,moves:m.moves||[],name:by.get(m.key)?.n})).filter(m=>m.types);
 if(!team.length)return null;
 const section=el('section','cp-panel cp-team');section.append(el('h2','',t('weakness')),el('p','cp-muted',t('type_note')));
 const table=el('table','cp-table'),head=el('tr');for(const s of [t('type'),t('weak'),t('resist'),t('immune'),t('offense')])head.append(el('th','',s));
 const th=el('thead');th.append(head);table.append(th);const body=el('tbody');
 const rows=coverage(team,D.moves);
 for(const r of rows){const tr=el('tr'),td=el('td');td.append(chip(r.type));tr.append(td);for(const [k,v] of [['weak',r.weak],['resist',r.resist],['immune',r.immune],['offense',r.offense]]){const cell=el('td',v?'cp-'+k:'',String(v));if(k==='weak'||k==='resist'||k==='immune'){const match=r.multipliers.map((x,i)=>[x,team[i].name]).filter(([x])=>k==='weak'?x>1:k==='resist'?x>0&&x<1:x===0);cell.title=match.map(([x,n])=>n+' ×'+x).join(', ');}tr.append(cell);}body.append(tr);}
 table.append(body);const wrap=el('div','cp-table-wrap');wrap.append(table);section.append(wrap);
 const danger=rows.filter(r=>r.weak>0&&r.resist+r.immune===0);if(danger.length){const p=el('p','cp-warning',t('no_switch')+' ');danger.forEach(r=>p.append(chip(r.type),' '));section.append(p);}
 return section;
}
api.teamPanel=typeTable;root.BB2Companion=Object.freeze(api);
// Search indexes the hydrated catalogues and lazily loaded trainer/item cards.
const searchButton=btn(t('search')+'  Ctrl+K',openSearch,'cp-btn cp-search-trigger');searchButton.setAttribute('aria-keyshortcuts','Control+K Meta+K');document.querySelector('.site-links').append(searchButton);
let activeSearch=null;
function searchIndex(){
 const out=[];const add=(kind,name,extra,go,aliases='')=>{if(name)out.push({kind,name,extra,go,search:norm(name+' '+extra+' '+aliases+' '+t(kind)),nameNorm:norm(name)});};
 for(const m of D.mons)add('pokemon',m.n,'#'+m.d,()=>dexOpen(m.k),[m.frName,m.enName,...BB2Search.aliases('pokemon',m.k),window.BB2WildHeld.aliases(m.k,true)].filter(Boolean).join(' '));
 for(const route of document.querySelectorAll('#wild .route[data-obtain-route]:not([data-wl-alias])')){const i=Number(route.dataset.obtainRoute);add('zone',route.querySelector('h2')?.textContent.trim(),' ',()=>zoneOpen(i),BB2Search.node(route.querySelector('h2')));}
 for(const card of document.querySelectorAll('#trainers .trainer')){const name=card.querySelector('.tname')?.textContent.trim(),place=card.closest('.place')?.querySelector('h2')?.textContent.trim()||'';add('trainer',name,place,()=>window.bb2CompanionLinks.trainerOpen(card),[card.querySelector('.tclass')?.textContent,BB2Search.node(card.querySelector('.tname')),BB2Search.node(card.querySelector('.tclass')),BB2Search.node(card.closest('.place')?.querySelector('h2'))].join(' '));}
 for(const card of document.querySelectorAll('#key-items .item-card')){const name=card.querySelector('.kiwhere b')?.textContent.trim();add('item',name,'',()=>{if(card.dataset.whSource){window.BB2WildHeld.openItem(card.dataset.whSource).catch(console.error);return;}window.bb2OpenEvolutionItem(name);scroll(card);},[card.dataset.itemAliases,BB2Search.label(name)].join(' '));}
 for(const row of document.querySelectorAll('#tms .tm-row')){const name=row.querySelector('.tm-name b')?.textContent.trim();add('machine',name,'',()=>{tab('tms');for(const id of ['tm-kind','tm-method','tm-search']){const input=document.getElementById(id);input.value='';input.dispatchEvent(new Event(id==='tm-search'?'input':'change'));}scroll(row);},[row.dataset.code,BB2Search.node(row.querySelector('.tm-name b'))].join(' '));}
 for(const card of document.querySelectorAll('#legendaries .legend,#secrets .legend')){const name=card.querySelector('.lname')?.textContent.trim(),id=card.closest('main').id;add('legend',name,card.querySelector('.lfacts dd')?.textContent.trim()||'',()=>{tab(id);if(id==='legendaries'){window.bb2ResetLegendFilters?.();const q=document.getElementById('search-q-legendaries');q.value='';q.dispatchEvent(new Event('input',{bubbles:true}));}scroll(card);},BB2Search.node(card.querySelector('.lname'))+' '+BB2Search.node(card.querySelector('.lfacts dd')));}
 for(const [id,m] of Object.entries(D.moves))add('move',m[0],D.types[m[1]],()=>openCatalogue('move',Number(id)),BB2Search.aliases('moves',id).join(' '));
 for(const [id,a] of Object.entries(D.abilities))add('ability',a[0],'',()=>openCatalogue('ability',Number(id)),BB2Search.aliases('abilities',id).join(' '));
 return out;
}
function openCatalogue(kind,id){
 const d=dialog(kind==='move'?D.moves[id][0]:D.abilities[id][0]);
 if(kind==='ability')d.append(el('p','cp-muted',D.abilities[id][1]));
 const list=el('div','cp-pills');const learns=(m,seen=new Set())=>{if(seen.has(m.k))return false;seen.add(m.k);return (m.lv||[]).some(x=>x[1]===id)||(m.tm||[]).some(x=>x[1]===id)||(m.egg||[]).includes(id)||(window.BB2ItemCatalogue?.tutorsFor(m.k)||[]).some(x=>x[1]===id)||(m.same&&by.has(m.same)&&learns(by.get(m.same),seen));};
 const mons=D.mons.filter(m=>kind==='ability'?[...m.a,m.h].includes(id):learns(m));d.append(el('p','cp-muted',t('pokemon')+' · '+fmt(mons.length)));
 for(const m of mons)list.append(btn(m.n,()=>{d.close();dexOpen(m.k);},'cp-link'));d.append(list);
}
function openSearch(){
 if(activeSearch?.open){activeSearch.querySelector('input').focus();return;}
 if(document.querySelector('dialog[open]'))return;
 const d=dialog(t('search'));activeSearch=d;
 const q=el('input','cp-input');q.type='search';q.placeholder=t('search_hint');q.setAttribute('aria-label',t('search'));q.autocomplete='off';
 const info=el('p','cp-muted',t('search_loading')),list=el('div','cp-results');info.setAttribute('role','status');list.id='cp-search-results';list.setAttribute('role','listbox');q.setAttribute('role','combobox');q.setAttribute('aria-controls',list.id);q.setAttribute('aria-expanded','true');q.setAttribute('aria-autocomplete','list');
 d.append(q,info,list);let index=searchIndex(),selected=0,results=[],loading=true,failed=false;
 function paint(){const tokens=norm(q.value).split(' ').filter(Boolean),query=norm(q.value);results=tokens.length?index.map(x=>({x,match:BB2Search.score(x.search,query)})).filter(r=>Number.isFinite(r.match)).sort((a,b)=>{const rank=r=>r.match*10+(r.x.nameNorm===query?0:r.x.nameNorm.startsWith(query)?1:r.x.nameNorm.includes(query)?2:3);return rank(a)-rank(b);}).slice(0,60).map(r=>r.x):[];selected=0;list.replaceChildren();
  info.textContent=(loading?t('search_loading')+' · ':failed?t('search_partial')+' · ':'')+(tokens.length?fmt(results.length)+' '+t('results'):t('search_hint'));
  results.forEach((r,i)=>{const b=btn('',()=>choose(i),'cp-result');b.id='cp-search-result-'+i;b.setAttribute('role','option');b.append(el('strong','',r.name),el('small','cp-muted',t(r.kind)+(r.extra.trim()?' · '+r.extra:'')));list.append(b);});highlight();}
 function highlight(){[...list.children].forEach((b,i)=>b.setAttribute('aria-selected',String(i===selected)));if(list.children[selected])q.setAttribute('aria-activedescendant',list.children[selected].id);else q.removeAttribute('aria-activedescendant');}
 function choose(i){const r=results[i];if(!r)return;d.close();r.go();}
 q.addEventListener('input',paint);q.addEventListener('keydown',e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(!results.length)return;selected=(selected+(e.key==='ArrowDown'?1:-1)+results.length)%results.length;highlight();list.children[selected]?.scrollIntoView({block:'nearest'});}else if(e.key==='Enter'){e.preventDefault();choose(selected);}});
 paint();q.focus();Promise.allSettled(['trainers','key-items'].map(id=>BB2Lazy.ensure(id))).then(values=>{if(!d.open)return;loading=false;failed=values.some(v=>v.status==='rejected');index=searchIndex();paint();});
}
addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&!e.altKey&&e.key.toLowerCase()==='k'&&!document.querySelector('dialog[open]:not(.cp-dialog)')){e.preventDefault();openSearch();}});
// Base stat comparison, searchable selectors use the exact form keys.
function compare(){
 const d=dialog(t('compare')),controls=el('div','cp-compare-controls cp-compare-pickers'),result=el('div');let keys=['',''];
 for(let i=0;i<2;i++){
  const col=el('div','cp-select-mon'),q=el('input','cp-input'),list=el('div','cp-compare-options');
  q.type='search';q.placeholder=t('pokemon')+' '+(i+1);q.setAttribute('aria-label',q.placeholder);q.autocomplete='off';
  list.id='cp-compare-options-'+i;list.setAttribute('role','listbox');list.setAttribute('aria-label',q.placeholder);list.hidden=true;
  q.setAttribute('role','combobox');q.setAttribute('aria-controls',list.id);q.setAttribute('aria-autocomplete','list');q.setAttribute('aria-expanded','false');
  let matches=[],active=-1;
  function close(){list.hidden=true;q.setAttribute('aria-expanded','false');q.removeAttribute('aria-activedescendant');active=-1;}
  function highlight(scrollActive=false){
   [...list.querySelectorAll('[role=option]')].forEach((option,j)=>option.setAttribute('aria-selected',String(j===active)));
   const option=list.children[active];if(active>=0&&option){q.setAttribute('aria-activedescendant',option.id);if(scrollActive)option.scrollIntoView({block:'nearest'});}else q.removeAttribute('aria-activedescendant');
  }
  function choose(j){const m=matches[j];if(!m)return;keys[i]=m.k;q.value=m.n;close();render();}
  function update(force=false){
   if(!norm(q.value)&&!force){close();return;}
   matches=findCompareMons(D.mons,q.value);active=matches.length?0:-1;list.replaceChildren();
   for(const [j,m] of matches.entries()){
    const option=el('div','cp-compare-option');option.id=list.id+'-'+j;option.setAttribute('role','option');option.append(el('span','cp-muted','#'+m.d),el('span','',m.n));
    // Keep focus on the combobox while clicking a suggestion.
    option.addEventListener('mousedown',e=>e.preventDefault());option.addEventListener('click',()=>choose(j));list.append(option);
   }
   if(!matches.length){const empty=el('div','cp-compare-empty cp-muted',t('none'));empty.setAttribute('role','status');list.append(empty);}
   list.hidden=false;q.setAttribute('aria-expanded','true');list.scrollTop=0;highlight();
  }
  q.addEventListener('input',()=>{if(keys[i]){keys[i]='';render();}update();});
  q.addEventListener('focus',()=>{if(!keys[i]&&norm(q.value))update();});
  q.addEventListener('blur',close);
  q.addEventListener('keydown',e=>{
   if(e.isComposing)return;
   if(e.key==='ArrowDown'||e.key==='ArrowUp'){
    e.preventDefault();if(list.hidden){update(true);if(e.key==='ArrowUp'&&matches.length)active=matches.length-1;}
    else if(matches.length)active=(active+(e.key==='ArrowDown'?1:-1)+matches.length)%matches.length;
    highlight(true);
   }else if(e.key==='Enter'&&!list.hidden){e.preventDefault();choose(active);}
   else if(e.key==='Escape'&&!list.hidden){e.preventDefault();e.stopPropagation();close();}
  });
  col.append(q,list);controls.append(col);
 }
 function render(){result.replaceChildren();if(!keys.every(k=>by.has(k)))return;const [a,b]=keys.map(k=>by.get(k)),table=el('table','cp-table'),header=el('tr');header.append(el('th','',t('stat')),el('th','',a.n),el('th','',b.n),el('th','','Δ'));table.append(header);
  const stats=[BB2_T('PV'),BB2_T('Att.'),BB2_T('Déf.'),BB2_T('Att. Spé.'),BB2_T('Déf. Spé.'),BB2_T('Vit.'),t('total')],values=m=>[...m.s,m.s.reduce((x,y)=>x+y,0)];
  values(a).forEach((v,i)=>{const w=values(b)[i],r=el('tr');r.append(el('th','',stats[i]),el('td',v>w?'cp-best':'',String(v)),el('td',w>v?'cp-best':'',String(w)),el('td','',(w-v>0?'+':'')+(w-v)));table.append(r);});
  const types=el('div','cp-compare-controls');for(const m of [a,b]){const p=el('p');p.append(monLink(m.k),' ',...m.t.map(chip));types.append(p);}result.append(types,table,el('p','cp-muted',t('compare_note')));
 }
 d.append(controls,result);render();
}
const compareButton=btn(t('compare'),compare);document.querySelector('#dex .dexbar').append(compareButton);
// Assistant: stage/season are explicit because the catalogue does not encode every story gate.
function assistant(){
 const d=dialog(t('assistant')),filters=el('div','cp-controls'),phase=el('select','cp-input'),season=el('select','cp-input'),body=el('div'),badgeFilter=el('input');badgeFilter.type='checkbox';
 phase.setAttribute('aria-label',t('stage'));season.setAttribute('aria-label',t('season'));
 phase.append(new Option(t('all'),'all'),new Option(BB2_T('Avant la Ligue'),'pre'),new Option(BB2_T('Après la Ligue'),'post'),new Option('Johto','johto'));
 season.append(new Option(t('all'),'all'),...['spring','summer','autumn','winter'].map((k,i)=>new Option(BB2_I18N.t('wild.'+k),String(i))));
 const snap=window.bb2Profile.getCompanionSnapshot();phase.value=!snap.identity?'all':snap.summary.leagues.unova?(snap.badgeMasks.j?'all':'post'):'pre';
 const badgeLabel=el('label','cp-badge-filter');badgeFilter.checked=!!snap.identity;badgeLabel.append(badgeFilter,el('span','',t('badge_filter')));filters.append(el('label','',t('stage')),phase,el('label','',t('season')),season,badgeLabel);d.append(el('p','cp-muted',t('assistant_note')),filters,body);
 let lastRender='';const render=()=>{const s=window.bb2Profile.getCompanionSnapshot();const stamp=JSON.stringify([s.caught,s.exact,s.badgeMasks,phase.value,season.value,badgeFilter.checked,BB2Lazy.isLoaded?.('trainers')]);if(stamp===lastRender)return;lastRender=stamp;const owned=new Set(s.caught.map(id=>base.get(id)?.d).filter(Boolean)),exact=new Set(s.exact),zones=[];
  const hints=window.bb2Trainers?.getChapterHints?.()||[],counts={unova:0,johto:0};for(const [r,mask] of [['unova',s.badgeMasks.u],['johto',s.badgeMasks.j]])for(let i=0;i<8;i++)if(mask&(1<<i))counts[r]++;
  const chapterMap=new Map();for(const h of hints){const k=h.region+'|'+norm(h.name);const g=/^g([1-8])$/.exec(h.chapter),required=g?Number(g[1])-1:h.chapter==='pre_league'||h.chapter==='league'?8:null;if(required!==null&&(!chapterMap.has(k)||chapterMap.get(k)>required))chapterMap.set(k,required);}

  for(const r of document.querySelectorAll('#wild .route[data-obtain-route]:not([data-wl-alias])')){const encounters=[];for(const row of r.querySelectorAll('.method ol > li')){const k=row.querySelector('.name')?.dataset.obtainKey;if(!k)continue;const seasons=(row.dataset.seasons||row.closest('.method')?.dataset.seasons||'').split(' ').filter(Boolean);encounters.push({key:k,seasons,done:exact.has(k)});}const index=Number(r.dataset.obtainRoute),phases=(r.dataset.phase||'').split(' '),region=phases.includes('johto')?'johto':'unova';const heading=r.querySelector('h2')?.cloneNode(true);heading?.querySelectorAll('small').forEach(x=>x.remove());const name=heading?.textContent.trim()||'';const zoneName=(window.BB2_EN?.zones||window.BB2_EXPLORE_ZONES)?.[index]?.name||name;const requiredBadges=chapterMap.get(region+'|'+norm(zoneName))??chapterMap.get(region+'|'+norm(name.split(':')[0]));zones.push({index,name,phases,region,requiredBadges,encounters});}
  const ranked=rankZones(zones,owned,by,phase.value,season.value,badgeFilter.checked?counts:null);body.replaceChildren(el('p','cp-muted',fmt(owned.size)+' / '+fmt(base.size)+' · '+fmt(base.size-owned.size)+' '+t('missing')));
  const h=el('h3','',t('recommended'));body.append(h);const list=el('div','cp-results');for(const z of ranked.slice(0,20)){const card=el('article','cp-zone');card.append(btn(z.name+' · '+fmt(z.missing.length),()=>{d.close();zoneOpen(z.index,true);},'cp-link'));const names=el('div','cp-pills');for(const k of z.missing)names.append(btn(by.get(k).n,()=>{d.close();dexOpen(k);},'cp-link'));card.append(names);list.append(card);}if(!ranked.length)list.append(el('p','cp-muted',t('none')));body.append(list);
  const special=el('div','cp-results');body.append(el('h3','',t('special_acquisition')));
  const specialKeys=new Set();for(const m of D.mons){if(owned.has(m.d)||specialKeys.has(m.d)||!window.bb2Obtention?.hasSpecial?.(m.k))continue;specialKeys.add(m.d);special.append(btn(m.n,()=>{d.close();dexOpen(m.k);},'cp-link'));}if(!specialKeys.size)special.append(el('p','cp-muted',t('none')));body.append(special);
  const evo=el('div','cp-results');body.append(el('h3','',t('evolutions')),el('p','cp-muted',t('evolution_note')));const seen=new Set();for(const [a,b,how] of D.edges){const from=by.get(a),to=by.get(b);if(!from||!to||from.d===to.d||owned.has(to.d)||seen.has(b)||!(exact.has(a)||a.endsWith('-0')&&owned.has(from.d)&&!multi.has(from.d)))continue;seen.add(b);const row=el('div','cp-evo');row.append(btn(from.n,()=>{d.close();dexOpen(a);},'cp-link'),' → ',btn(to.n,()=>{d.close();dexOpen(b);},'cp-link'),el('small','cp-muted',how));evo.append(row);}if(!seen.size)evo.append(el('p','cp-muted',t('none')));body.append(evo);
  const all=el('details','cp-zone'),missing=[...base.values()].filter(m=>!owned.has(m.d));all.append(el('summary','',fmt(missing.length)+' '+t('missing')));const listAll=el('div','cp-pills');all.append(listAll);all.addEventListener('toggle',()=>{if(all.open&&!listAll.childElementCount)for(const m of missing)listAll.append(btn(m.n,()=>{d.close();dexOpen(m.k);},'cp-link'));});body.append(all);
 };phase.addEventListener('change',render);season.addEventListener('change',render);badgeFilter.addEventListener('change',render);BB2Lazy.ensure('trainers').then(()=>{if(d.open)render();}).catch(()=>{});addEventListener('bb2-profile-progress',render);d.addEventListener('close',()=>removeEventListener('bb2-profile-progress',render),{once:true});render();
}
// Journal stores observations, not the save itself. Separate trainer identities;
// first import establishes a baseline, repeated identical imports add nothing.
const JKEY='bb2-companion-journal-v1';let journal={};let journalOK=true;
try{const x=JSON.parse(localStorage.getItem(JKEY)||'{}');if(x&&typeof x==='object'&&!Array.isArray(x))journal=x;}catch{journalOK=false;}
function journalSave(){try{localStorage.setItem(JKEY,JSON.stringify(journal));journalOK=true;}catch{journalOK=false;}}
function observe(initial=false){const s=window.bb2Profile.getCompanionSnapshot();if(!s.identity)return;
 let j=journal[s.identity];if(!j||!j.last||!Array.isArray(j.entries)||!Array.isArray(j.last.caught)||!Array.isArray(j.last.confirmedShiny)||!j.last.summary?.leagues||!j.last.badgeMasks){journal[s.identity]={last:s,entries:[{at:Date.now(),baseline:true}]};journalSave();return;}
 if(initial===true)return;
 const diff=journalDiff(j.last,s);if(changed(diff))j.entries.unshift({at:Date.now(),...diff});j.entries=j.entries.slice(0,200);j.last=s;journalSave();
}
addEventListener('bb2-save-applied',()=>observe());observe(true);
function openJournal(){const d=dialog(t('journal')),s=window.bb2Profile.getCompanionSnapshot(),j=s.identity&&journal[s.identity];d.append(el('p','cp-muted',t('journal_note')));if(!journalOK)d.append(el('p','cp-warning',t('storage')));
 if(!j?.entries?.length){d.append(el('p','cp-muted',t('journal_empty')));return;}
 const list=el('div','cp-results');for(const e of j.entries){const card=el('article','cp-zone');card.append(el('strong','',new Date(e.at).toLocaleString(BB2_I18N.locale)));if(e.baseline)card.append(el('p','cp-muted',t('baseline')));else{
  for(const [k,ids] of [['caught',e.caught],['shiny',e.shiny]])if(ids?.length){card.append(el('p','',t(k)+' +'+ids.length+' · '+ids.map(id=>base.get(id)?.n||id).join(', ')));}
  if(e.badges?.length)card.append(el('p','',t('badges')+' +'+e.badges.length));if(e.leagues?.length)card.append(el('p','',t('league')+' +'+e.leagues.length));if(e.removed)card.append(el('p','cp-muted',t('rollback')+' −'+e.removed));for(const [k,v] of Object.entries(e.delta||{}))card.append(el('p','',t(k)+' '+(v>0?'+':'')+v));
 }list.append(card);}d.append(list,btn(t('clear_journal'),()=>{if(confirm(t('clear_confirm'))){delete journal[s.identity];journalSave();observe();d.close();}}));}
const profileTools=el('section','cp-panel cp-profile-tools');profileTools.append(el('h2','',t('tools')),btn(t('assistant'),assistant),btn(t('journal'),openJournal));document.querySelector('#pf-root .pf-stats').after(profileTools);
// Team rendered before this module. Refresh once after all boot listeners run.
addEventListener('bb2:ready',()=>window.dispatchEvent(new Event('bb2-profile-progress')));
})(globalThis);
