import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const src=fs.readFileSync(new URL('../docs/js/items-catalogue.js',import.meta.url),'utf8');
const code=src.slice(src.indexOf(' const superRodLocale='),src.indexOf(' function bindItems(root)'));
class Node{
 constructor(tag){this.tagName=tag;this.className='';this.textContent='';this.children=[];this.dataset={};}
 append(...nodes){this.children.push(...nodes);}
 querySelectorAll(sel){const matches=n=>sel==='.item-card'&&n.className.split(' ').includes('item-card');return this.children.flatMap(n=>[...(matches(n)?[n]:[]),...n.querySelectorAll(sel)]);}
 querySelector(sel){if(sel==='[data-rom-item-id="447"]')return this.querySelectorAll('.item-card').find(n=>n.dataset.romItemId==='447')||null;return this.queries?.[sel]||null;}
}
const names={fr:'Méga Canne',en:'Super Rod',it:'Super Amo',es:'Supercaña',ja:'すごいつりざお'};
const towns={fr:'Renouet',en:'Nuvema Town',it:'Soffiolieve',es:'Pueblo Arcilla',ja:'カノコタウン'};
for(const lang of Object.keys(names)){
 const doc=new Node('document');doc.createElement=t=>new Node(t);
 const root=new Node('div'),sec=new Node('section'),grid=new Node('div'),count=new Node('span');root.ownerDocument=doc;root.append(sec);sec.append(grid);
 root.queries={'section.keyitems[data-item-category="Objets clés"]':sec,'.item-filter[data-item-filter="Objets clés"] span':count};sec.queries={'.kigrid':grid};
 const c=vm.createContext({window:{BB2_LANG:lang},root});vm.runInContext(code+'\ninjectSuperRod(root);injectSuperRod(root);',c);
 const [art]=grid.querySelectorAll('.item-card');assert.equal(grid.querySelectorAll('.item-card').length,1);assert.equal(art.dataset.romItemId,'447');
 assert.equal(art.children[0].children[1].children[0].textContent,names[lang]);assert(art.children[1].children[0].children[1].textContent.includes(towns[lang]));assert.equal(count.textContent,'1');
 assert.equal(art.children[1].children[0].children.length,2,'Only unlock condition and confirmed location');
 assert.equal(art.children[0].children[0].children[0].src,'img/items-rom/item-0447.png');
}
assert(src.includes('injectSuperRod(root);'));
const img=fs.readFileSync(new URL('../docs/img/items-rom/item-0447.png',import.meta.url));assert(img.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])));
console.log('PASS: Super Rod injection, translated names/locations in five languages, count, sprite, no duplicate (isolated DOM fixture).');
