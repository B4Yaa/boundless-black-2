// Ensure the shared footer follows the resolved wiki language even after SEO routing changes.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const source=fs.readFileSync(new URL('../docs/js/footer-credits.js',import.meta.url),'utf8');
const langs=['fr','en','it','es','ja'];
const expected=['Documentation originale : ','Original documentation: ','Documentazione originale: ','Documentación original: ','元の攻略資料：'];
function fixture({guide=true,path='/docs/pokedex/',search='',saved='ja',browser='ja',resolved}={}){
 const parts=[];
 const footer={children:[{textContent:'legacy Metamon footer'}],lang:'',replaceChildren(...nodes){this.children=nodes;parts.splice(0,parts.length,...nodes.filter(n=>n.dataset?.creditPart!==undefined));}};
 let observer,ready;
 const window={BB2_LANG:resolved,addEventListener:(name,fn)=>{if(name==='bb2:ready')ready=fn;}};
 const location={pathname:path,search};
 const ctx={window,location,URLSearchParams,navigator:{language:browser},localStorage:{getItem:()=>saved},
 document:{getElementById:()=>guide?{}:null,documentElement:{},querySelectorAll:()=>[footer],createElement:tag=>({tag,dataset:{},style:{},textContent:''}),createTextNode:textContent=>({textContent})},
 MutationObserver:class{constructor(fn){observer=fn;}observe(){}}};
 vm.runInNewContext(source,ctx);
 return {window,location,footer,parts,changeSaved:v=>{saved=v;},ready:()=>ready(),observe:()=>observer()};
}
function checkAttribution(f){
 assert.equal(f.footer.children.filter(n=>n.href==='https://x.com/976wp').length,1);
 assert.equal(f.footer.children.find(n=>n.href==='https://x.com/976wp').textContent,'@976wp');
 assert.equal(f.footer.children.filter(n=>n.href==='https://github.com/metamongame-wq').length,1);
 assert.match(f.footer.children.map(n=>n.textContent).join(''),/めたもん \(metamon, X: @976wp\)/);
 assert.match(f.parts[2].textContent,/B4Ya.*Dowflamingow.*Low Priority/);
}
for(let i=0;i<langs.length;i++){
 const lang=langs[i],path='/docs/'+(lang==='fr'?'':lang+'/')+'pokedex/';
 const f=fixture({path});
 assert.equal(f.footer.lang,lang);checkAttribution(f);
 f.window.BB2_LANG=lang;f.changeSaved('ja');f.location.search='?lang=ja';f.ready();
 assert.equal(f.footer.lang,lang);assert.equal(f.parts[0].textContent,expected[i]);
 for(let j=0;j<langs.length;j++){
  f.window.BB2_LANG=langs[j];f.observe();
  assert.equal(f.footer.lang,langs[j]);assert.equal(f.parts[0].textContent,expected[j]);checkAttribution(f);
 }
 const guide=fixture({path:'/docs/',resolved:lang,search:'?lang=ja'});
 assert.equal(guide.footer.lang,lang);
 const landing=fixture({guide:false,path:'/',search:'?lang='+lang});
 assert.equal(landing.footer.lang,lang);checkAttribution(landing);
}
console.log('OK: five footer languages, SEO paths, resolved runtime precedence, ready and language changes, landing fallback, contributor B4Ya and persistent GitHub/X links.');
