// Ensure the shared footer follows the resolved wiki language even after SEO routing changes.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const source=fs.readFileSync(new URL('../docs/js/footer-credits.js',import.meta.url),'utf8');
const langs=['fr','en','it','es','ja'];
const expected=['Documentation originale : ','Original documentation: ','Documentazione originale: ','Documentación original: ','元の攻略資料：'];
function fixture({guide=true,path='/docs/pokedex/',search='',saved='ja',browser='ja',resolved}={}){
 const parts=[0,1,2].map(n=>({dataset:{creditPart:String(n)},textContent:''}));
 const footer={querySelectorAll:()=>parts,lang:''};
 let observer,ready;
 const window={BB2_LANG:resolved,addEventListener:(name,fn)=>{if(name==='bb2:ready')ready=fn;}};
 const location={pathname:path,search};
 const ctx={window,location,URLSearchParams,navigator:{language:browser},localStorage:{getItem:()=>saved},
 document:{getElementById:()=>guide?{}:null,documentElement:{},querySelectorAll:()=>[footer]},
 MutationObserver:class{constructor(fn){observer=fn;}observe(){}}};
 vm.runInNewContext(source,ctx);
 return {window,location,footer,parts,changeSaved:v=>{saved=v;},ready:()=>ready(),observe:()=>observer()};
}
for(let i=0;i<langs.length;i++){
 const lang=langs[i],path='/docs/'+(lang==='fr'?'':lang+'/')+'pokedex/';
 const f=fixture({path});
 assert.equal(f.footer.lang,lang);
 f.window.BB2_LANG=lang;f.changeSaved('ja');f.location.search='?lang=ja';f.ready();
 assert.equal(f.footer.lang,lang);assert.equal(f.parts[0].textContent,expected[i]);
 for(let j=0;j<langs.length;j++){
  f.window.BB2_LANG=langs[j];f.observe();
  assert.equal(f.footer.lang,langs[j]);assert.equal(f.parts[0].textContent,expected[j]);
 }
 const guide=fixture({path:'/docs/',resolved:lang,search:'?lang=ja'});
 assert.equal(guide.footer.lang,lang);
 const landing=fixture({guide:false,path:'/',search:'?lang='+lang});
 assert.equal(landing.footer.lang,lang);
}
console.log('OK: five footer languages, SEO paths, resolved runtime precedence, ready and language changes, landing fallback.');
