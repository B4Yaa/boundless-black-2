/* Keep the guide (and its live, read-only save handle) mounted while using Calc. */
(()=>{
 'use strict';
 const guide=new URL('../',document.currentScript.src);
 const calc=new URL('calc/',guide);
 const isCalc=url=>url.origin===calc.origin&&[calc.pathname,calc.pathname+'index.html'].includes(url.pathname);
 const plain=e=>e.button===0&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey;
 const marker='bb2CalcSession';
 let dialog=null,frame=null,temporaryBase=null,oldTitle='',oldOverflow='',returnFocus=null,returnProfile=false,closing=false;
 function route(url){
  const next=new URL(url);
  next.pathname=calc.pathname;
  next.searchParams.delete('bb2-embedded');
  if(new URL(location.href).searchParams.get('pwa')==='1')next.searchParams.set('pwa','1');
  if(!next.searchParams.has('lang'))next.searchParams.set('lang',window.BB2_LANG||'en');
  return next;
 }
 function mount(url){
  if(dialog)return;
  oldTitle=document.title;oldOverflow=document.documentElement.style.overflow;
  // The address bar may now be /docs/calc/, but the guide's relative assets
  // must still resolve under /docs/. Leave the existing Profile base alone.
  if(!document.querySelector('base')){
   temporaryBase=document.createElement('base');temporaryBase.href=guide.href;document.head.prepend(temporaryBase);
  }
  dialog=document.createElement('dialog');dialog.id='bb2-calc-session';
  dialog.setAttribute('aria-label','Boundless Black 2 — Calc');
  dialog.style.cssText='position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;background:#15171c;overflow:hidden';
  frame=document.createElement('iframe');frame.title='Boundless Black 2 — Calc';
  frame.style.cssText='display:block;width:100%;height:100%;border:0;background:#15171c';
  // Keep the frame URL distinct from the ancestor's virtual Calc URL.
  const embedded=new URL(url);embedded.searchParams.set('bb2-embedded','1');
  frame.src=embedded.href;
  frame.addEventListener('load',()=>{try{if(frame?.contentDocument?.title)document.title=frame.contentDocument.title;}catch{}});
  dialog.append(frame);document.body.append(dialog);
  dialog.addEventListener('cancel',e=>{e.preventDefault();close(false);});
  document.documentElement.style.overflow='hidden';dialog.showModal();frame.focus();
 }
 function unmount(){
  if(!dialog)return;
  dialog.close();dialog.remove();dialog=null;frame=null;
  temporaryBase?.remove();temporaryBase=null;
  document.documentElement.style.overflow=oldOverflow;document.title=oldTitle;
  if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});
  window.bb2Profile?.syncNow?.();
 }
 function close(profile){
  if(!dialog||closing)return;
  returnProfile=profile;closing=true;history.back();
 }
 function owns(child){return !!frame&&frame.contentWindow===child;}
 window.BB2CalcNavigation=Object.freeze({
  owns,
  returnToGuide(child,profile){if(!owns(child))return false;close(profile);return true;},
  changeLanguage(child,url){
   if(!owns(child))return false;
   const next=route(url);if(!isCalc(new URL(url)))return false;
   history.replaceState(history.state,'',next.href);return true;
  },
  async importSave(child,file){if(!owns(child))return false;return window.bb2Profile.importManualSave(file);}
 });
 // Only the normal top-level Calc link is intercepted. Trainer links already
 // open in a separate tab; Ctrl/middle-click and standalone URLs stay native.
 document.addEventListener('click',e=>{
  const a=e.target.closest?.('a[href]');
  if(!a||!plain(e)||e.defaultPrevented||a.hasAttribute('download')||(a.target&&a.target!=='_self'))return;
  const url=new URL(a.href);if(!isCalc(url)||dialog)return;
  if(typeof HTMLDialogElement==='undefined'||typeof HTMLDialogElement.prototype.showModal!=='function')return;
  e.preventDefault();returnFocus=a;
  const next=route(url);
  // Add one top-level history entry. The iframe is a fresh initial navigation,
  // not a second user-visible history entry.
  history.pushState({[marker]:true},'',next.href);mount(next);
 });
 addEventListener('popstate',()=>{
  if(history.state?.[marker]&&isCalc(new URL(location.href))){mount(new URL(location.href));return;}
  if(!dialog)return;
  const profile=returnProfile;returnProfile=false;closing=false;unmount();
  if(profile){window.show('profile');scrollTo(0,0);}
 });
 // The guide's existing hash router must not treat a transition to/from Calc
 // as a request to switch tabs (especially /docs/profile/ with no hash).
 addEventListener('hashchange',e=>{
  if(isCalc(new URL(e.oldURL))||isCalc(new URL(e.newURL)))e.stopImmediatePropagation();
 },true);
})();
