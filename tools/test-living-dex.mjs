// Run with Node 20+; optional real SAV/DSV/SRM paths (read-only) after the script name.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash,webcrypto} from 'node:crypto';
import {performance} from 'node:perf_hooks';
if(!globalThis.crypto)globalThis.crypto=webcrypto;
await import('../docs/profile-save-reader.js');await import('../docs/js/living-dex.js');
const E=globalThis.BB2LivingDex,R=globalThis.BB2SaveReader;
const D=JSON.parse(fs.readFileSync(new URL('../docs/data/pokedex.json',import.meta.url),'utf8'));
const bases=D.mons.filter(m=>m.k.endsWith('-0')),ids=new Map(bases.map(m=>[m.d,+m.k.split('-')[0]])),known=new Set(ids.values());
// Independently identify regional permanent forms from the French reference catalogue.
const regional=D.mons.filter(m=>!m.k.endsWith('-0')&&m.k!=='555-3'&&!/Casquette/i.test(m.n)&&/d['’]Alola(?:$|[ (])|de (?:Galar|Hisui|Paldea)(?:$|[ (])/i.test(m.n));
assert.equal(regional.length,57);assert.equal(ids.size,1025);assert.notEqual(ids.get(650),650);
const map=[...bases,...regional].map(m=>({key:m.k,dex:m.d})).sort((a,b)=>a.dex-b.dex||+a.key.split('-')[1]-+b.key.split('-')[1]),limit=map.length,capacity=1200-limit;
assert.equal(limit,1082);assert.equal(capacity,118);const ix=(dex,form=0)=>map.findIndex(m=>m.key===`${ids.get(dex)}-${form}`);
const names=Array.from({length:40},(_,i)=>{
 const entries=map.slice(i*30,i*30+30);
 const label=entries.length?`${entries[0].dex}-${entries.at(-1).dex}`:`Extra ${i-36}`;
 return `${i+1} | ${label}`;
});
assert.equal(names[0],'1 | 1-27');assert.equal(names[1],'2 | 27-51');
assert.equal(names[3],'4 | 75-96');
assert.deepEqual(names.slice(36),['37 | 1024-1025','38 | Extra 1','39 | Extra 2','40 | Extra 3']);
assert(names.every(n=>n.length<20),'Leave space for the name terminator');
// Execute the actual profile catalogue and counting code in isolation with real source data.
const src=fs.readFileSync(new URL('../docs/profile.js',import.meta.url),'utf8'),code=src.slice(src.indexOf('const livingRegional='),src.indexOf('const livingTitle='));
const profileCount=new Function('data','sid',code+';return {livingCatalogue,livingCount};')(D.mons,k=>Number(k.split('-')[0]));
assert.deepEqual(profileCount.livingCatalogue,map);
assert.equal(profileCount.livingCount({boxMons:[{id:19,key:'19-0'},{id:19,key:'19-1'},{id:19,key:'19-1'},{id:25,key:'25-1',egg:true}],partyMons:[{id:19,key:'19-0'},{id:52,key:'52-2'},{id:555,key:'555-3'}],boxesRead:40,partyRead:true,unrecognized:0}),3);
assert.equal(profileCount.livingCount(null),null);
const owned=(boxMons,partyMons=[],other={})=>({boxMons,partyMons,boxesRead:40,partyRead:true,unrecognized:0,...other});
const mon=(dex,form=0,egg=false)=>({id:ids.get(dex),key:`${ids.get(dex)}-${form}`,egg});
assert.equal(profileCount.livingCount(owned([mon(6)],[],{caught:[ids.get(4),ids.get(5),ids.get(6)],confirmed:['4-0','5-0','6-0']})),1);
assert.equal(profileCount.livingCount(owned([mon(4),mon(5)], [mon(6)])),3);
assert.equal(profileCount.livingCount(owned([mon(52),mon(52,1),mon(52,2)], [mon(52,2),mon(19,1)])),2);
assert.equal(profileCount.livingCount(owned([mon(650),mon(1025),mon(1,0,true)], [mon(650),mon(2,0,true)])),2);
assert.equal(profileCount.livingCount(owned([],[],{caught:[...ids.values()]})),0);
assert.equal(profileCount.livingCount(owned([...ids.keys()].map(n=>mon(n)))),1025);
assert.equal(profileCount.livingCount(owned([],[],{boxesRead:24})),null);
assert.equal(profileCount.livingCount(owned([],[],{partyRead:false})),null);
assert.equal(profileCount.livingCount(owned([],[],{unrecognized:1})),null);
console.log('OK: national Living Dex counts actual PC + party ownership, not historical catches, forms, eggs or duplicates.');


// Independent, bit-by-bit CRC and format map, deliberately not imported from the writer.
const B=[[0,992],...Array.from({length:24},(_,i)=>[1024+4096*i,4080]),[0x18400,0x9ec],[0x18e00,0x534],[0x19400,0xb0],[0x19500,0xa8],[0x19600,0x1338],[0x1aa00,0x7c4],[0x1b200,0xd54],[0x1c000,0x94],[0x1c100,0x658],[0x1c800,0xa94],[0x1d300,0x1ac],[0x1d500,0x3ec],[0x1d900,0x5c],[0x1da00,0x1e0],[0x1dc00,0xa8],[0x1dd00,0x460],[0x1e200,0x1400],[0x1f700,0x2a4],[0x1fa00,0xe0],[0x1fb00,0x34c],[0x1ff00,0x4e0],[0x20400,0xf8],[0x20500,0x2fc],[0x20800,0x94],[0x20900,0x35c],[0x20d00,0x1d4],[0x20f00,0x1e0],[0x21100,0xf0],[0x21200,0x1b4],[0x21400,0x4dc],[0x21900,0x34],[0x21a00,0x3c],[0x21b00,0x1ac],[0x21d00,0xb90],[0x22900,0xac],[0x22a00,0x850],[0x23300,0x284],[0x23600,0x10],[0x23700,0xa8],[0x23800,0x16c],[0x23a00,0x80],[0x23b00,0xfc],[0x23c00,0x16a8],[0x25300,0x498],[0x25800,0x60],[0x25900,0xfc],[0x25a00,0x3e4],[0x25e00,0xf0],...Array.from({length:16},(_,i)=>[0x25f00+4096*i,4080]),[0x35f00,656]];
assert.equal(B.length,90);const pos=i=>(i<720?0x400+4096*Math.floor(i/30):0x25f00+4096*Math.floor((i-720)/30))+(i%30)*136;
function crc(a){let c=65535;for(const b of a){c^=b<<8;for(let j=0;j<8;j++)c=((c&32768?(c<<1)^4129:c<<1)&65535);}return c;}
const digest=a=>createHash('sha256').update(a).digest('hex');
function seal(a,base=0,ext=0x80000){const h=createHash('sha256');h.update(Buffer.from('B2DEX-native-v2\0'));for(const [i,[o,n]] of B.entries()){const tag=Buffer.alloc(8);tag.writeUInt32LE(i);tag.writeUInt32LE(n,4);h.update(tag).update(a.subarray(base+o,base+o+n));}h.update(a.subarray(base+0x36200,base+0x362c4));return h.digest();}
function self(a,ext){const h=Buffer.from(a.subarray(ext,ext+128));h.fill(0,84,116);return createHash('sha256').update(h).update(a.subarray(ext+128,ext+128+a.readUInt32LE(ext+12))).digest();}
function finalize(a){for(const [i,[o,n]] of B.entries()){const c=crc(a.subarray(o,o+n));a.writeUInt16LE(c,o+n+2);a.writeUInt16LE(c,0x36200+i*2);}a.writeUInt16LE(crc(a.subarray(0x36200,0x362b4)),0x362c2);a.copy(a,0xc5000,0,0x36300);seal(a).copy(a,0x80034);self(a,0x80000).copy(a,0x80054);return a;}
function verify(a){a=Buffer.from(a);for(const base of [0,0xc5000]){for(const [i,[o,n]] of B.entries()){const c=crc(a.subarray(base+o,base+o+n));assert.equal(c,a.readUInt16LE(base+o+n+2));assert.equal(c,a.readUInt16LE(base+0x36200+i*2));}assert.equal(crc(a.subarray(base+0x36200,base+0x362b4)),a.readUInt16LE(base+0x362c2));}assert(a.subarray(0,0x36300).equals(a.subarray(0xc5000,0xfb300)));const ext=[0x80000,0xa0000].find(o=>a.subarray(o,o+8).toString()==='B2DEXEXT'&&a.readUInt32LE(o+20)===a.readUInt32LE(0x362b4)&&seal(a).equals(a.subarray(o+52,o+84)));assert(ext);assert(self(a,ext).equals(a.subarray(ext+84,ext+116)));for(let i=0;i<40;i++){const o=i<24?4+i*40:0x35f00+(i-24)*40;const n=a.subarray(o,o+40).toString('utf16le').split('\uffff')[0];assert.equal(n,names[i]);}}
// Independent PK5 encoder for synthetic records. PID <8192 selects ABCD order.
function pk(dex,serial,shiny=false,egg=false,form=0){const p=Buffer.alloc(136),pid=serial%8191+1;p.writeUInt32LE(pid);p.writeUInt16LE(ids.get(dex)??4094,8);p.writeUInt16LE(shiny?pid:pid^64,12);p.writeUInt32LE(serial+100,16);p.writeUInt32LE(egg?0x40000000:0,56);p[64]=form<<3;let c=0;for(let i=8;i<136;i+=2)c=(c+p.readUInt16LE(i))&65535;p.writeUInt16LE(c,6);let seed=c;for(let i=8;i<136;i+=2){seed=(Math.imul(seed,0x41c64e6d)+0x6073)>>>0;p.writeUInt16LE(p.readUInt16LE(i)^(seed>>>16),i);}return p;}
function fixture(records,dsv=false){const a=Buffer.alloc(0x100000+(dsv?122:0));a.write('B2DEXNAV',0xc0000);a.writeUInt16LE(2,0xc0008);a.write('B2DEXEXT',0x80000);a.writeUInt16LE(1,0x80008);a.writeUInt16LE(128,0x8000a);a.writeUInt32LE(4096,0x8000c);a.writeUInt32LE(4096,0x80010);a.writeUInt32LE(7,0x80014);a.writeUInt32LE(7,0x362b4);a.fill(0x45,0x18400,0x18420);a.fill(0x88,0x80080+0xa00,0x80080+0xa10);for(const [i,r] of records)r.copy(a,pos(i));if(dsv){a.fill(0x37,0x100000);a.write('|-DESMUME SAVE-|',a.length-16);}return finalize(a);}
const rawBag=a=>Array.from({length:1200},(_,i)=>Buffer.from(a.subarray(pos(i),pos(i)+136)).toString('hex')).sort();
const bytesAt=(a,i)=>Buffer.from(a.subarray(pos(i),pos(i)+136));
async function test(a){const before=digest(a),out=await E.prepare(a,map),b=Buffer.from(out.bytes);assert.equal(digest(a),before);verify(b);assert.deepEqual(rawBag(a),rawBag(b),'Every 136-byte record (including empty markers) preserved');assert.deepEqual(b.subarray(0x18400,0x18e00),a.subarray(0x18400,0x18e00));assert.deepEqual(b.subarray(0x18e00,0x19400),a.subarray(0x18e00,0x19400));assert.deepEqual(b.subarray(0x100000),a.subarray(0x100000));return out;}
let a=fixture([[0,pk(1025,1)],[1,pk(19,2)],[2,pk(650,3)],[700,pk(19,4,true,false,1)],[1199,pk(1,5,false,true)],[1198,pk(19,6,true)],[400,pk(19,7,false,false,1)],[401,pk(555,8,false,false,3)],[402,pk(555,9,true,false,2)]],true);
let r=await test(a);assert.equal(r.summary.unique,5);assert.equal(r.summary.shiny,3);assert.equal(r.summary.extras,4);assert.equal(r.layout[ix(19)].shiny,true);assert.equal(r.layout[ix(19,1)].form,1);assert(r.layout[ix(19,1)].shiny);assert.equal(r.layout[ix(650)].id,ids.get(650));assert.equal(r.layout[ix(1025)].dex,1025);assert.equal(r.layout[ix(555,2)].form,2);assert.equal(r.layout[0],null);assert(bytesAt(r.bytes,ix(19,1)).equals(pk(19,4,true,false,1)));assert.equal(ix(19,1),ix(19)+1);
assert.deepEqual(r.boxNames,names);assert.deepEqual(r.targets,map);
const extraStart=1110, dedicated=90;
function assertExtraPriority(out){const count=out.summary.extras;assert.equal(out.layout.slice(extraStart).filter(Boolean).length,Math.min(count,dedicated));assert(out.layout.slice(extraStart,extraStart+Math.min(count,dedicated)).every(Boolean));assert.equal(out.layout.slice(limit,extraStart).filter(Boolean).length,Math.min(Math.max(0,count-dedicated),capacity-dedicated));assert(out.layout.slice(limit,limit+Math.min(Math.max(0,count-dedicated),capacity-dedicated)).every(Boolean));assert.equal(out.layout.slice(0,limit).filter(m=>m?.overflow).length,Math.max(0,count-capacity));}
assertExtraPriority(r);
const sav=E.exportBytes(r.bytes,'sav'),dsv=E.exportBytes(r.bytes,'dsv');assert.equal(sav.length,1048576);assert.equal(dsv.length,1048698);assert.deepEqual(Buffer.from(dsv),Buffer.from(r.bytes));assert.deepEqual(Buffer.from(E.exportBytes(dsv,'sav')),Buffer.from(sav));const converted=E.exportBytes(sav,'dsv');assert.equal(converted.length,1048698);assert.deepEqual(Buffer.from(converted.slice(0,1048576)),Buffer.from(sav));assert.equal(Buffer.from(converted.slice(-16)).toString(),'|-DESMUME SAVE-|');await E.inspect(converted);
console.log('OK: regional identities, Zen alias, shiny priority within form, names, fixed gaps, egg, native ID mapping and legacy export formats.');
// SRM is the raw 1 MiB battery image, not a savestate. Verify all nine conversions.
const srm=E.exportBytes(r.bytes,'srm');assert.equal(srm.length,1048576);assert.deepEqual(Buffer.from(srm),Buffer.from(sav));
const formats=['sav','dsv','srm'];
for(const from of formats){const input=E.exportBytes(r.bytes,from),sorted=await test(Buffer.from(input));for(const to of formats){const output=E.exportBytes(sorted.bytes,to);assert.equal(output.length,to==='dsv'?1048698:1048576);assert.deepEqual(Buffer.from(output.slice(0,1048576)),Buffer.from(sav));verify(Buffer.from(output));await E.inspect(output);}}
console.log('OK: all nine SAV/DSV/SRM conversions, raw SRM bytes and integrity checks.');

r=await test(fixture([]));assert.equal(r.summary.total,0);assert.equal(r.summary.missing,limit);assert(r.layout.every(x=>x===null));
const full=Array.from({length:1200},(_,i)=>{const m=map[i]||map[ix(25)];return [i,pk(m.dex,i+1,i===1199,false,+m.key.split('-')[1])]});r=await test(fixture(full));assert.equal(r.summary.unique,limit);assert.equal(r.summary.extras,capacity);assert.equal(r.summary.overflow,0);assert(r.layout.slice(0,limit).every((m,i)=>m.key===map[i].key));assert(r.layout[ix(25)].shiny);
console.log('OK: empty PC and full 1200-slot PC with exactly 118 extras.');
for(const count of [0,1,29,30,31,89,90,91,117,118,119]){const data=[[0,pk(1025,1)],[1,pk(25,2)],...Array.from({length:count},(_,i)=>[i+2,pk(25,i+3)])];const out=await test(fixture(data));assert.equal(out.summary.extras,count);assertExtraPriority(out);assert.equal(out.layout[ix(1025)].dex,1025);assert.equal(out.layout[ix(25)].dex,25);}
console.log('OK: Extra boxes 38-40 fill first, then 28 spare slots in box 37, then warned overflow; all boundaries verified.');
const overflow=Array.from({length:1200},(_,i)=>[i,pk(i===0?1025:1,i+1,i===1199,i%7===0&&i!==0)]);r=await test(fixture(overflow));assert.equal(r.summary.total,1200);assert.equal(r.summary.unique,2);assert.equal(r.summary.overflow,limit-2);assert.equal(r.layout[0].shiny,true);assert.equal(r.layout[ix(1025)].dex,1025);assert.equal(r.layout.filter(m=>m?.overflow).length,limit-2);assert(r.layout.every(Boolean));
console.log('OK: near-maximum overflow, no overwrites of selected species, no loss.');
r=await test(fixture(Array.from({length:1200},(_,i)=>[i,pk(1,i+1,false,true)])));assert.equal(r.summary.unique,0);assert.equal(r.summary.overflow,limit);assert(r.layout.every(m=>m.egg));assert.equal(r.layout.filter(m=>m.overflow).length,limit);
console.log('OK: maximum overflow, 1200 eggs retained.');
r=await test(fixture(Array.from({length:capacity+3},(_,i)=>[i,pk(i===0?1025:1,i+1)])));assert.equal(r.summary.overflow,1);assert.equal(r.layout[limit-2].overflow,true);assert.equal(r.layout[limit-1].dex,1025);
let invalid=fixture([[0,pk(1,1)]]);invalid[0x400+100]^=1;invalid[0xc5400+100]^=1;await assert.rejects(E.prepare(invalid,map),/integrity/);
invalid=fixture([[0,pk(1,1)]]);invalid[0x80034]^=1;await assert.rejects(E.prepare(invalid,map),/integrity/);
invalid=fixture([[0,pk(1,1)]]);invalid[0x80054]^=1;await assert.rejects(E.prepare(invalid,map),/integrity/);
invalid=fixture([[0,pk(99999,1)]]);await assert.rejects(E.prepare(invalid,map),/record/);
invalid=fixture([[0,pk(1,1)]]);invalid[0x400+10]^=1;finalize(invalid);await assert.rejects(E.prepare(invalid,map),/record/);
await assert.rejects(E.prepare(Buffer.alloc(524288),map),/format/);await assert.rejects(E.prepare(fixture([]),map.slice(1)),/mapping/);
console.log('OK: corrupt CRC, binding, self hash, unknown species, corrupt PK5, wrong format and incomplete mapping rejected.');
// Optional real saves: use the existing independent profile reader and compare all
// non-position evidence, team stats, exact Pokémon records and every box name.
for(const f of process.argv.slice(2)){const a=fs.readFileSync(f),start=performance.now(),before=R.read(a,known),out=await test(a),after=R.read(out.bytes,known);assert.equal(before.boxesRead,40);assert.equal(after.boxesRead,40);assertExtraPriority(out);assert.equal(before.unrecognized,0);assert.equal(after.unrecognized,0);assert.equal(before.boxMons.length+before.boxEggs.length,out.summary.total);assert.equal(after.boxMons.length+after.boxEggs.length,out.summary.total);assert.deepEqual(after.boxNames,Array.from({length:40},(_,i)=>names[i]));const skip=new Set(['boxNames','boxMons','boxEggs','planEggs']);for(const key of Object.keys(before)){if(skip.has(key))continue;if(['heldItemIds','present','shinyForms'].includes(key))assert.deepEqual([...before[key]].sort(),[...after[key]].sort(),key);else assert.deepEqual(before[key],after[key],key);}const normalized=a=>a.map(({box,slot,...m})=>JSON.stringify(m)).sort();assert.deepEqual(normalized(before.boxMons),normalized(after.boxMons));assert.deepEqual(normalized(before.planEggs),normalized(after.planEggs));for(const m of after.boxMons){const i=m.box*30+m.slot;assert.equal(out.layout[i].key,m.key);assert.equal(out.layout[i].shiny,m.shiny);}
 const uniqueNational=new Set([...before.boxMons,...before.partyMons].map(m=>D.mons.find(x=>x.k===`${m.id}-0`)?.d)).size;assert.equal(profileCount.livingCount(before),uniqueNational);assert.equal(profileCount.livingCount(after),uniqueNational);
 console.log('OK real',f,'national owned='+uniqueNational,JSON.stringify(out.summary),`${Math.round(performance.now()-start)} ms including independent validation and readback`);}
console.log('PASS Living Dex V2.4');
