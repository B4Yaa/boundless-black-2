
const tabs=[...document.querySelectorAll('[data-tab]')];
function show(id,quiet){tabs.forEach(b=>{const on=b.dataset.tab===id;b.setAttribute('aria-selected',on);
 document.getElementById(b.dataset.tab).hidden=!on});
 document.querySelectorAll('[data-for]').forEach(x=>x.hidden=!x.dataset.for.split(' ').includes(id));if(!quiet)history.replaceState(null,'','#'+id);window.BB2Lazy.ensure(id).catch(()=>{});}
tabs.forEach(b=>b.addEventListener('click',e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;e.preventDefault();show(b.dataset.tab);const m=document.getElementById(b.dataset.tab);
 try{const x=+localStorage.getItem('scroll:'+m.id);if(x)m.scrollLeft=x}catch(e){}}));
const wanted=location.hash.slice(1).split('/')[0];if(tabs.some(b=>b.dataset.tab===wanted))show(wanted,true);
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
