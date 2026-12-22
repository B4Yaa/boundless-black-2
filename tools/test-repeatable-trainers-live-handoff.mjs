import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const src=fs.readFileSync(new URL('../docs/profile.js',import.meta.url),'utf8');
const slice=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i,a);return src.slice(i,j);};
const mapLine=src.match(/^const trainerMap=.*$/m)[0];
const stored=new Map(),events=[];let now=1000, file, timer=0, disconnects=0;
const storage={getItem:k=>stored.get(k)??null,setItem:(k,v)=>stored.set(k,v)};
const make=(id=123,wins=[],caught=[])=>({trainer:'Test',trainerId:123,shadowIdentity:JSON.stringify(['Test',id,0]),gender:0,trainerWinsUnys:wins,trainerWinsJohto:[],caught,seen:caught,present:[],shinySpecies:[],shinyForms:[],partyMons:[],boxMons:[],boxesRead:40,partyRead:true,unysBadgeMask:0,trainerReadRevision:'20261211-celestial1'});
const ctx=vm.createContext({localStorage:storage,Date:{now:()=>now},console,Uint8Array,CustomEvent:class{constructor(type,opts){this.type=type;this.detail=opts.detail;}},setTimeout:()=>++timer,clearTimeout(){},BB2_T:x=>x,BB2_I18N:{t:x=>x},document:{hidden:false},confirm:()=>true,window:{bb2Profile:{},BB2SaveReader:{advanceShadowTracker:(d,old)=>old||null},BB2LiveAdapter:{profile:x=>({...x.decoded,live:true,fileModifiedAt:now})},dispatchEvent:e=>events.push(e)},make,readFile:()=>file,disconnect:()=>disconnects++});
vm.runInContext(`const KEY='profile';let state={imported:null,badgeProfiles:{},huntClaims:{}},latestSave=null,liveSession=null,storageOK=true;const known=new Set(),validKeys=x=>[...new Set(x||[])],validSpecies=validKeys;const badgeProfileKey=x=>x.shadowIdentity;const reconcileHuntShinies=()=>{};const refresh=()=>{};const updateButtons=()=>{};const ensureSaveReader=async()=>{};const isSaveName=()=>true,isSaveSize=()=>true,decodeSave=f=>f.decoded;const error={hidden:true};const rememberFile=async()=>{};const activeMessage=()=>'';let syncMode='active',syncRevision=0,syncTimer=null,candidate=null,applied=null,manualBusy=false,choosing=false,pendingRead=false,syncRemembered=true,firstConsent=false;const POLL=2000;let handle={name:'test.sav',queryPermission:async()=> 'granted',getFile:async()=>readFile()};function syncUI(mode){syncMode=mode;}function pauseSync(){syncRevision++;candidate=null;applied=null;syncMode='paused';}function disconnectSync(){disconnect();handle=null;}const bossRules=new Map(),gymBadgeFallback=new Map(),storyBadgeFallback=new Map(),workerQuestFlags=new Map();\n`+mapLine+'\n'+slice('const breederKeys=','// Completion credit for story-only opponents')+slice('function persist(){','const icons=')+slice('function sameTrainerIdentity','// Read-only file handle')+slice('function sameBytes','function connectHandle')+slice('// Live data stays an ephemeral overlay','if(!location.hash')+`\nconst api=window.bb2Profile;api.getLatestSave=()=>latestSave&&(!liveSession?.snapshot||sameTrainerIdentity(latestSave.decoded,state.imported))?latestSave:null;globalThis.test={api,keys:[...breederKeys],rememberBreederWins,isTrainerDefeated,pollSave,applySave,display:()=>state.imported,session:()=>liveSession,handle:()=>handle,mode:()=>syncMode,resetCache:()=>breederCache.clear(),setState:x=>{state.imported=x;},resume:()=>{syncMode='active';applied=null;candidate=null;firstConsent=true;}};`,ctx);
const t=ctx.test,keys=Array.from(t.keys);assert.equal(keys.length,6);const ids=[296,299,752,302,303,333];
const ordinary='trainer:route-20:gamin-morgan:1';
t.setState(make(123,[...ids,164]));t.rememberBreederWins(t.display());for(const k of keys)assert(t.isTrainerDefeated(k),k);assert(t.isTrainerDefeated(ordinary));
t.setState(make(123));t.resetCache();for(const k of keys)assert(t.isTrainerDefeated(k),k);assert(!t.isTrainerDefeated(ordinary));
t.setState(make(456));for(const k of keys)assert(!t.isTrainerDefeated(k),k);t.setState(null);for(const k of keys)assert(!t.isTrainerDefeated(k),k);
console.log('PASS: all six breeders persist after flag reset and cache reload; ordinary trainer and other full trainer ID remain separate.');
function setFile(modified,decoded,byte){file={name:'test.sav',size:1048576,lastModified:modified,decoded,arrayBuffer:async()=>Uint8Array.of(byte).buffer};}
async function poll(){await t.pollSave();await t.pollSave();}
setFile(900,make(123,[],[1]),1);await poll();assert.equal(t.display().caught.length,1);const original=t.handle();assert(await t.api.beginLive());assert.equal(t.handle(),original);assert.equal(disconnects,0);assert.equal(t.display().caught.length,1);
now=2000;const live={decoded:make(123,[303],[1,2]),emulator:'DeSmuME'};assert(t.api.applyLive(live));assert.equal(t.display().caught.length,2);assert(t.isTrainerDefeated(keys.find(k=>k.includes('evelyne'))));
// A changed but old file must update only the disk layer, not the live view.
now=2100;setFile(1500,make(123,[],[1]),2);await poll();assert.equal(t.display().caught.length,2);assert.equal(t.api.getLatestSave().file.lastModified,1500);assert.equal(JSON.parse(stored.get('profile')).imported.caught.length,1);assert.equal(events.at(-1).type,'bb2-save-applied');
t.api.waitLive();assert.equal(t.display().caught.length,2);assert(t.session().waiting);assert(!t.api.applyLive({decoded:make(456,[],[9])}));assert.equal(t.display().caught.length,2);
t.api.endLive();assert.equal(t.session().active,false);assert.equal(t.display().caught.length,2);assert.equal(t.handle(),original);await poll();assert.equal(t.display().caught.length,2);
now=2200;setFile(1900,make(123,[],[1]),3);await poll();assert.equal(t.display().caught.length,2);assert(t.session());
now=3000;setFile(2900,make(123,[],[1,2]),4);await poll();assert.equal(t.session(),null);assert.equal(t.display().live,undefined);assert.equal(t.display().caught.length,2);assert.equal(t.api.getLatestSave().file.lastModified,2900);assert(t.isTrainerDefeated(keys.find(k=>k.includes('evelyne'))));
console.log('PASS: concurrent real-file polls, old saves, temporary disconnect, stopped Live Sync, unchanged file, new save handoff and real backup bytes.');
// Save during live; if it is newer than the last live snapshot, stop can use it immediately.
assert(await t.api.beginLive());now=4000;assert(t.api.applyLive({decoded:make(123,[],[1,2,3])}));now=4200;setFile(4100,make(123,[],[1,2,3]),5);await poll();assert(t.session().active);t.api.endLive();assert.equal(t.session(),null);assert.equal(t.display().caught.length,3);
// No silent trainer switch while paired, even on an explicit file reconnect.
assert(await t.api.beginLive());now=5000;assert(t.api.applyLive({decoded:make(123,[],[1,2,3,4])}));t.resume();now=5200;setFile(5100,make(456,[],[9]),6);await poll();assert.equal(t.mode(),'paused');assert.equal(t.display().caught.length,4);t.api.endLive();assert(t.session());
// Explicit manual import is authoritative and can intentionally discard pending data.
t.applySave(file,file.decoded,Uint8Array.of(6),true);assert.equal(t.session(),null);assert.equal(t.display().shadowIdentity,make(456).shadowIdentity);for(const k of keys)assert(!t.isTrainerDefeated(k));
console.log('PASS: save while live, different trainer pause, explicit manual override, no cross-profile breeder credit.');

// A newer, verified save must update the visible trainer checklist even if
// the bridge is still paired and waiting for an emulator. An older save must not.
const league=(sequence,wins,iris=false)=>({...make(456),sequence,trainerWinsJohto:wins,hallCount:iris?3:2,
 playTime:{hours:100,minutes:sequence,seconds:0},
 storyEvents:{firstLeague:true,rematchAnis:true,rematchKunz:true,rematchPieris:true,rematchPercila:true,rematchIris:iris}});
const swimmers=[1028,1029,1030,1031,1047,1048,1049,1050,1051,1052,1053,1054];
const missingKey='trainer:route-41:nageur-helmut:1';
const swimmer='trainer:route-41:nageuse-wendy:1';
now=6000;assert(await t.api.beginLive());
assert(t.api.applyLive({session:'a',decoded:league(1,[1047,1053])}));
t.api.waitLive();
now=6100;t.applySave({lastModified:5999},league(0,swimmers),Uint8Array.of(7));
assert(!t.isTrainerDefeated(swimmer));assert(t.session().snapshot);
now=6200;t.applySave({lastModified:6150},league(3,swimmers,true),Uint8Array.of(8));
assert(t.session().active&&t.session().waiting);assert.equal(t.session().snapshot,null);
assert(t.isTrainerDefeated(swimmer));assert(!t.isTrainerDefeated(missingKey));
assert(t.display().storyEvents.rematchIris);
const fresh=league(4,swimmers);fresh.storyEvents={firstLeague:true};
assert(t.api.applyLive({session:'a',decoded:fresh}));
assert(t.display().storyEvents.rematchIris);
assert(!t.api.applyLive({session:'a',decoded:make(789)}));
const rollback=league(0,[]);rollback.storyEvents={firstLeague:true};
assert(t.api.applyLive({session:'a',decoded:rollback}));
assert(!t.display().storyEvents.rematchIris);
assert(!t.isTrainerDefeated(swimmer));
console.log('PASS: waiting bridge accepts newer save, resumes without losing Iris and respects earlier playtime.');

// Live stopped before the last two battles. A fresh save can have the
// exact same modification time as the file linked before pairing.
t.api.endLive();
now=7000;t.applySave({lastModified:6400},league(6,swimmers,true),Uint8Array.of(9),true);
assert(await t.api.beginLive());now=7100;
assert(t.api.applyLive({session:'b',decoded:league(6,swimmers,true)}));
t.api.endLive();
assert(!t.session().active);assert(!t.isTrainerDefeated(missingKey));
now=7200;t.applySave({lastModified:6400},league(6,swimmers,true),Uint8Array.of(10));
assert(t.session(),'unchanged sequence');
now=7300;t.applySave({lastModified:6400},league(5,swimmers,true),Uint8Array.of(11));
assert(t.session(),'older save');
now=7400;t.applySave({lastModified:6400},league(7,[...swimmers,1045,1046],true),Uint8Array.of(12));
assert.equal(t.session(),null);
const waterKeys=JSON.parse(mapLine.split('Object.entries(')[1].split('))')[0]);
const routes=Object.keys(waterKeys).filter(key=>/^trainer:route-4[01]:/.test(key));
assert.equal(routes.length,14);
assert(routes.every(t.isTrainerDefeated));
console.log('PASS: Live off, older/unchanged files ignored, newer save with stale mtime takes both routes to 100%.');

// Exercise the browser protocol without timers, external requests or a real token.
const clientSource=fs.readFileSync(new URL('../docs/live-sync-client.js',import.meta.url),'utf8');
for(const lang of ['fr','en','it','es','ja']){
 const buttons=[],pending=[],applied=[],delays=new Map(),listeners={};
 let waits=0,ended=0,n=0;
 function el(tag){
  const element={dataset:{},setAttribute(){},append(){},after(){},addEventListener(k,f){this[k]=f;}};
  if(tag==='button')buttons.push(element);
  return element;
 }
 const profile={hasUnknownLiveSpecies:ids=>ids.includes(9999),beginLive:async()=>true,endLive:()=>ended++,waitLive:()=>waits++,applyLive(x,light){applied.push({x,light});return true;}};
 const response=(data,status=200)=>({ok:status<300,status,json:async()=>data});
 const c=vm.createContext({
  window:{bb2Profile:profile,BB2_LANG:lang},document:{baseURI:'https://example.test/',querySelector:el,createElement:el,addEventListener(k,f){listeners[k]=f;}},
  URL,AbortController,AbortSignal,console,setTimeout(f,ms){delays.set(++n,{f,ms});return n;},clearTimeout(i){delays.delete(i);},
  async fetch(url,options){
   if(url.includes('unpair'))return response(null,204);
   if(url.includes('pair?'))return response({token:'a'.repeat(64)});
   assert(!url.includes('a'.repeat(64)));
   assert.equal(options.headers.Authorization,'Bearer '+'a'.repeat(64));
   return new Promise((resolve,reject)=>pending.push({resolve,reject,options}));
  }
 });
 vm.runInContext(clientSource,c);
 const flush=()=>new Promise(resolve=>setImmediate(resolve));
 async function reply(x,status){
  assert.equal(pending.length,1);
  pending.shift().resolve(response(x,status));await flush();
 }
 await buttons[0].click();await flush();
 const full={session:'a',status:'live',identity:'trainer1',gender:0,layout:'test',emulator:'DeSmuME',
  party:[{id:2}],partyComplete:true,partyCount:1,eggs:[],boxes:[{id:1}],boxesRead:40,invalidBoxSlots:0,revision:1,seq:1};
 await reply({...full});
 assert.equal(pending[0].options.headers['If-None-Match'],'"1"');
 await reply(null,204);
 await reply({session:'a',status:'live',revision:2,seq:2,update:{position:'00'.repeat(168),misc:'00'.repeat(240),money:42,playSeconds:60}});
 assert(applied[1].light);assert.equal(applied[1].x.money,42);assert.equal(applied[1].x.boxes,full.boxes);
 await reply({...full,seq:3,revision:3,reuseBoxes:true,boxes:null});
 assert.equal(applied[2].x.boxes,full.boxes);
 const session=c.window.BB2LiveSession;
 const grace=()=>[...delays.entries()].filter(([,t])=>t.ms===3000);
 const connected=session.current().detail;
 const living=new Function('livingNational',slice('function livingCount(','const livingTitle=')+';return livingCount;')(new Map([[1,1],[2,2],[3,3]]));
 function count(){
  const x=applied.at(-1).x;
  return living({boxesRead:x.boxesRead,partyRead:x.partyComplete,unrecognized:x.invalidBoxSlots,partyMons:x.party,boxMons:x.boxes});
 }
 assert.equal(count(),2);
 const badParty={...full,party:[],partyComplete:false};
 const badPC={...full,invalidBoxSlots:1,boxes:[]};
 let rev=3;
 const sendPacket=x=>reply({...x,revision:++rev});
 for(const packet of [badParty,badPC,{...full,boxesRead:24},{...full,species:[9999]},{...full,partyCount:2}]){
  await sendPacket({...packet,battle:{active:true,hp:79}});
  assert.equal(grace().length,1);assert.equal(session.current().detail,connected);
  assert.equal(session.current().snapshot.battle.hp,79);assert.equal(count(),2);
  assert.equal(session.current().snapshot.party[0].id,2);
  await sendPacket(full);assert.equal(grace().length,0);assert.equal(count(),2);
 }
 await sendPacket(badPC);
 const [[partialId,partialTimer]]=grace();
 await sendPacket({...badPC,boxes:null,reuseBoxes:true});
 assert.equal(grace()[0][0],partialId);
 await sendPacket({session:'a',status:'live',update:{position:'00'.repeat(168),misc:'00'.repeat(240),money:77,playSeconds:63,battle:{hp:31}}});
 assert.equal(count(),2);assert.equal(applied.at(-1).x.money,77);assert.equal(session.current().snapshot.battle.hp,31);
 await reply(null,204);assert.equal(grace().length,1);
 delays.delete(partialId);partialTimer.f();
 assert.notEqual(session.current().detail,connected);assert.equal(count(),null);
 assert.equal(applied.at(-1).x.boxes.length,0);assert.equal(applied.at(-1).x.battle.hp,31);
 await sendPacket({...full,boxes:[]});assert.equal(count(),1);assert.equal(session.current().detail,connected);
 await sendPacket(full);await sendPacket(badParty);await sendPacket({...badParty,identity:'other'});
 assert.equal(grace().length,0);assert.equal(count(),null);
 await sendPacket(full);await sendPacket({...badPC,session:'other'});assert.equal(count(),null);
 await sendPacket(full);await sendPacket(badParty);
 await reply({status:'waiting',revision:4});assert.equal(waits,0);
 assert.equal(session.current().phase,'active');assert.equal(session.current().snapshot.session,'a');
 assert.equal(grace().length,1);
 await reply({...full,revision:5,session:'b',boxes:[]});
 assert.equal(applied.at(-1).x.session,'b');
 assert.equal(grace().length,0);assert.equal(waits,0);
 await reply({status:'waiting',revision:6});
 const [[id,timer]]=grace();
 await reply({status:'waiting',revision:7});await reply(null,204);
 assert.equal(grace().length,1);assert.equal(grace()[0][0],id);assert.equal(waits,0);
 delays.delete(id);timer.f();assert.equal(waits,1);assert.equal(session.current().phase,'waiting');
 assert.equal(session.current().snapshot,null);
 await reply({status:'waiting',revision:8});assert.equal(waits,1);
 await reply({...full,revision:9});assert.equal(session.current().phase,'active');
 pending.shift().reject(Error('offline'));await flush();assert.equal(waits,1);
 assert.equal(session.current().phase,'active');assert.equal(grace().length,1);
 listeners.visibilitychange();await flush();
 assert.equal(pending[0].options.headers['If-None-Match'],undefined);
 await reply({...full,revision:undefined});assert.equal(pending.length,0);
 assert([...delays.values()].some(t=>t.ms===2000));
 listeners.visibilitychange();await flush();assert.equal(grace().length,0);
 await reply({status:'waiting',revision:10});assert.equal(grace().length,1);
 const inFlight=pending[0];
 buttons[1].click();assert(inFlight.options.signal.aborted);assert.equal(grace().length,0);
 const before=applied.length;await reply({...full});assert.equal(applied.length,before);
 await buttons[0].click();await flush();await reply(null,401);
 assert.equal(ended,2);assert.equal(pending.length,0);
}
console.log('PASS: five languages, one watch, stable Living Dex during partial reads, battle deltas, recovery, legacy helper, cancellation and revocation.');

// The embedded calculator must not create another transport. Direct links
// use the same local authorization endpoint as the guide.
for(const lang of ['fr','en','it','es','ja']){
 const window={},calls=[],states=[];
 const el=()=>({dataset:{},append(){},setAttribute(){},addEventListener(){}});
 const document={baseURI:'https://example.test/docs/calc/?lang='+lang,getElementById:el,createElement:el,querySelector:()=>null,addEventListener(){}};
 const ctx={window,document,URL,AbortController,AbortSignal,console,setTimeout,clearTimeout,fetch:async(url,opts)=>{
  calls.push(url);
  if(url.includes('pair?'))return {ok:true,json:async()=>({token:'c'.repeat(64)})};
  if(url.includes('unpair'))return {ok:true,status:204};
  assert.equal(opts.headers.Authorization,'Bearer '+'c'.repeat(64));
  return {ok:true,json:async()=>({session:'s',status:'live',party:[],boxes:[{}],battle:{active:true}})};
 }};
 window.parent={BB2CalcNavigation:{owns:w=>w===window}};
 vm.runInNewContext(clientSource,ctx);assert(!window.BB2LiveSession);
 window.parent=window;
 vm.runInNewContext(clientSource,ctx);
 const session=window.BB2LiveSession,unsubscribe=session.subscribe(info=>states.push(info));
 await session.connect();await new Promise(resolve=>setImmediate(resolve));
 assert.equal(calls.length,2);assert(calls[0].endsWith('pair?lang='+lang));
 assert.equal(session.current().snapshot.battle.active,true);
 assert.equal(session.current().snapshot.boxes,undefined);
 assert(!JSON.stringify(states).includes('c'.repeat(64)));
 assert(String(session.current().download).includes('/docs/downloads/'));
 unsubscribe();const count=states.length;session.disconnect();
 assert.equal(states.length,count);assert.equal(session.current().snapshot,null);
}

const red='trainer:mont-argente-sommet:19-20-dresseur-red:1';
for(const [id,flag,expected] of [[901,false,false],[901,true,true],[901,false,true],[902,false,false],[901,false,true]]){
 const snapshot={...make(id),trainerEventFlags:{2810:flag}};
 t.setState(snapshot);t.rememberBreederWins(snapshot);t.resetCache();
 assert.equal(t.isTrainerDefeated(red),expected);
}
console.log('PASS: first Red victory persists across rematches and reloads for that trainer only.');
