// DOM contract test, independent of browser and network.
import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const code=fs.readFileSync(new URL('../docs/js/memory-link.js',import.meta.url),'utf8');
class Node {
 constructor(tag){this.tagName=tag;this.className='';this.dataset={};this.children=[];this.textContent='';}
 append(...children){for(const c of children){c.parent=this;this.children.push(c);}}
 remove(){if(this.parent)this.parent.children=this.parent.children.filter(c=>c!==this);}
 querySelectorAll(sel){const matches=n=>sel.startsWith('.')?n.className.split(' ').includes(sel.slice(1)):sel==='article.trainer'?n.tagName==='article'&&n.className==='trainer':sel==='[data-ml-prop]'?n.dataset.mlProp!==undefined:sel==='button'?n.tagName==='button':sel==='img'?n.tagName==='img':sel==='summary'?n.tagName==='summary':false;return this.children.flatMap(n=>[...(matches(n)?[n]:[]),...n.querySelectorAll(sel)]);}
 querySelector(sel){return this.querySelectorAll(sel)[0]||null;}
}
const keys=['trainer:route-5:musicien-tancrede:1','trainer:route-5:dresseur-pokemon-tcheren:1','trainer:route-1:dresseur-pokemon-bianca:1'];
for(const [lang,expected] of Object.entries({fr:['Où le trouver ?','Où la trouver ?'],en:['Where to find him?','Where to find her?'],it:['Dove trovarlo?','Dove trovarla?'],es:['¿Dónde encontrarlo?','¿Dónde encontrarla?']})){
 const hooks={};const ctx={atob,Uint8Array,DataView,BB2_LANG:lang,BB2Lazy:{onMount:(k,f)=>hooks[k]=f},BB2_EXPLORE_ZONES:[{trainers:keys.map((key,ref)=>({key,ref}))}],addEventListener(){},document:{createElement:t=>new Node(t),addEventListener(){},querySelector(){return null;}}};vm.createContext(ctx);vm.runInContext(code,ctx);
 const trainers=new Node('main');const cards=keys.map(()=>{const n=new Node('article');n.className='trainer';trainers.append(n);return n;});hooks.trainers(trainers);hooks.trainers(trainers);
 assert.equal(cards[0].querySelectorAll('.ml-hint').length,0);assert.deepEqual(cards.slice(1).map(c=>c.querySelector('summary').textContent),expected);assert.equal(trainers.querySelectorAll('.ml-hint').length,2);
 const explore=new Node('div');ctx.BB2MemoryLink.addTrainerHint(explore,keys[1]);ctx.BB2MemoryLink.addTrainerHint(explore,keys[1]);assert.equal(explore.querySelectorAll('.ml-hint').length,1);assert.equal(explore.querySelector('summary').textContent,expected[0]);assert.equal(explore.querySelector('button').dataset.mlAction,'activate');
 const grid=new Node('div');grid.className='kigrid';const sec=new Node('section');sec.append(grid);const target=new Node('main');target.append(sec);const query=target.querySelector.bind(target);target.querySelector=s=>s.startsWith('section.keyitems')?sec:query(s);hooks['key-items'](target);hooks['key-items'](target);assert.equal(grid.querySelectorAll('[data-ml-prop]').length,1);const prop=grid.querySelector('[data-ml-prop]');assert.equal(prop.querySelector('img').src,'img/items-rom/prop-case.png');assert.equal(prop.querySelectorAll('button').length,0);
}
console.log('OK: FR/EN/IT/ES labels, two trainer hints, Explore hint idempotency, Prop Case sprite path, no city link.');
