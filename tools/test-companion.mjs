// Pure companion rules against the shipped calculator and ROM catalogue.
import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const read=p=>fs.readFileSync(new URL('../docs/'+p,import.meta.url),'utf8');
const context={};vm.createContext(context);vm.runInContext(read('js/companion.js'),context);vm.runInContext(read('calc/bb2-calc-engine.js'),context);
const C=context.BB2Companion,chart=context.BB2CalcEngine.TYPE_CHART[8];
const types=['Normal','Fighting','Flying','Poison','Ground','Rock','Bug','Ghost','Steel','Fire','Water','Grass','Electric','Psychic','Ice','Dragon','Dark','Fairy'];
for(const [a,attack] of types.entries())for(const [d,defend] of types.entries())assert.equal(C.CHART[a][d],chart[attack][defend]);
assert.equal(C.effectiveness(14,[15,2]),4);assert.equal(C.effectiveness(12,[4,2]),0);assert.equal(C.effectiveness(9,[11,11]),2);
const D=JSON.parse(read('data/pokedex.json')),by=new Map(D.mons.map(m=>[m.k,m]));
const team=[{types:[11,3],moves:[22]},{types:[9],moves:[52]}];const rows=C.coverage(team,D.moves);
assert.equal(rows.length,18);assert.equal(rows[9].weak,1);assert.equal(rows[9].resist,1);assert.equal(rows[11].offense,1);
assert.equal(C.norm('Ébènelle — Œuf'), 'ebenelle oeuf');
const zones=[{index:0,phases:['pre'],encounters:[{key:'1-0',seasons:[]},{key:'4-0',seasons:['1']},{key:'4-0',seasons:['1']},{key:'7-0',seasons:[],done:true}]},{index:1,phases:['post'],encounters:[{key:'7-0',seasons:[]}]},{index:2,phases:['johto'],encounters:[{key:'25-0',seasons:[]}]}];
const plain=x=>JSON.parse(JSON.stringify(x));
assert.deepEqual(plain(C.rankZones(zones,new Set([1]),by,'pre','1').map(z=>z.missing)),[['4-0']]);
assert.equal(C.rankZones(zones,new Set([1]),by,'pre','0').length,0);
assert.deepEqual(plain(C.rankZones(zones,new Set([1]),by,'post','all').map(z=>z.index)),[0,1]);
assert.deepEqual(plain(C.rankZones(zones,new Set([1]),by,'johto','all').map(z=>z.index)),[2]);
assert.equal(C.rankZones([{...zones[0],requiredBadges:3,region:'unova'}],new Set([1]),by,'pre','all',{unova:2,johto:0}).length,0);
const before={caught:[1],confirmedShiny:[],badgeMasks:{u:1,j:0},summary:{trainers:1,items:1,zones:0,legendary:0,forms:0,leagues:{unova:false,johto:false}}};
const after=structuredClone(before);after.caught.push(4);after.confirmedShiny.push(4);after.badgeMasks.u=3;after.summary.trainers=3;after.summary.leagues.unova=true;
assert(!C.changed(C.journalDiff(before,before)));const delta=C.journalDiff(before,after);assert.deepEqual(plain(delta),{caught:[4],shiny:[4],badges:['u1'],delta:{trainers:2},removed:0,leagues:['unova']});assert.equal(C.journalDiff(after,before).removed,1);
const langs=['fr','en','it','es'];const packs=langs.map(l=>JSON.parse(read(`i18n/${l}/ui.json`)).messages);const keys=Object.keys(packs[0]).filter(k=>k.startsWith('companion.')).sort();
for(const pack of packs){assert.deepEqual(Object.keys(pack).filter(k=>k.startsWith('companion.')).sort(),keys);assert(keys.every(k=>pack[k].trim()));}
console.log(`OK: ${types.length**2} calculator type matchups, team coverage, seasonal/phase ranking, deduplicated missing species, journal deltas, ${keys.length} companion messages in FR/EN/IT/ES.`);

// Exercise the real tab-switch function with independent scroll positions.
const nav=read('js/navigation.js'),start=nav.indexOf('const bb2TabPositions='),end=nav.indexOf('tabs.forEach(b=>b.addEventListener',start);
const elements={wild:{hidden:false},dex:{hidden:true},profile:{hidden:true},missing:{hidden:true}};const tabContext={sessionStorage:{getItem:()=>null,setItem:()=>{}},addEventListener:()=>{},document:{documentElement:{dataset:{bb2Ready:'true'}},getElementById:id=>elements[id],querySelectorAll:()=>[]},tabs:Object.keys(elements).map(id=>({dataset:{tab:id},getAttribute(){return this.selected},setAttribute(k,v){this.selected=v}})),bb2ProfileRoute:()=>{}};
const activations=[];tabContext.CustomEvent=class{constructor(type,options){this.type=type;this.detail=options.detail;}};
tabContext.window={dispatchEvent:e=>activations.push(e.detail.id),scrollY:0,scrollTo:(x,y)=>{tabContext.window.scrollY=y;},BB2Lazy:{ensure:()=>Promise.resolve(),isLoaded:()=>true}};
vm.createContext(tabContext);vm.runInContext(nav.slice(start,end)+'\nglobalThis.go=show;',tabContext);
tabContext.go('wild');tabContext.window.scrollY=950;tabContext.go('dex');assert.equal(tabContext.window.scrollY,0);tabContext.window.scrollY=420;tabContext.go('wild');assert.equal(tabContext.window.scrollY,950);tabContext.go('dex');assert.equal(tabContext.window.scrollY,420);assert.deepEqual(activations,['wild','dex','wild','dex']);console.log('OK: independent vertical scroll positions and synchronous tab activation.');

tabContext.go('missing');
assert.equal(elements.missing.hidden,false);
assert.equal(elements.dex.hidden,true);
assert.equal(activations.at(-1),'missing');
tabContext.go('profile');
assert.equal(elements.missing.hidden,true);

// Search suggestions are ranked and retain exact alternate-form identities.
const candidates=[{k:'384-1',n:'Méga-Rayquaza',d:384},{k:'384-0',n:'Rayquaza',d:384},{k:'1-0',n:'Bulbizarre',enName:'Bulbasaur',d:1}];
assert.deepEqual(plain(C.findCompareMons(candidates,'rayq').map(m=>m.k)),['384-0','384-1']);
assert.deepEqual(plain(C.findCompareMons(candidates,'mega rayq').map(m=>m.k)),['384-1']);
assert.deepEqual(plain(C.findCompareMons(candidates,'bulbasaur').map(m=>m.k)),['1-0']);
assert.equal(C.findCompareMons(candidates,'#384').length,2);
assert.equal(C.findCompareMons(candidates,'zzzzz').length,0);
assert.equal(C.findCompareMons(candidates,'',2).length,2);
console.log('OK: comparator autocomplete ranking, form keys, accents, aliases, national numbers and result limits.');
