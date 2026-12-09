/* Companion Plus: local PC viewer, backup manager, share card and navigation QoL. */
(()=>{'use strict';
const lang=['fr','en','it','es'].indexOf(window.BB2_LANG),t=k=>BB2PlusLabels[k][lang<0?1:lang],fmt=n=>Number(n).toLocaleString(BB2_I18N.locale);
const D=BB2Core.getDex(),by=new Map(D.mons.map(m=>[m.k,m])),base=new Map(D.mons.filter(m=>m.k.endsWith('-0')).map(m=>[+m.k.split('-')[0],m]));
const profile=window.bb2Profile,el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;};
const btn=(txt,fn,cls='cp-btn')=>{const b=el('button',cls,txt);b.type='button';b.addEventListener('click',fn);return b;};
const read=(k,fallback)=>{try{return JSON.parse(localStorage.getItem(k)||'null')??fallback;}catch{return fallback;}};
const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true;}catch{return false;}};
const normalSprite=k=>profile.getNormalSprite?.(k)||document.querySelector('#dex tr[data-k="'+CSS.escape(k)+'"] .dic img')?.getAttribute('src')||(k==='201-0'?'img/e7e31d15dd2e945e.png':'');
function sprite(m){const i=el('img','plus-sprite');i.alt='';i.loading='lazy';const paths=BB2Storage.boxSpritePaths(m,normalSprite);let index=0;const next=()=>{if(index<paths.length)i.src=paths[index++];else{i.removeEventListener('error',next);i.removeAttribute('src');}};i.addEventListener('error',next);next();return i;}
const entry=m=>BB2Storage.boxEntry(m,by);
const name=m=>m.egg?t('egg'):BB2Storage.boxName(m,by)||t('unknown')+' #'+(m.id??m.key);
const chip=i=>{const n=el('span','type',D.types[i]);n.style.setProperty('--t',D.colours[i]);return n;};
function dialog(title,wide=false){const d=el('dialog','cp-dialog plus-dialog'+(wide?' plus-wide':''));d.setAttribute('aria-label',title);const h=el('div','cp-dialog-head'),close=btn('✕',()=>d.close());close.setAttribute('aria-label',t('close'));h.append(el('h2','',title),close);d.append(h);document.body.append(d);d.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();e.preventDefault();d.close();}});d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();return d;}
function download(blob,name){const url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
const boxStateKey='bb2-box-view-v1';let namesPromise;
function loadNames(){if(!namesPromise)namesPromise=BB2_DATA.entry(window.BB2_TEAM_NAMES).catch(()=>null);return namesPromise;}
function boxes(){const d=dialog(t('boxes'),true),bar=el('div','cp-controls plus-box-controls'),select=el('select','cp-input'),q=el('input','cp-input'),shiny=el('input'),label=el('label','plus-check'),info=el('p','cp-muted'),grid=el('div','plus-box-grid'),detail=el('section','plus-mon-detail'),sortNote=el('p','cp-muted');let sorted=false,selected=null,names=null;const saved=read(boxStateKey,{});select.setAttribute('aria-label',t('box'));select.append(new Option(t('all'),'all'),...Array.from({length:40},(_,i)=>new Option(t('box')+' '+(i+1),String(i))));select.value=[...select.options].some(o=>o.value===saved.box)?saved.box:'0';q.type='search';q.placeholder=t('search');q.setAttribute('aria-label',t('search'));q.value=typeof saved.q==='string'?saved.q.slice(0,200):'';shiny.type='checkbox';shiny.checked=saved.shiny===true;label.append(shiny,t('shiny'));const sort=btn(t('sort'),()=>{sorted=!sorted;selected=null;sort.textContent=t(sorted?'original':'sort');render();});sort.setAttribute('aria-pressed','false');bar.append(select,q,label,sort);d.append(bar,info,sortNote,grid,detail);
 function field(label,value){const p=el('div','plus-field');p.append(el('small','cp-muted',label),el('strong','',value??'—'));return p;}
 function renderDetail(m){detail.replaceChildren();detail.hidden=!m;if(!m)return;const title=el('div','plus-detail-title');if(!m.egg)title.append(sprite(m));title.append(el('h3','',name(m)+(m.shiny?' ★':'')));detail.append(title,el('p','cp-muted',t('box')+' '+(m.box+1)+' · '+(m.slot+1)));if(m.egg)return;const data=entry(m),rom=names?.[BB2_I18N.usesEnglishData?'en':'fr'],rawItem=rom?.items?.[m.heldItem],rawNature=rom?.natures?.[m.nature];const fields=el('div','plus-fields');fields.append(field(t('nature'),rawNature?(BB2_I18N.usesEnglishData?BB2_I18N.t('trainers.nat_'+rawNature.toLowerCase()):rawNature):'#'+m.nature),field(t('ability'),(D.abilities[m.ability]?.[0]||'#'+m.ability)+(m.hiddenAbility?' · '+BB2_T('Caché'):'')),field(t('item'),rawItem?BB2_I18N.domain('items',rawItem,rawItem):m.heldItem?'#'+m.heldItem:'—'),field(t('exp'),fmt(m.exp)));if(m.nickname)fields.append(field(name(m),m.nickname));detail.append(fields);const types=el('div','cp-pills');(data?.t||[]).forEach(i=>types.append(chip(i)));detail.append(types);const table=el('table','cp-table'),h=el('tr');for(const s of ['',[BB2_T('PV')],[BB2_T('Att.')],[BB2_T('Déf.')],[BB2_T('Att. Spé.')],[BB2_T('Déf. Spé.')],[BB2_T('Vit.')]].flat())h.append(el('th','',s));table.append(h);for(const [k,vals] of [['IV',m.ivs],['EV',m.evs]]){const r=el('tr');r.append(el('th','',k));(vals||[]).forEach(v=>r.append(el('td','',String(v))));table.append(r);}detail.append(table,el('h3','',t('moves')));const moves=el('div','cp-pills');for(const id of m.moves||[])moves.append(el('span','plus-move',D.moves[id]?.[0]||'#'+id));detail.append(moves);}
 function render(){const data=profile.getStorageView();grid.replaceChildren();sort.setAttribute('aria-pressed',String(sorted));sortNote.textContent=sorted?t('sortNote'):'';sortNote.hidden=!sorted;detail.hidden=true;if(!data){info.textContent=t('noSave');sort.disabled=true;return;}const eggs=data.boxEggs.map(m=>({...m,egg:true})),mons=data.boxMons,partial=data.boxesRead!==40||data.unrecognized>0;sort.disabled=partial;const all=sorted?BB2Storage.sortPreview(mons,eggs,by):[...mons,...eggs];const b=select.value==='all'?null:+select.value;const filtered=!!q.value.trim()||shiny.checked;const matches=m=>(!shiny.checked||m.shiny)&&Number.isFinite(BB2Search.score([name(m),m.nickname,entry(m)?.d,...BB2Search.aliases('pokemon',entry(m)?.k||m.key)].filter(Boolean).join(' '),q.value));const current=all.filter(m=>(b===null||m.box===b)&&matches(m));info.textContent=fmt(all.length)+' / 1 200 '+t('occupied')+(partial?' · '+t('partial'):'')+(!profile.getLatestSave()?' · '+t('fresh'):'');
  function card(m,slot){const c=el('button','plus-slot');c.type='button';if(!m){c.disabled=true;c.append(el('span','plus-slot-number',String(slot+1)),el('span','cp-muted',t('empty')));return c;}c.setAttribute('aria-label',name(m)+' · '+t('box')+' '+(m.box+1)+' · '+(m.slot+1));c.append(el('span','plus-slot-number',b===null?(m.box+1)+' / '+(m.slot+1):String(m.slot+1)));if(m.egg)c.append(el('span','plus-egg','◉'));else c.append(sprite(m));c.append(el('strong','',name(m)+(m.shiny?' ★':'')));if(!m.egg)c.append(el('small','cp-muted','#'+(entry(m)?.d??m.id)));c.addEventListener('click',()=>{selected=m;grid.querySelectorAll('[aria-pressed=true]').forEach(x=>x.setAttribute('aria-pressed','false'));c.setAttribute('aria-pressed','true');renderDetail(m);detail.scrollIntoView({block:'nearest'});});c.setAttribute('aria-pressed',String(selected?.box===m.box&&selected?.slot===m.slot));return c;}
  if(b!==null&&!filtered){const slots=new Map(current.map(m=>[m.slot,m]));for(let i=0;i<30;i++)grid.append(card(slots.get(i),i));}else for(const m of current)grid.append(card(m,m.slot));if(!current.length&&filtered)grid.append(el('p','cp-muted',t('none')));if(selected){selected=all.find(m=>m.box===selected.box&&m.slot===selected.slot)||null;renderDetail(selected);}}
 const change=()=>{write(boxStateKey,{box:select.value,q:q.value,shiny:shiny.checked});selected=null;render();};select.addEventListener('change',change);q.addEventListener('input',change);shiny.addEventListener('change',change);const update=()=>{if(d.open){selected=null;render();}};addEventListener('bb2-save-applied',update);addEventListener('bb2-save-cleared',update);d.addEventListener('close',()=>{removeEventListener('bb2-save-applied',update);removeEventListener('bb2-save-cleared',update);},{once:true});loadNames().then(n=>{names=n;if(d.open&&selected)renderDetail(selected);});render();}
// Backups are opt-in. All accepted snapshots are retained in memory only until another import.
const backupKey='bb2-backups-enabled-v1';let auto=read(backupKey,false)===true,backupStatus='',queue=Promise.resolve();
function backup(snapshot){const task=queue.then(()=>BB2Storage.add(snapshot));queue=task.catch(()=>{});return task;}
async function automatic(snapshot){if(!auto||!snapshot)return;try{const ok=await backup(snapshot);backupStatus=t(ok?'backupOk':'duplicate');}catch{backupStatus=t('backupError');}dispatchEvent(new Event('bb2-backups-updated'));}
addEventListener('bb2-save-applied',()=>automatic(profile.getLatestSave()));if(auto&&profile.getLatestSave())automatic(profile.getLatestSave());
function backups(){const d=dialog(t('backups')),label=el('label','plus-check'),toggle=el('input'),status=el('p','cp-muted'),list=el('div','plus-backup-list');toggle.type='checkbox';toggle.checked=auto;label.append(toggle,t('automatic'));const now=btn(t('backupNow'),async()=>{now.disabled=true;try{const ok=await backup(profile.getLatestSave());backupStatus=t(ok?'backupOk':'duplicate');}catch{backupStatus=t('backupError');}await render();});d.append(el('p','cp-muted',t('backupNote')),label,now,status,list,el('p','cp-muted',t('backupWarn')));
 toggle.addEventListener('change',()=>{auto=toggle.checked;if(!write(backupKey,auto)){auto=false;toggle.checked=false;backupStatus=t('backupError');}if(auto)automatic(profile.getLatestSave());render();});
 let token=0;async function render(){const seq=++token;now.disabled=!profile.getLatestSave();status.textContent=backupStatus||(!profile.getLatestSave()?t('fresh'):'');try{const records=await BB2Storage.list();if(!d.open||seq!==token)return;list.replaceChildren();if(!records.length)list.append(el('p','cp-muted',t('noBackup')));for(const r of records){const row=el('div','plus-backup-row'),text=el('div');text.append(el('strong','',r.trainer+' · '+r.name),el('small','cp-muted',new Date(r.created).toLocaleString(BB2_I18N.locale)+' · '+fmt(r.blob.size)+' B'));const dl=btn(t('download'),()=>download(r.blob,r.name.replace(/\.(sav|dsv)$/i,'')+'-backup-'+new Date(r.created).toISOString().replace(/[:.]/g,'-')+'.'+r.name.split('.').pop()));const del=btn(t('delete'),async()=>{if(!confirm(t('confirmDelete')))return;try{await BB2Storage.remove(r.id);await render();}catch{status.textContent=t('backupError');}});row.append(text,dl,del);list.append(row);}}catch{if(d.open&&seq===token)status.textContent=t('backupError');}}
 const update=()=>render();addEventListener('bb2-backups-updated',update);addEventListener('bb2-save-applied',update);d.addEventListener('close',()=>{removeEventListener('bb2-backups-updated',update);removeEventListener('bb2-save-applied',update);},{once:true});render();}
// Shareable PNG: drawn locally from a consistent profile snapshot, never trainer ID or save bytes.
function image(src){return new Promise(resolve=>{if(!src)return resolve(null);const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>resolve(null);i.src=src;});}
async function monImage(m){for(const src of BB2Storage.boxSpritePaths(m,normalSprite)){const result=await image(src);if(result)return result;}return null;}
function share(){const d=dialog(t('share'),true),data=profile.getStorageView();if(!data){d.append(el('p','cp-muted',t('noSave')));return;}const snap=profile.getCompanionSnapshot(),s=snap.summary,team=(profile.getTeam()||[]).slice(0,6),shiny=[...new Set(data.shinyForms)].map(key=>({key,shiny:true})).filter(m=>entry(m)).slice(0,12);const canvas=el('canvas','plus-share-canvas'),status=el('p','cp-muted',t('loading')),label=el('label','plus-check'),showName=el('input');showName.type='checkbox';showName.checked=true;label.append(showName,t('name'));const save=btn(t('png'),()=>canvas.toBlob(blob=>{if(blob)download(blob,'BB2-profile.png');else status.textContent=t('imageError');},'image/png'));save.disabled=true;d.append(el('p','cp-muted',t('shareNote')),label,status,canvas,save);
 const palette=getComputedStyle(document.documentElement),color=(k,f)=>palette.getPropertyValue(k).trim()||f;const bg=color('--bg','#15181d'),card=color('--card','#20242c'),ink=color('--ink','#edf2f8'),muted=color('--muted','#a7b3c3'),accent=color('--accent','#69aaff'),line=color('--line','#343b47');
 canvas.width=1200;canvas.height=1120;const c=canvas.getContext('2d');const box=(x,y,w,h,fill=card)=>{c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,14);c.fill();};const text=(v,x,y,size=24,col=ink,weight=600,max=1120)=>{c.font=weight+' '+size+'px system-ui, sans-serif';c.fillStyle=col;c.textBaseline='middle';let str=String(v??'—');while(c.measureText(str).width>max&&str.length>1)str=str.slice(0,-2)+'…';c.fillText(str,x,y);};const draw=(img,x,y,w,h)=>{if(!img)return;const scale=Math.min(w/img.width,h/img.height);c.imageSmoothingEnabled=false;c.drawImage(img,x+(w-img.width*scale)/2,y+(h-img.height*scale)/2,img.width*scale,img.height*scale);};let assets;
 function paint(){if(!assets)return;c.fillStyle=bg;c.fillRect(0,0,1200,1120);box(24,24,1152,140);text('BOUNDLESS BLACK 2',48,58,25,accent,800);text(showName.checked?data.trainer:t('share'),48,101,39,ink,800,740);text(t('progress'),850,57,20,muted);text(s.overallPercent.toLocaleString(BB2_I18N.locale,{maximumFractionDigits:2})+' %',850,101,38,accent,800,280);box(48,135,1104,10,line);box(48,135,1104*Math.max(0,Math.min(1,s.overallPercent/100)),10,accent);
  const time=s.playTime?`${s.playTime.hours}h ${String(s.playTime.minutes).padStart(2,'0')}m`:'—';const ratio=(a,b)=>fmt(a)+' / '+fmt(b);const stats=[[t('caught'),ratio(s.caught,s.caughtTotal)],[t('seen'),ratio(snap.seen.length,s.caughtTotal)],[t('shiny'),ratio(snap.confirmedShiny.length,s.caughtTotal)],[t('legend'),ratio(s.legendary,s.legendTotal)],[t('forms'),ratio(s.forms,s.formTotal)],[t('trainers'),ratio(s.trainers,s.trainerTotal)],[t('items'),ratio(s.items,s.itemTotal)],[t('zones'),ratio(s.zones,s.zoneTotal)],[t('badges'),ratio(s.badges,16)],[t('league'),ratio(Number(s.leagues.unova)+Number(s.leagues.johto),2)],[t('time'),time],[t('money'),s.money==null?'—':fmt(s.money)]];
  stats.forEach(([label,value],i)=>{const x=24+(i%4)*291,y=180+Math.floor(i/4)*96;box(x,y,279,84);text(label,x+14,y+23,18,muted,600,251);text(value,x+14,y+55,28,ink,750,251);});
  box(24,474,1152,110);text(t('badges'),44,495,20,muted);let j=0;for(const r of ['u','j'])for(let i=0;i<8;i++){const x=48+j++*70;c.globalAlpha=(snap.badgeMasks[r]&(1<<i))?1:.18;draw(assets.badges[r][i],x,510,54,60);c.globalAlpha=1;}
  box(24,598,1152,210);text(t('team'),44,622,22,accent,750);team.forEach((m,i)=>{const x=42+i*188;box(x,643,176,145,bg);draw(assets.team[i],x+36,649,104,96);text(name(m)+(m.shiny?' ★':''),x+8,756,17,ink,700,160);text(m.level?'Lv. '+m.level:'',x+8,777,15,muted);});
  box(24,822,1152,235);text(t('showcase')+' · '+fmt(snap.confirmedShiny.length),44,849,22,accent,750);shiny.forEach((m,i)=>{const x=42+(i%6)*188,y=870+Math.floor(i/6)*83;draw(assets.shiny[i],x,y,72,70);text(name(m),x+75,y+30,15,ink,600,102);});text('b4yaa.github.io/boundless-black-2',44,1090,19,muted,500);status.textContent='';save.disabled=false;}
 showName.addEventListener('change',paint);Promise.all([Promise.all(team.map(monImage)),Promise.all(shiny.map(monImage)),Promise.all(['u','j'].map(r=>Promise.all((window.BB2_BADGE_IMAGES?.[r]||[]).map(image))))]).then(([team,shiny,badges])=>{if(!d.open)return;assets={team,shiny,badges:{u:badges[0],j:badges[1]}};paint();}).catch(()=>status.textContent=t('imageError'));}
const tools=document.querySelector('.cp-profile-tools');tools.append(btn(t('boxes'),boxes),btn(t('backups'),backups),btn(t('share'),share));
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
