import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const root=process.argv[2]||path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const catalogue=read('docs/js/items-catalogue.js'),dex=read('docs/js/pokedex.js'),profile=read('docs/profile.js'),css=read('docs/css/companion.css');
const snippet=catalogue.slice(catalogue.indexOf(' const scrollLocale='),catalogue.indexOf(' function bindItems(root)'));
const evo=dex.slice(dex.indexOf(' const kubfuScrollNote='),dex.indexOf(' function details(m)'));
assert(snippet.includes('function injectEvolutionScrolls(root)'));assert(evo.includes('function scrollEvolutionMethod'));
class Node{
 constructor(tag){this.tagName=tag;this.children=[];this.dataset={};this.textContent='';}
 append(...nodes){this.children.push(...nodes)}
 querySelectorAll(s){return this.children.flatMap(n=>[(s==='.item-card'&&n.className?.split(' ').includes('item-card'))?n:null,...n.querySelectorAll(s)]).filter(Boolean)}
 querySelector(s){if(s.startsWith('[data-evolution-scroll='))return this.children.find(n=>s===`[data-evolution-scroll="${n.dataset.evolutionScroll}"]`)||null;return this.selectors?.[s]||null;}
}
for(const lang of ['fr','en','it','es','ja']){
 const doc={createElement:t=>new Node(t),querySelector:()=>badge},root=new Node('main'),sec=new Node('section'),grid=new Node('div'),count=new Node('span'),category=new Node('span'),all=new Node('span'),badge=new Node('span');root.ownerDocument=doc;root.append(sec);sec.append(grid);root.selectors={'section.keyitems[data-item-category="Évolution"]':sec,'.item-filter[data-item-filter="Évolution"] span':category,'.item-filter[data-item-filter="Tous"] span':all};sec.selectors={'.kigrid':grid,'.item-section-count':count};
 const c=vm.createContext({window:{BB2_LANG:lang,bb2EvoItems:{render:s=>'existing:'+s}},must:(ok,msg)=>assert(ok,msg),e:String});vm.runInContext(snippet+'\n'+evo+'\nglobalThis.test={injectEvolutionScrolls,kubfuEvolutionNote,scrollEvolutionMethod};',c);
 c.test.injectEvolutionScrolls(root);c.test.injectEvolutionScrolls(root);
 const local=c.window.BB2EvolutionScrolls.text();assert.equal(grid.children.length,2);for(const n of [count,category,all,badge])assert.equal(n.textContent,'2');
 for(let i=0;i<2;i++){
  const card=grid.children[i],head=card.children[0],sources=card.children[1],image=head.children[0].children[0],name=head.children[1].children[0];
  assert.equal(name.textContent,local.names[i]);assert(card.dataset.itemAliases.includes(local.names[i]));assert.equal(sources.children[0].children[0].textContent,local.obtain);assert.equal(sources.children[1].children[0].textContent,local.uses[i]);assert(image.src.endsWith(i===0?'scroll-of-darkness.png':'scroll-of-waters.png'));
  const link=c.test.scrollEvolutionMethod('1069-0','962-'+i,'');assert(link.includes('#key-items/'+encodeURIComponent(name.textContent)));assert(link.includes(name.textContent));
 }
 for(const k of ['1069-0','962-0','962-1'])assert(c.test.kubfuEvolutionNote({k}).includes(local.obtain));
 assert.equal(c.test.kubfuEvolutionNote({k:'1-0'}),'');assert.equal(c.test.scrollEvolutionMethod('1-0','2-0','level 16'),'existing:level 16');
}
assert(catalogue.indexOf('  injectEvolutionScrolls(root);')>catalogue.indexOf(' function bindItems(root)'));
assert(dex.includes('${scrollEvolutionMethod(a,b,how)}'));assert(dex.includes('+kubfuEvolutionNote(m)'));
assert(profile.includes("statGrid.before(dashboard);dashboard.append(statGrid,overall)"));assert(css.includes('"card dashboard dashboard"'));assert(css.includes('nth-last-child(-n+2){grid-column:span 2}'));assert(css.includes('flex:1 1 auto;grid-auto-rows:minmax(86px,1fr)'));
const sprites=[['scroll-of-darkness','9aa6baebefd8a46b0c96732477d0e37f511ea14d'],['scroll-of-waters','9112b370ebd69873cd7bd320475f8f813ebd9d89']];
if(!process.argv.includes('--no-images'))for(const [n,sha] of sprites){const b=fs.readFileSync(path.join(root,'docs/img/items-rom',n+'.png'));assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha);assert(b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])));}
console.log('PASS: 5 languages × 2 item cards, descriptions, aliases, image paths, exact deep links, 3 evolution notes, no duplicate cards, dashboard placement'+(process.argv.includes('--no-images')?' (PNG files not tested)':' and 2 verified PNGs')+'.');
