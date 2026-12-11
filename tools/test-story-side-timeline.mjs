import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const ctx=vm.createContext({window:{},Uint8Array,DataView,ArrayBuffer,TextDecoder,console});
vm.runInContext(fs.readFileSync(new URL('../docs/story-guide-browser.js',import.meta.url),'utf8'),ctx);
const api=ctx.window.BB2StoryGuide;
const get=id=>api.sideActivities.find(a=>a.id===id);
const status=(a,vars,flags={},state=false,availability='prerequisite-met')=>Array.from(api.sideSteps(get(a),{variables:vars,flags},{state,availability}),x=>x.status);
const L='quest-lilie',G='quest-galaxie';
const check=(id,vars,flags,index,total)=>{const arr=status(id,vars,flags);assert.equal(arr.length,total);assert.deepEqual(arr,[...Array(index).fill('done'),'current',...Array(total-index-1).fill('upcoming')]);};
for(let v=0;v<=7;v++)check(L,{20552:v},{2400:true},v,14);
for(let v=0;v<=3;v++)check(L,{20552:8,20555:v},{2400:true},8+v,14);
check(L,{20552:9},{2400:true},12,14);check(L,{20552:10},{2400:true},13,14);
assert.equal(status(L,{20552:0},{2400:false},false,'locked')[0],'locked');
assert.equal(status(G,{20543:0},{},false,'unknown')[0],'unknown');
assert.deepEqual(status(L,{20552:8},{2400:true}).slice(8,12),Array(4).fill('unknown'));
assert.deepEqual(status(L,{20552:8,20555:99},{2400:true}).slice(8,12),Array(4).fill('unknown'));
assert.deepEqual(status(L,{20552:99}),Array(14).fill('unknown'));
assert.deepEqual(status(L,{20552:11},{},true),Array(14).fill('done'));
for(let v=0;v<=4;v++)check(G,{20543:v},{},v,11);
for(const v of [0,1,2]){check(G,{20543:5,20563:v},{},v===0?5:6,11);check(G,{20543:6,20564:v},{},v===0?7:8,11);}
check(G,{20543:7},{},9,11);check(G,{20543:8},{},10,11);
for(let v=0;v<7;v++)check('celestial-bell',{16622:v},{},v,7);
for(let v=0;v<4;v++)check('quest-esprits',{16661:v},{},v,4);
for(let v=0;v<3;v++)check('quest-laporeille',{20533:v},{},v,3);
for(const [id,count] of [[L,14],[G,11],['celestial-bell',7],['quest-esprits',4],['quest-laporeille',3],['hero-tournament',8]])assert.deepEqual(Array.from(api.sideSteps(get(id)),x=>x.status),Array(count).fill('unknown'));
const parts=Array.from({length:8},(_,i)=>({state:i===0?true:i===3?null:false,eligible:i===1?true:i===2?false:null}));
assert.deepEqual(Array.from(api.sideSteps(get('hero-tournament'),{}, {state:false,parts}),x=>x.status).slice(0,4),['done','reward','pending','unknown']);
// Every stage has a translation; regional names are intentionally unchanged.
for(const lang of ['en','it','es'])for(const a of api.sideActivities.filter(a=>a.stages18||a.stages))for(const p of a.stages18??a.stages)assert.ok(api.locale22[lang].stages[p.text]||api.locale22[lang].dynamic[p.text]||api.locale22[lang].terms[p.text],`${lang}: ${p.text}`);
for(const file of process.argv.slice(2)){const r=api.inspectBytes(fs.readFileSync(file));assert.notEqual(r.unovaMask,null);assert.equal(r.side.filter(x=>x.steps).length,6);for(const x of r.side.filter(x=>x.steps&&x.state===true))assert.ok(x.steps.every(p=>p.status==='done'),x.id);console.log('OK: real save',file,r.side.filter(x=>x.steps).map(x=>`${x.id}:${x.steps.filter(y=>y.status==='done').length}/${x.steps.length}`).join(' '));}
console.log('OK: all quest stage rules, chronological sub-stages, missing/invalid values, locks, rewards and translations.');

// Exercise the same profile event bridge with actual save bytes when supplied.
const paths=process.argv.slice(2);
if(paths.length){let latest=null,updates=[];const listeners=new Map();const host={bb2Profile:{getLatestSave:()=>latest},addEventListener:(name,fn)=>listeners.set(name,fn),removeEventListener:(name,fn)=>{if(listeners.get(name)===fn)listeners.delete(name);}};
 const disconnect=api.connectProfile(host,(r,m)=>updates.push({r,m}),err=>{throw err;});assert.equal(updates[0].r,null);
 for(const path of paths){latest={bytes:fs.readFileSync(path),file:{name:'same.sav'},decoded:{shadowIdentity:'same'}};listeners.get('bb2-save-applied')({detail:latest});assert.equal(updates.at(-1).r.side.filter(x=>x.steps).length,6);assert.equal(updates.at(-1).m.identity,'same');const count=updates.length;listeners.get('bb2-profile-progress')();assert.equal(updates.length,count);}
 latest=null;listeners.get('bb2-save-cleared')();assert.equal(updates.at(-1).r,null);disconnect();assert.equal(listeners.size,0);console.log('OK: profile save-applied/progress/clear event bridge.');}
