/* Web mobile presentation derived from the Android app; original game and sync handlers remain authoritative. */
(()=>{'use strict';
const siteRoot=new URL('../../',document.currentScript.src);
const mq=matchMedia('(max-width: 899px), (pointer:coarse) and (max-width:1100px)');
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const dict={
 fr:['Sauvages','Pokédex','Carte','Profil','Plus','Sections','Rechercher','Langue','Équipe','Calculateur','Crédits','Accueil','Fermer','Zoom avant','Zoom arrière','Recentrer','Pincez pour zoomer · Glissez pour déplacer','Rangement et outils','Documentation','Toutes les sections','Trier','Inverser le tri'],
 en:['Wild','Pokédex','Map','Profile','More','Sections','Search','Language','Team','Calculator','Credits','Home','Close','Zoom in','Zoom out','Reset view','Pinch to zoom · Drag to move','Storage and tools','Documentation','All sections','Sort','Reverse sort'],
 it:['Selvatici','Pokédex','Mappa','Profilo','Altro','Sezioni','Cerca','Lingua','Squadra','Calcolatore','Crediti','Home','Chiudi','Ingrandisci','Riduci','Centra','Pizzica per zoomare · Trascina per spostare','Box e strumenti','Documentazione','Tutte le sezioni','Ordina','Inverti ordine'],
 es:['Salvajes','Pokédex','Mapa','Perfil','Más','Secciones','Buscar','Idioma','Equipo','Calculadora','Créditos','Inicio','Cerrar','Acercar','Alejar','Centrar','Pellizca para ampliar · Arrastra para mover','Cajas y herramientas','Documentación','Todas las secciones','Ordenar','Invertir orden'],
 ja:['野生','図鑑','マップ','プロフィール','その他','セクション','検索','言語','手持ち','計算機','クレジット','ホーム','閉じる','拡大','縮小','全体表示','ピンチで拡大・ドラッグで移動','ボックスとツール','攻略情報','全セクション','並べ替え','逆順']};
const lang=()=>String(window.BB2_LANG||document.documentElement.lang||'en').slice(0,2), tr=i=>(dict[lang()]||dict.en)[i];
const paths={wild:'<path d="M4 20c1-8 7-14 16-16-2 9-8 15-16 16Z"/><path d="M4 20 14 10M8 16l-1-5M12 12l5 1"/>',dex:'<rect x="4" y="3" width="16" height="18" rx="3"/><circle cx="12" cy="10" r="3"/><path d="M8 16h8"/>',carte:'<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3Z M9 3v15m6-12v15"/>',profile:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',more:'<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>'};
const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[k]+'</svg>';
const el=(tag,cls,text)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(text!==undefined)a.textContent=text;return a;};
function button(cls,text,fn,svg){const b=el('button',cls);b.type='button';b.setAttribute('aria-label',text);if(svg)b.innerHTML=icon(svg);else b.textContent=text;b.addEventListener('click',fn);return b;}
let header,bar,menu,grid,actions,menuLang,langSelect,themeRow,searchBtn,navObserver,initialized=false,queued=false;
const extra={fr:['Apparence','Sombre','Clair','Choisir une option','Glissez sur les lieux pour les découvrir · Pincez pour zoomer','Glissez pour déplacer · Pincez pour zoomer'],en:['Appearance','Dark','Light','Choose an option','Slide across places to preview · Pinch to zoom','Drag to move · Pinch to zoom'],it:['Aspetto','Scuro','Chiaro','Scegli un’opzione','Scorri sui luoghi per l’anteprima · Pizzica per zoomare','Trascina per spostare · Pizzica per zoomare'],es:['Apariencia','Oscuro','Claro','Elige una opción','Desliza sobre los lugares para verlos · Pellizca para ampliar','Arrastra para mover · Pellizca para ampliar'],ja:['外観','ダーク','ライト','項目を選択','地点をなぞってプレビュー・ピンチで拡大','ドラッグで移動・ピンチで拡大']};
const tx=i=>(extra[lang()]||extra.en)[i];
let theme='dark';try{if(localStorage.getItem('bb2-web-mobile-theme')==='light')theme='light';}catch{}
function applyTheme(v){theme=v==='light'?'light':'dark';document.documentElement.dataset.mbTheme=theme;try{localStorage.setItem('bb2-web-mobile-theme',theme);}catch{}try{window.BB2Android?.setAppTheme(theme);}catch{}if(themeRow){themeRow.firstElementChild.textContent=tx(0);for(const b of themeRow.querySelectorAll('button')){b.textContent=tx(b.dataset.theme==='dark'?1:2);b.setAttribute('aria-pressed',String(b.dataset.theme===theme));}}}
// Pin the navigation to the *visible* WebView viewport, not a stale layout viewport.
let viewportFrame=0, lastViewportOffset=null,lastViewportHeight=null;
function positionViewport(){if(viewportFrame)return;viewportFrame=requestAnimationFrame(()=>{viewportFrame=0;const v=window.visualViewport;const bottom=v?v.offsetTop+v.height:innerHeight;const delta=Math.max(0,document.documentElement.clientHeight-bottom),height=v?.height||innerHeight;
 if(delta!==lastViewportOffset){lastViewportOffset=delta;document.documentElement.style.setProperty('--mb-vv-offset',delta+'px');}
 if(height!==lastViewportHeight){lastViewportHeight=height;document.documentElement.style.setProperty('--mb-vv-height',height+'px');}
 });}

const source=id=>$(`.tabs [data-tab="${id}"]`)||$(`.site-links [data-tab="${id}"]`)||(id==='team'?$('.bb2-mini-team'):null);
const active=()=>$$('main[id]:not([hidden])').find(x=>x.id!=='c-root')?.id||($('.c-top')?'calc':'home');
function docUrl(id){const q='?lang='+encodeURIComponent(lang());const path=id==='calc'?'docs/calc/'+q:id==='profile'?'docs/profile/'+q:id==='credits'?'credits/'+q:id==='home'?q:id==='install'?'android/'+q:'docs/'+q+'#'+id;const url=new URL(path,siteRoot);if(new URL(location.href).searchParams.get('pwa')==='1')url.searchParams.set('pwa','1');return url.href;}
// Heavy first visits mount the original catalogue synchronously. Paint a
// response to the tap before that work; keep the latest requested destination.
// aria-current remains the actual section until the original handler completes.
let navTicket=0;
const loadingLabels={fr:'Chargement…',en:'Loading…',it:'Caricamento…',es:'Cargando…',ja:'読み込み中…'};
function markNavigation(id){const key=['wild','dex','carte','profile'].includes(id)?id:'more';
 for(const b of bar.children){if(id&&b.dataset.mbTab===key)b.dataset.mbPending='true';else delete b.dataset.mbPending;}
 if(id){bar.dataset.mbLoading=loadingLabels[lang()]||loadingLabels.en;bar.setAttribute('aria-busy','true');}
 else{delete bar.dataset.mbLoading;bar.removeAttribute('aria-busy');}
}
function goto(id){const ticket=++navTicket;if(menu?.open)menu.close();closeSheet();
 if(id==='more'){markNavigation(null);openMenu();return;}
 // Do not re-mount or repaint an already visible section. An explore-zone
 // view is a different section, so its normal back/navigation still works.
 if(id===active()){markNavigation(null);return;}
 markNavigation(id);
 const run=()=>{if(ticket!==navTicket)return;
  try{const target=id==='install'?$('.bb2-android-release'):id==='calc'?$('.site-links a[href*="calc"]'):id==='credits'?$('.site-links a[href*="credits"]'):id==='home'?$('.topbar .hack'):source(id);
   if(target&&!(id==='team'&&target.hidden)){target.click();if(id==='dex'){const d=$('#dex .pf-dex-tools');if(d&&!d.hidden)drawerClose(d)?.click();}return;}
   location.href=docUrl(id);
  }finally{if(ticket===navTicket){markNavigation(null);refresh();}}
 };
 // A callback in the *first* animation frame runs before painting, so a
 // second frame is necessary to let the loading state reach the screen.
 // A timeout fallback also covers hidden or throttled WebViews.
 let started=false;const once=()=>{if(started)return;started=true;run();};
 requestAnimationFrame(()=>requestAnimationFrame(once));setTimeout(once,150);
}
function textOf(a){return [...a.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join('').trim()||a.textContent.trim();}
function refresh(){queued=false;if(!initialized)return;const id=active();for(const b of bar.children){const a=b.dataset.mbTab;const on=a===id||(a==='more'&&!['wild','dex','carte','profile'].includes(id));if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');const label=tr(['wild','dex','carte','profile','more'].indexOf(a));if(b.lastElementChild.textContent!==label)b.lastElementChild.textContent=label;b.setAttribute('aria-label',b.lastElementChild.textContent);}
 if(searchBtn){searchBtn.hidden=!$('.cp-search-trigger');searchBtn.setAttribute('aria-label',tr(6));}
 syncDrawers();attachDex();if(menu.open){for(const b of grid.children){if(b.dataset.mbTab===id)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');}}
}
function schedule(){if(!queued){queued=true;requestAnimationFrame(refresh);}}

// Mobile sheets keep the original controls in place: delegated handlers, selected filters and progress are untouched.
const drawerSelector='.pf-dex-tools,.wl-fdrawer,.wl-vdrawer,.tr-fdrawer,.tr-vdrawer,.vn-fdrawer,.vn-vdrawer';
const observedDrawers=new WeakSet();let sheet=null,scrim=null,returnFocus=null;
const drawerClose=d=>d?.querySelector('.dex-drawer-close,.wl-drawer-close,.tr-drawer-close,.vn-drawer-close');
function closeSheet(){if(sheet){const close=drawerClose(sheet);if(close)close.click();else clearSheet();}}
function clearSheet(){if(!sheet)return;sheet.classList.remove('mb-filter-sheet');sheet.removeAttribute('role');sheet.removeAttribute('aria-modal');sheet.removeAttribute('aria-label');sheet=null;if(scrim)scrim.hidden=true;document.documentElement.classList.remove('mb-sheet-open');if(returnFocus?.isConnected&&!returnFocus.closest('[hidden]'))returnFocus.focus({preventScroll:true});returnFocus=null;}
function syncDrawers(){if(!initialized||!mq.matches){clearSheet();return;}const ds=$$(drawerSelector);for(const d of ds)if(!observedDrawers.has(d)){observedDrawers.add(d);new MutationObserver(schedule).observe(d,{attributes:true,attributeFilter:['hidden']});}
 const next=ds.find(d=>!d.hidden&&!d.closest('main[hidden]')&&drawerClose(d));if(next===sheet)return;if(sheet)clearSheet();if(!next)return;
 if(!scrim){scrim=el('div','mb-sheet-scrim');scrim.hidden=true;scrim.addEventListener('click',closeSheet);document.body.append(scrim);}returnFocus=document.activeElement;sheet=next;scrim.hidden=false;sheet.classList.add('mb-filter-sheet');sheet.setAttribute('role','dialog');sheet.setAttribute('aria-modal','true');sheet.setAttribute('aria-label',sheet.firstElementChild?.firstElementChild?.textContent||tr(5));document.documentElement.classList.add('mb-sheet-open');const close=drawerClose(sheet);close.setAttribute('aria-label',tr(12));requestAnimationFrame(()=>{if(sheet===next)close.focus({preventScroll:true});});}
document.addEventListener('keydown',e=>{if(!sheet)return;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();closeSheet();}else if(e.key==='Tab'){const focusable=$$('button:not(:disabled),input:not(:disabled):not([type=hidden]),select:not(:disabled),a[href]',sheet).filter(n=>!n.closest('[hidden]'));if(!focusable.length)return;const first=focusable[0],last=focusable.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}},true);


const seenDexBars=new WeakSet();
function attachDex(){const bar=$('#dex .dexbar'),table=$('#dex .dextable'),count=$('#dex .pf-dex-count');if(!bar||!table||!count||seenDexBars.has(bar))return;seenDexBars.add(bar);
 const summary=el('div','mb-dex-summary'),countText=el('span','mb-dex-count'),meter=el('progress','pf-meter'),sort=el('select','mb-dex-sort');meter.max=1025;sort.setAttribute('aria-label',tr(20));const cols=$$('th[data-sort]',table);for(const h of cols)sort.append(new Option(h.textContent.trim(),h.dataset.sort));
 const reverse=button('mb-dex-reverse','↕',()=>cols.find(h=>h.dataset.sort===sort.value)?.click());reverse.setAttribute('aria-label',tr(21));const sortLabel=el('label','mb-dex-sort-label');sortLabel.append(el('span','',tr(20)),sort,reverse);summary.append(countText,meter,sortLabel);const toolbar=$('.dex-toolbar',bar);if(toolbar)toolbar.after(summary);else bar.append(summary);
 function update(){countText.textContent=count.textContent;const old=count.closest('.pf-dex-line')?.querySelector('progress')||$('#dex .pf-dex-tools progress');if(old){meter.max=old.max;meter.value=old.value;}else{meter.hidden=true;}const col=cols.find(h=>h.hasAttribute('aria-sort'));if(col){sort.value=col.dataset.sort;reverse.textContent=col.getAttribute('aria-sort')==='ascending'?'↑':'↓';}}
 sort.addEventListener('change',()=>cols.find(h=>h.dataset.sort===sort.value)?.click());const obs=new MutationObserver(update);obs.observe(count,{childList:true,subtree:true,characterData:true});for(const h of cols)obs.observe(h,{attributes:true,attributeFilter:['aria-sort']});const old=count.closest('.pf-dex-line')?.querySelector('progress')||$('#dex .pf-dex-tools progress');if(old)obs.observe(old,{attributes:true,attributeFilter:['value','max']});update();}

function openMenu(){if(!menu)return;grid.replaceChildren();const ids=new Set();const add=(id,label)=>{if(ids.has(id))return;ids.add(id);const b=button('',label,()=>goto(id));b.dataset.mbTab=id;if(id===active())b.setAttribute('aria-current','page');grid.append(b);};
 for(const a of $$('.tabs [data-tab]'))add(a.dataset.tab,textOf(a));
 // In the calculator, no wiki tabs exist. Provide navigation to all primary routes.
 for(const [id,i] of [['wild',0],['dex',1],['carte',2],['profile',3],['team',8],['calc',9],['credits',10],['home',11]])add(id,tr(i));
 const install=$('.bb2-android-release');if(install)add('install',install.querySelector('span')?.textContent?.trim()||install.textContent.trim());
 const native=$('#bb2-language')||$('#c-lang');langSelect.replaceChildren();for(const [v,label] of [['fr','Français'],['en','English'],['it','Italiano'],['es','Español'],['ja','日本語']])langSelect.append(new Option(label,v));langSelect.value=native?.value||lang();
 applyTheme(theme);menuLang.firstElementChild.textContent=tr(7);menu.querySelector('h2').textContent=tr(19);menu.querySelector('.mb-menu-head button').setAttribute('aria-label',tr(12));menu.showModal();}
function init(){if(initialized||!mq.matches)return;header=$('.topbar')||$('.c-top');if(!header)return;
 // Wait until the original navigation listeners have been registered. The data loader hides its status element once ready.
 const loading=$('#bb2-data-status');if(loading&&loading.isConnected&&getComputedStyle(loading).display!=='none'&&!loading.hidden)return;
 initialized=true;document.documentElement.classList.add('bb2-mobile');
 actions=el('div','mb-header-actions');searchBtn=button('mb-iconbtn',tr(6),()=>$('.cp-search-trigger')?.click(),'search');searchBtn.hidden=!$('.cp-search-trigger');actions.append(searchBtn);header.append(actions);
 bar=el('nav','mb-bottom');bar.setAttribute('aria-label',tr(17));for(const [id,i] of [['wild',0],['dex',1],['carte',2],['profile',3],['more',4]]){const b=button('',tr(i),()=>goto(id),id);b.dataset.mbTab=id;b.append(el('span','',tr(i)));bar.append(b);}document.body.append(bar);
 menu=el('dialog','mb-menu');menu.setAttribute('aria-labelledby','mb-menu-title');const mh=el('div','mb-menu-head'),mt=el('h2','',tr(19));mt.id='mb-menu-title';mh.append(mt,button('mb-iconbtn',tr(12),()=>menu.close(),'close'));grid=el('div','mb-menu-grid');menuLang=el('label','mb-menu-lang');langSelect=el('select');langSelect.setAttribute('aria-label',tr(7));menuLang.append(el('span','',tr(7)),langSelect);langSelect.addEventListener('change',()=>{const v=langSelect.value,native=$('#bb2-language')||$('#c-lang');menu.close();if(native&&[...native.options].some(o=>o.value===v)){native.value=v;native.dispatchEvent(new Event('change',{bubbles:true}));}else {const u=new URL('docs/?lang='+encodeURIComponent(v),siteRoot);if(new URL(location.href).searchParams.get('pwa')==='1')u.searchParams.set('pwa','1');location.href=u.href;}});themeRow=el('div','mb-theme-row');themeRow.append(el('span','',tx(0)));for(const v of ['dark','light']){const b=button('',tx(v==='dark'?1:2),()=>applyTheme(v));b.dataset.theme=v;themeRow.append(b);}menu.append(mh,grid,menuLang,themeRow);document.body.append(menu);applyTheme(theme);positionViewport();
 // Observe only small navigation surfaces; never the thousands of Pokémon rows.
 navObserver=new MutationObserver(schedule);for(const n of $$('main[id]'))navObserver.observe(n,{attributes:true,attributeFilter:['hidden']});const nav=$('.tabs');if(nav)navObserver.observe(nav,{subtree:true,attributes:true,attributeFilter:['aria-selected']});
 navObserver.observe(header,{childList:true});refresh();attachMap();
}
function setMode(){if(!mq.matches){closeSheet();clearSheet();document.documentElement.classList.remove('bb2-mobile');delete document.documentElement.dataset.mbTheme;if(optionDialog?.open)optionDialog.close();if(menu?.open)menu.close();if(bar)bar.hidden=true;if(actions)actions.hidden=true;return;}if(initialized){document.documentElement.classList.add('bb2-mobile');applyTheme(theme);bar.hidden=false;actions.hidden=false;schedule();attachMap();}else init();}
// Zoom is confined to the map viewport, with no change to document width. The same transform moves the image and SVG hotspots.
const mapSeen=new WeakSet();
function attachMap(){if(!mq.matches)return;const box=$('.cx-scroll'),map=$('.cx-map');if(!box||!map||mapSeen.has(box))return;mapSeen.add(box);let s=1,x=0,y=0,gesture=null,suppress=0;const points=new Map();
 const tools=el('div','mb-map-tools'),scale=el('span','mb-map-scale','100%');const minus=button('', '−',()=>zoom(s/1.35)),reset=button('', '⛶',()=>{s=1;x=y=0;render();}),plus=button('', '+',()=>zoom(s*1.35));
 minus.setAttribute('aria-label',tr(14));reset.setAttribute('aria-label',tr(15));plus.setAttribute('aria-label',tr(13));tools.append(minus,reset,plus,scale);box.after(tools);const hint=el('p','mb-map-hint',tx(4));tools.after(hint);
 const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
 function render(){if(!mq.matches){map.style.transform='';return;}if(!box.clientWidth||!box.clientHeight)return;const w=box.clientWidth,h=box.clientHeight;x=clamp(x,w*(1-s),0);y=clamp(y,h*(1-s),0);map.style.transform=`translate(${x}px,${y}px) scale(${s})`;box.classList.toggle('mb-zoomed',s>1.001);hint.textContent=tx(s>1.001?5:4);scale.textContent=Math.round(s*100)+'%';minus.disabled=s<=1;plus.disabled=s>=5;}
 function zoom(z,cx=box.clientWidth/2,cy=box.clientHeight/2){z=clamp(z,1,5);const ratio=z/s;x=cx-(cx-x)*ratio;y=cy-(cy-y)*ratio;s=z;render();}
 function point(e){const r=box.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};}
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
 let scrubMarker=null,hadPinch=false;
 document.addEventListener('pointerdown',()=>{suppress=0;},true);
 document.addEventListener('click',e=>{if(mq.matches&&Date.now()<suppress){e.preventDefault();e.stopImmediatePropagation();}},true);
 function markerAt(e){const els=document.elementsFromPoint(e.clientX,e.clientY);for(const node of els){const marker=node.closest?.('.cx-spot');if(marker&&map.contains(marker))return marker;}return null;}
 function mapEvent(marker,type){marker?.dispatchEvent(new CustomEvent(type,{bubbles:true}));}
 function preview(e){const marker=markerAt(e);if(marker&&marker!==scrubMarker){scrubMarker=marker;mapEvent(marker,'bb2:touch-preview');}}
 function baseline(){const ps=[...points.values()];gesture=ps.length>=2?{mode:'pinch',s,x,y,mid:mid(ps[0],ps[1]),d:Math.max(1,dist(ps[0],ps[1])),moved:true}:ps.length?{mode:'pan',s,x,y,p:ps[0],moved:false}:null;}
 box.addEventListener('pointerdown',e=>{if(!mq.matches||e.button!==0||e.pointerType==='mouse')return;e.preventDefault();if(!points.size){suppress=0;hadPinch=false;scrubMarker=null;}points.set(e.pointerId,point(e));try{box.setPointerCapture(e.pointerId);}catch{}baseline();if(points.size>=2){hadPinch=true;suppress=Date.now()+500;document.documentElement.classList.remove('mb-map-scrubbing');}},{passive:false});
 box.addEventListener('pointermove',e=>{if(!mq.matches||!points.has(e.pointerId)||!gesture)return;e.preventDefault();points.set(e.pointerId,point(e));const ps=[...points.values()];if(ps.length>=2&&gesture.mode==='pinch'){const m=mid(ps[0],ps[1]);const z=clamp(gesture.s*dist(ps[0],ps[1])/gesture.d,1,5);const ratio=z/gesture.s;s=z;x=m.x-(gesture.mid.x-gesture.x)*ratio;y=m.y-(gesture.mid.y-gesture.y)*ratio;gesture.moved=true;suppress=Date.now()+500;render();}else if(gesture.mode==='pan'){const p=ps[0],dx=p.x-gesture.p.x,dy=p.y-gesture.p.y;if(gesture.moved||Math.hypot(dx,dy)>3){gesture.moved=true;suppress=Date.now()+500;if(s>1.001){x=gesture.x+dx;y=gesture.y+dy;render();}else if(!hadPinch){document.documentElement.classList.add('mb-map-scrubbing');preview(e);}}}},{passive:false});
 function end(e){if(!points.has(e.pointerId))return;const tap=e.type==='pointerup'&&points.size===1&&!gesture?.moved&&!hadPinch;const marker=tap?markerAt(e):null;if(e.type==='pointerup')suppress=Date.now()+400;points.delete(e.pointerId);if(box.hasPointerCapture(e.pointerId))try{box.releasePointerCapture(e.pointerId);}catch{}if(!points.size){document.documentElement.classList.remove('mb-map-scrubbing');scrubMarker=null;}baseline();if(tap&&marker)mapEvent(marker,'bb2:touch-tap');else if(tap)map.dispatchEvent(new CustomEvent('bb2:touch-empty',{bubbles:true}));}
 box.addEventListener('pointerup',end);box.addEventListener('pointercancel',end);box.addEventListener('lostpointercapture',e=>{if(e.target===box&&!box.hasPointerCapture(e.pointerId))end(e);});
 box.addEventListener('click',e=>{if(mq.matches&&Date.now()<suppress){e.preventDefault();e.stopImmediatePropagation();}},true);
 box.addEventListener('dblclick',e=>{if(!mq.matches)return;e.preventDefault();const p=point(e);zoom(s===1?2:1,p.x,p.y);});
 const tip=$('.cx-tip');if(tip){const tipClose=()=>{const h=$('.cx-head',tip);if(h&&!$('.mb-tip-close',h)){h.append(button('mb-tip-close','×',()=>document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))));$('.mb-tip-close',h).setAttribute('aria-label',tr(12));}};new MutationObserver(tipClose).observe(tip,{childList:true,subtree:true});tipClose();}
 $('.cx-region')?.addEventListener('change',()=>{s=1;x=y=0;render();});new ResizeObserver(render).observe(box);mq.addEventListener('change',render);render();
}
// Native WebView select popups can ignore CSS color-scheme. Keep the original
// selects and their event handlers, but present a themed, accessible option sheet.
let optionDialog=null,optionSource=null,selectPress=null,lastSelect=0;
function eligibleSelect(t){return t?.closest?.('select:not([multiple]):not([disabled])');}
function showOptions(select){if(!select||select.size>1||!mq.matches)return;lastSelect=Date.now();if(!optionDialog){optionDialog=el('dialog','mb-option-dialog');optionDialog.addEventListener('close',()=>{const src=optionSource;optionSource=null;src?.focus({preventScroll:true});});optionDialog.addEventListener('click',e=>{if(e.target===optionDialog){const r=optionDialog.getBoundingClientRect();if(e.clientY<r.top||e.clientY>r.bottom||e.clientX<r.left||e.clientX>r.right)optionDialog.close();}});document.body.append(optionDialog);}if(optionDialog.open)return;
 optionSource=select;optionDialog.replaceChildren();const head=el('div','mb-menu-head');const title=el('h2','',select.getAttribute('aria-label')||select.labels?.[0]?.textContent?.trim()||tx(3));head.append(title,button('mb-iconbtn',tr(12),()=>optionDialog.close(),'close'));optionDialog.setAttribute('aria-label',title.textContent);optionDialog.append(head);const list=el('div','mb-option-list');const entries=[];
 for(const opt of select.options){if(opt.hidden||opt.parentElement.hidden)continue;const b=button('mb-option',opt.textContent,()=>{if(!select.isConnected)return optionDialog.close();const prev=select.selectedIndex;select.selectedIndex=opt.index;optionDialog.close();if(prev!==select.selectedIndex){select.dispatchEvent(new Event('input',{bubbles:true}));select.dispatchEvent(new Event('change',{bubbles:true}));}});b.disabled=opt.disabled||opt.parentElement.disabled===true;b.setAttribute('aria-pressed',String(opt.selected));list.append(b);entries.push(b);}
 if(entries.length>18){const q=el('input','mb-option-search');q.type='search';q.placeholder=tr(6);q.setAttribute('aria-label',tr(6));q.addEventListener('input',()=>{const f=q.value.toLocaleLowerCase();for(const b of entries)b.hidden=!b.textContent.toLocaleLowerCase().includes(f);});optionDialog.append(q);}optionDialog.append(list);optionDialog.showModal();requestAnimationFrame(()=>list.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'}));}
 document.addEventListener('pointerdown',e=>{const sel=eligibleSelect(e.target);if(!mq.matches||!sel||sel.size>1||e.button!==0)return;e.preventDefault();selectPress={sel,id:e.pointerId,x:e.clientX,y:e.clientY};},true);
 document.addEventListener('pointerup',e=>{const p=selectPress;if(!p||p.id!==e.pointerId)return;selectPress=null;if(Math.hypot(e.clientX-p.x,e.clientY-p.y)<12&&eligibleSelect(e.target)===p.sel){e.preventDefault();/* wait for the click to avoid retargeting it to the new sheet */}},true);
 document.addEventListener('pointercancel',()=>selectPress=null,true);
 document.addEventListener('click',e=>{const sel=eligibleSelect(e.target);if(!mq.matches||!sel||sel.size>1)return;e.preventDefault();e.stopImmediatePropagation();showOptions(sel);},true);
 document.addEventListener('keydown',e=>{const sel=eligibleSelect(e.target);if(mq.matches&&sel&&sel.size<=1&&['Enter',' ','ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();showOptions(sel);}},true);
function start(){setMode();const status=$('#bb2-data-status');if(status&&!initialized){const mo=new MutationObserver(()=>{setMode();if(initialized)mo.disconnect()});mo.observe(status,{attributes:true});mo.observe(status.parentElement,{childList:true});}
 const map=$('#carte');if(map){new MutationObserver(attachMap).observe(map,{childList:true,subtree:true});attachMap();}
 // Keyboard layout: do not cover focused inputs with the bottom bar.
 let maxH=window.visualViewport?.height||innerHeight;window.visualViewport?.addEventListener('resize',()=>{const h=visualViewport.height;maxH=Math.max(maxH,h);const field=document.activeElement?.matches('input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=button]),textarea');document.body.classList.toggle('mb-keyboard',!!field&&maxH-h>150);positionViewport();});window.visualViewport?.addEventListener('scroll',positionViewport,{passive:true});window.addEventListener('scroll',positionViewport,{passive:true});window.addEventListener('resize',positionViewport,{passive:true});positionViewport();
 window.addEventListener('orientationchange',()=>{maxH=window.visualViewport?.height||innerHeight;document.body.classList.remove('mb-keyboard');});mq.addEventListener('change',setMode);window.addEventListener('bb2:section-ready',()=>{setMode();schedule();attachMap();});window.addEventListener('bb2:ready',()=>requestAnimationFrame(setMode));window.addEventListener('bb2:tab-active',schedule);}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
