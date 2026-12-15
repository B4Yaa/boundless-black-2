/* Static Android download CTA: the link works even before JS initialization. */
(()=>{'use strict';
 const script=document.currentScript;
 if(!script||location.hostname==='appassets.androidplatform.net')return;
 const base=new URL('../../',script.src);
 // Use the existing public documentation as the installable app.
 for(const [rel,asset] of [['manifest','pwa.webmanifest'],['apple-touch-icon','android/icon.png']]){
  if(!document.querySelector('link[rel="'+rel+'"]')){const link=document.createElement('link');link.rel=rel;link.href=new URL(asset,base).href;document.head.append(link);}
 }
 for(const [name,content] of [['apple-mobile-web-app-capable','yes'],['apple-mobile-web-app-title','BB2 Docs'],['theme-color','#15171c']]){
  if(!document.querySelector('meta[name="'+name+'"]')){const meta=document.createElement('meta');meta.name=name;meta.content=content;document.head.append(meta);}
 }
 const standalone=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
 let preview=false;try{preview=new URL(location.href).searchParams.get('pwa')==='1'||sessionStorage.getItem('bb2-pwa-preview')==='1';}catch{}
 if(standalone||preview){const p=document.createElement('script');p.src=new URL('docs/js/pwa.js?v=1',base).href;document.head.append(p);}
 // Use one existing entry point on all localized pages, including Calc.
 // The stylesheet includes a desktop fallback for learnset headings.
 const style=document.createElement('link');style.rel='stylesheet';style.href=new URL('docs/css/web-mobile.css?v=1',base).href;document.head.append(style);
 const mobile=matchMedia('(max-width: 899px), (pointer:coarse) and (max-width:1100px)');
 let mobileLoaded=false;
 const loadMobile=()=>{if(!mobile.matches||mobileLoaded)return;mobileLoaded=true;const element=document.createElement('script');element.src=new URL('docs/js/web-mobile.js?v=2',base).href;element.onerror=()=>{mobileLoaded=false;element.remove();};document.head.append(element);};
 loadMobile();mobile.addEventListener('change',loadMobile);
 const labels={fr:"Installer l’application mobile",en:'Install mobile app',it:'Installa l’app mobile',es:'Instalar la app móvil',ja:'モバイルアプリをインストール'};
 const setup=()=>{
  const links=[...document.querySelectorAll('a.bb2-android-release')]; if(!links.length)return;
  const refresh=()=>{let l=String(window.BB2_LANG||document.documentElement.lang||'en').slice(0,2);if(!Object.hasOwn(labels,l))l='en';for(const a of links){a.querySelector('span').textContent=labels[l];a.href=new URL('android/?lang='+l,base).href;}};
  refresh(); new MutationObserver(refresh).observe(document.documentElement,{attributes:true,attributeFilter:['lang','data-bb2-ready']});
  window.addEventListener('bb2:ready',refresh);
  document.addEventListener('change',e=>{if(e.target.matches('#bb2-language,#c-lang'))requestAnimationFrame(refresh);});
  for(const a of links)a.addEventListener('click',()=>{try{window.bb2Stat?.(/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)?'mobile/ios/install-button':'mobile/android/install-button');}catch{}});
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup,{once:true});else setup();
})();
