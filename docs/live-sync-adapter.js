/* BB2 1.0.10, 1.1.0 and 1.1.1 read-only live adapter. No file synthesis, no persistent union. */
(function(root){'use strict';
const bytes=(h,n)=>{if(typeof h!=='string'||h.length!==n*2||!/^[a-f0-9]+$/i.test(h))throw Error('Invalid live layout');const a=new Uint8Array(n);for(let i=0;i<n;i++)a[i]=parseInt(h.slice(i*2,i*2+2),16);return a;};
const word=(a,o)=>a[o]+256*a[o+1],long=(a,o)=>word(a,o)+65536*word(a,o+2),bit=(a,i)=>!!(a[i>>>3]&(1<<(i&7))),pop=n=>n.toString(2).replace(/0/g,'').length;
function fields(x){
 if(x?.status!=='live'||!['bb2-1010-layout-v1','bb2-110-layout-v1','bb2-111-layout-v1'].includes(x.layout)||typeof x.session!=='string'||!Number.isSafeInteger(x.seq)||x.seq<0)throw Error('Unsupported live snapshot');
 const std=bytes(x.standard,0x4de),rg=bytes(x.regional,0x180),rw=bytes(x.regionalWork,0x240),ext=bytes(x.flags,0x80),ew=bytes(x.extendedWork,0x100),misc=bytes(x.misc,0xf0),pos=bytes(x.position,0xa8),id=bytes(x.identity,20);
 let name='';for(let i=0;i<16;i+=2){const n=word(id,i);if(!n||n===65535)break;name+=String.fromCharCode(n);}if(!name||/[\u0000-\u001f\u007f\ufffd]/.test(name)||![0,1].includes(x.gender))throw Error('Invalid trainer');
 const flags={},variables={};const bits=(a,start,n)=>{for(let i=0;i<n;i++)flags[start+i]=bit(a,i);};const words=(a,start,n)=>{for(let i=0;i<n;i++)variables[start+i]=word(a,i*2);};
 bits(std.subarray(0x35e),0,3064);bits(ext,0x3000,1024);bits(rg,0x3400,3072);words(std,0x4000,431);words(ew,0x5000,128);words(rw,0x5100,256);if(x.highWork)words(bytes(x.highWork,0x80),0x5080,64);
 const unys=[],johto=[],wins=std.subarray(0x35e);for(let i=1;i<=1271;i++){if(bit(wins,i+1520))unys.push(i);if(bit(rw,i+3096))johto.push(i);}
 const unovaMask=misc[4],johtoMask=Array.from({length:8},(_,i)=>flags[0x3f62+i]?1<<i:0).reduce((a,b)=>a|b,0);
 return {name,trainerId:word(id,16),identity:JSON.stringify([name,long(id,16),x.gender]),flags,variables,unys,johto,unovaMask,johtoMask,map:word(pos,4)};
}
function story(x,G){const f=fields(x),{flags,variables,unovaMask,johtoMask}=f;const m={unovaMask,johtoMask,firstLeague:flags[2400],ghetsis:flags[885],school:flags[12432],issues:[]};let n=0;while(n<8&&(unovaMask&(1<<n)))n++;m.unovaChapter=m.firstLeague?{status:unovaMask===255?'milestone-only':'inconsistent',chapter:unovaMask===255?'post-unova-league':null}:unovaMask!==((1<<n)-1)?{status:'inconsistent',chapter:null}:{status:'milestone-only',chapter:n===8?(m.ghetsis?'unova-league':'unova-final-plasma'):`unova-badge-${n+1}`};
 const members=[...x.party,...x.eggs.filter(m=>m.box===0)].map(m=>({species:m.id,egg:!!m.egg,hp:m.hp||0,maxHp:m.maxHp||0,moves:m.moves||[]}));const complete=x.partyComplete&&members.length===x.partyCount;
 const context={map:f.map<G.zones.length?f.map:null,members:complete?members:null,partyCount:complete?members.length:null,xerneas:complete?members.some(m=>m.species===1000&&!m.egg):null,battleReady:complete?members.filter(m=>!m.egg&&m.hp>0&&m.hp<=m.maxHp).length:null};
 return {...f,guide:G.inspectState({flags,variables,issues:[]},m,context)};
}
// Only positive inventory quantities are evidence; no cross-session union.
// The bridge exposes the complete bag as well as classified pockets.
function liveMachineEvidence(x){
 const ids=a=>Array.isArray(a)?a.filter(id=>Number.isInteger(id)&&id>0&&id<1536):[];
 const liveBagIds=Object.entries(x.bag&&typeof x.bag==='object'&&!Array.isArray(x.bag)?x.bag:{}).filter(([id,qty])=>/^[1-9][0-9]*$/.test(id)&&Number(id)<1536&&Number.isInteger(qty)&&qty>0&&qty<=9999).map(([id])=>Number(id));
 const max=['bb2-110-layout-v1','bb2-111-layout-v1'].includes(x.layout)?99:24;
 const extra=new Set(ids(x.extraTmIds).filter(id=>id>=1024&&id<1024+max));
 // Fallback to the actual live bitmap when the bridge's derived list is incomplete.
 if(typeof x.extraTm==='string'&&/^[a-f0-9]{128}$/i.test(x.extraTm)){
  const bitmap=bytes(x.extraTm,0x40);for(let i=0;i<max;i++)if(bit(bitmap,i))extra.add(1024+i);
 }
 return {tmBagIds:ids(x.tmBagIds),extraTmIds:[...extra],liveBagIds};
}
// The watch client only shares unchanged box records. Check the source
// fields as well for callers that mutate their own snapshots in place.
const decodedBoxes=new WeakMap();
function readMember(R,m,party){
 if(party)return R.readLiveMon(m.raw,true,m.box-1,m.slot-1);
 const prev=decodedBoxes.get(m);
 if(prev&&prev.read===R.readLiveMon&&prev.raw===m.raw&&prev.box===m.box&&prev.slot===m.slot)return prev.mon;
 const mon=R.readLiveMon(m.raw,false,m.box-1,m.slot-1);
 decodedBoxes.set(m,{read:R.readLiveMon,raw:m.raw,box:m.box,slot:m.slot,mon});
 return mon;
}
function profile(x,known,R){const f=fields(x),{flags,variables,unovaMask,johtoMask}=f;const dex=bytes(x.dex,0x9a),vanilla=(x.vanillaDex||[]).map(h=>bytes(h,82)),seenArrays=(x.seenDex||[]).map(h=>bytes(h,0x9a));if(seenArrays.length!==4||vanilla.length!==5)throw Error('Incomplete Pokédex');
 const caught=[...known].filter(i=>i<=649?bit(vanilla[0],i-1):i<dex.length*8&&bit(dex,i)),caughtSet=new Set(caught),seen=[...known].filter(i=>caughtSet.has(i)||(i<=649?vanilla.slice(1).some(a=>bit(a,i-1)):seenArrays.some(a=>i<a.length*8&&bit(a,i))));
 if(!Array.isArray(x.party)||!Array.isArray(x.boxes)||!Array.isArray(x.eggs)||x.party.length>6||x.boxes.length>1200||x.eggs.length>1206||![24,40].includes(x.boxesRead)||typeof R.readLiveMon!=='function')throw Error('Update BB2 Live Sync');
 const partyMons=[],boxMons=[],boxEggs=[],planEggs=[],present=new Set(),shinySpecies=new Set(),shinyForms=new Set(),heldItemIds=new Set(),slots=new Set();let unrecognized=x.invalidBoxSlots||0;
 for(const m of [...x.party,...x.boxes,...x.eggs]){const party=m.box===0;if(!Number.isInteger(m.box)||m.box<0||m.box>x.boxesRead||!Number.isInteger(m.slot)||m.slot<1||m.slot>(party?6:30)||slots.has(m.box+':'+m.slot))throw Error('Invalid live slot');slots.add(m.box+':'+m.slot);const mon=readMember(R,m,party);if(mon.id!==m.id||!!mon.egg!==!!m.egg)throw Error('Inconsistent live Pokémon');if(mon.egg){if(mon.key&&known.has(mon.id))planEggs.push({key:mon.key,box:m.box-1,slot:m.slot-1});if(!party)boxEggs.push({box:m.box-1,slot:m.slot-1});continue;}if(!known.has(mon.id)){unrecognized++;continue;}present.add(mon.key);if(mon.shiny){shinySpecies.add(mon.id);shinyForms.add(mon.key);}if(mon.heldItem>0)heldItemIds.add(mon.heldItem);if(party){if(m.battleValid===true)partyMons.push(mon);}else boxMons.push(mon);}
 partyMons.sort((a,b)=>a.slot-b.slot);boxMons.sort((a,b)=>a.box-b.box||a.slot-b.slot);
 const firstLeague=flags[2400],ghetsis=flags[885],badge=i=>!!(unovaMask&(1<<i));
 const storyEvents={rivalPavonnay:flags[0x2e9],rivalRanch:variables[0x40a7]>=1&&variables[0x40a7]<=5,rivalVaguelone:variables[0x40cd]===1,rivalVictoryRoad:variables[0x4124]===1,ghetsis,firstLeague,shadowItemCollected:flags[0x52b],plasmaFinal:ghetsis,colressFinal:variables[0x40f3]===3||ghetsis,sewers:badge(2)||firstLeague,driftveilFrigate:badge(5)||firstLeague,lacunos:badge(6)||firstLeague,opelucid:badge(7)||firstLeague};
 // Live RAM has no Hall counter. Use the same room and first-title rules as the save.
 Object.assign(storyEvents,R.unovaRematch(firstLeague,flags,f.map));
 const playTime=x.playValid&&Number.isInteger(x.playSeconds)&&x.playSeconds>=0?{hours:Math.floor(x.playSeconds/3600),minutes:Math.floor(x.playSeconds/60)%60,seconds:x.playSeconds%60}:null;
 const towerBytes=['bb2-110-layout-v1','bb2-111-layout-v1'].includes(x.layout)&&typeof x.tower==='string'&&/^[a-f0-9]{46}$/i.test(x.tower)?bytes(x.tower,23):null;
 const tower=towerBytes?R.towerProgress(towerBytes.subarray(0,20),towerBytes[20],towerBytes[21],towerBytes[22]):null;
 return {live:true,tower,liveLayout:x.layout,trainer:f.name,trainerId:f.trainerId,shadowIdentity:f.identity,gender:x.gender,caught,seen,unysBadgeMask:unovaMask,johtoBadgeMask:johtoMask,unysBadges:pop(unovaMask),johtoBadges:pop(johtoMask),schoolBattlesComplete:flags[12432],money:x.moneyValid?x.money:null,playTime,trainerWinsUnys:f.unys,trainerWinsJohto:f.johto,storyEvents,trainerEventFlags:flags,trainerEventVars:variables,trainerReadRevision:'20261213-v110-preview1',itemEventFlags:Object.keys(flags).filter(k=>flags[k]).map(Number),itemEventVars:variables,itemBagIds:x.itemBagIds,...liveMachineEvidence(x),itemReadRevision:'20261220-items2',itemBagRead:true,heldItemIds:[...heldItemIds],present:[...present],confirmed:[...present],shinySpecies:[...shinySpecies],shinyForms:[...shinyForms],partyMons,boxMons,boxEggs,planEggs,boxesRead:x.boxesRead,partyRead:x.partyComplete,unrecognized,file:'Live Sync',fileModifiedAt:Date.now()};
}
root.BB2LiveAdapter={fields,story,profile};
})(typeof window==='undefined'?globalThis:window);
