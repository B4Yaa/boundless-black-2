// V3 regression tests: real extracted functions, lightweight DOM doubles.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const read=p=>fs.readFileSync(new URL('../docs/'+p,import.meta.url),'utf8');
const evalIn=(code,c)=>{vm.createContext(c);return vm.runInContext(code,c);};

// The language callback starts before the UI pack resolves, but boot waits for both.
for(const lang of ['fr','en','it','es']){
 const c={navigator:{language:lang},location:{href:'https://example.test/docs/?lang='+lang},localStorage:{getItem:()=>null,setItem(){}},URL,Intl};c.window=c;
 evalIn(read('bb2-i18n.js'),c);
 const languages=['fr','en','it','es'].map(id=>({id,enabled:true,locale:id,base:id==='fr'?'fr':'en',ui:{path:id}}));
 let release,selected=false,done=false;
 const ui=new Promise(r=>release=r);
 const task=c.BB2_I18N.load({entry:entry=>entry.path==='registry'?Promise.resolve({schema:1,languages,default:'en'}):ui},{path:'registry'},()=>{
  selected=true;assert.equal(c.BB2_LANG,lang);return Promise.resolve('catalogue');
 }).then(v=>{done=true;return v;});
 await new Promise(setImmediate);
 assert.equal(selected,true);assert.equal(done,false);release({messages:{}});
 assert.equal(await task,'catalogue');
}
console.log('OK: four languages start localized downloads concurrently and await UI packs.');

// Trainer runtime is not executed at boot; simultaneous requests share one load.
const loader=read('data-loader.js');
const trainerCode=loader.slice(loader.indexOf('  let trainerScript;'),loader.indexOf('  function ensure(id)'));
const shell=read('index.html'),profile=read('profile/index.html');
for(const html of [shell,profile]){
 assert.match(html,/<template id="bb2-trainer-script"><script src="js\/trainer-catalogue\.js\?v=[a-f0-9]+"><\/script><\/template>/);
 assert.doesNotMatch(html,/<link rel="preload" as="script" href="js\/trainer-catalogue\.js/);
}
let attempts=0,resolve,reject;
const ctx={window:{},document:{getElementById:id=>{assert.equal(id,'bb2-trainer-script');return {content:{querySelector:()=>({})}};}},execute:()=>{attempts++;return new Promise((a,b)=>{resolve=a;reject=b;});}};
const ensure=evalIn(trainerCode+'\nensureTrainerScript',ctx);
assert.equal(attempts,0);
const a=ensure(),b=ensure();assert.equal(a,b);assert.equal(attempts,1);
reject(Error('offline'));await assert.rejects(a,/offline/);
const retry=ensure();assert.equal(attempts,2);ctx.window.BB2TrainerCatalogue={};resolve();await retry;await ensure();assert.equal(attempts,2);
assert.match(loader,/usesTrainerCatalogue \? ensureTrainerScript\(\) : null/);
console.log('OK: trainer script is deferred, shared between sections and retryable.');

// Async decoding must not modify existing hints or unrelated markup.
const spriteCode=loader.slice(loader.indexOf('  function spriteHTML'),loader.indexOf('  let trainerScript;'));
const sprite=evalIn(spriteCode+'\nspriteHTML',{});
assert.equal(sprite('<img src="a.png" loading="lazy"><img decoding="sync" src="b.png"><p>img</p>'),'<img decoding="async" src="a.png" loading="lazy"><img decoding="sync" src="b.png"><p>img</p>');

// Map header is initialized even when the map is not. Test the actual event gate.
const map=read('carte.js'),events=new Map(),panel={hidden:true};
let mounts=0;
const gate=map.slice(map.lastIndexOf("addEventListener('bb2:ready'"),map.lastIndexOf('})();'));
evalIn(gate,{panel,mountMap:()=>mounts++,addEventListener:(name,fn)=>events.set(name,fn)});
events.get('bb2:ready')();events.get('bb2:tab-active')({detail:{id:'profile'}});assert.equal(mounts,0);
events.get('bb2:tab-active')({detail:{id:'carte'}});assert.equal(mounts,1);
panel.hidden=false;events.get('bb2:ready')();assert.equal(mounts,2);
assert.match(map,/if\(mounted\)return;/);
assert.match(map,/querySelectorAll\(':scope > \.route, #wl-zones \.route'\)/);
assert.match(map,/const paintVisible=\(\)=>\{if\(!panel\.hidden\)paint\(\);\}/);
console.log('OK: map initialization gate and hidden map refresh guard.');

// Team mini card and live OBS data must update even if the full team panel is hidden.
const team=read('team.js');
const renderCode=team.slice(team.indexOf('function render(){'),team.indexOf('function page('));
let pages=0,live=0,names=0,mini=0;
const node=()=>({append(){},classList:{add(){}},setAttribute(){}});
const teamPanel={hidden:true};
const render=evalIn(renderCode+'\nrender',{team:()=>[{key:'1-0',level:5}],window:{bb2Profile:{trainerDataStatus:()=> 'imported'}},panel:teamPanel,loadNames:()=>names++,slots:{replaceChildren(){mini++;},append(){}},el:node,sprite:()=>'',species:()=>({n:'Bulbasaur'}),t:k=>k,card:node(),page:()=>pages++,live:()=>live++});
render();assert.deepEqual([pages,live,names,mini],[0,1,0,1]);
teamPanel.hidden=false;render();assert.deepEqual([pages,live,names,mini],[1,2,1,2]);
console.log('OK: team details and name catalogue are lazy; header and OBS updates remain eager.');

// The Shiny Hunt launcher remains visible; the real dialog initializer runs once.
const shiny=read('shiny-hunt.js'),titleCode=shiny.match(/^const huntTitle=.*;$/m)?.[0],boot=shiny.slice(shiny.indexOf('function boot(){'),shiny.lastIndexOf("if(document.readyState"));
assert(titleCode,'Missing Shiny Hunt title helper');
for(const [lang,title] of [['fr','✦ Shiny Hunt'],['ja','✦ 色違い厳選']])assert.equal(evalIn(titleCode+'\nhuntTitle()',{window:{BB2_LANG:lang}}),title);
let inits=0,opens=0,launch;
const heading={append(n){n.parentNode=this;}},root={querySelector:()=>heading};
const c={window:{BB2_LANG:'fr'},document:{getElementById:id=>id==='pf-root'?root:id==='dexdata'?{}:null},MutationObserver:class{observe(){}disconnect(){}},btn:(title)=>{assert.equal(title,'✦ Shiny Hunt');return launch={handlers:new Map(),addEventListener(k,f){this.handlers.set(k,f);},removeEventListener(k){this.handlers.delete(k);}};},init:button=>{assert.equal(button,launch);inits++;return ()=>opens++;},console};
evalIn(titleCode+'\n'+boot+'\nboot();',c);assert.equal(launch.parentNode,heading);assert.equal(inits,0);
launch.handlers.get('click')();assert.equal(inits,1);assert.equal(opens,1);assert.equal(launch.handlers.has('click'),false);
assert.match(shiny,/launch\.addEventListener\('click',openTracker\)/);
console.log('OK: Shiny Hunt dialog is built on demand; launcher stays available.');

// Verify exact method cache predicate against unchanged and changed row sequences.
const wild=read('js/wild-catalogue.js');
const cache=wild.slice(wild.indexOf('    const previous=enhancedMethods'),wild.indexOf('    const sNames = seasonNames();',wild.indexOf('    const previous=enhancedMethods')));
const update=evalIn('const enhancedMethods=new WeakMap();function check(methodEl,seasonFilter,visRows){'+cache+'return true;}check',{});
const method={},r1={},r2={};
assert.equal(update(method,'all',[r1,r2]),true);assert.equal(update(method,'all',[r1,r2]),undefined);
assert.equal(update(method,'all',[r2,r1]),true);assert.equal(update(method,'0',[r2,r1]),true);
assert.equal(update({},'0',[r2,r1]),true);
console.log('OK: unchanged encounter decorations are skipped; filters, seasons and cloned cards invalidate cache.');

const profileJS=read('profile.js');
const filterCode=profileJS.slice(profileJS.indexOf('let dexFilterPending=false;'),profileJS.indexOf('const trainerMap='));
let inputs=0;
const filterDex={hidden:true};
const filterContext={dex:filterDex,rememberDexFilters(){},buttons:new Map(),legendOnly:false,legendButton:{setAttribute(){}},shinyButton:{setAttribute(){}},genSelect:{},formSelect:{},filter:'all',generation:'all',formFilter:'all',shinyFilter:false,q:{dispatchEvent(){inputs++;}},Event:class{}};
const filter=evalIn(filterCode+'\n({applyFilter,pending:()=>dexFilterPending})',filterContext);
filter.applyFilter();assert.equal(inputs,0);assert.equal(filter.pending(),true);
filterDex.hidden=false;filter.applyFilter();assert.equal(inputs,1);assert.equal(filter.pending(),false);
assert.match(profileJS,/if\(dexFilterPending\)applyFilter\(\);/);
console.log('OK: restored Pokédex filters are applied only when the table is visible.');
