import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const json=p=>JSON.parse(read(p));
const game=json('docs/data/dex-game.json'),fr=json('docs/i18n/fr/dex.json'),en=json('docs/i18n/en/dex.json');
const rom=json('tools/rom-dex-details-v52.json').entries;
const windows={day:['05:00–19:59','04:00–20:59','06:00–19:59','07:00–18:59'],night:['20:00–04:59','21:00–03:59','20:00–05:59','19:00–06:59'],evening:['17:00–19:59','19:00–20:59','17:00–19:59','17:00–18:59'],dayNoDusk:['05:00–16:59','04:00–18:59','06:00–16:59','07:00–16:59']};
const timed=new Map();
for(const [a,b] of game.edges){
 const dest=rom[b];if(!dest)continue;
 const records=rom[a]?.evos?.filter(r=>(r.target&2047)===dest.speciesId&&((r.target>>11)===0?0:(r.target>>11)-1)===dest.form)||[];
 const kinds=records.map(r=>[2,19,32,36,40].includes(r.method)?'day':[3,20,33,37,41].includes(r.method)?'night':r.method===43?'evening':null).filter(Boolean);
 if(kinds.length)timed.set(a+'>'+b,a==='723-1'&&b==='724-0'?'dayNoDusk':kinds[0]);
}
assert.equal(timed.size,25);
assert.equal(rom['723-1'].evos[0].method,43);assert.equal(rom['723-1'].evos[1].method,32);
for(const lang of ['fr','en','it','es']){
 let click,rendered='',activeKey;
 const row={dataset:{},getAttribute:()=>null,setAttribute(){},after(node){rendered=node.innerHTML;}};
 const tbody={querySelectorAll:()=>[],querySelector:()=>row,addEventListener:(name,fn)=>{if(name==='click')click=fn;}};
 const q={addEventListener(){}};
 const ctx={URL,location:{href:'https://example.test/docs/'},matchMedia:()=>({matches:false,addEventListener(){}}),document:{documentElement:{lang},querySelector:s=>s==='.dextable tbody'?tbody:null,getElementById:()=>q,querySelectorAll:()=>[],createElement:()=>({})},history:{replaceState(){}},addEventListener(){},BB2_T:s=>s,BB2_I18N:{locale:lang,t:k=>k},BB2WildHeld:{renderDex:()=>''},bb2EvoItems:{render:s=>`<em>${s}</em>`}};
 ctx.window=ctx;vm.createContext(ctx);vm.runInContext(read('docs/js/dex-catalogue.js'),ctx);
 const dex=ctx.BB2DexCatalogue.create(game,lang==='fr'?fr:en,fr,['it','es'].includes(lang)?json('docs/i18n/'+lang+'/dex.json'):null);
 ctx.BB2Core={getDex:()=>dex,escapeHTML:s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`)};
 vm.runInContext(read('docs/js/pokedex.js'),ctx);
 function render(k){row.dataset.k=k;click({target:{closest:s=>s==='tr[data-k]'?row:null}});return rendered;}
 for(const [key,kind] of timed){const [a,b]=key.split('>');const html=render(a);const li=[...html.matchAll(/<li>(.*?)<\/li>/gs)].map(m=>m[1]).find(s=>s.includes(`data-dex="${a}"`)&&s.includes(`data-dex="${b}"`));assert(li,lang+' '+key);for(const w of windows[kind])assert(li.includes(w),lang+' '+key+' '+w);assert(li.includes('devo-hours'));assert(li.includes('<em>'));assert(html.includes('devo-hours-legend'));}
 const html=render('1-0');assert(!html.includes('devo-hours'));
 assert(render('723-1').includes({fr:'hors soirée',en:'excluding evening',it:'esclusa la sera',es:'excepto el atardecer'}[lang]));
 console.log('OK '+lang+': all 25 timed routes, 4 seasons, Own Tempo priority, item rendering, unrelated family unchanged');
}
