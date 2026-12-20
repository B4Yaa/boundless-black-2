/* BB2 Living Dex: independent binary implementation based on the documented BB2
 * layout and integrity format (Landeel, BB2-Standalone-Save-Editor/src/save5.py).
 * All operations work on copies; no emulator or filesystem write access. */
(function(root){'use strict';
const RAW=0x100000, COPY=[0,0xc5000], SPAN=0x36300, TABLE=0x36200, COUNTER=0x362b4, TABLECRC=0x362c2, N=1025, SLOTS=1200, SIZE=136;
const blocks=[[0,0x3e0],...Array.from({length:24},(_,i)=>[0x400+i*0x1000,0xff0]),
 [0x18400,0x9ec],[0x18e00,0x534],[0x19400,0xb0],[0x19500,0xa8],[0x19600,0x1338],[0x1aa00,0x7c4],[0x1b200,0xd54],[0x1c000,0x94],[0x1c100,0x658],[0x1c800,0xa94],[0x1d300,0x1ac],[0x1d500,0x3ec],[0x1d900,0x5c],[0x1da00,0x1e0],[0x1dc00,0xa8],[0x1dd00,0x460],[0x1e200,0x1400],[0x1f700,0x2a4],[0x1fa00,0xe0],[0x1fb00,0x34c],[0x1ff00,0x4e0],[0x20400,0xf8],[0x20500,0x2fc],[0x20800,0x94],[0x20900,0x35c],[0x20d00,0x1d4],[0x20f00,0x1e0],[0x21100,0xf0],[0x21200,0x1b4],[0x21400,0x4dc],[0x21900,0x34],[0x21a00,0x3c],[0x21b00,0x1ac],[0x21d00,0xb90],[0x22900,0xac],[0x22a00,0x850],[0x23300,0x284],[0x23600,0x10],[0x23700,0xa8],[0x23800,0x16c],[0x23a00,0x80],[0x23b00,0xfc],[0x23c00,0x16a8],[0x25300,0x498],[0x25800,0x60],[0x25900,0xfc],[0x25a00,0x3e4],[0x25e00,0xf0],...Array.from({length:16},(_,i)=>[0x25f00+i*0x1000,0xff0]),[0x35f00,0x290]];
// Guard against accidental layout edits. (See test fixture and independent map.)
if(blocks.length!==90)throw Error('Invalid BB2 layout');
const view=a=>new DataView(a.buffer,a.byteOffset,a.byteLength), equal=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
const fail=(code,detail='')=>{throw Object.assign(new Error(code+(detail?': '+detail:'')),{code,detail});};
const ascii=(a,o,n)=>String.fromCharCode(...a.subarray(o,o+n));
const crcTable=Uint16Array.from({length:256},(_,i)=>{let c=i<<8;for(let j=0;j<8;j++)c=((c<<1)^((c&0x8000)?0x1021:0))&65535;return c;});
function crc(a){let c=65535;for(const b of a)c=((c<<8)^crcTable[(c>>>8)^b])&65535;return c;}
const hex=a=>Array.from(a,x=>x.toString(16).padStart(2,'0')).join('');
const join=parts=>{const out=new Uint8Array(parts.reduce((n,a)=>n+a.length,0));let o=0;for(const a of parts){out.set(a,o);o+=a.length;}return out;};
const hash=async a=>new Uint8Array(await root.crypto.subtle.digest('SHA-256',a));
function boxOffset(i){return i<24?0x400+i*0x1000:0x25f00+(i-24)*0x1000;}
function slotOffset(i){return boxOffset(Math.floor(i/30))+(i%30)*SIZE;}
function nameOffset(i){return i<24?4+i*40:0x35f00+(i-24)*40;}
function catalogue(entries){
 const targets=entries.map(e=>({key:e.key,dex:e.dex}));const keys=new Set(targets.map(e=>e.key));
 if(targets.length!==1082||keys.size!==targets.length||targets.some(e=>!/^\d+-\d+$/.test(e.key)||!Number.isInteger(e.dex)||e.dex<1||e.dex>N))fail('mapping');
 const bases=targets.filter(e=>e.key.endsWith('-0')),m=mapping(bases.map(e=>[Number(e.key.split('-')[0]),e.dex]));
 if(targets.some(e=>m.get(Number(e.key.split('-')[0]))!==e.dex))fail('mapping');
 targets.sort((a,b)=>a.dex-b.dex||Number(a.key.split('-')[1])-Number(b.key.split('-')[1]));
 return {targets,m,keys};
}
function identity(r,keys){if(r.egg)return null;const k=r.key||`${r.id}-${r.form||0}`;return k==='555-3'?'555-2':keys.has(k)?k:`${r.id}-0`;}
function boxName(i,targets){
 const first=targets[i*30],last=targets[Math.min(i*30+29,targets.length-1)];
 const label=first?`${first.dex}-${last.dex}`:`Extra ${i-Math.ceil(targets.length/30)+1}`;
 return `${i+1} | ${label}`;
}
function putName(a,base,i,targets){const s=boxName(i,targets),o=base+nameOffset(i),v=view(a);for(let j=0;j<20;j++)v.setUint16(o+j*2,j<s.length?s.charCodeAt(j):65535,true);}
async function mainHash(a,base){const p=[new TextEncoder().encode('B2DEX-native-v2\0')];blocks.forEach(([o,n],i)=>{const h=new Uint8Array(8),v=view(h);v.setUint32(0,i,true);v.setUint32(4,n,true);p.push(h,a.subarray(base+o,base+o+n));});p.push(a.subarray(base+TABLE,base+TABLE+0xc4));return hash(join(p));}
async function selfHash(a,s,n){const h=a.slice(s,s+128);h.fill(0,0x54,0x74);return hash(join([h,a.subarray(s+128,s+128+n)]));}
function validateBlocks(a,b){const v=view(a);return crc(a.subarray(b+TABLE,b+TABLE+180))===v.getUint16(b+TABLECRC,true)&&blocks.every(([o,n],i)=>{const c=crc(a.subarray(b+o,b+o+n));return c===v.getUint16(b+o+n+2,true)&&c===v.getUint16(b+TABLE+2*i,true);});}
async function inspect(a){
 if(!(a instanceof Uint8Array)||!(a.length===RAW||a.length===RAW+122&&ascii(a,a.length-16,16)==='|-DESMUME SAVE-|'))fail('format');
 if(ascii(a,0xc0000,8)!=='B2DEXNAV'||view(a).getUint16(0xc0008,true)!==2)fail('format');
 const v=view(a), candidates=COPY.filter(b=>validateBlocks(a,b));if(!candidates.length)fail('integrity','CRC');
 let base=candidates[0];for(const b of candidates.slice(1))if(((v.getUint32(b+COUNTER,true)-v.getUint32(base+COUNTER,true))|0)>0)base=b;
 const counter=v.getUint32(base+COUNTER,true),matching=[0x80000,0xa0000].filter(s=>ascii(a,s,8)==='B2DEXEXT'&&v.getUint16(s+8,true)===1&&v.getUint16(s+10,true)===128&&v.getUint32(s+16,true)===4096&&v.getUint32(s+20,true)===counter);
 const digest=await mainHash(a,base);let ext=null,length=0;
 for(const s of matching){const n=v.getUint32(s+12,true);if(n<0xa00||n>0x20000-128)continue;if(equal(digest,a.subarray(s+0x34,s+0x54))&&equal(await selfHash(a,s,n),a.subarray(s+0x54,s+0x74))){ext=s;length=n;break;}}
 if(ext===null)fail('integrity','B2DEXEXT');
 // A newer checksummed table with damaged blocks is not silently replaced by an older save.
 for(const b of COPY)if(crc(a.subarray(b+TABLE,b+TABLE+180))===v.getUint16(b+TABLECRC,true)&&((v.getUint32(b+COUNTER,true)-counter)|0)>0)fail('integrity','newer copy');
 // Equal-counter, valid copies must agree; otherwise do not guess which one the game uses.
 for(const b of candidates)if(b!==base&&v.getUint32(b+COUNTER,true)===counter&&!equal(a.subarray(b,b+SPAN),a.subarray(base,base+SPAN)))fail('integrity','different copies');
 return {base,ext,length,counter};
}
const zero=new Uint8Array(SIZE),encryptedEmpty=zero.slice();{let seed=0;const v=view(encryptedEmpty);for(let i=8;i<SIZE;i+=2){seed=(Math.imul(seed,0x41c64e6d)+0x6073)>>>0;v.setUint16(i,seed>>>16,true);}}
// BB2 saves can contain an encrypted zero-species record with a valid checksum
// and residual metadata (observed at box 40/29). Do not erase or reinterpret it.
function emptyRecord(raw){if(equal(raw,zero)||equal(raw,encryptedEmpty))return true;const v=view(raw),chk=v.getUint16(6,true);if(v.getUint32(0,true)!==0||![0,4].includes(v.getUint16(4,true)))return false;let seed=chk,sum=0,species;for(let i=8;i<SIZE;i+=2){seed=(Math.imul(seed,0x41c64e6d)+0x6073)>>>0;const w=v.getUint16(i,true)^(seed>>>16);if(i===8)species=w;sum=(sum+w)&65535;}return species===0&&sum===chk;}
function mapping(entries){const m=new Map(entries);if(m.size!==N||new Set(m.values()).size!==N||[...m].some(([id,n])=>!Number.isInteger(id)||id<1||!Number.isInteger(n)||n<1||n>N))fail('mapping');return m;}
function scan(a,base,m){const records=[],empties=[];for(let i=0;i<SLOTS;i++){const o=base+slotOffset(i),raw=a.slice(o,o+SIZE);if(emptyRecord(raw)){empties.push({raw,index:i});continue;}let mon;try{mon=root.BB2SaveReader.readLiveMon(hex(raw),false,Math.floor(i/30),i%30);}catch{fail('record',`${Math.floor(i/30)+1}/${i%30+1}`);}const dex=m.get(mon.id);if(!dex)fail('record',`${Math.floor(i/30)+1}/${i%30+1} (#${mon.id})`);records.push({raw,index:i,dex,id:mon.id,form:mon.form??0,key:mon.key,egg:!!mon.egg,shiny:!!mon.shiny});}return {records,empties};}
function plan(records,targets,keys=new Set(targets.map(e=>e.key))){const slots=Array(SLOTS).fill(null),extras=[],index=new Map(targets.map((e,i)=>[e.key,i])),limit=targets.length,capacity=SLOTS-limit;
 for(const r of records){const i=index.get(identity(r,keys));if(i===undefined){extras.push(r);continue;}const old=slots[i];if(!old)slots[i]=r;else if((r.shiny&&!old.shiny)||(r.shiny===old.shiny&&r.key===targets[i].key&&old.key!==targets[i].key)){slots[i]=r;extras.push(old);}else extras.push(r);}
 const unique=slots.slice(0,limit).filter(Boolean).length,shiny=slots.slice(0,limit).filter(r=>r?.shiny).length;
 extras.sort((a,b)=>Number(a.egg)-Number(b.egg)||a.dex-b.dex||a.form-b.form||a.index-b.index);
 // Fill the dedicated Extra boxes before using the unused tail of the final numbered box.
 const extraStart=Math.ceil(limit/30)*30, dedicated=SLOTS-extraStart;
 for(let i=0;i<Math.min(extras.length,capacity);i++)slots[i<dedicated?extraStart+i:limit+i-dedicated]=extras[i];
 let j=limit-1;for(const r of extras.slice(capacity)){while(j>=0&&slots[j])j--;if(j<0)fail('capacity');slots[j--]=r;}
 return {slots,summary:{total:records.length,unique,missing:limit-unique,shiny,extras:extras.length,eggs:extras.filter(r=>r.egg).length,overflow:Math.max(0,extras.length-capacity),moved:slots.filter((r,i)=>r&&r.index!==i).length,capacity,limit}};
}
function bag(records){return records.map(r=>hex(r.raw)).sort();}
async function prepare(input,entries){const a=new Uint8Array(input),{targets,m,keys}=catalogue(entries),meta=await inspect(a),{records,empties}=scan(a,meta.base,m),{slots,summary}=plan(records,targets,keys);const result=a.slice(),v=view(result),b=meta.base,changed=new Set([0,89]);const stationary=new Map(empties.filter(e=>!slots[e.index]).map(e=>[e.index,e.raw])),remaining=empties.filter(e=>slots[e.index]).map(e=>e.raw);let e=0;
 for(let i=0;i<SLOTS;i++){const raw=slots[i]?.raw||stationary.get(i)||remaining[e++],o=b+slotOffset(i);if(!raw)fail('verify');if(!equal(raw,result.subarray(o,o+SIZE))){result.set(raw,o);const box=Math.floor(i/30);changed.add(box<24?box+1:73+box-24);}}
 if(e!==remaining.length)fail('verify');for(let i=0;i<40;i++)putName(result,b,i,targets);
 for(const i of changed){const [o,n]=blocks[i],c=crc(result.subarray(b+o,b+o+n));v.setUint16(b+o+n+2,c,true);v.setUint16(b+TABLE+i*2,c,true);}v.setUint16(b+TABLECRC,crc(result.subarray(b+TABLE,b+TABLE+180)),true);
 const main=result.slice(b,b+SPAN);for(const off of COPY)result.set(main,off);
 result.set(await mainHash(result,b),meta.ext+0x34);result.set(await selfHash(result,meta.ext,meta.length),meta.ext+0x54);
 const checked=await inspect(result);if(checked.counter!==meta.counter||!COPY.every(off=>validateBlocks(result,off)))fail('verify');
 const after=scan(result,checked.base,m),beforeBag=bag([...records,...empties]),afterBag=bag([...after.records,...after.empties]);if(beforeBag.length!==afterBag.length||beforeBag.some((r,i)=>r!==afterBag[i]))fail('verify','PK5');
 for(let i=0;i<SLOTS;i++){const raw=result.subarray(checked.base+slotOffset(i),checked.base+slotOffset(i)+SIZE);if(slots[i]&&!equal(raw,slots[i].raw))fail('verify','position');}
 // Assert every non-storage active data block and the full extended payload are identical.
 for(let i=0;i<blocks.length;i++)if(i!==0&&i!==89&&!(i>=1&&i<=24)&&!(i>=73&&i<=88)){const [o,n]=blocks[i];if(!equal(a.subarray(b+o,b+o+n),result.subarray(b+o,b+o+n)))fail('verify','unrelated block');}
 if(!equal(a.subarray(meta.ext+128,meta.ext+128+meta.length),result.subarray(meta.ext+128,meta.ext+128+meta.length))||!equal(a.subarray(RAW),result.subarray(RAW)))fail('verify','extension/footer');
 // Apart from names, retain all metadata in both name blocks (including wallpapers/unlocks).
 for(const idx of [0,89]){const [o,n]=blocks[idx];for(let j=0;j<n;j++){const isName=idx===0?j>=4&&j<4+24*40:j<16*40;if(!isName&&a[b+o+j]!==result[b+o+j])fail('verify','box metadata');}}
 const layout=slots.map((r,i)=>r?{id:r.id,form:r.form,key:r.key,dex:r.dex,egg:r.egg,shiny:r.shiny,overflow:i<targets.length&&identity(r,keys)!==targets[i].key}:null);
 return {bytes:result,summary,layout,targets,boxNames:Array.from({length:40},(_,i)=>boxName(i,targets))};
}
// DeSmuME footer for a 1 MiB raw BB2 flash save; existing DSV footer is retained verbatim.
function exportBytes(input,format){const a=new Uint8Array(input);if(format==='sav'||format==='srm')return a.slice(0,RAW);if(format!=='dsv')fail('format');if(a.length===RAW+122)return a.slice();if(a.length!==RAW)fail('format');const out=new Uint8Array(RAW+122);out.set(a);const text=new TextEncoder().encode('|<--Snip above here to create a raw sav by excluding this DeSmuME savedata footer:');out.set(text,RAW);const v=view(out);[RAW,RAW,7,3,RAW,0].forEach((n,i)=>v.setUint32(RAW+82+i*4,n,true));out.set(new TextEncoder().encode('|-DESMUME SAVE-|'),RAW+106);return out;}
root.BB2LivingDex=Object.freeze({prepare,plan,inspect,boxName,catalogue,exportBytes});
})(typeof self==='undefined'?globalThis:self);
