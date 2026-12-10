import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const source=read('docs/js/shiny-rates.js');
class Node {
 constructor(tag){this.tag=tag;this.children=[];this.textContent='';}
 append(...nodes){this.children.push(...nodes);}
 replaceChildren(...nodes){this.children=nodes;}
 setAttribute(){}
 createTHead(){return this.add('thead');}
 createTBody(){return this.add('tbody');}
 insertRow(){return this.add('tr');}
 add(tag){const n=new Node(tag);this.append(n);return n;}
 find(tag){return this.tag===tag?this:this.children.map(n=>n.find(tag)).find(Boolean);}
}
for(const lang of ['fr','en','it','es']){
 const pack=JSON.parse(read(`docs/i18n/${lang}/ui.json`));
 const root=new Node('root'),tab=new Node('tab');
 const document={getElementById:()=>root,querySelector:()=>tab,createElement:t=>new Node(t)};
 const t=(k,params)=>{assert(pack.messages[k],lang+' '+k);return pack.messages[k];};
 vm.runInNewContext(source,{document,BB2_I18N:{t,locale:lang}});
 const rows=root.find('tbody').children;
 assert.equal(rows.length,10);
 const norm=s=>s.replace(/\s/g,'');
 const values=rows.map(r=>r.children.slice(4,6).map(n=>norm(n.textContent)));
 assert.deepEqual(values,[['—','—'],['10%','0%'],['20%','10%'],['30%','15%'],['40%','20%'],['50%','25%'],['50%','25%'],...Array.from({length:3},()=>['50%(100)/60%(101+)','25%(100)/30%(101+)'])]);
 console.log(`OK ${lang}: DexNav egg-move and held-item rates, including level 100/101 boundary.`);
}
