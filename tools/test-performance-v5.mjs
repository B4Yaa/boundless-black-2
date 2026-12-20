// V5 regression: shared header measurement and stable trainer stat table rendering.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const read=p=>fs.readFileSync(new URL('../docs/'+p,import.meta.url),'utf8');
let obs,observes=0,reads=0,frames=[],writes=0,events=0;
const style=()=>{const m=new Map();return {getPropertyValue:k=>m.get(k)||'',setProperty:(k,v)=>{writes++;m.set(k,v);}};};
const header={getBoundingClientRect(){reads++;return {height:80};}},doc={documentElement:{style:style()},querySelector:()=>header},target={style:style()};
const fakeGlobal={addEventListener(){},dispatchEvent(){events++;}};
const core=new Function('globalThis','document','ResizeObserver','requestAnimationFrame','Event',read('js/core.js')+';return globalThis.BB2Core;')(fakeGlobal,doc,class{constructor(cb){obs=cb;}observe(){observes++;}},fn=>{frames.push(fn);return frames.length;},class{});
core.observeTopbarOffset('--wl-top-h');core.observeTopbarOffset('--tr-top-h');core.observeTopbarOffset('--dex-top-h',target);
obs([{target:header,borderBoxSize:[{blockSize:83.4}]}]);obs([{target:header,borderBoxSize:[{blockSize:83.4}]}]);
assert.equal(observes,1);assert.equal(reads,0);assert.equal(writes,3);assert.equal(target.style.getPropertyValue('--dex-top-h'),'83px');
for(let i=0;i<100;i++)core.requestLayout();assert.equal(frames.length,1);frames.shift()();assert.equal(events,1);
console.log('OK: one shared header observer, no synchronous geometry read, 100 layout requests coalesced.');
function statsFixture(src){
 const pre=src.slice(src.indexOf('  const NATURES ='),src.indexOf('  const NAT_LOOKUP'));
 const functions=src.slice(src.indexOf('  function calcHp('),src.indexOf('  function buildDexLookup('));
 let mode='normal',pick='0',writes=0,table=null;
 const level={dataset:{lv:'50',dl:'5'}};
 const document={documentElement:{lang:'fr'},querySelector:()=>({dataset:{md:mode}}),createElement:()=>{let html='';return {get innerHTML(){return html;},set innerHTML(value){writes++;html=value;}};}};
 const poke={querySelector:s=>s==='.plv'?level:table,closest:()=>({hasAttribute:()=>false,querySelector:()=>({dataset:{pick}})}),appendChild:node=>{table=node;}};
 const meta={base:[80,100,80,100,80,100],ivs:[31,31,31,31,31,31],evs:[0,252,0,0,0,252],nat:{up:1,down:3},lv:50,dl:5,byVariant:{'1':{ivs:[0,1,2,3,4,5],evs:[4,8,12,16,20,24],natureId:10}}};
 const build=new Function('document','window','localStorage','STAT_RENDERED',pre+functions+'\nreturn buildStatTable;')(document,{BB2_I18N:{t:k=>k}}, {getItem:()=>mode},new WeakMap());
 return {run(m,p,l){mode=m;pick=p;document.documentElement.lang=l;build(document,poke,meta,m);return table.innerHTML;},writes:()=>writes};
}
const f=statsFixture(read('js/trainer-catalogue.js'));
const base=f.run('normal','0','fr'),again=f.run('normal','0','fr');
assert.equal(base,again);assert.equal(f.writes(),1);
assert.notEqual(f.run('challenge','0','fr'),base);
assert.notEqual(f.run('challenge','1','fr'),base);
const before=f.writes();for(let i=0;i<100;i++)f.run('challenge','1','fr');assert.equal(f.writes(),before);
console.log('OK: mode and variant refresh preserved; unchanged stats skip HTML rebuild.');
