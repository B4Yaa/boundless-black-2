// V6: offscreen decoration lifecycle without a browser dependency.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const read=p=>fs.readFileSync(new URL('../docs/'+p,import.meta.url),'utf8');
let callback,observed=[],frames=[],events=[],time=0;
const g={addEventListener(){},dispatchEvent(){}};
const core=new Function('globalThis','IntersectionObserver','requestAnimationFrame','performance',read('js/core.js')+';return globalThis.BB2Core;')(g,class{constructor(cb){callback=cb;}observe(n){observed.push(n);}},fn=>{frames.push(fn);return frames.length;},{now:()=>time++});
const nodes=Array.from({length:789},(_,i)=>({id:i}));
const viewport=core.observeViewport(nodes,(n,on)=>events.push([n.id,on]),{batch:3});
callback(nodes.map((n,i)=>({target:n,isIntersecting:i<8})));
assert.equal(observed.length,789);assert.equal(frames.length,1);
function drain(){while(frames.length){const before=events.length;frames.shift()();assert(events.length-before<=3);}}
drain();assert.equal(events.length,8);assert.equal(viewport.near.size,8);
callback([{target:nodes[0],isIntersecting:false},{target:nodes[10],isIntersecting:true}]);drain();
assert.deepEqual(events.slice(-2),[[0,false],[10,true]]);
viewport.refresh();drain();assert.equal(events.length,18);
console.log('OK: 789 cards observed, only 8 nearby cards mounted, bounded batches, exit/reentry, refresh limited to nearby cards.');
const tr=read('js/trainer-catalogue.js'),held=read('js/wild-held-items.js'),wild=read('js/wild-catalogue.js');
for(const p of ['js/core.js','js/trainer-catalogue.js','js/wild-catalogue.js','js/wild-held-items.js'])new Function(read(p));
const release=new Function('STAT_RENDERED',tr.slice(tr.indexOf('  function releaseCardStats('),tr.indexOf('  function cardShowsTeams('))+';return releaseCardStats;');
let removed=0,pending=0;const poke={querySelector:()=>({remove(){removed++;}}),setAttribute(k){assert.equal(k,'data-tr-stat-pending');pending++;}};
const cache=new WeakMap([[poke,{}]]);release(cache)({querySelectorAll:()=>[poke]});
assert.equal(removed,1);assert.equal(pending,1);assert(!cache.has(poke));
assert.match(tr,/trainersMain\.id==='trainers'&&typeof IntersectionObserver!=='undefined'/);
assert.match(tr,/refreshStatTablesInScope\(trainerEl,st\.md\)/);
assert.match(tr,/statSearchText\(c\.el,st\.md\)/);
console.log('OK: offscreen stat tables released; metadata retained; Explorer and search use audited data.');
const doc={createElement(){return {dataset:{},setAttribute(){},remove(){for(const row of rows)if(row.badge===this)row.badge=null;}};}};
const rows=[{badge:null,querySelector(q){return q==='[data-wh-encounter]'?this.badge:null;},insertBefore(b){this.badge=b;}}];
const scope={querySelectorAll(q){return q==='[data-wh-encounter]'?rows.map(r=>r.badge).filter(Boolean):rows;}};
const src=held.slice(held.indexOf(' function mountEncounters('),held.indexOf(' function openEncounter('));
const api=new Function('document','encounterSlots','t','name','img',src+';return {mountEncounters,unmountEncounters};')(doc,()=>[[1,[]]],k=>k,String,()=>'<span/>');
api.mountEncounters(scope);const first=rows[0].badge;assert(first);
api.mountEncounters(scope);assert.equal(rows[0].badge,first);
api.unmountEncounters(scope);assert.equal(rows[0].badge,null);api.mountEncounters(scope);assert(rows[0].badge);
assert.match(wild,/mountEncounters\(methodsContainer\)/);
const routeMountCode=wild.slice(wild.indexOf('  const mountedEncounterRoutes'),wild.indexOf('  function syncBars()'));
let routeMounts=0;
const mountRoute=new Function('window',routeMountCode+';return mountVisibleEncounters;')({BB2WildHeld:{mountEncounters(){routeMounts++;}}});
const routeA={},routeB={};mountRoute(routeA,false);assert.equal(routeMounts,0);
mountRoute(routeA,true);mountRoute(routeA,false);mountRoute(routeA,true);assert.equal(routeMounts,1);
mountRoute(routeB,true);assert.equal(routeMounts,2);
assert.match(wild,/mountVisibleEncounters\(route, true\)/);
assert.match(read('css/trainers-module.css'),/align-items: start;/);
const wildCss=read('css/wild-module.css');
assert.doesNotMatch(wildCss,/content-visibility:\s*auto\s*;/);
assert.match(wildCss,/#wl-zones \.route\[data-wl-parked\] > :not\(header\)\s*\{\s*display:\s*none\s*!important;/);
assert.match(wildCss,/min-block-size:\s*var\(--wl-park-height, var\(--wl-route-height, 340px\)\)/);
assert.match(wild,/setProperty\('--wl-route-height', reserve\)/);
assert.doesNotMatch(wildCss,/column-width\s*:|break-inside\s*:/);
const plan=new Function(wild.slice(wild.indexOf('  function planWildColumns('),wild.indexOf('  let columnWidth'))+';return planWildColumns;')();
for(const weights of [[0,0],[100,0,500,40,0,80,900,0],Array.from({length:161},(_,i)=>i===88?0:100+(i%13)*44)]){
 for(const limit of [1,2,3,5,12]){
  const groups=plan(weights,limit);
  assert.deepEqual(groups.flat(),weights.map((_,i)=>i));
  assert.equal(groups.length,Math.max(1,Math.min(limit,weights.filter(w=>w>0).length)));
  if(weights.some(w=>w>0))assert(groups.every(g=>g.some(i=>weights[i]>0)));
 }
}
assert.match(wild,/if \(key === columnKey\) return;/);
assert.match(wild,/width > 0 && width !== columnWidth/);
const layoutCode=wild.slice(wild.indexOf('  function planWildColumns('),wild.indexOf('  function syncBars()'));
const root={hidden:false},attrs=new Map(),styles=new Map(),frameQueue=[];
let partitions=0,columns=[],widthCallback;
const fakeZones={clientWidth:1400,style:{setProperty:(k,v)=>styles.set(k,v),removeProperty:k=>styles.delete(k)},
 setAttribute:(k,v)=>attrs.set(k,v),removeAttribute:k=>attrs.delete(k),replaceChildren(...nodes){partitions++;columns=nodes;}};
const fakeRoutes=Array.from({length:161},(_,i)=>({weight:i===88?0:100+(i%13)*44,el:{id:i}}));
const fakeState={wlayout:'mosaic'},emptyMsg={id:'empty'};
const layout=new Function('document','st','routeRecords','uiRefs','ResizeObserver','requestAnimationFrame','scheduleRenderWindow','invalidateParkHeights',layoutCode+';return {syncColumns,watchColumnWidth};')(
 {getElementById:()=>root,createElement:()=>({children:[],appendChild(n){this.children.push(n);}})},fakeState,fakeRoutes,{zones:fakeZones,emptyMsg},
 class{constructor(cb){widthCallback=cb;}observe(){}},fn=>{frameQueue.push(fn);return frameQueue.length;},()=>{},()=>{});
const ids=()=>columns.slice(0,-1).flatMap(n=>n.children?n.children.map(r=>r.id):[n.id]);
layout.syncColumns();assert.equal(partitions,1);assert.deepEqual(ids(),fakeRoutes.map(r=>r.el.id));
layout.syncColumns();root.hidden=true;layout.syncColumns();root.hidden=false;layout.syncColumns();assert.equal(partitions,1);
layout.watchColumnWidth();widthCallback([{contentRect:{width:1400}}]);assert.equal(frameQueue.length,0);
widthCallback([{contentRect:{width:700}}]);assert.equal(frameQueue.length,1);frameQueue.shift()();assert.equal(partitions,2);assert.deepEqual(ids(),fakeRoutes.map(r=>r.el.id));
fakeState.wlayout='2';layout.syncColumns();assert.equal(partitions,3);assert.deepEqual(ids(),fakeRoutes.map(r=>r.el.id));assert(!attrs.has('data-wl-columns'));
fakeState.wlayout='mosaic';for(const r of fakeRoutes)r.weight=0;fakeRoutes[60].weight=100;layout.syncColumns();assert.equal(partitions,4);assert.deepEqual(ids(),fakeRoutes.map(r=>r.el.id));assert.equal(styles.get('--wl-columns'),'1');
console.log('OK: tab return and height changes never rebuild columns; resize, filters and layout changes retain every route node.');
assert.doesNotMatch(wild,/--wl-estimated-height/);
assert.match(read('css/trainers-module.css'),/column-width: 480px;/);
console.log('OK: wild badges mount once per route; independent column partition preserves route order, filters and stable layout.');

// Real render-window functions: bounded active bodies, stable node identity,
// cached sizes, filter hiding, tab return, and focus retention.
const windowCode=wild.slice(wild.indexOf('  const RENDER_ENTER'),wild.indexOf('  let revealedIndex'));
const viewportFrames=[],windowRoot={hidden:false},windowDoc={visibilityState:'visible',activeElement:null,getElementById:()=>windowRoot};
let clock=0,badges=0;
const routes=Array.from({length:161},(_,i)=>{
 const a=new Set(['data-wl-parked']),styles=new Map(),el={hidden:false,
  style:{setProperty:(k,v)=>styles.set(k,v),removeProperty:k=>styles.delete(k),getPropertyValue:k=>styles.get(k)||''},
  hasAttribute:k=>a.has(k),setAttribute:k=>a.add(k),removeAttribute:k=>a.delete(k),
  contains:n=>n===el,querySelectorAll:()=>Array.from({length:25}),getBoundingClientRect:()=>({width:340,top:Math.floor(i/5)*1000-offset,bottom:Math.floor(i/5)*1000-offset+986,height:986})};
 return {el,styles};
});
let offset=0;
const windowAPI=new Function('document','window','performance','requestAnimationFrame','routeRecords','uiRefs','mountVisibleEncounters',windowCode+';return {syncRenderWindow,scheduleRenderWindow,renderStats,setRouteParked,routeRenderAction};')(
 windowDoc,{innerHeight:900},{now:()=>clock++},fn=>{viewportFrames.push(fn);return viewportFrames.length;},routes,{},()=>badges++);
const flushWindow=()=>{let n=0;while(viewportFrames.length){assert(++n<20,'Window must settle');viewportFrames.shift()();}};
windowAPI.syncRenderWindow();flushWindow();
assert.equal(windowAPI.renderStats().active,10);
assert.equal(windowAPI.renderStats().routes,161);
assert.equal(badges,10);
offset=10000;windowAPI.scheduleRenderWindow();flushWindow();
assert(windowAPI.renderStats().active<=20);
assert.equal(routes[0].el.hasAttribute('data-wl-parked'),true);
assert.equal(routes[0].styles.get('--wl-park-height'),'986px');
const count=windowAPI.renderStats().active;
windowRoot.hidden=true;windowAPI.syncRenderWindow();assert.equal(windowAPI.renderStats().active,count);
windowRoot.hidden=false;windowAPI.syncRenderWindow();flushWindow();assert.equal(windowAPI.renderStats().active,count);
const focusRoute=routes[0].el;windowDoc.activeElement=focusRoute;
windowAPI.syncRenderWindow();flushWindow();assert(!focusRoute.hasAttribute('data-wl-parked'));
focusRoute.hidden=true;windowAPI.syncRenderWindow();flushWindow();assert(focusRoute.hasAttribute('data-wl-parked'));
assert.equal(windowAPI.routeRenderAction(true,false,2000,3000,900,false),0);
assert.equal(windowAPI.routeRenderAction(false,false,2000,3000,900,false),0);
assert.equal(windowAPI.routeRenderAction(false,false,2500,3500,900,false),-1);
assert.match(wild,/bb2-zone-close', scheduleColumns/);
assert.match(layoutCode,/syncColumns\(\); scheduleRenderWindow\(\)/);
assert.match(wild,/renderStats,/);
console.log('OK: 161 original route nodes retained; explicit viewport window bounds active bodies, preserves focus, filters and measured heights.');

// Completion changes only affect visibility. Preserve the weights from other filters.
const visibilityCode=wild.slice(wild.indexOf('  let revealedIndex'),wild.indexOf('  function applyFilters('));
const completed=new Set([0]);
const records=[120,90,0].map((weight,idx)=>({
 idx,weight,el:{},launcher:{classList:{contains:key=>key==='ex-complete'&&completed.has(idx)}}
}));
const state={hideCompleted:false},message={};
const syncVisibility=new Function('routeRecords','st','uiRefs','setHidden','syncColumns','scheduleRenderWindow','BB2Core',
 visibilityCode+';return index=>{if(index!==undefined)revealedIndex=index;syncRouteVisibility();};')(
 records,state,{emptyMsg:message},(el,value)=>{el.hidden=value;},()=>{},()=>{},{requestLayout(){}});
const visibleIds=()=>records.filter(r=>!r.el.hidden).map(r=>r.idx);
syncVisibility();assert.deepEqual(visibleIds(),[0,1]);
state.hideCompleted=true;syncVisibility();assert.deepEqual(visibleIds(),[1]);
completed.add(1);syncVisibility();assert.deepEqual(visibleIds(),[]);assert.equal(message.hidden,false);
syncVisibility(0);assert.deepEqual(visibleIds(),[0]);assert.equal(message.hidden,true);
completed.delete(0);syncVisibility();completed.add(0);syncVisibility();assert.deepEqual(visibleIds(),[]);
state.hideCompleted=false;syncVisibility();assert.deepEqual(visibleIds(),[0,1]);
assert.deepEqual(records.map(r=>r.weight),[120,90,0]);
console.log('OK: completed zones, progress updates, location links and empty results preserve other wild filters.');
