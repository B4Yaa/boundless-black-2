// Variable B2DEXEXT tails. All synthetic records are independent of player data.
// Optional arguments are local saves, opened read-only for a guide/profile comparison.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=p=>fs.readFileSync(new URL('../docs/'+p,import.meta.url),'utf8');
const ctx=vm.createContext({window:{},Uint8Array,DataView,TextDecoder,TextEncoder});
const src=read('profile-save-reader.js'),guide=read('story-guide-browser.js');
const layout=s=>s.slice(s.indexOf('function eventLayout(')).split(/\r?\n}/)[0];
assert.equal(layout(src),layout(guide),'Keep the two standalone readers in sync');
vm.runInContext(src,ctx);
vm.runInContext(guide.replace('return {readStorySave,snapshotFile','window.readEvents=readStorySave;return {readStorySave,snapshotFile'),ctx);
const known=new Set(JSON.parse(read('data/dex-game.json')).mons.map(m=>Number(m.k.split('-')[0])));
const decode=b=>ctx.window.BB2SaveReader.read(b,known);
const reader=ctx.window.readEvents;
function slot(b,base,seq,tags){
 b.write('B2DEXEXT',base);
 b.writeUInt16LE(1,base+8);b.writeUInt16LE(0x80,base+10);
 b.writeUInt32LE(4096,base+16);b.writeUInt32LE(seq,base+20);
 const position={};
 let at=base+0xa80;
 for(const tag of tags){
  const size=({EVNT:0x180,FUSN:0x118,TMHM:64,RGNF:0x180,RGNV:0x240,HVAR:0x80})[tag];
  position[tag]=at;
  b.write(tag,at);b.writeUInt16LE(tag==='FUSN'?2:1,at+4);b.writeUInt16LE(size,at+6);
  at+=8+size;
 }
 b.writeUInt32LE(at-base-0x80,base+12);
 return position;
}
const set=(b,block,bit)=>b[block+8+(bit>>>3)]|=1<<(bit&7);
const A=0x80000,B=0xa0000,full=['EVNT','FUSN','TMHM','RGNF','RGNV','HVAR'];
for(const fusion of [true,false])for(const dsv of [true,false])for(const high of [true,false]){
 const b=Buffer.alloc(0x100000+(dsv?122:0));
 if(dsv)b.write('|-DESMUME SAVE-|',b.length-16);
 const old=slot(b,A,9,full),p=slot(b,B,10,full.filter(t=>(t!=='FUSN'||fusion)&&(t!=='HVAR'||high)));
 set(b,old.RGNF,14483-0x3400);
 set(b,p.EVNT,0x90);set(b,p.EVNT,12468-0x3000);
 set(b,p.TMHM,1112-1024);
 set(b,p.RGNF,14474-0x3400);set(b,p.RGNF,14187-0x3400);
 set(b,p.RGNF,0x3f62-0x3400);
 set(b,p.RGNV,3096+1267);
 b.writeUInt16LE(1,p.RGNV+8+2*0x98);
 if(high)b.writeUInt16LE(1,p.HVAR+8+2*(20618-0x5080));
 const d=decode(b),s=reader(b);
 assert.equal(d.slot,B);assert.equal(d.johtoBadgeMask,1);assert.equal(d.schoolBattlesComplete,true);
 assert.equal(d.trainerEventFlags[12468],true);assert.equal(d.itemEventVars[0x5198],1);
 assert.equal(d.trainerEventVars[20618],high?1:undefined);
 assert.deepEqual([...d.extraTmIds],[1112]);assert.deepEqual([...d.trainerWinsJohto],[1267]);
 assert(d.itemEventFlags.includes(14474)&&d.itemEventFlags.includes(14187)&&!d.itemEventFlags.includes(14483));
 assert.equal(s.blocks.EVNT,p.EVNT);assert.equal(s.blocks.RGNF,p.RGNF);assert.equal(s.blocks.RGNV,p.RGNV);
 assert.equal(s.flags[14187],true);assert.equal(s.variables[0x5198],1);
 if(fusion){
  for(const [offset,value] of [[p.FUSN,0],[p.FUSN+4,3],[p.FUSN+6,0x117],[p.RGNF+6,0x181],[B+12,0xa00]]){
   const bad=Buffer.from(b);bad.writeUInt16LE(value,offset);
   const broken=decode(bad);
   assert.equal(broken.johtoBadgeMask,null);
   assert.equal(broken.trainerWinsJohto,null);
   assert(!broken.itemEventFlags.includes(14483)&&!broken.itemEventFlags.includes(14474));
   assert.equal(reader(bad).blocks.RGNF,null);
  }
 }
}
for(const tags of [['EVNT'],['EVNT','TMHM'],['EVNT','FUSN','TMHM']]){
 const b=Buffer.alloc(0x100000),p=slot(b,A,1,tags);
 set(b,p.EVNT,0x90);
 assert.equal(decode(b).schoolBattlesComplete,true);
 assert.equal(decode(b).johtoBadgeMask,0);
 assert.equal(reader(b).blocks.EVNT,p.EVNT);
}
console.log('PASS: SAV/DSV, optional FUSN and HVAR, active slot, malformed records and early saves.');
const pickups=JSON.parse(read('data/explore-zones.json')).flatMap(z=>z.items.filter(i=>i.pickup));
for(const file of process.argv.slice(2)){
 const b=fs.readFileSync(file),d=decode(b),s=reader(b);
 assert.equal(d.slot,s.extensionSlot.offset);
 for(const {pickup:{flag}} of pickups)assert.equal(d.itemEventFlags.includes(flag),s.flags[flag],String(flag));
 assert.equal(ctx.window.BB2StoryGuide.inspectBytes(b).highVars,'candidate-layout');
 console.log('PASS: optional save, profile/guide parity on 288 pickups.');
}
