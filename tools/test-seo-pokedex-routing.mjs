// Routing contracts, using the real code and lightweight browser doubles. No external dependencies.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const read=p=>fs.readFileSync(new URL('../docs/'+p,import.meta.url),'utf8');
const src=read('js/navigation.js');
const prefix=src.slice(0,src.indexOf('const bb2TabPositions'));
const langs=['fr','en','it','es','ja'];
const origin='https://example.test/bb2/docs/';
const canonical='https://b4yaa.github.io/boundless-black-2/docs/';
const route=l=>(l==='fr'?'':l+'/')+'pokedex/';
function fixture(lang,start){
 const href={value:new URL(start,origin).href};
 const location={get href(){return href.value;},set href(v){href.value=new URL(v,href.value).href;},get pathname(){return new URL(href.value).pathname;},get search(){return new URL(href.value).search;},get hash(){return new URL(href.value).hash;}};
 const isDex=langs.some(l=>location.pathname===new URL(route(l),origin).pathname);
 const isGuide=langs.some(l=>location.pathname===new URL(l+'/',origin).pathname);
 const section=['shiny-rates','level-caps','trainers','key-items','legendaries','map','tms','secrets','story-guide'].find(id=>langs.some(l=>location.pathname===new URL(l+'/'+id+'/',origin).pathname));
 const canonicalNode={href:isDex?canonical+route(lang):isGuide?canonical+lang+'/':section?canonical+lang+'/'+section+'/':canonical};
 const alternates=[];let base=isDex||isGuide||section?{isConnected:true,href:origin,remove(){base=null;}}:null;
 const json={textContent:JSON.stringify({name:'Guide',url:canonical})};
 const tab={dataset:{tab:'dex'},tagName:'A'};
 const about={querySelector:()=>({}),querySelectorAll:()=>[{},{}]};
 const document={title:'Guide',currentScript:{src:origin+'js/navigation.js'},documentElement:{dataset:isDex||isGuide||section?{bb2GuideTitle:'Guide',bb2GuideDescription:'Guide description',bb2GuideUrl:canonical}:{}},
 querySelector:s=>s.includes('canonical')?canonicalNode:s.startsWith('base')?base:s.includes('application/ld+json')?json:null,
 querySelectorAll:s=>s==='[data-tab]'?[tab]:s.includes('data-bb2-dex-alternate')?[...alternates]:[],
 getElementById:id=>id==='profile'?{dataset:{bb2ProfileTitle:'Profil',bb2ProfileDescription:'Profil description'}}:about,
 createElement(tag){const n={tag,isConnected:false,setAttribute(){},remove(){if(tag==='base')base=null;else alternates.splice(alternates.indexOf(n),1);n.isConnected=false;}};return n;},
 head:{prepend(n){base=n;n.isConnected=true;},append(n){alternates.push(n);n.isConnected=true;}}};
 const history={replaceState(_,__,url){location.href=url;}};
 const c={URL,document,location,history,window:{BB2_LANG:lang}};
 vm.createContext(c);vm.runInContext(prefix,c);
 return {c,location,canonicalNode,alternates,document,json,tab};
}
for(const lang of langs){
 const f=fixture(lang,route(lang)+'#dex/493-1');
 f.c.bb2ProfileRoute('dex',true);
 assert.equal(f.location.href,origin+route(lang)+'#dex/493-1');
 assert.equal(f.canonicalNode.href,canonical+route(lang));
 assert.equal(f.alternates.length,6);
 assert.equal(JSON.parse(f.json.textContent).inLanguage,lang);
 assert.equal(f.tab.href,origin+route(lang));
 f.c.bb2ProfileRoute('profile',false);
 assert.equal(f.location.href,origin+'profile/?lang='+lang);
 assert.equal(f.canonicalNode.href,canonical+'profile/');
 assert.equal(f.alternates.length,0);
 f.c.bb2ProfileRoute('wild',false);
 assert.equal(f.location.href,origin+'?lang='+lang+'#wild');
 f.c.bb2ProfileRoute('dex',false);
 assert.equal(f.location.href,origin+route(lang));
 assert.equal(f.canonicalNode.href,canonical+route(lang));
 const legacy=fixture(lang,'?lang='+lang+'#dex/25-0');
 legacy.c.bb2ProfileRoute('dex',true);
 assert.equal(legacy.location.href,origin+route(lang)+'#dex/25-0');
}
for(const lang of langs){
 const f=fixture(lang,lang+'/');
 f.c.bb2ProfileRoute('wild',true);
 assert.equal(f.location.href,origin+lang+'/');
 assert.equal(f.canonicalNode.href,canonical+lang+'/');
 assert.equal(f.alternates.length,6);
 f.c.bb2ProfileRoute('dex',false);
 assert.equal(f.location.href,origin+route(lang));
 f.c.bb2ProfileRoute('venues',false);
 assert.equal(f.location.href,origin+'?lang='+lang+'#venues');
 f.c.bb2ProfileRoute('wild',false);
 assert.equal(f.location.href,origin+lang+'/');
}
for(const lang of langs)for(const id of ['shiny-rates','level-caps','trainers','key-items','legendaries','map','tms','secrets','story-guide']){
 const f=fixture(lang,lang+'/'+id+'/');
 f.c.bb2ProfileRoute(id==='map'?'carte':id,true);
 assert.equal(f.location.href,origin+lang+'/'+id+'/');
 assert.equal(f.canonicalNode.href,canonical+lang+'/'+id+'/');
 assert.equal(f.alternates.length,6);
 assert.equal(JSON.parse(f.json.textContent).inLanguage,lang);
 f.c.bb2ProfileRoute('profile',false);
 assert.equal(f.location.href,origin+'profile/?lang='+lang);
 f.c.bb2ProfileRoute('venues',false);
 assert.equal(f.location.href,origin+'?lang='+lang+'#venues');
 f.c.bb2ProfileRoute('wild',false);
 assert.equal(f.location.href,origin+lang+'/');
 f.c.bb2ProfileRoute('dex',false);
 assert.equal(f.location.href,origin+route(lang));
 f.c.bb2ProfileRoute(id==='map'?'carte':id,false);
 assert.equal(f.location.href,origin+lang+'/'+id+'/');
 const legacy=fixture(lang,'?lang='+lang+'#'+(id==='map'?'carte':id));
 legacy.c.bb2ProfileRoute(id==='map'?'carte':id,true);
 assert.equal(legacy.location.href,origin+lang+'/'+id+'/');
}
for(const lang of langs){
 const deep=fixture(lang,'?lang='+lang+'#key-items/Pierre%20Feu');
 deep.c.bb2ProfileRoute('key-items',true);
 assert.equal(deep.location.href,origin+lang+'/key-items/#key-items/Pierre%20Feu');
 assert.equal(deep.canonicalNode.href,canonical+lang+'/key-items/');
 deep.c.bb2ProfileRoute('dex',false);
 assert.equal(deep.location.href,origin+route(lang));
}

for(const lang of langs){
 const f=fixture(lang,lang+'/trainers/');
 const base=f.document.querySelector('base[data-bb2-profile-base]');
 const href=base.href;
 f.c.bb2ProfileRoute('trainers',true);
 const alternatives=[...f.alternates];
 f.c.bb2ProfileRoute('trainers',false);
 assert.deepEqual(f.alternates,alternatives,'Repeated route replaced SEO links');
 for(const id of ['profile','dex','venues','wild','key-items','level-caps','legendaries','shiny-rates','trainers','map','tms','secrets','story-guide']){
  f.c.bb2ProfileRoute(id==='map'?'carte':id,false);
  assert.equal(f.document.querySelector('base[data-bb2-profile-base]'),base,'Asset base replaced');
  assert.equal(base.href,href,'Asset base rewritten during navigation');
 }
}
console.log('OK: all five languages retain one stable asset base across every indexable route.');

const i18n=read('bb2-i18n.js').replace('window.BB2_T=legacy;','window.testChangeLanguage=changeLanguage;window.BB2_T=legacy;');
const languages=langs.map(id=>({id,enabled:true,locale:id,base:id==='fr'?'fr':'en',ui:{path:id}}));
for(const lang of langs){
 const location={href:origin+route(lang)+'?lang=es#dex/493-1'};
 let saved='it';
 const c={URL,Intl,location,navigator:{language:'en'},localStorage:{getItem:()=>saved,setItem:(_,v)=>{saved=v;}},window:{}};
 vm.createContext(c);vm.runInContext(i18n,c);
 await c.window.BB2_I18N.load({entry:e=>Promise.resolve(e.path==='registry'?{schema:1,languages,default:'en'}:{messages:{}})},{path:'registry'});
 assert.equal(c.window.BB2_LANG,lang);assert.equal(saved,lang);
 c.window.testChangeLanguage('ja');
 assert.equal(location.href,origin+route('ja')+'#dex/493-1');
}
for(const lang of langs){
 const location={href:origin+lang+'/?lang=ja'};
 let saved='it';
 const c={URL,Intl,location,navigator:{language:'en'},localStorage:{getItem:()=>saved,setItem:(_,v)=>{saved=v;}},window:{}};
 vm.createContext(c);vm.runInContext(i18n,c);
 await c.window.BB2_I18N.load({entry:e=>Promise.resolve(e.path==='registry'?{schema:1,languages,default:'en'}:{messages:{}})},{path:'registry'});
 assert.equal(c.window.BB2_LANG,lang);
 c.window.testChangeLanguage('es');
 assert.equal(location.href,origin+'es/');
}
for(const lang of langs)for(const id of ['shiny-rates','level-caps','trainers','key-items','legendaries','map','tms','secrets','story-guide']){
 const location={href:origin+lang+'/'+id+'/?lang=ja'};
 let saved='it';
 const c={URL,Intl,location,navigator:{language:'en'},localStorage:{getItem:()=>saved,setItem:(_,v)=>{saved=v;}},window:{}};
 vm.createContext(c);vm.runInContext(i18n,c);
 await c.window.BB2_I18N.load({entry:e=>Promise.resolve(e.path==='registry'?{schema:1,languages,default:'en'}:{messages:{}})},{path:'registry'});
 assert.equal(c.window.BB2_LANG,lang);
 assert.equal(saved,lang);
 c.window.testChangeLanguage('es');
 assert.equal(location.href,origin+'es/'+id+'/');
}
for(const lang of langs){
 const location={href:origin+lang+'/key-items/#key-items/Pierre%20Feu'};
 const c={URL,Intl,location,navigator:{language:'en'},localStorage:{getItem:()=>lang,setItem(){}},window:{}};
 vm.createContext(c);vm.runInContext(i18n,c);
 await c.window.BB2_I18N.load({entry:e=>Promise.resolve(e.path==='registry'?{schema:1,languages,default:'en'}:{messages:{}})},{path:'registry'});
 c.window.testChangeLanguage('ja');
 assert.equal(location.href,origin+'ja/key-items/#key-items/Pierre%20Feu');
}
console.log('OK: five localized Pokédex and guide routes, 45 localized section routes, language path precedence, legacy links, Arceus deep links, canonical metadata, hreflang and in-place Guide/Profile transitions. Browser smoke test still required.');
