/* Shared attribution footer for the landing, guide, profile and credits pages. */
(()=>{
 'use strict';
 const copy={
  "fr": [
    "Documentation originale : ",
    " et les contributeurs du projet. Traduction et adaptation françaises et espagnoles : B4Ya, avec l’assistance de ChatGPT. Traduction italienne et intégration : Low Priority. Traduction et adaptation japonaises : ",
    ". Contributeurs : Dowflamingow et Low Priority. Projet de fans non officiel, gratuit et à but non lucratif."
  ],
  "en": [
    "Original documentation: ",
    " and the project contributors. French and Spanish translation and adaptation: B4Ya, with assistance from ChatGPT. Italian translation and integration: Low Priority. Japanese translation and adaptation: ",
    ". Contributors: Dowflamingow and Low Priority. Unofficial, free, non-commercial fan project."
  ],
  "it": [
    "Documentazione originale: ",
    " e i collaboratori del progetto. Traduzione e adattamento in francese e spagnolo: B4Ya, con l’assistenza di ChatGPT. Traduzione e integrazione in italiano: Low Priority. Traduzione e adattamento in giapponese: ",
    ". Collaboratori: Dowflamingow e Low Priority. Progetto amatoriale non ufficiale, gratuito e senza scopo di lucro."
  ],
  "es": [
    "Documentación original: ",
    " y los colaboradores del proyecto. Traducción y adaptación al francés y al español: B4Ya, con la ayuda de ChatGPT. Traducción e integración al italiano: Low Priority. Traducción y adaptación al japonés: ",
    ". Colaboradores: Dowflamingow y Low Priority. Proyecto de fans no oficial, gratuito y sin ánimo de lucro."
  ],
  "ja": [
    "元の攻略資料：",
    " およびプロジェクトの協力者。フランス語・スペイン語翻訳および対応：B4Ya（ChatGPTの支援あり）。イタリア語翻訳・実装：Low Priority。日本語翻訳・対応：",
    "。協力者：Dowflamingow、Low Priority。非公式・無料・非営利のファンプロジェクトです。"
  ]
};
 const isGuide=!!document.getElementById('bb2-language');
 const pick=(...ids)=>ids.find(id=>Object.hasOwn(copy,id));
 function selectedLanguage(){
  // On the interactive wiki the resolved language wins over URL/storage/browser.
  // Read it on each render, not once while the asynchronous loader is booting.
  let saved;try{saved=localStorage.getItem('bb2-language-v1');}catch{}
  const explicit=new URLSearchParams(location.search).get('lang');
  const browser=(navigator.language||navigator.languages?.[0]||'en').split('-')[0].toLowerCase();
  const route=location.pathname.match(/\/docs\/(?:(fr|en|it|es|ja)\/)?pokedex\/(?:index\.html)?$/);
  const guide=location.pathname.match(/\/docs\/(fr|en|it|es|ja)\/(?:index\.html)?$/);
  return isGuide
   ? pick(window.BB2_LANG,route&&(route[1]||'fr'),guide?.[1],explicit,saved,browser,'en')
   : pick(explicit,saved,browser,'fr');
 }
 function render(){
  const lang=selectedLanguage();
  for(const footer of document.querySelectorAll('footer[data-bb2-credits]')){
   for(const node of footer.querySelectorAll('[data-credit-part]')){
    const value=copy[lang][Number(node.dataset.creditPart)];
    if(node.textContent!==value)node.textContent=value;
   }
   footer.lang=lang;
  }
 }
 render();
 // The guide resolves its selected language after asynchronous catalogue loading.
 if(isGuide){
  new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  window.addEventListener('bb2:ready',render);
 }
})();
