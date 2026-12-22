// Dependency-free contract test of the navigation controller. Real browser
// history/permission behavior still needs a browser smoke test (see below).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
const source=fs.readFileSync(fileURLToPath(new URL('../docs/js/calc-navigation.js',import.meta.url)),'utf8');
function fixture(path,lang){
 const origin='https://example.test',base=origin+'/bb2/docs/';
 const events=new Map(),docEvents=new Map(),bases=[];
 const location={href:base+path};
 let stack=[{url:location.href,state:null}],index=0,focused=0,sync=0,shown=null,imports=0;
 function element(tag){
  return {tag,style:{},isConnected:true,children:[],contentWindow:tag==='iframe'?{}:null,
   setAttribute(){},addEventListener(){},append(n){this.children.push(n);},focus(){focused++;},
   showModal(){this.open=true;},close(){this.open=false;},remove(){this.isConnected=false;const i=bases.indexOf(this);if(i>=0)bases.splice(i,1);}};
 }
 const doc={currentScript:{src:base+'js/calc-navigation.js?v=1'},title:'Guide',documentElement:{style:{overflow:'auto'}},
  head:{prepend:n=>bases.unshift(n)},body:element('body'),querySelector:s=>s==='base'?bases[0]||null:null,
  createElement:element,addEventListener:(name,fn)=>docEvents.set(name,fn)};
 if(path.startsWith('profile/')){const b=element('base');b.href=base;bases.push(b);}
 function travel(i){index=i;location.href=stack[index].url;events.get('popstate')?.({});}
 const history={get state(){return stack[index].state;},pushState(state,_,url){stack=stack.slice(0,index+1);stack.push({state,url});index++;location.href=url;},replaceState(state,_,url){stack[index]={state,url};location.href=url;},back(){travel(index-1);},forward(){travel(index+1);}};
 const profile={syncNow(){sync++;},async importManualSave(f){imports++;return f.name==='test.sav';}};
 const c={URL,document:doc,location,history,HTMLDialogElement:class{showModal(){}},BB2_LANG:lang,bb2Profile:profile,show:id=>shown=id,scrollTo(){},addEventListener:(name,fn)=>events.set(name,fn)};c.window=c;vm.createContext(c);vm.runInContext(source,c);
 function click({target='',ctrlKey=false,href=base+'calc/index.html',button=0}={}){
  const a={href,target,isConnected:true,hasAttribute:()=>false,focus(){focused++;}};
  const e={button,ctrlKey,defaultPrevented:false,target:{closest:()=>a},preventDefault(){this.defaultPrevented=true;}};
  docEvents.get('click')(e);return e.defaultPrevented;
 }
 function dialog(){return doc.body.children.filter(n=>n.tag==='dialog'&&n.isConnected).at(-1);}
 return {c,doc,history,bases,click,dialog,events,profile,get sync(){return sync;},get shown(){return shown;},get imports(){return imports;},get focused(){return focused;}};
}
for(const lang of ['fr','en','it','es','ja'])for(const path of ['profile/?lang='+lang,'?lang='+lang+'#trainers']){
 const f=fixture(path,lang),{c,history}=f,original=c.location.href,originalBase=f.bases[0];
 assert.equal(f.click({ctrlKey:true}),false);assert.equal(f.click({target:'_blank'}),false);assert.equal(f.click({button:1}),false);
 assert.equal(f.click(),true);assert.equal(c.location.href,`https://example.test/bb2/docs/calc/?lang=${lang}`);
 const d=f.dialog(),frame=d.children[0],child=frame.contentWindow;assert(d.open);assert.equal(new URL(frame.src).searchParams.get('bb2-embedded'),'1');assert.notEqual(frame.src,c.location.href);assert.equal(f.bases.length,1);assert.equal(c.bb2Profile,f.profile);
 assert.equal(c.BB2CalcNavigation.returnToGuide({},false),false);
 assert.equal(await c.BB2CalcNavigation.importSave(child,{name:'test.sav'}),true);assert.equal(f.imports,1);
 assert.equal(c.BB2CalcNavigation.returnToGuide(child,false),true);assert.equal(c.location.href,original);assert.equal(f.dialog(),undefined);assert.equal(f.bases[0],originalBase);assert.equal(f.sync,1);assert.equal(c.bb2Profile,f.profile);assert.equal(f.doc.documentElement.style.overflow,'auto');
 history.forward();assert(f.dialog()?.open);const child2=f.dialog().children[0].contentWindow;
 assert.equal(c.BB2CalcNavigation.changeLanguage(child2,'https://example.test/bb2/docs/calc/?lang=es&bb2-embedded=1'),true);assert.equal(c.location.href,'https://example.test/bb2/docs/calc/?lang=es');
 let stopped=false;f.events.get('hashchange')({oldURL:c.location.href,newURL:original,stopImmediatePropagation(){stopped=true;}});assert(stopped);
 assert.equal(c.BB2CalcNavigation.returnToGuide(child2,true),true);assert.equal(f.shown,'profile');assert.equal(f.sync,2);assert.equal(c.location.href,original);
}
const catalogue=fs.readFileSync(fileURLToPath(new URL('../docs/js/trainer-catalogue.js',import.meta.url)),'utf8');
const cardCode=catalogue.slice(catalogue.indexOf('const CALC_BOUND'),catalogue.indexOf('function attachFoldControls('));
assert.doesNotMatch(cardCode,/window\.open|_blank|stopPropagation/);
for(const lang of ['fr','en','it','es','ja'])for(const src of ['venues','trainers']){
 const f=fixture('?lang='+lang+'&pwa=1#trainers',lang),original=f.c.location.href;
 const listeners={},btn={target:'_blank',removeAttribute(k){delete this[k]},addEventListener(k,fn){listeners[k]=fn}};
 const active={dataset:{pick:'0'}},who={querySelector:()=>btn};
 const card={dataset:{},querySelector:q=>q.includes('who')?who:active};
 const ctx={window:{BB2_I18N:{lang}},currentMode:()=> 'easy',card,src};
 vm.runInNewContext(cardCode+'\nattachCalcButton(card,src,41);',ctx);
 assert.equal(btn.target,undefined);active.dataset.pick='2';listeners.pointerdown();
 const href=new URL(btn.href,'https://example.test/bb2/docs/').href;
 assert.equal(href,'https://example.test/bb2/docs/calc/index.html?src='+src+'&art=41&var=2&diff=easy&lang='+lang);
 assert(!f.click({href,ctrlKey:true}));assert(!f.click({href,button:1}));
 assert(f.click({href}));
 for(const url of [f.c.location.href,f.dialog().children[0].src]){
  const p=new URL(url).searchParams;
  for(const [k,v] of new URL(href).searchParams)assert.equal(p.get(k),v);
  assert.equal(p.get('pwa'),'1');
 }
 f.history.back();assert.equal(f.c.location.href,original);assert.equal(f.dialog(),undefined);
}


console.log('OK: Calc navigation controller (FR/EN/IT/ES/JA, trainer links, PWA, Profile/Guide, back/forward, separate-tab links, language, manual import bridge, live Profile identity).');
