/* Explicit Windows consent; ephemeral pairing token, never in URLs or storage. */
(()=>{'use strict';const standalone=!!document.getElementById?.('c-live-sync');
if(standalone){
 try{if(window.parent!==window&&window.parent.BB2CalcNavigation?.owns(window))return;}catch{}
}
// Standalone Calc uses exactly the profile transport and consent path.
// It never persists an imported profile or requests a file handle.
const p=standalone?{
 beginLive:async()=>true,waitLive(){},endLive(){},
 applyLive:x=>Array.isArray(x.party)&&x.party.length<=6&&typeof x.session==='string'
}:window.bb2Profile;
const panel=document.querySelector('.pf-sync-panel');
if(!p||(!standalone&&!panel))return;
const L={
ja:["コードを取得", "接続を解除", "ダウンロード（Windows x64）", "キャンセル", "BB2 Live Syncを起動し、「コードを取得」をクリックしてください。セーブファイルは不要です。", "Windowsの確認ウィンドウで許可してください。", "無効", "接続中…", "接続済み", "エミュレーターを待機中", "接続が切断されました · 再試行中", "接続の有効期限が切れました · 新しいコードを取得してください", "アクセスが拒否されたか、アプリに互換性がありません。", "一部のデータのみ読み込み", "Live SyncとAuto Syncは同時に使用できます。接続解除後も、ゲーム内で新しくレポートを書くまでは最後のLive Syncの進捗が表示されます。", "ブラウザーから求められた場合は、ローカルネットワークへのアクセスを許可してください。", "アプリのバージョンに互換性がないか、データが無効です。", "アプリに接続できません。起動してから再試行してください。", "すでにリクエストが送信されています。前の確認ウィンドウを閉じてください。"],
fr:['Obtenir le code','Déconnecter','Télécharger (Windows x64)','Annuler','Lancez BB2 Live Sync, puis cliquez sur « Obtenir le code ». Aucun fichier de sauvegarde nécessaire.','Confirmez la demande dans la fenêtre Windows.','Désactivé','Connexion…','Connecté','En attente de l’émulateur','Connexion interrompue · nouvelle tentative','Connexion expirée · obtenez un nouveau code','Autorisation refusée ou logiciel incompatible.','Lecture partielle','Live Sync et Auto Sync peuvent fonctionner ensemble. Après déconnexion, la dernière progression Live Sync reste affichée jusqu’à une nouvelle sauvegarde en jeu.','Autorisez l’accès au réseau local si le navigateur le demande.','Version du logiciel incompatible ou données invalides.','Impossible de joindre le logiciel. Lancez-le et réessayez.','Une demande est déjà en cours. Fermez la fenêtre de confirmation précédente.'],
en:['Get code','Disconnect','Download (Windows x64)','Cancel','Run BB2 Live Sync, then click “Get code”. No save file required.','Confirm the request in the Windows dialog.','Off','Connecting…','Connected','Waiting for emulator','Connection interrupted · retrying','Connection expired · get a new code','Permission denied or incompatible app.','Partial read','Live Sync and Auto Sync can run together. After disconnecting, the last live progress stays visible until a new in-game save.','Allow local network access if your browser asks.','Incompatible app version or invalid data.','Cannot reach the app. Start it and try again.','A request is already pending. Close the previous confirmation dialog.'],
it:['Ottieni codice','Disconnetti','Scarica (Windows x64)','Annulla','Avvia BB2 Live Sync, poi seleziona « Ottieni codice ». Non serve un salvataggio.','Conferma la richiesta nella finestra di Windows.','Disattivato','Connessione…','Connesso','In attesa dell’emulatore','Connessione interrotta · nuovo tentativo','Connessione scaduta · ottieni un nuovo codice','Autorizzazione negata o app incompatibile.','Lettura parziale','Live Sync e Auto Sync possono funzionare insieme. Dopo la disconnessione, gli ultimi progressi live restano visibili fino a un nuovo salvataggio in gioco.','Consenti l’accesso alla rete locale se richiesto dal browser.','Versione dell’app incompatibile o dati non validi.','Impossibile raggiungere l’app. Avviala e riprova.','Una richiesta è già in corso. Chiudi la finestra di conferma precedente.'],
es:['Obtener código','Desconectar','Descargar (Windows x64)','Cancelar','Inicia BB2 Live Sync y pulsa « Obtener código ». No necesitas una partida guardada.','Confirma la solicitud en la ventana de Windows.','Desactivado','Conectando…','Conectado','Esperando al emulador','Conexión interrumpida · reintentando','Conexión caducada · obtén un nuevo código','Permiso denegado o aplicación incompatible.','Lectura parcial','Live Sync y Auto Sync pueden funcionar juntos. Tras desconectar, el último progreso en directo sigue visible hasta guardar de nuevo en el juego.','Permite el acceso a la red local si el navegador lo solicita.','Versión de la aplicación incompatible o datos no válidos.','No se puede acceder a la aplicación. Iníciala e inténtalo de nuevo.','Ya hay una solicitud pendiente. Cierra la ventana de confirmación anterior.']};
function calcLang(){
 if(!standalone)return '';
 try{return new URL(document.baseURI).searchParams.get('lang')||localStorage.getItem('bb2-language-v1')||localStorage.getItem('bb2_lang')||localStorage.getItem('bb2-lang')||navigator.language;}catch{return '';}
}
const lang=(calcLang()||window.BB2_LANG||document.documentElement.lang||'fr').split('-')[0],t=i=>(L[lang]||L.fr)[i],el=(tag,cls,txt)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(txt)a.textContent=txt;return a;};
const base='http://127.0.0.1:8765/api/v1/',box=el('div','pf-sync-panel'),title=el('strong','',lang==='ja'?'Live Sync · 1.1.1 ベータ版':'Live Sync · 1.1.1 Beta'),status=el('span','pf-sync-status',t(6)),help=el('p','pf-muted',t(4)+' '+({fr:'Compatible avec',en:'Works with',es:'Compatible con',it:'Compatibile con',ja:'対応環境'}[lang]||'Works with')+' melonDS, DeSmuME, SoulDew (melonDS DS).'),notice=el('p','pf-muted',t(14)+' '+t(15)),actions=el('div','pf-sync-actions');box.id='bb2-live-sync';status.setAttribute('role','status');status.setAttribute('aria-live','polite');
const connect=el('button','pf-btn',t(0)),stop=el('button','pf-btn',t(1));connect.type=stop.type='button';stop.hidden=true;
const download=el('a','pf-btn',t(2));download.href=new URL((standalone?'../':'')+'downloads/BB2-LiveSync-Windows.zip?v=0799e8c443aa6bf7',document.baseURI);actions.append(download,connect,stop);
const linkLabels={ja:["ソースコード（GitHub）","安全性と SHA-256"],fr:['Code source (GitHub)','Sécurité et SHA-256'],en:['Source code (GitHub)','Security and SHA-256'],it:['Codice sorgente (GitHub)','Sicurezza e SHA-256'],es:['Código fuente (GitHub)','Seguridad y SHA-256']};
const labels=linkLabels[lang]||linkLabels.fr,links=el('div','pf-sync-actions');
for(const [label,url] of [[labels[0],'https://github.com/B4Yaa/BB2-LiveSync'],[labels[1],'https://github.com/B4Yaa/BB2-LiveSync/blob/main/SECURITY.md']]){const link=el('a','pf-btn',label);link.href=url;link.target='_blank';link.rel='noopener noreferrer';links.append(link);}
box.append(title,status,help,actions,links,notice);if(!standalone)panel.after(box);
let token='',generation=0,timer=null,controller=null,active=false,last='',starting=false;
let revision=0,previous=null,displayed=null,waitTimer=null;
const graceMs=3000;
let partialTimer=null,rawPartial=false,shownPartial=false;
function cancelPartial(){clearTimeout(partialTimer);partialTimer=null;}
function incompleteStorage(x){
 if(x.partyComplete!==true||x.invalidBoxSlots>0||x.boxesRead!==40)return true;
 if(Number.isInteger(x.partyCount)&&x.party.length+(x.eggs||[]).filter(m=>m.box===0).length!==x.partyCount)return true;
 return !!(Array.isArray(x.species)&&p.hasUnknownLiveSpecies?.(x.species));
}
function sameGame(a,b){
 return !!a&&!!a.session&&a.session===b.session&&a.layout===b.layout&&
  a.identity===b.identity&&a.gender===b.gender&&a.emulator===b.emulator;
}
function publish(x,light,partial){
 if(!p.applyLive(x,light))throw Error('Inactive');
 displayed=x;shownPartial=partial;
 ui(t(8)+' · '+(x.emulator||'')+(partial?' · '+t(13):''),'active');
}
function pauseInvalid(e){
 resetCursor();cancelWait();displayed=null;p.waitLive();ui(t(16),'paused');
 console.warn('BB2 Live Sync:',e.message);
}
// Keep the transport cursor on the actual packet, including its box cache.
// The view can briefly reuse one coherent PC + party + eggs inventory. Never
// merge individual slots across a deposit or carry them into another game.
function present(gen,x,light,partial){
 if(!partial||shownPartial||!sameGame(displayed,x)){
  cancelPartial();publish(x,light,partial);return;
 }
 if(partialTimer===null)partialTimer=setTimeout(()=>{
  partialTimer=null;
  if(gen!==generation||!active||!rawPartial||!sameGame(displayed,previous))return;
  // A watch can return only 204s for a persistent partial read.
  try{publish(previous,false,true);}catch(e){pauseInvalid(e);}
 },graceMs);
 const view={...x};
 for(const k of ['party','partyCount','partyComplete','boxes','boxesRead','boxesUnlocked','invalidBoxSlots','eggs','species']){
  view[k]=displayed[k];
 }
 // Battle, position, clock, money and independent progress remain current.
 publish(view,light,false);
}
// Transport invalidation must be immediate. Hold only the last validated
// view through transient emulator reads, including profile and calculator.
function cancelWait(){clearTimeout(waitTimer);waitTimer=null;}
function transientWait(gen,message){
 function show(){
  waitTimer=null;
  if(gen!==generation||!active)return;
  if(phase==='waiting'&&detail===message)return;
  displayed=null;p.waitLive();ui(message,'waiting');
 }
 if(!displayed){show();return;}
 if(waitTimer===null)waitTimer=setTimeout(show,graceMs);
}
function resetCursor(){cancelPartial();rawPartial=false;revision=0;previous=null;last='';}
const opts={cache:'no-store',credentials:'omit',redirect:'error'};
let phase='off',detail=t(6);
const subscribers=new Set();
function current(){
 const x=phase==='active'?displayed:null;
 return {phase,detail,paired:active,busy:starting&&!active,download:String(download.href),
  snapshot:x?{status:x.status,party:x.party,partyComplete:x.partyComplete,battle:x.battle,session:x.session,layout:x.layout}:null};
}
window.BB2LiveSession=Object.freeze({
 offText:t(6),current,connect:start,disconnect:()=>stopNow(),
 subscribe(fn){subscribers.add(fn);return ()=>subscribers.delete(fn);}
});
function ui(message,state){
 phase=state;detail=message;
 for(const fn of subscribers){try{fn(current());}catch(e){console.warn('BB2 Calc:',e.message);}}
 if(status.textContent!==message)status.textContent=message;if(box.dataset.syncState!==state)box.dataset.syncState=state;}
function revoke(value){if(value)fetch(base+'unpair',{...opts,method:'DELETE',headers:{Authorization:'Bearer '+value},signal:AbortSignal.timeout(3000)}).catch(()=>{});}
function stopNow(message=t(6)){const old=token;generation++;cancelWait();displayed=null;clearTimeout(timer);controller?.abort();controller=null;token='';resetCursor();active=false;starting=false;connect.hidden=false;connect.disabled=false;stop.hidden=true;stop.disabled=false;stop.textContent=t(1);p.endLive();ui(message,'off');revoke(old);}
// One outstanding authenticated request. Older companions ignore the query
// and return a plain snapshot, so keep their original polling interval.
async function poll(gen){
 if(gen!==generation||!active||controller)return;
 const c=new AbortController();controller=c;
 const timeout=setTimeout(()=>c.abort(),revision?18000:6000);
 let delay=2000;
 try{
  const headers={Authorization:'Bearer '+token};
  if(revision)headers['If-None-Match']='"'+revision+'"';
  const r=await fetch(base+'live?watch=1',{...opts,headers,signal:c.signal});
  if(gen!==generation)return;
  if(r.status===401||r.status===403){stopNow(t(11));return;}
  if(!r.ok)throw Error('HTTP '+r.status);
  if(r.status===204&&revision){delay=0;return;}
  let x=await r.json();if(gen!==generation)return;
  const next=Number.isSafeInteger(x.revision)&&x.revision>0?x.revision:0;
  if(next)delay=0;
  if(x.status!=='live'){
   resetCursor();revision=next;transientWait(gen,t(9));return;
  }
  const light=!!x.update;
  if(light){
   if(!next||!previous||previous.session!==x.session){resetCursor();return;}
   const {position,misc,money,playSeconds,battle}=x.update;
   if(!/^[a-f0-9]{336}$/.test(position)||!/^[a-f0-9]{480}$/.test(misc)||!Number.isSafeInteger(money)||!Number.isSafeInteger(playSeconds))throw Error('Invalid update');
   x={...previous,seq:x.seq,position,misc,money,playSeconds,battle};
   if(!battle)delete x.battle;
  }
  if(x.reuseBoxes){
   if(!next||!previous||previous.session!==x.session||!Array.isArray(previous.boxes)){
    resetCursor();return;
   }
   x.boxes=previous.boxes;
  }else if(!light&&previous?.session===x.session&&Array.isArray(previous?.boxes)&&Array.isArray(x.boxes)){
   // A deposit changes the list but usually only one PK5. Keep the
   // validated record objects for slots whose source bytes still match.
   const slots=new Map(previous.boxes.map(m=>[m.box*30+m.slot,m]));
   x.boxes=x.boxes.map(m=>{
    const old=slots.get(m.box*30+m.slot);
    return old&&old.box===m.box&&old.slot===m.slot&&old.raw===m.raw&&old.id===m.id&&old.egg===m.egg?old:m;
   });
  }
  delete x.revision;delete x.reuseBoxes;
  // Sequence alone is a heartbeat on older servers.
  const key=next?'':JSON.stringify({...x,seq:undefined});
  cancelWait();
  if(next||key!==last){
   try{
    if(!light)rawPartial=incompleteStorage(x);
    previous=x;revision=next;last=key;
    present(gen,x,light,rawPartial);
   }catch(e){
    delay=2000;pauseInvalid(e);return;
   }
  }
 }catch(e){
  if(gen===generation){resetCursor();delay=2000;transientWait(gen,t(10));}
 }finally{
  clearTimeout(timeout);
  if(controller===c)controller=null;
  if(gen===generation&&active){
   if(delay)timer=setTimeout(()=>poll(gen),delay);
   else poll(gen);
  }
 }
}
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden&&active&&!controller){clearTimeout(timer);poll(generation);}
});
async function start(){if(active||starting)return;starting=true;connect.disabled=true;stop.hidden=false;stop.textContent=t(3);const gen=++generation,c=new AbortController();controller=c;const timeout=setTimeout(()=>c.abort(),120000);ui(t(5),'waiting');try{
 const r=await fetch(base+'pair?lang='+encodeURIComponent(lang),{...opts,method:'POST',headers:{'X-BB2-Pair':'1'},signal:c.signal});if(gen!==generation)return;
 if(!r.ok){stopNow(t(r.status===409?18:r.status===403?12:r.status===404?16:17));return;}
 const data=await r.json();if(gen!==generation){revoke(data.token);return;}if(!/^[a-f0-9]{64}$/.test(data.token||'')){stopNow(t(16));return;}token=data.token;stop.disabled=true;
 // Pairing never disconnects the independent Auto Sync file handle.
 if(!await p.beginLive())throw Error('Busy');if(gen!==generation){p.endLive();return;}
 connect.hidden=true;stop.disabled=false;stop.textContent=t(1);active=true;controller=null;ui(t(7),'waiting');poll(gen);
 }catch(e){if(gen===generation)stopNow(t(token?16:17));}finally{clearTimeout(timeout);if(gen===generation)starting=false;}}
connect.addEventListener('click',start);stop.addEventListener('click',()=>stopNow());
})();
