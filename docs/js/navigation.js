
const tabs=[...document.querySelectorAll('[data-tab]')];
// The dedicated Profile entry shares the wiki's runtime and storage. Keep its
// asset base in /docs/ while the address bar uses the real /docs/profile/ URL.
const bb2GuideURL=new URL('../',document.currentScript.src);
const bb2ProfileURL=new URL('profile/',bb2GuideURL);
const bb2IsProfileRoute=()=>location.pathname.replace(/index\.html$/,'')===bb2ProfileURL.pathname;
let bb2ProfileBase=document.querySelector('base[data-bb2-profile-base]');
const bb2Canonical=document.querySelector('link[rel="canonical"]');
const bb2ProfilePanel=document.getElementById('profile');
const bb2InitialProfile=bb2IsProfileRoute();
const bb2GuideMeta={
 title:document.documentElement.dataset.bb2GuideTitle||document.title,
 description:document.documentElement.dataset.bb2GuideDescription||document.querySelector('meta[name="description"]')?.content||'',
 url:bb2InitialProfile?new URL('../',bb2Canonical.href).href:bb2Canonical.href
};
if(window.BB2_LANG==='ja'){bb2GuideMeta.title='Pokémon Boundless Black 2 — 攻略情報・ポケモン図鑑';bb2GuideMeta.description='ポケモン図鑑、出現場所、トレーナー、道具、攻略ガイド、進捗管理をまとめた非公式攻略情報。';}
const bb2ProfileCopy={
 fr:{title:bb2ProfilePanel.dataset.bb2ProfileTitle,description:bb2ProfilePanel.dataset.bb2ProfileDescription},
 en:{title:'Boundless Black 2 — Trainer Profile & Progress Tracker',description:'Import your Pokémon Boundless Black 2 save (.sav, .dsv or .srm) to track your Pokédex, defeated trainers, collected items, shiny Pokémon, badges and overall progress.',heading:'Boundless Black 2 progress tracker',body:'Import a .sav, .dsv or .srm save to sync your Pokédex, shiny Pokémon, defeated trainers, collected items, badges and overall completion. You can also view your team and use the shiny hunt counter.',privacy:'Your save is read locally, in read-only mode. Progress stays in your browser. Auto-sync is available in compatible browsers.'},
 es:{title:'Pokémon Boundless Black 2 — Perfil y progreso',description:'Importa tu partida de Pokémon Boundless Black 2 (.sav, .dsv o .srm) para seguir tu Pokédex, entrenadores derrotados, objetos recogidos, Pokémon variocolor, medallas y progreso.',heading:'Progreso en Boundless Black 2',body:'Importa una partida .sav, .dsv o .srm para sincronizar la Pokédex, los Pokémon variocolor, los entrenadores derrotados, los objetos recogidos, las medallas y el progreso total. También puedes consultar tu equipo y usar el contador de búsqueda de Pokémon variocolor.',privacy:'La partida se lee localmente, en modo de solo lectura. El progreso se guarda en tu navegador. La sincronización automática está disponible en navegadores compatibles.'},
 it:{title:'Pokémon Boundless Black 2 — Profilo e progressi',description:'Importa il salvataggio di Pokémon Boundless Black 2 (.sav, .dsv o .srm) per tenere traccia del Pokédex, degli allenatori sconfitti, degli strumenti, dei Pokémon cromatici, delle medaglie e dei progressi.',heading:'Progressi in Boundless Black 2',body:'Importa un salvataggio .sav, .dsv o .srm per sincronizzare il Pokédex, i Pokémon cromatici, gli allenatori sconfitti, gli strumenti raccolti, le medaglie e i progressi complessivi. Puoi anche consultare la squadra e usare il contatore per la caccia ai Pokémon cromatici.',privacy:'Il salvataggio viene letto localmente, in sola lettura. I progressi rimangono nel browser. La sincronizzazione automatica è disponibile nei browser compatibili.'}
};
bb2ProfileCopy.ja={title:'Boundless Black 2 — トレーナープロフィールと進捗',description:'セーブデータを読み込んで、ポケモン図鑑、倒したトレーナー、入手した道具、色違い、バッジ、全体の進捗を確認できます。',heading:'Boundless Black 2 の進捗',body:'.sav、.dsv、.srm のセーブデータを読み込んで、図鑑・色違い・トレーナー・道具・バッジの進捗を同期できます。手持ちの確認や色違い厳選カウンターも利用できます。',privacy:'セーブデータは端末内で読み取り専用として処理され、進捗はブラウザーに保存されます。対応ブラウザーでは自動同期も利用できます。'};
const bb2ProfileText=bb2ProfileCopy[window.BB2_LANG]||bb2ProfileCopy.en;
if(bb2ProfileText.heading){
 const about=document.getElementById('bb2-profile-about');
 about.querySelector('h2').textContent=bb2ProfileText.heading;
 const paragraphs=about.querySelectorAll('p');paragraphs[0].textContent=bb2ProfileText.body;paragraphs[1].textContent=bb2ProfileText.privacy;
}
function bb2RouteMetadata(profile){
 const meta=profile?{...bb2ProfileText,url:new URL('profile/',bb2GuideMeta.url).href}:bb2GuideMeta;
 document.title=meta.title;bb2Canonical.href=meta.url;
 for(const [selector,value] of [['meta[name="description"]',meta.description],['meta[property="og:title"]',meta.title],['meta[property="og:description"]',meta.description],['meta[property="og:url"]',meta.url]]){
  const node=document.querySelector(selector);if(node)node.content=value;
 }
 const node=document.querySelector('script[type="application/ld+json"]');
 if(node){const data=JSON.parse(node.textContent);Object.assign(data,{name:meta.title,description:meta.description,url:meta.url});node.textContent=JSON.stringify(data);}
}
if(window.BB2_LANG==='ja')bb2RouteMetadata(bb2InitialProfile);
function bb2ProfileRoute(id,quiet){
 const guide=new URL(bb2GuideURL.href);guide.search=location.search;
 if(id==='profile'){
  if(!bb2ProfileBase){bb2ProfileBase=document.createElement('base');bb2ProfileBase.setAttribute('data-bb2-profile-base','');}
  bb2ProfileBase.href=guide.href;
  if(!bb2ProfileBase.isConnected)document.head.prepend(bb2ProfileBase);
  const next=new URL(bb2ProfileURL.href);next.search=location.search;
  if(location.href!==next.href)history.replaceState(null,'',next.href);
  bb2RouteMetadata(true);
 }else if(bb2IsProfileRoute()||bb2ProfileBase){
  const hash=location.hash;guide.hash=quiet&&hash.slice(1).split('/')[0]===id?hash:'#'+id;
  history.replaceState(null,'',guide.href);
  bb2ProfileBase?.remove();bb2ProfileBase=null;bb2RouteMetadata(false);
 }else if(!quiet)history.replaceState(null,'','#'+id);
}

const bb2TabPositions=new Map();
let bb2ActiveTab=null,bb2ScrollToken=0;
try{for(const [k,v] of Object.entries(JSON.parse(sessionStorage.getItem('bb2-tab-scroll-v1')||'{}')))if(Number.isFinite(v)&&v>=0)bb2TabPositions.set(k,v);}catch{}
function bb2RememberTab(){if(bb2ActiveTab&&!document.getElementById('explore-zone')?.matches(':not([hidden])')){
 bb2TabPositions.set(bb2ActiveTab,window.scrollY);try{sessionStorage.setItem('bb2-tab-scroll-v1',JSON.stringify(Object.fromEntries(bb2TabPositions)));}catch{}
}}
addEventListener('pagehide',bb2RememberTab);
function show(id,quiet){
 if(id==='dex')window.BB2_prepareDexRows?.();
 const changed=bb2ActiveTab!==id;if(changed)bb2RememberTab();bb2ActiveTab=id;
 const token=++bb2ScrollToken;
 tabs.forEach(b=>{const on=b.dataset.tab===id;b.setAttribute('aria-selected',on);
 document.getElementById(b.dataset.tab).hidden=!on});
 document.querySelectorAll('[data-for]').forEach(x=>x.hidden=!x.dataset.for.split(' ').includes(id));bb2ProfileRoute(id,quiet);const ready=window.BB2Lazy.ensure(id);
 if(document.documentElement.dataset.bb2Ready==='true')window.dispatchEvent(new CustomEvent('bb2:tab-active',{detail:{id}}));
 if(changed&&!quiet){const y=bb2TabPositions.get(id)||0;
  if(window.BB2Lazy.isLoaded(id))window.scrollTo(0,y);
  else ready.then(()=>{if(token===bb2ScrollToken&&bb2ActiveTab===id)window.scrollTo(0,y);}).catch(()=>{});
 }
 ready.catch(()=>{});}
tabs.forEach(b=>b.addEventListener('click',e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;e.preventDefault();show(b.dataset.tab);const m=document.getElementById(b.dataset.tab);
 try{const x=+localStorage.getItem('scroll:'+m.id);if(x)m.scrollLeft=x}catch(e){}}));
const wanted=location.hash.slice(1).split('/')[0]||(bb2InitialProfile?'profile':'');if(tabs.some(b=>b.dataset.tab===wanted))show(wanted,true);
else if(tabs.length)show(document.querySelector('.tabs [data-tab]').dataset.tab,true);   /* the first tab's bars (the Story switch) without a #tab link */
function starter(k){document.querySelectorAll('[data-starter-pick]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.starterPick===k));
 document.querySelectorAll('.trainer[data-by-starter] [data-v]').forEach(x=>x.hidden=x.dataset.v!==k);
 try{localStorage.setItem('starter',k)}catch(e){}}
document.addEventListener('click',e=>{const s=e.target.closest('[data-starter-pick]');if(s)return starter(s.dataset.starterPick);
 const c=e.target.closest('[data-pick]');if(!c)return;const a=c.closest('.trainer');
 a.querySelectorAll('[data-pick]').forEach(x=>x.setAttribute('aria-pressed',x===c));
 a.querySelectorAll('[data-v]').forEach(x=>x.hidden=x.dataset.v!==c.dataset.pick)});
try{const k=localStorage.getItem('starter');if(k&&document.querySelector(`[data-starter-pick="${k}"]`))starter(k)}catch(e){}
function phase(k){document.querySelectorAll('[data-phase-pick]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.phasePick===k));
 document.querySelectorAll('[data-phase]').forEach(x=>x.hidden=k!=='all'&&!x.dataset.phase.split(' ').includes(k));
 if(k!=='all')document.querySelectorAll('.trainer[data-phase="pre post"]').forEach(a=>{   /* a rematch card: that half's team */
  const b=a.querySelector(k==='post'?'[data-pick][data-late]':'[data-pick]:not([data-late])');if(b)b.click()});
 try{localStorage.setItem('phase',k)}catch(e){}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-phase-pick]');if(!b)return;phase(b.dataset.phasePick);
 scrollTo(0,0);['wild','trainers'].forEach(id=>{const m=document.getElementById(id);if(m)m.scrollLeft=0})});   /* a new list: from its start */
{let k='pre';try{k=localStorage.getItem('phase')||k}catch(e){}if(document.querySelector(`[data-phase-pick="${k}"]`))phase(k)}
function mode(k){document.querySelectorAll('[data-mode-pick]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.modePick===k));
 document.querySelectorAll('.plv[data-dl]').forEach(x=>{const lv=+x.dataset.lv,d=+x.dataset.dl;   /* the zone's levels off or on */
  x.textContent=BB2_T('Niv. ')+(k==='easy'?Math.max(1,lv-d):k==='challenge'?lv+d:lv)});
 const want=k==='challenge'?'challenge':'normal';   /* Easy fights the usual trainer, as Normal */
 document.querySelectorAll(`.vchip[data-mode="${want}"]`).forEach(b=>{if(b.getAttribute('aria-pressed')!=='true')b.click()});
 try{localStorage.setItem('mode',k)}catch(e){}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-mode-pick]');if(b)mode(b.dataset.modePick)});
try{const k=localStorage.getItem('mode');if(k&&document.querySelector(`[data-mode-pick="${k}"]`))mode(k)}catch(e){}
function season(k){document.querySelectorAll('[data-season-pick]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.seasonPick===k));
 document.querySelectorAll('[data-seasons]').forEach(x=>x.hidden=!x.dataset.seasons.split(' ').includes(k));
 try{localStorage.setItem('season',k)}catch(e){}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-season-pick]');if(b)season(b.dataset.seasonPick)});
try{const k=localStorage.getItem('season');if(k&&document.querySelector(`[data-season-pick="${k}"]`))season(k)}catch(e){}
document.querySelectorAll('main').forEach(m=>{const key='scroll:'+m.id;    /* each tab keeps its sideways scroll over reloads */
 try{const x=+localStorage.getItem(key);if(x)requestAnimationFrame(()=>{m.scrollLeft=x})}catch(e){}
 let t;m.addEventListener('scroll',()=>{clearTimeout(t);t=setTimeout(()=>{try{localStorage.setItem(key,m.scrollLeft)}catch(e){}},150)})});
document.addEventListener('click',e=>{const b=e.target.closest('[data-tier-pick]');if(!b)return;const k=b.dataset.tierPick,v=b.closest('.venue');
 v.querySelectorAll('[data-tier-pick]').forEach(x=>x.setAttribute('aria-pressed',x===b));
 v.querySelectorAll('.trainer[data-tiers]').forEach(a=>{a.querySelectorAll('[data-pick]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.pick===k));
  a.querySelectorAll('[data-v]').forEach(x=>x.hidden=x.dataset.v!==k)});
 v.querySelectorAll('[data-tier-only]').forEach(a=>a.hidden=a.dataset.tierOnly!==k)});
{const bar=document.querySelector('.hscroll'),inner=bar.firstElementChild,fine=matchMedia('(pointer:fine)');
 let main=null,idle;
 const near=(a,b)=>Math.abs(a-b)<1;   /* each side follows the other unless they already agree */
 function fit(){   /* the bar over the open tab: as wide as it, scrolling as far */
  main=[...document.querySelectorAll('main')].find(m=>!m.hidden)||null;
  const on=!!main&&fine.matches&&main.scrollWidth>main.clientWidth+1;
  bar.hidden=!on;document.body.classList.toggle('has-hscroll',on);if(!on)return;
  const r=main.getBoundingClientRect();bar.style.left=r.left+'px';bar.style.width=main.clientWidth+'px';
  inner.style.width=main.scrollWidth+'px';if(!near(bar.scrollLeft,main.scrollLeft))bar.scrollLeft=main.scrollLeft}
 bar.addEventListener('scroll',()=>{if(!main||near(bar.scrollLeft,main.scrollLeft))return;
  main.style.scrollSnapType='none';main.scrollLeft=bar.scrollLeft;   /* no snapping while the bar is dragged */
  clearTimeout(idle);idle=setTimeout(()=>{main.style.scrollSnapType=''},200)});
 document.querySelectorAll('main').forEach(m=>{m.addEventListener('scroll',()=>{if(m===main&&!near(bar.scrollLeft,m.scrollLeft))bar.scrollLeft=m.scrollLeft});
  const ro=new ResizeObserver(()=>requestAnimationFrame(fit));[...m.children].forEach(c=>ro.observe(c))});
 addEventListener('resize',fit);fine.addEventListener('change',fit);
 document.addEventListener('click',()=>requestAnimationFrame(fit));   /* a tab, story, season or starter pick */
 requestAnimationFrame(fit)}

/* Apply current story, starter, mode and season settings to newly mounted content. */
for(const id of ['trainers','venues','key-items','level-caps','natures']){
 window.BB2Lazy.onMount(id,root=>{
  const selected=(type,fallback)=>document.querySelector('[data-'+type+'-pick][aria-pressed="true"]')?.dataset[type+'Pick']||fallback;
  const st=selected('starter','0'), ph=selected('phase','pre'), mo=selected('mode','normal'), se=selected('season','0');
  root.querySelectorAll('.trainer[data-by-starter] [data-v]').forEach(x=>x.hidden=x.dataset.v!==st);
  root.querySelectorAll('[data-phase]').forEach(x=>x.hidden=ph!=='all'&&!x.dataset.phase.split(' ').includes(ph));
  if(ph!=='all')root.querySelectorAll('.trainer[data-phase="pre post"]').forEach(a=>{
   const b=a.querySelector(ph==='post'?'[data-pick][data-late]':'[data-pick]:not([data-late])');if(b)b.click();
  });
  root.querySelectorAll('.plv[data-dl]').forEach(x=>{const lv=+x.dataset.lv,dl=+x.dataset.dl;
   x.textContent=BB2_T('Niv. ')+(mo==='easy'?Math.max(1,lv-dl):mo==='challenge'?lv+dl:lv);
  });
  root.querySelectorAll('.vchip[data-mode="'+(mo==='challenge'?'challenge':'normal')+'"]').forEach(b=>{if(b.getAttribute('aria-pressed')!=='true')b.click();});
  root.querySelectorAll('[data-seasons]').forEach(x=>x.hidden=!x.dataset.seasons.split(' ').includes(se));
 });
}
