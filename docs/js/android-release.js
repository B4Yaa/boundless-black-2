/* Static Android download CTA: the link works even before JS initialization. */
(()=>{'use strict';
 const script=document.currentScript;
 if(!script||location.hostname==='appassets.androidplatform.net')return;
 const base=new URL('../../',script.src);
 const labels={fr:"Installer l’application mobile",en:'Install mobile app',it:'Installa l’app mobile',es:'Instalar la app móvil',ja:'モバイルアプリをインストール'};
 const setup=()=>{
  const links=[...document.querySelectorAll('a.bb2-android-release')]; if(!links.length)return;
  const refresh=()=>{let l=String(window.BB2_LANG||document.documentElement.lang||'en').slice(0,2);if(!Object.hasOwn(labels,l))l='en';for(const a of links){a.querySelector('span').textContent=labels[l];a.href=new URL('android/?lang='+l,base).href;}};
  refresh(); new MutationObserver(refresh).observe(document.documentElement,{attributes:true,attributeFilter:['lang','data-bb2-ready']});
  window.addEventListener('bb2:ready',refresh);
  document.addEventListener('change',e=>{if(e.target.matches('#bb2-language,#c-lang'))requestAnimationFrame(refresh);});
  for(const a of links)a.addEventListener('click',()=>{try{window.bb2Stat?.('mobile/android/install-button');}catch{}});
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup,{once:true});else setup();
})();
