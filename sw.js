/* BB2 offline snapshot v1. Only public, manifest-listed files are served from cache. */
'use strict';
const ROOT=new URL(self.registration.scope);
const META='bb2-pwa-v1:'+ROOT.pathname+':meta';
const PREFIX='bb2-pwa-v1:'+ROOT.pathname+':pack:';
const POINTER=new URL('__bb2_pwa_active__',ROOT).href;
let activePromise=null;
const appClients=new Set();
const marked=u=>{try{return new URL(u).searchParams.get('pwa')==='1';}catch{return false;}};
async function isApp(e,u){
 if(marked(u.href)||appClients.has(e.clientId))return true;
 if(e.clientId){const c=await self.clients.get(e.clientId);if(c&&marked(c.url)){appClients.add(e.clientId);return true;}}
 return false;
}
const urlFor=p=>new URL(p.split('/').map(encodeURIComponent).join('/'),ROOT).href;
async function active(){
 if(!activePromise)activePromise=(async()=>{
  const meta=await caches.open(META),res=await meta.match(POINTER);
  if(!res)return null;
  const m=await res.json();
  if(!/^[a-f0-9]{64}$/.test(m.version)||!Array.isArray(m.files))return null;
  return {version:m.version,cache:await caches.open(PREFIX+m.version),files:new Map(m.files.map(f=>[new URL(urlFor(f.path)).pathname,f]))};
 })().catch(()=>null);
 return activePromise;
}
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('message',e=>{
 if(e.data?.type==='BB2_APP_CLIENT'){if(e.source?.id)appClients.add(e.source.id);return;}
 if(e.data?.type==='BB2_PACK_CHANGED'){
  activePromise=null;
  e.waitUntil(active().then(()=>e.ports[0]?.postMessage({ok:true})));
 }
});
self.addEventListener('fetch',e=>{
 const req=e.request,u=new URL(req.url);
 if(req.method!=='GET'||u.origin!==ROOT.origin||!u.pathname.startsWith(ROOT.pathname)||req.headers.has('range')||req.headers.has('X-BB2-PWA-Download'))return;
 const relative=u.pathname.slice(ROOT.pathname.length);
 if(['sw.js','pwa-assets.json','__bb2_pwa_active__'].includes(relative))return;
 e.respondWith((async()=>{
  if(!await isApp(e,u))return fetch(req);
  if(e.resultingClientId)appClients.add(e.resultingClientId);
  const a=await active();
  if(!a)return fetch(req);
  let p=u.pathname, f=a.files.get(p);
  if(!f&&req.mode==='navigate'){
   const index=p+(p.endsWith('/')?'':'/')+'index.html';
   f=a.files.get(index);
   if(f&&!p.endsWith('/')){u.pathname=p+'/';return Response.redirect(u.href,302);}
  }
  if(!f)return fetch(req);
  const key=urlFor(f.path),hit=await a.cache.match(key);
  if(hit)return hit;
  // Repair a missing entry only if it matches the active immutable snapshot.
  try{
   const r=await fetch(key,{cache:'no-store',credentials:'omit'});
   if(!r.ok||r.redirected)throw Error('fetch');
   const bytes=await r.clone().arrayBuffer();
   const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
   if(bytes.byteLength!==f.bytes||digest!==f.sha256)throw Error('different version');
   await a.cache.put(key,r.clone());return r;
  }catch{return new Response('BB2 offline resource unavailable. Reconnect and repair the offline pack.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});}
 })());
});
