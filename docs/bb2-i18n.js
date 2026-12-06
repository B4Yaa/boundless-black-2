/* Shared language preference. The save and progress keys are language-independent. */
(function(){
 'use strict';
 const KEY='bb2-language-v1';
 const url=new URL(location.href);
 // First visit: French for French-language browsers, English otherwise.
 const browserLanguage=(navigator.language||navigator.languages?.[0]||'').trim();
 let lang=/^fr(?:-|$)/i.test(browserLanguage)?'fr':'en';
 // An explicit choice always takes priority over browser detection.
 try {
  const saved=localStorage.getItem(KEY);
  if(saved==='fr'||saved==='en')lang=saved;
 } catch {}
 const explicit=url.searchParams.get('lang');
 if(explicit==='fr'||explicit==='en'){lang=explicit;try{localStorage.setItem(KEY,lang);}catch{}}
 window.BB2_LANG=lang==='en'?'en':'fr';
 window.BB2_T=function(text){
  if(window.BB2_LANG!=='en'||typeof text!=='string')return text;
  const dict=window.BB2_EN?.ui;
  return window.BB2Core.lookup(dict,text);
 };
 function changeLanguage(value){
  if(value!=='en'&&value!=='fr')return;
  try { localStorage.setItem(KEY,value); } catch {}
  const next=new URL(location.href);
  if(next.searchParams.has('lang')){
   next.searchParams.set('lang',value);
   try { history.replaceState(null,'',next.href); location.reload(); return; } catch {}
   location.href=next.href;return;
  }
  try {
   if(localStorage.getItem(KEY)===value){location.reload();return;}
  } catch {}
  next.searchParams.set('lang',value);location.href=next.href;
 }
 window.BB2_translateScope=function(scope){
  let en=window.BB2_LANG==='en'&&window.BB2_EN;
  if(window.BB2_LANG==='en'&&!en){
   console.warn('BB2: English language data could not be loaded.');
   window.BB2_LANG='fr';
  }
  if(en){
   for(const node of scope.querySelectorAll('[data-bb2-i18n]')){
    const fields=en.patches[Number(node.dataset.bb2I18n)];
    if(!fields)continue;
    for(const [field,value] of Object.entries(fields)){
     if(field==='text'){
      if(node.firstChild?.nodeType===Node.TEXT_NODE)node.firstChild.nodeValue=value;
      else node.insertBefore(document.createTextNode(value),node.firstChild);
     }else if(field==='tail'){
      if(node.nextSibling?.nodeType===Node.TEXT_NODE)node.nextSibling.nodeValue=value;
      else node.parentNode?.insertBefore(document.createTextNode(value),node.nextSibling);
     }else node.setAttribute(field,value);
    }
   }
  }
 };
 window.BB2_applyLanguage=function(){
  window.BB2_translateScope(document);
  document.documentElement.lang=window.BB2_LANG;
  const en=window.BB2_LANG==='en'&&window.BB2_EN;
  if(en){
   const dex=document.getElementById('dexdata');
   if(dex&&en.dex)dex.textContent=JSON.stringify(en.dex);
  }
  const select=document.getElementById('bb2-language');
  if(select){select.value=window.BB2_LANG;select.addEventListener('change',()=>changeLanguage(select.value));}
 };
})();
