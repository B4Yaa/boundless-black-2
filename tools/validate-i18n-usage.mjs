// Dependency-free source checks for the guide, calculator and OBS translation APIs.
// This is a static check of literal calls + known dynamic key families, not a JS parser.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const docs=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../docs');
const source=f=>fs.readFileSync(path.join(docs,f),'utf8');
const json=f=>JSON.parse(source(f));
const packs=Object.fromEntries(['fr','en','it','es','ja'].map(l=>[l,json(`i18n/${l}/ui.json`)]));
const legacy=json('i18n/en-runtime.json').ui;
for(const lang of ['it','es'])assert.deepEqual(Object.keys(packs[lang].ui).sort(),Object.keys(legacy).sort(),lang+' legacy dictionary coverage');
for(const lang of ['it','es','ja'])for(const k of Object.keys(packs.en.map))assert(Object.hasOwn(packs[lang].map,k),lang+' missing map label '+k);
for(const k of Object.keys(legacy))assert(typeof packs.ja.ui[k]==='string'&&packs.ja.ui[k].trim(),'Empty Japanese legacy label: '+k);
for(const [k,v] of Object.entries(legacy))assert(typeof v==='string'&&v.trim()&&typeof packs.it.ui[k]==='string'&&packs.it.ui[k].trim(),'Empty legacy label: '+k);
for(const [lang,p] of Object.entries(packs))for(const [k,v] of Object.entries(p.map))assert(typeof v==='string'&&v.trim(),`Empty ${lang} map label: ${k}`);
const files=fs.readdirSync(docs,{recursive:true}).map(f=>f.replace(/\\/g,'/')).filter(f=>f.endsWith('.js')&&f!=='calc/bb2-calc-engine.js');
const wrappers={
 'js/items-catalogue.js':{T:'tutors.',translate:''},'js/shiny-rates.js':{t:'shiny_rates.'},
 'team.js':{t:'team.'},'overlay.js':{t:''},'js/trainer-catalogue.js':{T:''},'js/wild-catalogue.js':{T:''},
 'calc/bb2-calc-app.js':{T:''},'calc/bb2-calc-adapter.js':{T:''}
};
const literal=String.raw`(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')`;
const value=s=>vm.runInNewContext(s,Object.create(null)); // only matched quoted literals
const used=new Set();let calls=0,legacyCalls=0,mapCalls=0;
function check(key,where){
 for(const [lang,p] of Object.entries(packs))assert(typeof p.messages[key]==='string'&&p.messages[key].trim(),`${where}: missing ${lang} message ${key}`);
 used.add(key);
}
function scan(s,callee,fn){
 // Literal first arguments and simple conditional branches. Skip concatenated prefixes.
 const direct=new RegExp(String.raw`\b${callee}\(\s*(${literal})\s*(?=[,)])`,'g');
 const conditional=new RegExp(String.raw`\b${callee}\(\s*[^\n,;()?'"\x60]+\?\s*(${literal})\s*:\s*(${literal})\s*(?=[,)])`,'g');
 for(const m of s.matchAll(direct))fn(value(m[1]),m.index);
 for(const m of s.matchAll(conditional))for(const v of m.slice(1,3))fn(value(v),m.index);
}
for(const f of files){
 const s=source(f),where=i=>`${f}:${s.slice(0,i).split('\n').length}`;
 for(const [callee,prefix] of Object.entries({'BB2_I18N\\.t':'',...wrappers[f]}))scan(s,callee,(k,i)=>{check(prefix+k,where(i));calls++;});
 scan(s,'BB2_T',(k,i)=>{assert(Object.hasOwn(legacy,k)&&Object.hasOwn(packs.it.ui,k),`${where(i)}: missing legacy translation ${k}`);legacyCalls++;});
 if(f==='carte.js')scan(s,'T',(k,i)=>{for(const [lang,p] of Object.entries(packs))assert(Object.hasOwn(p.map,k),`${where(i)}: missing ${lang} map label ${k}`);mapCalls++;});
}
// Check the known dynamic key families against the actual data / source declarations.
const list=(s,re,label)=>{const a=[...s.matchAll(re)].map(m=>m[1]);assert(a.length,`Missing ${label} declaration`);return a;};
for(const k of list(source('js/search-and-layout.js'),/(?:singular|plural):\s*'([^']+)'/g,'search nouns'))assert(Object.hasOwn(legacy,k)&&Object.hasOwn(packs.it.ui,k),'Missing search noun: '+k);
const items=source('js/items-catalogue.js');
const charmKeys=list(items,/(?:nameKey|descKey|exclKey):\s*'([^']+)'/g,'charm keys');
for(const key of charmKeys)check(key,'charm data');
const groups=[...json('data/items-game.json').groups.map(g=>g.color),'special'];
for(const color of groups)for(const key of [color,'location.'+color])check('tutors.'+key,'tutor groups');
for(const m of json('data/special-tutors.json').moves)check('tutors.special.'+m.location,'special tutors');
const team=source('team.js');
for(const k of list(team,/\['(obs_v_[^']+)'\s*,/g,'OBS variants'))check('team.'+k,'OBS variants');
const stats=team.match(/const STATS=\[([^\]]+)\]/);assert(stats);for(const k of list(stats[1],/'([^']+)'/g,'team stats'))check('team.stat_'+k,'team stats');
for(const k of json('data/team-names.json').en.natures)check('trainers.nat_'+k.toLowerCase(),'team nature');
const shiny=source('js/shiny-rates.js');const columns=shiny.match(/const columns\s*=\s*\[([^\]]+)\]/);assert(columns);
for(const k of list(columns[1],/'([^']+)'/g,'shiny columns'))check('shiny_rates.'+k,'shiny columns');
for(const k of list(shiny,/\['(base_rolls|base_fraction|bb2_rolls|charm_multiplier|nav_roll)'\s*,/g,'shiny parameters'))check('shiny_rates.'+k,'shiny parameters');
const trainer=source('js/trainer-catalogue.js');for(const k of list(trainer,/key:\s*'(trainers\.nat_[^']+)'/g,'trainer natures'))check(k,'trainer natures');
for(const sec of Object.values(json('data/trainer-presentation.json').sections))for(const party of sec.parties)for(const fx of party.fieldEffects||[])check('field.'+fx,'trainer field effects');
const calc=source('calc/bb2-calc-adapter.js');for(const k of list(calc,/:\s*'((?:field\.|calc\.desc_eot_)[^']+)'/g,'calculator maps'))check(k,'calculator maps');
const weather=calc.match(/const ZONE_WEATHER_BY_EN = \[([\s\S]*?)\n  \];/);assert(weather);
for(const k of list(weather[1],/\['([^']+)'\]/g,'calculator zone weather'))check('field.'+k,'calculator zone weather');
for(let id=400;id<=413;id++)check('calc.custom_abil_'+id,'calculator custom abilities');
// Regression: execute the real charm renderer with the real i18n runtime and a minimal DOM fixture.
// A reintroduction of T(ch.nameKey), for example, fails on the rendered text, not just the key list.
class NodeFixture{
 constructor(doc){this.ownerDocument=doc;this.children=[];this.dataset={};this.style={};this.textContent='';}
 append(...nodes){this.children.push(...nodes);}
 querySelectorAll(selector){return selector==='.item-card'?this.children:[];}
}
for(const lang of Object.keys(packs)){
 const doc={createElement:()=>new NodeFixture(doc),querySelector:()=>null};
 const grid=new NodeFixture(doc),sec=new NodeFixture(doc),root=new NodeFixture(doc);
 sec.querySelector=s=>s==='.kigrid'?grid:null;root.querySelector=s=>s.startsWith('section.keyitems')?sec:null;
 const c={URL,Intl,navigator:{language:lang},location:{href:`https://example.test/docs/?lang=${lang}`},localStorage:{getItem:()=>null,setItem:()=>{}},document:doc,root};c.window=c;vm.createContext(c);
 vm.runInContext(source('bb2-i18n.js'),c);
 await c.BB2_I18N.load({entry:async e=>json(e.path)},{path:'i18n/languages.json'});
 const start=items.indexOf(' function injectCharmKeyItems('),end=items.indexOf(' function bindItems(',start);assert(start>=0&&end>start);
 const helpers=items.match(/const translate=BB2_I18N\.t;\s*const T=[^\n]+/);assert(helpers);
 vm.runInContext(helpers[0]+'\n'+items.slice(start,end)+'\ninjectCharmKeyItems(root);injectCharmKeyItems(root);',c);
 assert.equal(grid.children.length,2,'Duplicate/missing charm cards');
 for(const [i,name] of ['oval','shiny'].entries()){
  const [head,sources]=grid.children[i].children,[icon,where]=head.children,[title,category]=where.children,[desc,details]=sources.children,[summary,excluded]=details.children;
  const p=packs[lang].messages;
  assert.equal(title.textContent,p[`items.${name}_charm_name`]);assert.equal(category.textContent,p['items.cat_key_items']);
  assert.equal(desc.children[0].textContent,p[`items.${name}_charm_desc`]);assert.equal(summary.children[0].textContent,p['items.excluded']);assert.equal(excluded.textContent,p[`items.${name}_charm_excluded`]);
 }
 assert.equal(c.BB2_I18N.missing.length,0);
}
console.log(`OK: ${files.length} JS files scanned, ${calls} literal keyed calls, ${used.size} distinct checked keys, ${legacyCalls} legacy calls, ${mapCalls} map calls, FR/EN/IT/ES/JA charm renderer regression.`);
// OBS static links and live waiting screen use the actual overlay script, with a small DOM fixture.
for(const lang of Object.keys(packs))for(const live of [false,true]){
 const doc={createElement:()=>new NodeFixture(doc),getElementById:()=>root,documentElement:{classList:{toggle(){}}}};
 const root=new NodeFixture(doc);root.classList={toggle(){}};root.replaceChildren=(...nodes)=>{root.children=nodes;};
 const payload={v:1,l:lang,p:[{n:'Pikachu',l:50,s:0,g:2}]};
 const hash=live?'#live=1&l='+lang:'#d='+Buffer.from(JSON.stringify(payload)).toString('base64url');
 const c={document:doc,location:{hash},navigator:{language:'en'},URLSearchParams,TextDecoder,Uint8Array,atob,
  fetch:async f=>({ok:true,json:async()=>json(f)}),BroadcastChannel:class{postMessage(){}},setInterval(){}};
 c.window=c;vm.createContext(c);vm.runInContext(source('overlay.js'),c);
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(doc.documentElement.lang,lang);
 if(live)assert.equal(root.children[0].textContent,packs[lang].messages['team.obs_live_waiting']);
 else assert.equal(root.children[0].children[0].children[1].children[1].children[0].textContent,packs[lang].messages['team.level_short']+' 50');
}
console.log('OK: 10 OBS translation fixtures (static link and live waiting, FR/EN/IT/ES/JA).');
// Verify the language actually written by the Team page to both types of OBS links.
for(const lang of Object.keys(packs)){
 const c={BB2_LANG:lang,BB2_I18N:{usesEnglishData:lang!=='fr'},URL,TextEncoder,btoa,document:{baseURI:'https://example.test/docs/'},
  sprite:()=>'',species:()=>({n:'Pikachu'}),open:(url)=>{c.opened=String(url);return {};}};
 c.window=c;vm.createContext(c);
 const declarations=team.match(/const EN=BB2_I18N\.usesEnglishData;[\s\S]*?(?=const t=)/);assert(declarations);
 const linkStart=team.indexOf('function obsData('),linkEnd=team.indexOf('// Overlay en direct',linkStart);
 const liveStart=team.indexOf('function openLive('),liveEnd=team.indexOf('const liveSize=',liveStart);
 assert(linkStart>=0&&linkEnd>linkStart&&liveStart>=0&&liveEnd>liveStart);
 vm.runInContext(declarations[0]+team.slice(linkStart,linkEnd)+team.slice(liveStart,liveEnd)+`\nwindow.link=obsLink([{key:'25-0',level:50}]);openLive('',780,300,{});`,c);
 const encoded=new URLSearchParams(new URL(c.link).hash.slice(1)).get('d');
 assert.equal(JSON.parse(Buffer.from(encoded,'base64url').toString()).l,lang);
 assert.equal(new URLSearchParams(new URL(c.opened).hash.slice(1)).get('l'),lang);
}
console.log('OK: Team generates FR/EN/IT/ES/JA static and live OBS links.');
