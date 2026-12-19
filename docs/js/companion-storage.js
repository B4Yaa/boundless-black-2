/* Local backup store. No write access to emulator files; downloads are byte-for-byte copies. */
(function(root){'use strict';
const MAX_PER_TRAINER=20;
function plan(records,record){
 const own=records.filter(r=>r.identity===record.identity);
 const ext=r=>r.name.toLowerCase().split('.').pop();
 if(own.some(r=>r.digest===record.digest&&ext(r)===ext(record)))return {add:false,remove:[]};
 const capacity=MAX_PER_TRAINER-own.filter(r=>r.pinned).length;
 if(capacity<=0)return {add:false,remove:[],full:true};
 const free=[record,...own.filter(r=>!r.pinned)].sort((a,b)=>b.created-a.created);
 const remove=free.slice(capacity).map(r=>r.id);
 return remove.includes(record.id)?{add:false,remove:[]}:{add:true,remove};
}
function backupStats(d){
 return {trainerId:d.trainerId,caught:d.caught?.length,unova:d.unysBadges,johto:d.johtoBadges,
  playTime:d.playTime,leagues:[d.storyEvents?.firstLeague,d.trainerEventFlags?.[0x352b]].filter(Boolean).length};
}
// ZIP STORE. Process one original Blob at a time to bound working memory.
// Unique numeric prefixes avoid collisions even on case-insensitive filesystems.
const crcTable=Uint32Array.from({length:256},(_,i)=>{
 for(let j=0;j<8;j++)i=(i>>>1)^((i&1)?0xedb88320:0);
 return i>>>0;
});
async function backupZip(records){
 if(!records.length||records.length>65535)throw Error('ZIP entry count');
 const parts=[],directory=[],encoder=new TextEncoder();
 let offset=0,centralSize=0;
 for(const [index,r] of records.entries()){
  const clean=r.name.replace(/[\x00-\x1f\\/:*?"<>|]/g,'_');
  const name=encoder.encode(String(index+1).padStart(3,'0')+'-'+clean);
  const bytes=new Uint8Array(await r.blob.arrayBuffer());
  if(name.length>65535||offset+bytes.length+name.length+30>=2**32)throw Error('ZIP32 size');
  let crc=-1;
  for(const b of bytes)crc=(crc>>>8)^crcTable[(crc^b)&255];
  const dt=new Date(r.created),header=new DataView(new ArrayBuffer(30));
  header.setUint32(0,0x04034b50,true);header.setUint16(4,20,true);header.setUint16(6,0x800,true);
  header.setUint16(10,(dt.getHours()<<11)|(dt.getMinutes()<<5)|(dt.getSeconds()>>1),true);
  header.setUint16(12,((dt.getFullYear()-1980)<<9)|((dt.getMonth()+1)<<5)|dt.getDate(),true);
  header.setUint32(14,~crc,true);header.setUint32(18,bytes.length,true);header.setUint32(22,bytes.length,true);
  header.setUint16(26,name.length,true);
  parts.push(header,name,r.blob);
  const entry=new DataView(new ArrayBuffer(46));
  entry.setUint32(0,0x02014b50,true);entry.setUint16(4,20,true);
  new Uint8Array(entry.buffer).set(new Uint8Array(header.buffer,4),6);
  entry.setUint32(42,offset,true);directory.push(entry,name);
  offset+=30+name.length+bytes.length;centralSize+=46+name.length;
 }
 if(centralSize+offset+22>=2**32)throw Error('ZIP32 size');
 const end=new DataView(new ArrayBuffer(22));
 end.setUint32(0,0x06054b50,true);end.setUint16(8,records.length,true);end.setUint16(10,records.length,true);
 end.setUint32(12,centralSize,true);end.setUint32(16,offset,true);
 return new Blob([...parts,...directory,end],{type:'application/zip'});
}
// Storage-only forms from tools/rom-data/species.json that have no individual dex entry.
// Keep raw keys for sorting, favorites and save evidence; never add dex objectives.
const storageOnlyForms=Object.freeze({"201":[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27],"412":[1,2],"421":[1],"422":[1],"423":[1],"493":[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16],"585":[1,2,3],"586":[1,2,3],"647":[1],"649":[1,2,3,4],"885":[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19],"716":[1,2,3,4],"717":[1,2,3,4],"718":[1,2,3,4],"928":[1,2,3,4,5,6,7]});
function unownForm(key){const m=/^201-(\d+)$/.exec(key||'');if(!m)return null;const i=Number(m[1]);return i>=0&&i<28?'ABCDEFGHIJKLMNOPQRSTUVWXYZ!?'[i]:null;}
function storageBase(key){const m=/^(\d+)-(\d+)$/.exec(key||'');return m&&storageOnlyForms[m[1]]?.includes(Number(m[2]))?m[1]+'-0':null;}
function boxEntry(m,by){return by.get(m.key)||(storageBase(m.key)?by.get(storageBase(m.key)):undefined);}
function boxName(m,by,formLabel='Forme'){const entry=boxEntry(m,by);if(!entry)return null;const letter=unownForm(m.key);if(letter!==null)return entry.n+' ('+letter+')';return entry.k===m.key?entry.n:entry.n+' ('+formLabel+' '+m.key.split('-')[1]+')';}
// Alternate cosmetic sprites are installed locally by tools/download-storage-sprites.py.
// A missing file still falls back; never treat an empty path as an exact sprite.
function cosmeticNormal(key,normal){const letter=unownForm(key);if(letter!==null&&letter!=='A')return 'img/unown/'+key+'.png';if(storageBase(key)||key==='885-0')return 'img/storage-forms/'+key+'.png';return normal(key);}
function cosmeticShiny(key){const letter=unownForm(key);if(letter!==null&&letter!=='A')return 'img/unown/shiny/'+key+'.png';if(storageBase(key)||key==='885-0')return 'img/storage-forms/shiny/'+key+'.png';return 'img/shiny/'+key+'.png';}
function exactSprite(m,normal){return m.shiny?cosmeticShiny(m.key):cosmeticNormal(m.key,normal);}
function boxSpritePaths(m,normal,by){
 if(by&&!boxEntry(m,by))return [];
 const base=storageBase(m.key)||m.key.split('-')[0]+'-0';
 return [...new Set([m.shiny?cosmeticShiny(m.key):'',cosmeticNormal(m.key,normal),m.shiny?'img/shiny/'+base+'.png':'',normal(base)].filter(Boolean))];
}
function boxSpriteIsFallback(m,normal,src){return !src||src!==exactSprite(m,normal);}
function sortPreview(mons,eggs,by){return [...mons].sort((a,b)=>(boxEntry(a,by)?.d??99999)-(boxEntry(b,by)?.d??99999)||a.form-b.form||a.box-b.box||a.slot-b.slot).concat(eggs.map(x=>({...x,egg:true}))).map((m,i)=>({...m,box:Math.floor(i/30),slot:i%30}));}
// Normalize saved tab IDs against the current navigation (new tabs are appended).
function normalizeTabOrder(saved,defaults){const allowed=new Set(defaults),seen=new Set();return [...(Array.isArray(saved)?saved:[]),...defaults].filter(k=>allowed.has(k)&&!seen.has(k)&&seen.add(k));}
function moveTab(order,source,target,after=false){if(source===target||!order.includes(source)||!order.includes(target))return [...order];const next=order.filter(k=>k!==source);next.splice(next.indexOf(target)+(after?1:0),0,source);return next;}
// Favorites use exact form keys, not PC slots: moving a Pokémon never changes its selection.
const MAX_FAVORITES=12;
function favoriteCandidates(team,boxes,by){const seen=new Set(),out=[];for(const [source,mons] of [['team',team],['boxes',boxes]])for(const m of Array.isArray(mons)?mons:[]){if(!m||m.shiny!==true||m.egg||!boxEntry(m,by)||seen.has(m.key))continue;seen.add(m.key);out.push({...m,source});}return out;}
function favoriteSelection(saved,candidates){const allowed=new Set(candidates.map(m=>m.key));return [...new Set(Array.isArray(saved)?saved:[])].filter(k=>allowed.has(k)).slice(0,MAX_FAVORITES);}
const api={normalizeTabOrder,moveTab,plan,sortPreview,unownForm,boxEntry,boxName,boxSpritePaths,boxSpriteIsFallback,favoriteCandidates,favoriteSelection,MAX_FAVORITES,MAX_PER_TRAINER,backupStats,backupZip};if(typeof indexedDB==='undefined'){root.BB2Storage=api;return;}
let opening;
function db(){if(!opening)opening=new Promise((resolve,reject)=>{const r=indexedDB.open('bb2-local-backups-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('saves',{keyPath:'id'});r.onsuccess=()=>{r.result.onversionchange=()=>{r.result.close();opening=null;};resolve(r.result);};r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('IndexedDB blocked'));}).catch(e=>{opening=null;throw e;});return opening;}
async function list(){const d=await db();return new Promise((resolve,reject)=>{const tx=d.transaction('saves'),r=tx.objectStore('saves').getAll();r.onsuccess=()=>resolve(r.result.sort((a,b)=>b.created-a.created));r.onerror=()=>reject(r.error);});}
async function remove(id){const d=await db();return new Promise((resolve,reject)=>{const tx=d.transaction('saves','readwrite');tx.objectStore('saves').delete(id);tx.oncomplete=resolve;tx.onerror=tx.onabort=()=>reject(tx.error);});}
async function pin(id,pinned){
 const d=await db();
 return new Promise((resolve,reject)=>{
  const tx=d.transaction('saves','readwrite'),store=tx.objectStore('saves'),req=store.get(id);
  req.onsuccess=()=>{if(req.result)store.put({...req.result,pinned:!!pinned});else tx.abort();};
  tx.oncomplete=()=>resolve();tx.onerror=tx.onabort=()=>reject(tx.error);
 });
}
async function add(snapshot){
 const {file,bytes,decoded}=snapshot||{};
 if(!file||!bytes||!decoded?.shadowIdentity||decoded.boxesRead!==40||!decoded.partyRead||decoded.unrecognized||!decoded.trainer||decoded.trainerId==null)throw Error('Incomplete save');
 if(!/\.(sav|dsv|srm)$/i.test(file.name)||![1048576,1048698].includes(bytes.byteLength)||
    (/\.srm$/i.test(file.name)&&bytes.byteLength!==1048576))throw Error('Invalid save');
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 const record={id:crypto.randomUUID(),identity:decoded.shadowIdentity,trainer:decoded.trainer,name:file.name,
  modified:file.lastModified,created:Date.now(),digest,progress:snapshot.progress,pinned:false,stats:backupStats(decoded),
  blob:new Blob([bytes],{type:'application/octet-stream'})};
 const d=await db();
 return new Promise((resolve,reject)=>{
  const tx=d.transaction('saves','readwrite'),store=tx.objectStore('saves'),req=store.getAll();
  let decision;
  req.onsuccess=()=>{
   decision=plan(req.result,record);
   if(decision.add){store.put(record);decision.remove.forEach(id=>store.delete(id));}
  };
  tx.oncomplete=()=>decision.full?reject(Error('PIN_LIMIT')):resolve(decision.add);
  tx.onerror=tx.onabort=()=>reject(tx.error);
 });
}
root.BB2Storage=Object.freeze({...api,list,remove,pin,add});
})(typeof window==='undefined'?globalThis:window);
