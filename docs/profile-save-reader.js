/* Read-only BB2 v1 extended Pokédex reader. Offsets verified on BB2 FR 1.09.
   Original Black 2 trainer fields: PKHeX PlayerData5 / Misc5 (format reference).
   Extension layout inferred from the user's raw SAV and matching DeSmuME DSV.
   Species flags are not evidence of a particular alternate form.
   PK5 record layout: standard Gen V 136-byte encrypted core; BB2 FR 1.09
   storage blocks checked against the supplied SAV/DSV (including 16 extra boxes). */
(function(root){
'use strict';
const RAW=0x100000, MAGIC='B2DEXEXT', FOOTER='|-DESMUME SAVE-|';
const ascii=(a,o,n)=>String.fromCharCode(...a.subarray(o,o+n));
const pop=x=>{let n=0;while(x){x&=x-1;n++;}return n;};
function crc(a,start,size){let c=0xffff;for(let i=start;i<start+size;i++){c^=a[i]<<8;for(let j=0;j<8;j++)c=((c<<1)^((c&0x8000)?0x1021:0))&65535;}return c;}

// PK5: four encrypted 32-byte blocks, arranged by the personality value.
const permutations=[];
(function perm(prefix,rest){
 if(!rest.length){permutations.push(prefix);return;}
 for(let i=0;i<rest.length;i++)perm([...prefix,rest[i]],rest.filter((_,j)=>j!==i));
})([],[0,1,2,3]);
function pokemon(v,o){
 const pid=v.getUint32(o,true),checksum=v.getUint16(o+6,true);
 if(!pid&&!checksum)return null;
 if(v.getUint16(o+4,true)!==0)return null;
 let seed=checksum,sum=0;
 const raw=new Uint8Array(128),r=new DataView(raw.buffer);
 for(let i=0;i<128;i+=2){
  seed=(Math.imul(seed,0x41c64e6d)+0x6073)>>>0;
  const word=v.getUint16(o+8+i,true)^(seed>>>16);
  sum=(sum+word)&65535;r.setUint16(i,word,true);
 }
 if(sum!==checksum)return null;
 const order=permutations[((pid>>>13)&31)%24];
 const plain=new Uint8Array(128);
 order.forEach((block,i)=>plain.set(raw.subarray(i*32,i*32+32),block*32));
 const d=new DataView(plain.buffer);
 if(d.getUint32(0x30,true)&0x40000000)return null; // unhatched egg
 const id=d.getUint16(0,true);
 // Gen V shiny test uses the Pokémon's own original trainer ID and PID.
 const shinyXor=d.getUint16(4,true)^d.getUint16(6,true)^(pid>>>16)^(pid&65535);
 return id?{id,form:plain[0x38]>>>3,shiny:shinyXor<8}:null;
}
function readForms(a,v,b,known){
 const present=new Set(),shinySpecies=new Set(),shinyForms=new Set();let boxes=0,party=false,unrecognized=0;
 const add=o=>{
  const mon=pokemon(v,o);
  if(!mon)return;
  if(!known.has(mon.id)){unrecognized++;return;}
  present.add(mon.id+'-'+mon.form);
  if(mon.shiny){shinySpecies.add(mon.id);shinyForms.add(mon.id+'-'+mon.form);}
 };
 const u16=o=>v.getUint16(o,true);
 if(crc(a,b+0x18e00,0x534)===u16(b+0x19336)&&a[b+0x18e04]<=6){
  party=true;
  for(let i=0;i<a[b+0x18e04];i++)add(b+0x18e08+i*220);
 }
 const box=o=>{
  if(crc(a,o,0xff0)!==u16(o+0xff2))return;
  boxes++;
  for(let j=0;j<30;j++)add(o+j*136);
 };
 for(let i=0;i<24;i++)box(b+0x400+i*0x1000);
 // BB2 extended navigation/storage signature and additional 16 PC blocks.
 // Their location and per-block CRC were verified on the supplied 1.09 save.
 if(ascii(a,0xc0000,8)==='B2DEXNAV'&&u16(0xc0008)===2)
  for(let i=0;i<16;i++)box(0xeaf00+i*0x1000);
 return {present:[...present],shinyForms:[...shinyForms],shinySpecies:[...shinySpecies].sort((a,b)=>a-b),boxesRead:boxes,partyRead:party,unrecognized};
}

// BB2 FR: gym victory scripts (NARC a/0/5/6) set flags 0x3F62..0x3F69.
// RGNF v1 is a 0x180-byte regional bitmap for 0x3400..0x3FFF.
// It follows EVNT v1 + TMHM v1 and precedes RGNV v1 + HVAR v1.
// In early saves the regional section is not serialized yet.
function readJohto(a,v,slot){
 const start=slot.offset+0x80,end=start+slot.length;
 const match=(o,tag,size)=>o>=start&&o+8+size<=end&&ascii(a,o,4)===tag&&v.getUint16(o+4,true)===1&&v.getUint16(o+6,true)===size;
 const evSize=0x188,tmSize=0x48,rgSize=0x188,rvSize=0x248,hvSize=0x88;
 // Regional section can end immediately after RGNV, or include HVAR.
 // Validate the entire contiguous section in either layout.
 const layouts=[];
 for(const suffix of [0,hvSize]){
  const r=end-suffix-rgSize-rvSize;
  if(match(r-evSize-tmSize,'EVNT',0x180)&&match(r-tmSize,'TMHM',0x40)&&
     match(r,'RGNF',0x180)&&match(r+rgSize,'RGNV',0x240)&&
     (!suffix||match(r+rgSize+rvSize,'HVAR',0x80))){
   layouts.push(r);
  }
 }
 const schoolAt=e=>!!(a[e+8+(0x90>>>3)]&(1<<(0x90&7)));
 if(layouts.length===1){
  const r=layouts[0];
  let mask=0;
  for(let i=0;i<8;i++){
   const bit=0x3f62+i-0x3400;
   if(a[r+8+(bit>>>3)]&(1<<(bit&7)))mask|=1<<i;
  }
  return {johtoBadgeMask:mask,johtoBadges:pop(mask),schoolBattlesComplete:schoolAt(r-evSize-tmSize)};
 }
 // Before the regional blocks are serialized, badges are absent.
 for(const suffix of [0,tmSize]){
  const e=end-evSize-suffix;
  if(match(e,'EVNT',0x180)&&(!suffix||match(e+evSize,'TMHM',0x40)))
   return {johtoBadgeMask:0,johtoBadges:0,schoolBattlesComplete:schoolAt(e)};
 }
 return {johtoBadgeMask:null,johtoBadges:null,schoolBattlesComplete:null};
}

/* Trainer victories — BB2 FR 1.09.
   Read-only, independent from manually tracked progression. */
function readTrainerWins(a,v,slot){
 const u16=o=>v.getUint16(o,true);
 const wins=(offset,length,delta)=>{
  const result=[];
  for(let id=1;id<=1271;id++){
   const flag=id+delta;
   const index=flag>>>3;
   if(index>=length)continue;
   if(a[offset+index]&(1<<(flag&7)))result.push(id);
  }
  return result;
 };

 // Select the latest valid standard EventWork block.
 // The local CRC covers the payload, not the save counter.
 const standard=[0,0x26000].filter(b=>
  crc(a,b+0x1ff00,0x4e0)===u16(b+0x203e2)
 );

 let active=standard[0];

 for(const b of standard.slice(1)){
  if(((u16(b+0x203e0)-u16(active+0x203e0))<<16>>16)>0)
   active=b;
 }

 let trainerWinsUnys=null;

 if(active!==undefined){
  trainerWinsUnys=wins(active+0x2025e,0x180,1520);
 }

 // Regional data must belong to the same active extension
 // already selected by the existing extended Pokedex reader.
 const start=slot.offset+0x80;
 const end=start+slot.length;

 const match=(o,tag,size)=>
  o>=start&&o+8+size<=end&&
  ascii(a,o,4)===tag&&
  u16(o+4)===1&&u16(o+6)===size;

 const regional=[];

 for(let p=start;p+0x248<=end;p++){
  if(a[p]!==0x52)continue;

  if(match(p,'RGNV',0x240)&&
     match(p-0x188,'RGNF',0x180)&&
     match(p-0x188-0x48,'TMHM',0x40)&&
     match(p-0x188-0x48-0x188,'EVNT',0x180)){
   regional.push(p+8);
  }
 }

 const trainerWinsJohto=regional.length===1
  ?wins(regional[0],0x240,3096)
  :null;

 // Story flags and variables belong to the same checked EventWork block.
 // 0x4000..0x41AE: 431 words, followed by 3064 packed flags.
 let storyEvents=null;
 if(active!==undefined){
  const flag=id=>!!(a[active+0x2025e+(id>>>3)]&(1<<(id&7)));
  const variable=id=>u16(active+0x1ff00+2*(id-0x4000));
  const ghetsis=flag(0x375), firstLeague=flag(0x960);
  storyEvents={
   rivalPavonnay:flag(0x2e9),
   rivalRanch:variable(0x40a7)>=1&&variable(0x40a7)<=5,
   rivalVaguelone:variable(0x40cd)===1,
   rivalVictoryRoad:variable(0x4124)===1,
   ghetsis,firstLeague,
   // Flocombe PP Plus pickup: flag 0x052B matches the item pickup in all five test saves.
   // By design, this proxy credits all three Shadow Triad fights.
   shadowItemCollected:flag(0x052b),
   plasmaFinal:ghetsis,
   colressFinal:variable(0x40f3)===3||ghetsis
  };
 }
 
 // Read only the explicit event indicators used by the trainer-rule catalog.
 // Standard EventWork is CRC checked; extension sections are matched by tag,
 // version, size and active-slot boundaries (not by a global byte search).
 const trainerEventFlags={},trainerEventVars={};
 let ev=-1,rg=-1;
 if(regional.length===1){
  const r=regional[0]-8;
  rg=r-0x188;
  ev=rg-0x48-0x188;
 }else{
  for(const suffix of [0,0x48]){
   const x=end-0x188-suffix;
   if(match(x,'EVNT',0x180)&&(!suffix||match(x+0x188,'TMHM',0x40))){ev=x;break;}
  }
 }
 const eventBit=(offset,index)=>!!(a[offset+(index>>>3)]&(1<<(index&7)));
 for(const id of [210, 307, 308, 309, 362, 377, 378, 406, 428, 438, 715, 757, 764, 849, 925, 926, 927, 2407, 2408, 2409, 2410, 2739, 2745, 2762, 2779, 2793, 2810, 12465, 12498, 12518, 12531, 12647, 12648, 12649, 12651, 12755, 12756, 12757, 13611, 13760, 13841, 13842, 13843, 13844, 16310]){
  if(id<0xc00&&active!==undefined)trainerEventFlags[id]=eventBit(active+0x2025e,id);
  else if(id>=0x3000&&id<0x3400&&ev>=0)trainerEventFlags[id]=eventBit(ev+8,id-0x3000);
  else if(id>=0x3400&&id<0x4000&&rg>=0)trainerEventFlags[id]=eventBit(rg+8,id-0x3400);
 }
 // EVNT: 128-byte extended flag bitmap, then 128 little-endian event words.
 // RGNV: regional event words precede the trainer-win bitmap.
 // Only read variables explicitly referenced by our rule catalog.
 for(const id of [16535, 16541, 16550, 16556, 16569, 16570, 16571, 16572, 16573, 16574, 16575, 16576, 16624, 16637, 16660, 16694, 16780, 20529, 20543, 20552, 20555, 20572, 20745, 20747, 20749, 20832, 20847, 20855, 20856, 20861, 20866, 20873, 20877]){
  if(id>=0x4000&&id<0x41af&&active!==undefined)
   trainerEventVars[id]=u16(active+0x1ff00+2*(id-0x4000));
  else if(id>=0x5000&&id<0x5080&&ev>=0)
   trainerEventVars[id]=u16(ev+8+0x80+2*(id-0x5000));
  else if(id>=0x5100&&id<0x5200&&regional.length===1)
   trainerEventVars[id]=u16(regional[0]+2*(id-0x5100));
 }
 // Hall of Fame is shared by Unova and Johto. The persistent Johto
 // victory flag is set by the post-Peter Hall of Fame exit script (1693).
 // Read the CRC-protected count and the latest valid position block.
 let hallCount=null,map=null;
 const hallCopies=[0x74000,0x75800].filter(o=>
  crc(a,o,0x155c)===u16(o+0x155e)
 );
 if(hallCopies.length){
  let o=hallCopies[0];
  for(const x of hallCopies.slice(1))
   if(((u16(x+0x155c)-u16(o+0x155c))<<16>>16)>0)o=x;
  const count=v.getUint32(o+0x1558,true);
  if(count<=65535)hallCount=count;
 }
 const positionCopies=[0,0x26000].filter(o=>
  crc(a,o+0x19500,0xa8)===u16(o+0x195aa)
 );
 if(positionCopies.length){
  let o=positionCopies[0];
  for(const x of positionCopies.slice(1))
   if(((u16(x+0x195a8)-u16(o+0x195a8))<<16>>16)>0)o=x;
  map=u16(o+0x19504);
 }
 if(storyEvents){
  const flags=trainerEventFlags;
  const peter=flags[0x352b]===true;
  const rooms=[0x967,0x968,0x969,0x96a];
  const allFour=rooms.every(id=>flags[id]===true);
  const insideUnova=map!==null&&map>=0x88&&map<=0x91;
  const firstClear=storyEvents.firstLeague===true;
  // Before any Johto clear, two Hall of Fame records prove an Unova rematch.
  // Once Peter has been defeated, the shared counter alone is ambiguous.
  // Require the four Unova room flags and an out-of-League save as
  // additional evidence; repeated Johto-only clears remain a limitation.
  const unovaOnly=flags[0x352b]===false||rg<0;
  const rematchComplete=firstClear&&hallCount!==null&&(
   (unovaOnly&&hallCount>=2)||
   (peter&&hallCount>=3&&allFour&&map!==null&&!insideUnova)
  );
  const inRematch=firstClear&&insideUnova&&hallCount!==null&&hallCount>=1;
  storyEvents.johtoLeague=peter;
  storyEvents.rematchAnis=rematchComplete||(inRematch&&flags[0x967]===true);
  storyEvents.rematchPieris=rematchComplete||(inRematch&&flags[0x968]===true);
  storyEvents.rematchKunz=rematchComplete||(inRematch&&flags[0x969]===true);
  storyEvents.rematchPercila=rematchComplete||(inRematch&&flags[0x96a]===true);
  storyEvents.rematchIris=rematchComplete;
  // The seasonal reward selector is already set after the FIRST battle.
  // Never use it as standalone proof of all three victories.
 }
 return {trainerWinsUnys,trainerWinsJohto,storyEvents,trainerEventFlags,trainerEventVars,hallCount,trainerReadRevision:'20261206-mini-profile-v1'};
}

// Experimental Shadow Triad tracking, verified on five BB2 FR 1.09 saves.
// A single save cannot distinguish all three victories. Use consecutive
// observations, five matching record deltas and a prior observation at the event area.
// The destination may be outside Icirrus; stop the active chain after departure.
function readShadowSnapshot(a,v){
 const u16=o=>v.getUint16(o,true);
 const latest=(o,n)=>{
  const copies=[0,0x26000].filter(b=>crc(a,b+o,n)===u16(b+o+n+2));
  if(!copies.length)return null;
  let b=copies[0];
  for(const x of copies.slice(1))if(((u16(x+o+n)-u16(b+o+n))<<16>>16)>0)b=x;
  return b+o;
 };
 const pos=latest(0x19500,0xa8), rec=latest(0x1da00,0x1e0), ev=latest(0x1ff00,0x4e0);
 if(pos===null||rec===null||ev===null)return null;
 // Copy rather than decrypt in place (including when input is a Node Buffer).
 const raw=Uint8Array.from(a.subarray(rec,rec+0x1e0)),d=new DataView(raw.buffer);
 let seed=d.getUint32(0x1dc,true);
 for(let i=4;i<0x1dc;i+=2){
  seed=(Math.imul(seed,0x41c64e6d)+0x6073)>>>0;
  d.setUint16(i,d.getUint16(i,true)^(seed>>>16),true);
 }
 const record=i=>i<68?d.getUint32(4+i*4,true):d.getUint16(4+68*4+(i-68)*2,true);
 return {map:u16(pos+4),x:u16(pos+0x86),z:u16(pos+0x8e),work:u16(ev+0x318),
  flag196:!!(a[ev+0x390]&0x40),records:[3,5,24,83,87].map(record)};
}
const shadowZone=s=>s?.map===113&&s.x>=215&&s.x<=222&&s.z===195;
function advanceShadowTracker(decoded,old){
 const identity=decoded.shadowIdentity;
 // The full in-game trainer ID and name prevent mixing unrelated saves.
 const same=typeof identity==='string'&&old?.identity===identity;
 const bounded=n=>Number.isInteger(n)&&n>=0&&n<=3?n:0;
 let candidates=same?bounded(old.candidates):0;
 // A collected Flocombe item validates all three even on a fresh import.
 if(decoded.storyEvents?.shadowItemCollected===true)candidates=3;
 let chain=same?bounded(old.chain):0;
 const current=decoded.shadowSnapshot,prev=same?old.previous:null;
 const t=decoded.playTime,seconds=t?t.hours*3600+t.minutes*60+t.seconds:null;
 const seq=decoded.sequence;
 const forward=prev&&Number.isInteger(seq)&&Number.isInteger(old.sequence)&&
  ((seq-old.sequence)|0)>=0&&Number.isFinite(seconds)&&Number.isFinite(old.seconds)&&seconds>=old.seconds;
 if(!current||!identity||!forward||current.work===0)chain=0;
 if(current&&forward&&shadowZone(prev)&&current.work===4&&current.flag196&&
    Array.isArray(prev.records)&&prev.records.length===5){
  const d=current.records.map((n,i)=>n-prev.records[i]);
  const n=d[0],pattern=Number.isInteger(n)&&n>=1&&n<=3&&d[1]===n&&d[2]===6*n&&d[3]===6*n&&d[4]===n;
  if(prev.work===0&&!prev.flag196&&pattern){chain=n;candidates=Math.max(candidates,chain);}
  else if(prev.work===4&&prev.flag196&&chain>0&&pattern&&chain+n<=3){chain+=n;candidates=Math.max(candidates,chain);}
  else if(d.some(n=>n!==0))chain=0;
 }else if(current?.work!==0)chain=0;
 // Keep proven progress, but never extend the chain from an unrelated location.
 if(!shadowZone(current))chain=0;
 return {identity:identity||null,previous:current||null,sequence:seq,seconds,chain,candidates};
}
function read(input,known){
 const a=input instanceof Uint8Array?input:new Uint8Array(input);
 if(a.length!==RAW&&(a.length!==RAW+122||ascii(a,a.length-16,16)!==FOOTER))
  throw Error('Format non reconnu : utilisez une sauvegarde BB2 (.sav de 1 Mio ou .dsv DeSmuME).');
 const v=new DataView(a.buffer,a.byteOffset,a.byteLength),u16=o=>v.getUint16(o,true),u32=o=>v.getUint32(o,true);
 const slots=[];
 for(const o of [0x80000,0xa0000]){
  // The serialized extension has a variable length, even within version 1.
  // Never compare it with the length of a particular player's save.
  if(ascii(a,o,8)!==MAGIC||u16(o+8)!==1||u16(o+10)!==0x80||u32(o+16)!==4096)continue;
  const length=u32(o+12),header=u16(o+10),slotCapacity=0x20000;
  // Five 4096-bit species bitsets are read below; the rest of the payload
  // is variable. Reject undersized and out-of-slot declarations.
  if(length<5*(4096/8)||length>slotCapacity-header)continue;
  const seen=[],caught=[];
  let invalid=false;
  for(let id=0;id<4096;id++){
   const off=o+0x80+(id>>>3),mask=1<<(id&7);
   const c=!!(a[off]&mask),s=!!((a[off+0x200]|a[off+0x400]|a[off+0x600]|a[off+0x800])&mask);
   if(c&&!s||((s||c)&&!known.has(id))){invalid=true;break;}
   if(s)seen.push(id);if(c)caught.push(id);
  }
  if(!invalid)slots.push({offset:o,length,sequence:u32(o+20),seen,caught});
 }
 if(!slots.length)throw Error('Pokédex étendu absent ou incompatible. Cette version prend en charge BB2 au format B2DEXEXT v1.');
 let slot=slots[0];for(const x of slots.slice(1)){if(((x.sequence-slot.sequence)|0)>0)slot=x;}
 const result={seen:slot.seen,caught:slot.caught,sequence:slot.sequence,slot:slot.offset,trainer:null,trainerId:null,gender:null,money:null,unysBadges:null,unysBadgeMask:null,playTime:null};
 Object.assign(result,readJohto(a,v,slot),readTrainerWins(a,v,slot));
 // Vanilla player block is read only after its local CRC passes.
 const bases=[0,0x26000].filter(b=>crc(a,b+0x19400,0xb0)===u16(b+0x194b2));
 let b=bases[0];for(const x of bases.slice(1)){if(((u16(x+0x194b0)-u16(b+0x194b0))<<16>>16)>0)b=x;}
 if(b!==undefined){
  const o=b+0x19400;let name='';
  for(let i=4;i<20;i+=2){const n=u16(o+i);if(n===0||n===65535)break;name+=String.fromCharCode(n);}
  if(name&&!/[\u0000-\u001f\u007f\ufffd]/.test(name))result.trainer=name;
  result.trainerId=u16(o+0x14);
  result.shadowIdentity=result.trainer?JSON.stringify([result.trainer,u32(o+0x14),a[o+0x21]]):null;
  if(a[o+0x21]<=1)result.gender=a[o+0x21];
  if(a[o+0x26]<60&&a[o+0x27]<60)result.playTime={hours:u16(o+0x24),minutes:a[o+0x26],seconds:a[o+0x27]};
  if(crc(a,b+0x21100,0xf0)===u16(b+0x211f2)){
   result.unysBadgeMask=a[b+0x21104];
   result.unysBadges=pop(result.unysBadgeMask);
   const money=u32(b+0x21100);if(money<=9999999)result.money=money;
  }
 }
 result.shadowSnapshot=result.shadowIdentity?readShadowSnapshot(a,v):null;
 // Mandatory story prerequisites, not optional extra ROM-hack battles.
 if(result.storyEvents){
  const badge=i=>Number.isInteger(result.unysBadgeMask)&&!!(result.unysBadgeMask&(1<<i));
  const league=result.storyEvents.firstLeague;
  Object.assign(result.storyEvents,{
   sewers:badge(2)||league,
   driftveilFrigate:badge(5)||league,
   lacunos:badge(6)||league,
   opelucid:badge(7)||league
  });
 }
 if(b!==undefined)Object.assign(result,readForms(a,v,b,known));
 else Object.assign(result,{present:[],shinyForms:null,shinySpecies:null,boxesRead:0,partyRead:false,unrecognized:0});
 return result;
}
root.BB2SaveReader={read,advanceShadowTracker,version:'20261206-mini-profile-v1'};
})(typeof window==='undefined'?globalThis:window);
