import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const root=process.argv[2]||path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8').replace(/\r\n/g,'\n');
const profile=read('docs/profile.js'),game=JSON.parse(read('docs/data/dex-game.json'));
const data=game.mons.map(m=>({...m,n:m.n||m.k}));
const prefix=profile.slice(profile.indexOf('const data=BB2Core'),profile.indexOf('const el=(tag,cls,txt)'));
const keys=Array.from({length:6},(_,i)=>'479-'+i);
assert(keys.every(k=>data.some(m=>m.k===k)));
let zone=[];const window={BB2_LANG:'fr',bb2ExploreProgress:{getCaptured:()=>zone}};
const ctx=vm.createContext({window,BB2Core:{getDex:()=>({mons:data})},BB2_T:x=>x,localStorage:{getItem:()=>null}});
vm.runInContext(prefix+`\nglobalThis.test={apply:(imported,manual={},legacy={})=>{state=empty();state.imported=imported;state.manual=manual;state.legacySpecies=legacy;build();},done:completed,owned,automatic:rotomAutoCompleted,shiny:k=>exactShiny.has(k),manual:value=>{setRotomManual(value);build();},getManual:()=>state.manual,getCaught:()=>speciesOwned.has(479)};`,ctx);
const t=ctx.test,save=(caught=[],present=[],extra={})=>({caught,seen:caught,present,confirmed:[],itemBagRead:true,itemBagIds:[],heldItemIds:[],...extra});
const expectAll=expected=>keys.forEach(k=>assert.equal(t.done(k),expected,k));
t.apply(save([],[],{seen:[479]}));expectAll(false);assert(!t.automatic());
t.apply(save([479]));expectAll(true);assert(t.automatic());assert(keys.every(k=>!t.owned(k)));assert(t.getCaught());
for(const live of [false,true])for(const key of keys){
 t.apply(save([479],[key],{live,shinyConfirmed:[479],shinyFormsConfirmed:[key]}));expectAll(true);assert(t.automatic());
 assert.deepEqual(keys.filter(k=>t.owned(k)),[key]);assert.deepEqual(keys.filter(k=>t.shiny(k)),[key]);
 t.manual(false);expectAll(true);
 t.apply(save([],[key],{live}));expectAll(true);assert(t.automatic());
}
t.apply(save([479],['479-1']));expectAll(true);t.apply(save([479],['479-5']));expectAll(true);assert(!t.owned('479-1'));assert(t.owned('479-5'));
t.apply(save());expectAll(false);assert(!t.getCaught());
t.apply(null);t.manual(true);expectAll(true);assert(t.getCaught());assert.equal(t.getManual()['479-0'],true);assert(!t.automatic());t.manual(false);expectAll(false);
t.apply(null,{'479-3':true});expectAll(true);t.manual(false);expectAll(false);t.apply(null,{}, {479:true});expectAll(true);t.manual(false);expectAll(false);
zone=['479-0'];t.apply(null);expectAll(true);assert(t.automatic());zone=[];t.apply(null);expectAll(false);
// No group completion for unrelated independently obtainable forms.
t.apply(save([571],['571-0']));assert(t.done('571-0'));assert(!t.done('571-1'));
const dex=read('docs/js/pokedex.js'),start=dex.indexOf(' const rotomGuides='),end=dex.indexOf(' function details(m){');assert(start>0&&end>start);
const cx=vm.createContext({window:{},e:s=>String(s).replace(/[&<>"']/g,'_'),link:(k,cur)=>`<a href="#dex/${k}">${k}</a>`});
vm.runInContext(dex.slice(start,end)+'\nglobalThis.guide=rotomFormGuide;',cx);
for(const lang of ['fr','en','it','es','ja']){cx.window.BB2_LANG=lang;for(const k of keys){let html=cx.guide({k});assert(html.includes('data-bb2-rotom-guide'));assert.equal((html.match(/<figure/g)||[]).length,2);assert.equal((html.match(/href="#dex\/479-/g)||[]).length,6);assert(html.indexOf('rotom-entrance.png')<html.indexOf('rotom-appliances.png'));}assert.equal(cx.guide({k:'571-1'}),'');}
for(const p of ['docs/img/form-guides/rotom-entrance.png','docs/img/form-guides/rotom-appliances.png','docs/img/1e7f8c30e3d34eea.png','docs/img/0cadf3eb71de960d.png','docs/img/shiny/570-1.png','docs/img/shiny/571-1.png'])assert(fs.readFileSync(path.join(root,p)).subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex')),p);
console.log('PASS: all six reversible Rotom forms, exact/shiny separation, live and save fixtures, rollback, manual and zone evidence, unrelated forms, five languages, 30 guide variants and six PNGs.');
