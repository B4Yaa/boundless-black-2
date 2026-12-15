/* FR : statistiques de visite anonymes avec GoatCounter (sans cookie, pas de bandeau de consentement).
   N'envoie que l'adresse de la page et des noms d'événements fixes (« onglet/dex », « obs/direct », « carte/johto »…) :
   aucune donnée de sauvegarde, de profil ou d'équipe ne part jamais d'ici. Tableau de bord : https://boundless-black-2.goatcounter.com
   Chargé par toutes les pages publiques sauf overlay.html (OBS : rechargements continus, données d'équipe dans l'adresse). */
(()=>{
'use strict';
 // The standalone edition does not send analytics.
 let offlineApp=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
 try{offlineApp=offlineApp||new URL(location.href).searchParams.get('pwa')==='1'||sessionStorage.getItem('bb2-pwa-preview')==='1';}catch{}
 if(offlineApp){
  window.bb2Stat=()=>{};
  // Carry the offline-app marker across same-site page navigations, never external URLs.
  try{
   sessionStorage.setItem('bb2-pwa-preview','1');
   const u=new URL(location.href);if(u.searchParams.get('pwa')!=='1'){u.searchParams.set('pwa','1');history.replaceState(history.state,'',u.href);}
  }catch{}
  const script=document.currentScript;
  const site=script?new URL('../../',script.src):null;
  if(site)document.addEventListener('click',e=>{
   const a=e.target.closest?.('a[href]');if(!a||a.hasAttribute('download'))return;
   const raw=a.getAttribute('href');if(!raw||raw.startsWith('#'))return;
   try{const u=new URL(a.href);if(u.origin!==site.origin||!u.pathname.startsWith(site.pathname))return;
    if(!u.pathname.endsWith('/')&&!/\.html$/.test(u.pathname))return;
    u.searchParams.set('pwa','1');a.href=u.href;
   }catch{}
  },true);
  return;
 }
const gc=document.createElement('script');
gc.async=true;
gc.dataset.goatcounter='https://boundless-black-2.goatcounter.com/count';
// Version figée + empreinte : le navigateur refuse le script s'il change (https://www.goatcounter.com/help/countjs-versions).
gc.src='https://gc.zgo.at/count.v5.js';
gc.crossOrigin='anonymous';
gc.integrity='sha384-atnOLvQb9t+jTSipvd75X2yginT4PjVbqDdlJAmxMm+wYElFmeR6EmLP5bYeoRVQ';
const waiting=[];
gc.addEventListener('load',()=>waiting.splice(0).forEach(send));
document.head.append(gc);
function send(name){window.goatcounter?.count?.({path:name,title:name,event:true});}
// Compte un événement : `name` doit être un nom fixe écrit dans le code, jamais une valeur venue de l'utilisateur ou de sa save.
window.bb2Stat=name=>window.goatcounter?.count?send(name):waiting.push(name);

// Onglets du guide : navigation.js définit show() et affiche le premier onglet avant ce script.
if(typeof window.show==='function'){
 let last=document.querySelector('.tabs [aria-selected="true"]')?.dataset.tab||'';
 if(last)bb2Stat('onglet/'+last);
 const show0=window.show;
 window.show=(id,...rest)=>{show0(id,...rest);if(id!==last){last=id;bb2Stat('onglet/'+id);}};
}
// Langue affichée, une fois la page prête (bb2-i18n.js la pose sur <html lang>).
addEventListener('load',()=>{const l=document.documentElement.lang;if(/^[a-z]{2}$/.test(l))bb2Stat('langue/'+l);});
})();
