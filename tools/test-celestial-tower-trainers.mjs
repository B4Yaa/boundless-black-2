// Run: node tools/test-celestial-tower-trainers.mjs [completed-quest.sav]
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
const read=p=>fs.readFileSync(new URL('../docs/'+p,import.meta.url),'utf8');
const profile=read('profile.js'), start=profile.indexOf('const trainerMap=new Map('), end=profile.indexOf('window.bb2Profile=',start);
const ctx={state:{imported:null}};vm.createContext(ctx);
vm.runInContext(profile.slice(start,end)+'\nglobalThis.rules={isTrainerDefeated,isTrainerCompleted,trainerMap};',ctx);
const {isTrainerDefeated:direct,isTrainerCompleted:done,trainerMap}=ctx.rules;
const keys=['serveuse-enola','maitresse-dorothee','employee-eulalie','gouvernante-alisa'].map(x=>'trainer:tour-des-cieux:'+x+':1');
assert.deepEqual(keys.map(k=>trainerMap.get(k).id),[457,458,459,460]);
const counts=()=>keys.filter(done).length;
const set=(stage,league=true,wins=[])=>ctx.state.imported={trainerEventVars:{16622:stage},storyEvents:{firstLeague:league},trainerWinsUnys:wins,trainerWinsJohto:[]};
assert.equal(counts(),0);
for(let v=0;v<=7;v++){
 set(v);assert.deepEqual(keys.map(direct),keys.map((_,i)=>v>=i+2));assert.equal(counts(),Math.min(4,Math.max(0,v-1)));
 for(const k of trainerMap.keys())if(!keys.includes(k)&&k.startsWith('trainer:tour-des-cieux:'))assert.equal(done(k),false,k);
}
for(const v of [undefined,null,-1,2.5,'7',8,65535]){set(v);assert.equal(counts(),0);}
set(7,false);assert.equal(counts(),0);set(7,null);assert.equal(counts(),0);
set(0,true,[458]);assert.deepEqual(keys.map(done),[false,true,false,false]);
set(7);assert.equal(counts(),4);set(1);assert.equal(counts(),0);ctx.state.imported=null;assert.equal(counts(),0);
const reader={};vm.createContext(reader);vm.runInContext(read('profile-save-reader.js').replace('root.BB2SaveReader={','root.testCRC=crc;root.BB2SaveReader={'),reader);
const decode=bytes=>{reader.bytes=bytes;return vm.runInContext('BB2SaveReader.read(Uint8Array.from(bytes),new Set(Array.from({length:2000},(_,i)=>i)))',reader);};
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
if(process.argv[2]){
 const p=process.argv[2],bytes=fs.readFileSync(p),before=hash(bytes),r=decode(bytes);
 assert.equal(r.trainerEventVars[16622],7);assert.equal(r.storyEvents.firstLeague,true);assert.equal(r.trainerReadRevision,'20261213-v110-preview1');
 ctx.state.imported=r;assert.equal(counts(),4);console.log('Real save: quest stage 7, regular victory bits '+[457,458,459,460].filter(i=>r.trainerWinsUnys.includes(i)).length+'/4, detected '+counts()+'/4.');
 // In-memory copies only: change the CRC-protected EventWork variable, not the user's save.
 for(const stage of [0,1,2,3,4,5,6,7,8,65535]){
  const copy=Buffer.from(bytes);let n=0;
  for(const slot of [0,0x26000]){const off=slot+0x1ff00;if(reader.testCRC(copy,off,0x4e0)!==copy.readUInt16LE(slot+0x203e2))continue;copy.writeUInt16LE(stage,off+2*(16622-0x4000));copy.writeUInt16LE(reader.testCRC(copy,off,0x4e0),slot+0x203e2);n++;}
  assert(n>0);const state=decode(copy);assert.equal(state.trainerEventVars[16622],stage);ctx.state.imported=state;assert.equal(counts(),stage<=7?Math.min(4,Math.max(0,stage-1)):0);
 }
 assert.equal(hash(fs.readFileSync(p)),before);console.log('CRC-checked synthetic stages 0..7, invalid stages 8/65535, original save unchanged.');
}
console.log('OK: four individual Celestial Tower wins, no premature or unrelated credit, regular win fallback, reset on save change.');
