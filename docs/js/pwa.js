/* Opt-in offline downloads for the installed web app. Never register for normal browsing. */
(()=>{'use strict';
const script=document.currentScript;
const root=new URL('../../',script.src);
const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
let preview=false;try{preview=new URL(location.href).searchParams.get('pwa')==='1'||sessionStorage.getItem('bb2-pwa-preview')==='1';if(preview)sessionStorage.setItem('bb2-pwa-preview','1');}catch{}
if(!standalone&&!preview)return;
try{const u=new URL(location.href);if(u.searchParams.get('pwa')!=='1'){u.searchParams.set('pwa','1');history.replaceState(history.state,'',u.href);}}catch{}
const prefix='bb2-pwa-v1:'+root.pathname+':pack:',metaName='bb2-pwa-v1:'+root.pathname+':meta';
const pointer=new URL('__bb2_pwa_active__',root).href;
const urlFor=p=>new URL(p.split('/').map(encodeURIComponent).join('/'),root).href;
const T={
 en:['Offline mode','Download offline documentation','Update offline documentation','Checking offline storage…','Ready offline','Not downloaded yet','Downloading… Keep this app open.','Download interrupted. Reconnect and retry; verified files are retained.','Offline storage is not supported in this browser.','New version ready to download','The offline pack uses device storage. Keep backups of your saves.','The pack is ready. Reloading…','Check for updates','Repair offline pack','No network connection.','Storage may be cleared by iOS; export your backups regularly.'],
 fr:['Mode hors ligne','Télécharger la documentation hors ligne','Mettre à jour la documentation hors ligne','Vérification du stockage hors ligne…','Disponible hors ligne','Pas encore téléchargée','Téléchargement… Gardez cette application ouverte.','Téléchargement interrompu. Reconnectez-vous et réessayez ; les fichiers vérifiés sont conservés.','Le stockage hors ligne n’est pas pris en charge par ce navigateur.','Nouvelle version disponible','Le pack hors ligne utilise le stockage de votre appareil. Conservez des copies de vos sauvegardes.','Le pack est prêt. Rechargement…','Vérifier les mises à jour','Réparer le pack hors ligne','Pas de connexion Internet.','iOS peut supprimer le stockage local ; exportez régulièrement vos sauvegardes.'],
 it:['Modalità offline','Scarica la documentazione offline','Aggiorna la documentazione offline','Controllo della memoria offline…','Disponibile offline','Non ancora scaricata','Download… Tieni aperta l’app.','Download interrotto. Riconnettiti e riprova; i file verificati vengono conservati.','Il browser non supporta la memoria offline.','Nuova versione disponibile','Il pacchetto usa la memoria del dispositivo. Conserva copie dei salvataggi.','Pacchetto pronto. Ricaricamento…','Verifica aggiornamenti','Ripara il pacchetto offline','Nessuna connessione Internet.','iOS può eliminare la memoria locale; esporta regolarmente i salvataggi.'],
 es:['Modo sin conexión','Descargar documentación sin conexión','Actualizar documentación sin conexión','Comprobando almacenamiento…','Disponible sin conexión','Aún no descargada','Descargando… Mantén abierta la aplicación.','Descarga interrumpida. Reconecta y vuelve a intentarlo; se conservan los archivos verificados.','Este navegador no admite almacenamiento sin conexión.','Nueva versión disponible','El paquete ocupa espacio en el dispositivo. Conserva copias de tus partidas.','Paquete listo. Recargando…','Buscar actualizaciones','Reparar paquete sin conexión','Sin conexión a Internet.','iOS puede borrar el almacenamiento local; exporta copias regularmente.'],
 ja:['オフラインモード','オフライン攻略情報をダウンロード','オフライン攻略情報を更新','ストレージを確認中…','オフラインで利用可能','未ダウンロード','ダウンロード中… アプリを開いたままにしてください。','ダウンロードが中断されました。再接続して再試行してください。確認済みファイルは保持されます。','このブラウザはオフライン保存に対応していません。','新しいバージョンがあります','端末のストレージを使用します。セーブデータのバックアップを保存してください。','準備完了。再読み込み中…','更新を確認','オフラインパックを修復','インターネットに接続されていません。','iOSがローカルデータを削除する場合があります。定期的にバックアップを書き出してください。']
};
const tr=i=>(T[(window.BB2_LANG||document.documentElement.lang||'en').slice(0,2)]||T.en)[i];
const hex=bytes=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
async function digest(bytes){return hex(await crypto.subtle.digest('SHA-256',bytes));}
function validate(m){
 if(m?.schema!==1||!(/^[a-f0-9]{64}$/).test(m.version)||!Array.isArray(m.files)||m.files.length<100)throw Error('manifest');
 const seen=new Set();let total=0;
 for(const f of m.files){
  if(typeof f.path!=='string'||f.path.split('/').some(x=>!x||x==='.'||x==='..'||x.startsWith('.'))||/[\\?#\0]/.test(f.path)||!(/^(docs\/|credits\/|screenshots\/|android\/|index\.html$|preview\.png$|pwa\.webmanifest$)/).test(f.path)||/\.(sav|dsv|srm|nds|apk|ipa|zip|rar|key|pem|p12)$/i.test(f.path)||seen.has(f.path)||!Number.isSafeInteger(f.bytes)||f.bytes<0||!(/^[a-f0-9]{64}$/).test(f.sha256))throw Error('entry');
  seen.add(f.path);total+=f.bytes;
 }
 if(total!==m.totalBytes||!seen.has('docs/index.html')||!seen.has('docs/data/manifest.json')||!seen.has('docs/js/pwa.js'))throw Error('incomplete');
 return m;
}
async function requestManifest(){
 const r=await fetch(new URL('pwa-assets.json',root),{cache:'no-store',credentials:'omit',headers:{'X-BB2-PWA-Download':'1'}});
 if(!r.ok)throw Error('manifest unavailable');const m=validate(await r.json());
 if(await digest(new TextEncoder().encode(JSON.stringify(m.files)))!==m.version)throw Error('manifest digest');
 return m;
}
let registration,current=null,remote=null,complete=false,busy=false,details,summary,status,download,check,note,warning,statusCode=3,progress='';
function setStatus(code,extra=''){statusCode=code;progress=extra;render();}
function render(){
 if(!details)return;
 summary.textContent=tr(0);status.textContent=tr(statusCode)+(progress?' '+progress:'');
 note.textContent=tr(10);warning.textContent=tr(15);
 download.textContent=tr(current&&!complete?13:current?2:1);check.textContent=tr(12);
 download.disabled=busy||!remote||(complete&&current?.version===remote.version);
 check.disabled=busy;download.hidden=!remote;check.hidden=!registration;
}
async function readCurrent(){
 const meta=await caches.open(metaName),r=await meta.match(pointer);
 if(!r){current=null;complete=false;return;}
 try{current=validate(await r.json());const cache=await caches.open(prefix+current.version);const keys=new Set((await cache.keys()).map(k=>k.url));complete=current.files.every(f=>keys.has(urlFor(f.path)));}catch{current=null;complete=false;}
}
async function refresh(){
 if(busy)return;
 try{await readCurrent();}catch{setStatus(8);return;}
 setStatus(complete?4:current?13:5);
 try{remote=await requestManifest();if(complete&&remote.version!==current.version){setStatus(9);details.open=true;}else if(!complete)details.open=true;render();}
 catch{remote=null;if(!complete){setStatus(navigator.onLine?7:14);details.open=true;}render();}
}
async function notifyWorker(){
 const worker=registration.active;if(!worker)throw Error('worker');
 await new Promise((ok,no)=>{const channel=new MessageChannel(),timer=setTimeout(()=>{channel.port1.close();no(Error('worker timeout'));},5000);channel.port1.onmessage=()=>{clearTimeout(timer);channel.port1.close();ok();};worker.postMessage({type:'BB2_PACK_CHANGED'},[channel.port2]);});
}
async function prepare(){
 if(busy||!remote)return;
 busy=true;details.open=true;setStatus(6);
 const pack=remote,cacheName=prefix+pack.version;
 let stop=false;
 try{
  // Persistence is advisory; Safari can decline it or evict storage later.
  try{await navigator.storage?.persist?.();}catch{}
  const cache=await caches.open(cacheName),keys=new Set((await cache.keys()).map(k=>k.url));
  let next=0,done=0,bytes=0;
  const previous=current&&current.version!==pack.version?await caches.open(prefix+current.version):null;
  const previousFiles=new Map((current?.files||[]).map(f=>[f.path,f]));
  const pending=pack.files.filter(f=>{if(keys.has(urlFor(f.path))){done++;bytes+=f.bytes;return false;}return true;});
  let last=0;
  function paint(force=false){const now=Date.now();if(force||now-last>180){last=now;setStatus(6,Math.floor(done/pack.files.length*100)+'% · '+(bytes/1048576).toFixed(1)+' / '+(pack.totalBytes/1048576).toFixed(1)+' MiB');}}
  paint(true);
  async function lane(){
   while(!stop&&next<pending.length){
    const f=pending[next++],url=urlFor(f.path);
    try{
     const prior=previousFiles.get(f.path);
     if(previous&&prior?.sha256===f.sha256&&prior.bytes===f.bytes){
      const old=await previous.match(url);
      if(old){await cache.put(url,old);done++;bytes+=f.bytes;paint();continue;}
     }
     const r=await fetch(url,{cache:'no-store',credentials:'omit',headers:{'X-BB2-PWA-Download':'1'}});
     if(!r.ok||r.redirected)throw Error('asset '+f.path);
     const data=await r.clone().arrayBuffer();
     if(data.byteLength!==f.bytes||await digest(data)!==f.sha256)throw Error('integrity '+f.path);
     await cache.put(url,r);done++;bytes+=f.bytes;paint();
    }catch(e){stop=true;throw e;}
   }
  }
  const results=await Promise.allSettled(Array.from({length:6},lane));
  if(results.some(r=>r.status==='rejected'))throw Error('download incomplete');
  const finalKeys=new Set((await cache.keys()).map(k=>k.url));
  if(!pack.files.every(f=>finalKeys.has(urlFor(f.path))))throw Error('cache incomplete');
  // The old complete snapshot stays active until every new asset has passed integrity checks.
  const meta=await caches.open(metaName);
  await meta.put(pointer,new Response(JSON.stringify(pack),{headers:{'Content-Type':'application/json'}}));
  await notifyWorker();
  current=pack;complete=true;setStatus(11);
  // Remove only this app's superseded offline asset caches, never localStorage/IndexedDB.
  for(const name of await caches.keys())if(name.startsWith(prefix)&&name!==cacheName)await caches.delete(name);
  location.reload();
 }catch(e){console.warn('BB2 offline pack:',e);setStatus(7);}
 finally{busy=false;render();}
}
async function init(){
 const header=document.querySelector('.topbar,.c-top');
 if(!header)return;
 details=document.createElement('details');details.className='bb2-pwa-status';details.open=true;
 details.style.cssText='margin:12px 0;padding:12px;border:1px solid var(--line,#343b47);border-radius:12px;background:var(--card,#1f232b);color:var(--ink,#e7edf5)';
 summary=document.createElement('summary');summary.style.cssText='cursor:pointer;font-weight:700';
 status=document.createElement('p');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 note=document.createElement('p');warning=document.createElement('small');warning.style.display='block';
 download=document.createElement('button');check=document.createElement('button');
 for(const b of [download,check]){b.type='button';b.style.cssText='font:inherit;padding:10px 12px;min-height:44px;margin:4px 8px 4px 0;border:1px solid var(--line,#343b47);border-radius:8px;color:inherit;background:var(--bg,#15171c)';}
 details.append(summary,status,download,check,note,warning);header.after(details);
 download.addEventListener('click',prepare);check.addEventListener('click',refresh);
 new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 window.addEventListener('bb2:ready',render);
 render();
 if(!('serviceWorker' in navigator)||!('caches' in window)||!crypto.subtle){setStatus(8);return;}
 try{
  registration=await navigator.serviceWorker.register(new URL('sw.js',root),{scope:root.pathname,updateViaCache:'none'});
  await navigator.serviceWorker.ready;
  const identify=()=>{(navigator.serviceWorker.controller||registration.active)?.postMessage({type:'BB2_APP_CLIENT'});};
  identify();navigator.serviceWorker.addEventListener('controllerchange',identify);window.addEventListener('pageshow',identify);
  await refresh();
  if(complete&&(!remote||remote.version===current.version))details.open=false;
 }catch(e){console.warn('BB2 PWA:',e);setStatus(8);}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
