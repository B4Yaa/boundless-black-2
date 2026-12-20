import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const read=p=>fs.readFileSync(new URL('../docs/'+p,import.meta.url),'utf8');const c={};c.window=c;vm.createContext(c);for(const p of ['js/companion-aliases.js','js/companion-search.js','js/companion-storage.js','js/companion-plus-labels.js','js/companion.js','profile-save-reader.js'])vm.runInContext(read(p),c);
const S=c.BB2Search,B=c.BB2Storage,plain=x=>JSON.parse(JSON.stringify(x));
assert.equal(S.distance('rayquasa','rayquaza'),1);assert.equal(S.distance('garchmop','garchomp'),1);assert.equal(S.score('Route 119','19'),Infinity);assert.equal(S.score('Ébènelle','ebenelle'),0);assert.equal(S.score('Carchacrok Garchomp','garchmop'),1);assert.equal(S.score('Rayquaza','zzzzz'),Infinity);
const D=JSON.parse(read('data/pokedex.json')),by=new Map(D.mons.map(m=>[m.k,m]));for(const m of D.mons)assert(S.aliases('pokemon',m.k).length);assert(S.aliases('pokemon','445-0').includes('Garchomp'));assert(S.aliases('pokemon','445-0').includes('Carchacrok'));assert(S.aliases('pokemon','1-0').includes('Bulbasaur'));assert(S.aliases('pokemon','1-0').includes('Bulbizarre'));assert.equal(c.BB2Companion.findCompareMons(D.mons,'Rayquasa')[0].k,'384-0');assert.equal(c.BB2Companion.findCompareMons(D.mons,'Garchmop')[0].k,'445-0');
for(const v of Object.values(c.BB2PlusLabels))assert(v.length===5&&v.every(s=>typeof s==='string'&&s.trim()));
assert.equal(S.norm('ガブリアス'),'ガブリアス');assert.equal(S.norm('ｶﾞﾌﾞﾘｱｽ'),'ガブリアス');assert.equal(S.score('ガブリアス','ｶﾞﾌﾞﾘｱｽ'),0);
// Custom navigation: stable IDs, stale preferences, new tabs, both drop directions.
const defaults=['wild','trainers','venues','dex'];
assert.deepEqual(plain(B.normalizeTabOrder(['dex','unknown','dex','wild'],defaults)),['dex','wild','trainers','venues']);
assert.deepEqual(plain(B.normalizeTabOrder('invalid',defaults)),defaults);
assert.deepEqual(plain(B.moveTab(defaults,'dex','wild')),['dex','wild','trainers','venues']);
assert.deepEqual(plain(B.moveTab(defaults,'wild','dex',true)),['trainers','venues','dex','wild']);
assert.deepEqual(plain(B.moveTab(defaults,'wild','wild',true)),defaults);
assert.deepEqual(plain(B.moveTab(defaults,'unknown','dex')),defaults);
assert.deepEqual(defaults,['wild','trainers','venues','dex']);
const mons=[{key:'445-0',form:0,box:3,slot:2},{key:'1-0',form:0,box:2,slot:8},{key:'384-1',form:1,box:0,slot:2},{key:'384-0',form:0,box:0,slot:3}];const eggs=[{box:2,slot:9}];const sorted=B.sortPreview(mons,eggs,by);assert.deepEqual(plain(sorted.map(m=>m.key||'egg')),['1-0','384-0','384-1','445-0','egg']);assert.equal(mons[0].box,3);assert.equal(sorted[4].slot,4);const many=B.sortPreview(Array.from({length:31},()=>({...mons[0]})),[],by);assert.equal(many[30].box,1);assert.equal(many[30].slot,0);
// Unown forms are storage identities, not additional Pokédex entries.
assert.equal(D.mons.filter(m=>m.d===201).length,1);
for(let i=0;i<28;i++){const m={key:'201-'+i,id:201,form:i};assert.equal(B.boxEntry(m,by).k,'201-0');assert.equal(B.boxName(m,by),'Zarbi ('+'ABCDEFGHIJKLMNOPQRSTUVWXYZ!?'[i]+')');}
assert.equal(B.unownForm('201-28'),null);assert.equal(B.boxEntry({key:'201-28'},by),undefined);assert.equal(B.boxEntry({key:'445-14'},by),undefined);
assert.deepEqual(plain(B.boxSpritePaths({key:'201-14',shiny:true},k=>'normal/'+k)),['img/unown/shiny/201-14.png','img/unown/201-14.png','img/shiny/201-0.png','normal/201-0']);
assert.deepEqual(plain(B.boxSpritePaths({key:'201-14',shiny:false},k=>'normal/'+k)),['img/unown/201-14.png','normal/201-0']);
assert.deepEqual(plain(B.sortPreview([{key:'445-0',form:0,box:0,slot:0},{key:'201-14',form:14,box:4,slot:13},{key:'1-0',form:0,box:0,slot:1}],[],by).map(m=>m.key)),['1-0','201-14','445-0']);
for(const lang of ['fr','en','it','es','ja']){const labels=JSON.parse(read('i18n/'+lang+'/dex.json')).pokemon;const localized=new Map([['201-0',{...by.get('201-0'),n:labels['201-0']}]]);assert.equal(B.boxName({key:'201-14'},localized),labels['201-0']+' (O)');}
// Favorite shiny showcase: exact forms, no eggs or historical captures, stable selection order.
const favoriteTeam=[{key:'445-0',shiny:true,slot:0},{key:'1-0',shiny:false},{key:'201-14',shiny:true,slot:2}];
const favoriteBoxes=[{key:'445-0',shiny:true,box:4,slot:2},{key:'384-0',shiny:true,box:4,slot:3},{key:'384-1',shiny:true,box:4,slot:4},{key:'201-15',shiny:true,box:4,slot:5},{key:'6-0',shiny:true,egg:true},{key:'25-0',shiny:false},{key:'99999-0',shiny:true}];
const favorites=B.favoriteCandidates(favoriteTeam,favoriteBoxes,by);assert.deepEqual(plain(favorites.map(m=>m.key)),['445-0','201-14','384-0','384-1','201-15']);assert.equal(favorites[0].source,'team');assert.equal(favorites[2].source,'boxes');assert.deepEqual(plain(B.favoriteSelection(['384-1','445-0','384-1','25-0','201-14'],favorites)),['384-1','445-0','201-14']);assert.deepEqual(plain(B.favoriteSelection(null,favorites)),[]);assert.deepEqual(plain(B.favoriteSelection(['445-0'],B.favoriteCandidates([],favoriteBoxes,by))),['445-0']);assert.deepEqual(plain(B.favoriteSelection(['445-0'],[])),[]);assert.equal(B.favoriteSelection(D.mons.slice(0,20).map(m=>m.k),D.mons.slice(0,20).map(m=>({key:m.k}))).length,12);assert.equal(favoriteTeam[0].source,undefined);
console.log('OK: favorite shiny candidates, exact forms, deduplication, selection order, 12 limit and moved Pokémon.');
// Retention is independent per full trainer identity.
assert.equal(B.MAX_PER_TRAINER,20);
const records=Array.from({length:5},(_,i)=>({id:String(i),identity:'a',digest:String(i),name:'x.sav',created:i}));
const next={id:'new',identity:'a',digest:'new',name:'x.sav',created:21};
assert.deepEqual(plain(B.plan(records,next)),{add:true,remove:[]});
assert.equal(B.plan(records,{...next,digest:'2'}).add,false);
assert.equal(B.plan(records,{...next,identity:'b',digest:'2'}).add,true);
assert.equal(B.plan(records,{...next,digest:'2',name:'x.dsv'}).add,true);
const all=Array.from({length:20},(_,i)=>({id:String(i),identity:'a',digest:String(i),name:'x.sav',created:i}));
assert.deepEqual(plain(B.plan(all.slice(0,19),next)),{add:true,remove:[]});
assert.deepEqual(plain(B.plan(all,next)),{add:true,remove:['0']});
assert.deepEqual(plain(B.plan(all,{...next,digest:'19'})),{add:false,remove:[]});
assert.deepEqual(plain(B.plan(all.map((r,i)=>({...r,identity:'p'+i})),next)),{add:true,remove:[]});
assert.deepEqual(plain(B.plan(all,{...next,created:-1})),{add:false,remove:[]});
assert.deepEqual(plain(B.plan(all,{...next,created:19})),{add:true,remove:['0']});

// Optional real save: no file writes; validate all 40 boxes and original bytes unchanged.
for(const f of process.argv.slice(2)){const bytes=fs.readFileSync(f),original=Buffer.from(bytes),known=new Set(D.mons.map(m=>+m.k.split('-')[0]));c.bytes=Array.from(bytes);c.known=Array.from(known);const r=vm.runInContext('BB2SaveReader.read(Uint8Array.from(bytes),new Set(known))',c);assert.equal(r.boxesRead,40);assert(r.partyRead);assert(Array.isArray(r.boxEggs));assert.deepEqual(bytes,original);assert.equal(new Set([...r.boxMons,...r.boxEggs].map(m=>m.box+":"+m.slot)).size,r.boxMons.length+r.boxEggs.length);for(const m of r.boxMons.filter(m=>B.unownForm(m.key)!==null)){assert.equal(B.boxEntry(m,by).d,201);console.log(`OK real Unown: ${B.boxName(m,by)}, box ${m.box+1}, slot ${m.slot+1}, raw key ${m.key}.`);}console.log(`OK real save: ${r.boxesRead} boxes, ${r.boxMons.length} Pokémon, ${r.boxEggs.length} eggs, unchanged input.`);}
console.log('OK: four-language aliases, typo ranking, numeric matching, localized labels, non-mutating national-dex sorting preview, backup deduplication and retention.');
// Exercise the real asynchronous backup implementation with a deterministic in-memory
// IndexedDB-shaped test double. Native browser persistence is a separate manual test.
const {webcrypto}=await import('node:crypto');const stored=new Map();
const fakeDB={createObjectStore(){},transaction(){const tx={objectStore(){return {get(id){const req={};queueMicrotask(()=>{req.result=stored.get(id);req.onsuccess();queueMicrotask(()=>tx.oncomplete?.());});return req;},getAll(){const req={};queueMicrotask(()=>{req.result=[...stored.values()];req.onsuccess?.();queueMicrotask(()=>tx.oncomplete?.());});return req;},put(r){stored.set(r.id,r);},delete(id){stored.delete(id);queueMicrotask(()=>tx.oncomplete?.());}};}};return tx;}};
const idb={open(){const req={result:fakeDB};queueMicrotask(()=>req.onsuccess?.());return req;}};const bc={indexedDB:idb,crypto:webcrypto,Blob,Uint8Array,Date,TextEncoder};vm.createContext(bc);vm.runInContext(read('js/companion-storage.js'),bc);const bytes=new Uint8Array(1048576);bytes[12]=77;const snapshot={file:{name:'example.sav',lastModified:1},bytes,decoded:{shadowIdentity:'test',trainer:'Test',trainerId:1,boxesRead:40,partyRead:true,unrecognized:0}};assert.equal(await bc.BB2Storage.add(snapshot),true);assert.equal(await bc.BB2Storage.add(snapshot),false);const saved=await bc.BB2Storage.list();assert.equal(saved.length,1);assert.deepEqual(new Uint8Array(await saved[0].blob.arrayBuffer()),bytes);await assert.rejects(bc.BB2Storage.add({...snapshot,decoded:{...snapshot.decoded,boxesRead:39}}));await bc.BB2Storage.remove(saved[0].id);assert.equal((await bc.BB2Storage.list()).length,0);console.log('OK: backup transaction flow with IndexedDB test double, exact byte copy, deduplication, rejection of partial saves and deletion.');

// Exercise the trainer cap through the actual add/list implementation with a single trainer.
let clock=1000;bc.Date={now:()=>clock++};
for(let i=0;i<20;i++){const copy=bytes.slice();copy[13]=i;assert.equal(await bc.BB2Storage.add({...snapshot,bytes:copy}),true);}
let retained=await bc.BB2Storage.list();assert.equal(retained.length,20);assert(retained.every(r=>r.identity==='test'));const oldest=retained.at(-1).id;
const extra=bytes.slice();extra[13]=20;assert.equal(await bc.BB2Storage.add({...snapshot,bytes:extra}),true);
retained=await bc.BB2Storage.list();assert.equal(retained.length,20);assert(!retained.some(r=>r.id===oldest));assert.deepEqual(new Uint8Array(await retained[0].blob.arrayBuffer()),extra);
assert.equal(await bc.BB2Storage.add({...snapshot,bytes:extra}),false);assert.equal((await bc.BB2Storage.list()).length,20);
console.log('OK: 20 snapshots for one trainer, oldest unpinned eviction on 21st, no duplicate eviction.');

// Run the actual preference reader with fresh and existing browser settings.
const plus=read('js/companion-plus.js');
for(const [stored,expected] of [[null,true],['false',false],['true',true]]){
 const ctx={localStorage:{getItem:key=>{assert.equal(key,'bb2-backups-enabled-v1');return stored;}}};
 const pref=plus.slice(plus.indexOf('const read='),plus.indexOf('const write='))
  +plus.slice(plus.indexOf('const backupKey='),plus.indexOf('function backup('));
 assert.equal(vm.runInNewContext(pref+'\nauto',ctx),expected);
}
console.log('OK: local save backups default on and respect explicit preferences.');
const local=bc.BB2Storage;
const protectedId=retained.at(-1).id;
await local.pin(protectedId,true);
const raw={...snapshot,file:{...snapshot.file,name:'Équipe.srm'}};
assert(await local.add(raw));
assert.equal(await local.add(raw),false);
assert((await local.list()).some(r=>r.id===protectedId&&r.pinned));
await assert.rejects(local.add({...raw,bytes:new Uint8Array(1048698)}),/Invalid save/);
await assert.rejects(local.add({...raw,bytes:new Uint8Array(0)}),/Invalid save/);
for(const r of await local.list())await local.pin(r.id,true);
await assert.rejects(local.add({...raw,bytes:extra}),/PIN_LIMIT/);
assert(await local.add({...raw,decoded:{...raw.decoded,shadowIdentity:'another'}}));
assert.equal((await local.list()).length,21);
await local.pin(protectedId,false);
assert(await local.add({...raw,bytes:extra}));
assert(!(await local.list()).some(r=>r.id===protectedId));
const entries=(await local.list()).filter(r=>r.name.endsWith('.srm'));
bc.Date=Date;
const zip=Buffer.from(await (await local.backupZip(entries)).arrayBuffer());
let off=0;
for(const r of entries){
 assert.equal(zip.readUInt32LE(off),0x04034b50);
 const n=zip.readUInt16LE(off+26),size=zip.readUInt32LE(off+18);
 assert(zip.subarray(off+30,off+30+n).toString().endsWith('Équipe.srm'));
 off+=30+n;
 assert.deepEqual(zip.subarray(off,off+size),Buffer.from(await r.blob.arrayBuffer()));
 off+=size;
}
assert.equal(zip.readUInt32LE(off),0x02014b50);
assert.equal(zip.readUInt32LE(zip.length-22),0x06054b50);
assert.equal(zip.readUInt16LE(zip.length-12),entries.length);
assert.equal(zip.readUInt32LE(zip.length-6),off);
console.log('PASS: SRM, pinning, per-trainer isolation and exact ZIP payloads.');
