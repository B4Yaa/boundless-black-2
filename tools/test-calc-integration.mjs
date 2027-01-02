import fs from 'node:fs';import path from 'node:path';import vm from 'node:vm';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url))),docs=path.join(root,'docs');
for(const lang of ['fr','en','it','es','ja']){
 const store=new Map(),requests=[];const context={URL,URLSearchParams,Intl,DOMParser:class{parseFromString(){throw Error('DOM fixture boundary');}},navigator:{language:lang},location:{search:'?lang='+lang},localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},console,fetch:async (rel,opts)=>{requests.push([String(rel),opts?.cache]);const f=path.resolve(docs,'calc',String(rel).split('?')[0]);return {ok:fs.existsSync(f),status:fs.existsSync(f)?200:404,json:async()=>JSON.parse(fs.readFileSync(f,'utf8')),text:async()=>fs.readFileSync(f,'utf8')}}};context.window=context;vm.createContext(context);
 for(const name of ['bb2-calc-engine.js','bb2-calc-adapter.js','bb2-gen5-ai.js'])vm.runInContext(fs.readFileSync(path.join(docs,'calc',name),'utf8'),context,{filename:name});
 const a=await context.BB2CalcAdapter.createAdapter();assert.equal(a.speciesList.length,1317);assert.equal(a.lang,lang);const manifest=JSON.parse(fs.readFileSync(path.join(docs,'data/manifest.json'),'utf8'));for(const key of ['trainersVerified','dexGame','dexEn','itemsGame','specialTutors']){const e=manifest.data[key];assert(requests.some(([url,cache])=>url==='../'+e.path+'?v='+e.sha256&&cache==='no-store'),'unversioned dataset '+key);}assert(requests.some(([url,cache])=>url==='../data/manifest.json'&&cache==='no-store'),'manifest must be fresh');
 // Load lazy datasets up to the DOM boundary: Node has no HTML parser.
 for(const region of ['unova','venues'])await assert.rejects(a.ensureRegionLoaded(region),/DOM fixture boundary/);
 for(const e of [manifest.data.trainerPresentation,manifest.sections.trainers,manifest.sections.venues,manifest.englishSections.trainers,manifest.englishSections.venues])assert(requests.some(([url,cache])=>url==='../'+e.path+'?v='+e.sha256&&cache==='no-store'),'unversioned lazy dataset '+e.path);
 assert.equal(a.moveById.get(261).enName,'Will-O-Wisp');const audited=JSON.parse(fs.readFileSync(path.join(docs,'data/trainers-verified.json'),'utf8'));for(const sec of Object.values(audited.sections))for(const g of sec.grids)for(const m of g.members)for(const id of m[7])assert(a.moveById.has(id),'verified move missing '+id);
 const celebrate=a.moveById.get(606);
 assert.equal(celebrate.enName,'Celebrate');
 assert.equal(celebrate.catEn,'Status');
 const p1=a.buildCalcPokemon({key:'25-0',level:50,nature:'Hardy',ability:'Static'}),p2=a.buildCalcPokemon({key:'4-0',level:50,nature:'Hardy',ability:'Blaze'});const move=a.buildCalcMove('Thunderbolt',false);const result=a.calculate(p1,p2,move,new a.engine.Field());assert(result);assert(result.damage!==undefined);console.log('OK calculator '+lang+': '+a.speciesList.length+' species/forms, '+a.moveList.length+' moves, Thunderbolt damage '+JSON.stringify(result.damage));
 const ai=context.BB2Gen5AI;
 if(lang==='fr'){
  assert.equal(a.resolveMoveEnName('Barrage'),'Barrage');
  assert.equal(a.resolveMoveEnName('Barrage',true),'Block');
 }
 // Overlay 167, 0x021D74CC. Multipliers from -6 through +6.
 const factors=[[2,8],[2,7],[2,6],[2,5],[2,4],[2,3],[2,2],[3,2],[4,2],[5,2],[6,2],[7,2],[8,2]];
 for(const [i,[num,den]] of factors.entries()){
  const mon=a.buildCalcPokemon({key:'25-0',level:50,nature:'Hardy',ability:'Static',boosts:{spe:i-6}});
  assert.equal(a.effectiveSpeed(mon,a.buildCalcField({}),false),Math.floor(mon.rawStats.spe*num/den));
 }
 const appSource=fs.readFileSync(path.join(docs,'calc','bb2-calc-app.js'),'utf8');
 const effects=appSource.slice(appSource.indexOf('    const actors=new Set();'),appSource.indexOf('    function recordLiveBattleDelta'));
 const field={turns:{}};
 const {inferField,usedLiveMove}=new Function('state','adapter','window',effects+';return {inferField,usedLiveMove}')({field},a,context);
 for(const rec of a.moveList){
  const before={slot:1,species:25,moves:[{id:rec.id,pp:1}]};
  const after={...before,moves:[{id:rec.id,pp:0}]};
  assert.equal(usedLiveMove(before,after)?.enName,rec.enName);
  assert.equal(usedLiveMove(before,before),null);
  assert.equal(usedLiveMove(before,{...after,slot:2}),null);
  assert.equal(a.resolveMoveEnName(rec.enName),rec.enName);
  const built=a.buildCalcMove(rec.enName,false).clone();
  assert.equal(built.type,rec.typeEn,rec.enName);
  assert.equal(built.priority,rec.priority,rec.enName);
  assert.equal(built.category,rec.catEn,rec.enName);
  if(rec.bp!==1)assert.equal(built.bp,rec.bp,rec.enName);
 }
 for (const [id,bp] of [[11,55],[136,130],[185,60],[265,70],[330,90],[604,0]]){
   const rec=a.moveById.get(id),mv=a.buildCalcMove(rec.enName,false);
   assert.equal(mv.type,rec.typeEn,rec.enName);assert.equal(mv.category,rec.catEn);
   assert.equal(mv.bp,bp,rec.enName);assert.equal(mv.clone().bp,bp);
 }
 const use=(name,side='p1')=>{
  assert(a.moveList.some(r=>r.enName===name),name);
  inferField(name,side,{},{});
 };
 for(const [name,key,value] of [
  ['Sunny Day','weather','Sun'],['Rain Dance','weather','Rain'],['Sandstorm','weather','Sand'],['Hail','weather','Hail'],
  ['Elec. Terrain','terrain','Electric'],['Grassy Terrain','terrain','Grassy'],['Misty Terrain','terrain','Misty'],
  ['Psychic Terrain','terrain','Psychic'],['Ice Spinner','terrain',''],['Aurora Veil','p1AuroraVeil',true],
  ['Light Screen','p1LightScreen',true],['Reflect','p1Reflect',true],['Tailwind','p1Tailwind',true],
  ['Gravity','isGravity',true],['Magic Room','isMagicRoom',true],['Trick Room','isTrickRoom',true],
  ['Trick Room','isTrickRoom',false],['Magic Room','isMagicRoom',false],['Stone Axe','p2SR',true],
  ['Ceaseless Edge','p2Spikes',1],['Sticky Web','p2StickyWeb',true],['Toxic Spikes','p2ToxicSpikes',1]]){
  use(name);assert.equal(field[key],value,name);assert(field[key+'Inferred']);
 }
 for(let i=0;i<4;i++){use('Spikes');use('Toxic Spikes');}
 assert.equal(field.p2Spikes,3);assert.equal(field.p2ToxicSpikes,2);
 use('Brick Break','p2');assert(!field.p1Reflect&&!field.p1LightScreen&&!field.p1AuroraVeil&&field.p1Tailwind);
 use('Reflect');use('Psychic Fangs','p2');assert(!field.p1Reflect);
 for(const name of ['Rapid Spin','Mortal Spin','Defog','Tidy Up']){
  use('Stealth Rock');use('Stealth Rock','p2');use(name,'p2');
  assert(!field.p2SR&&!field.p2Spikes&&!field.p2ToxicSpikes&&!field.p2StickyWeb);
  assert.equal(field.p1SR,['Rapid Spin','Mortal Spin'].includes(name));
 }
 const member={key:'25-0',level:50,nature:'Hardy',ability:'Static',liveStats:[255,120,110,150,130,133],curHpFlat:222,liveTypes:[10],boosts:{spa:2}};
 const live=a.buildCalcPokemon(member);
 assert.equal(live.clone().rawStats.spa,150);assert.equal(live.clone().maxHP(),255);
 assert.equal(live.clone().originalCurHP,222);assert.equal(live.clone().types[0],'Water');
 assert.equal(a.buildCalcPokemon({...member,liveKO:true}).originalCurHP,0);
 const damage=(pk,m,field,def=p2)=>a.calculate(pk,def,a.buildCalcMove(m,false),a.buildCalcField(field)).range()[1];
 assert(damage(live,'Surf',{})>damage(live,'Surf',{weather:'Sun'}));
 assert(damage(live,'Surf',{})>damage(a.buildCalcPokemon({...member,boosts:{}}),'Surf',{}));
 assert.equal(ai.typeEffectiveness(a.engine.TYPE_CHART[8],'Fire',['Grass'],'Boiler'),0);
 assert.equal(damage(p2,'Flamethrower',{},a.buildCalcPokemon({...member,ability:'Boiler'})),0);
 assert.equal(ai.trainerMask(1,'challenge'),ai.trainerMask(1,'normal')|0x107);assert.equal(ai.trainerMask(0,'easy'),null);
 const row=(name,priority,min,max,pp=1)=>({idx:0,label:name,enName:name,priority,normal:{min,max,avg:(min+max)/2},pp});
 const state={p1:member,p2:{},p1Mode:'save',myActiveIdx:0,myTeam:[member,{...member,key:'6-0',liveTypes:[9,2]},{...member,liveKO:true}],field:{p1SR:true,p1Spikes:1},multiHitOverride:{}};
 const args={adapter:a,state,p1Calc:live,p2Calc:p2,p1Spe:50,p2Spe:90,r1:[row('Surf',0,400,500),row('Quick Attack',1,300,330),row('Extreme Speed',2,350,400,0)],r2:[row('Flamethrower',0,300,310)]};
 const advice=ai.advise(args);
 const wish={idx:1,enName:'Wish',label:'Wish',category:'Status',pp:1};
 const low=[row('Play Rough',0,1,2),wish];
 const team=[[765,57,[583,34,273,242]],[326,57,[94,408,347,156]],[323,58,[414,53,157,281]]]
  .map(([species,level,ids])=>({species,form:0,level,moves:ids.map(id=>({id}))}));
 const matched=a.matchLiveTrainer(team.reverse());
 // Replay the documented parties including the starter and mode variants.
 let identified=0,total=0;
 for(const {members} of audited.sections.trainers.grids){
  for(const id of new Set(members.flatMap(m=>m[9][0]))){
   const variant=members.filter(m=>m[9][0].includes(id));
   if(variant.length>6)continue;
   for(const [mode,scale] of [['normal',0],['challenge',1],['easy',-1]]){
    const party=variant.map(m=>({species:m[9][1],form:m[9][2],level:Math.max(1,m[2]+scale*(id===870?2:Number(m[3]))),moves:m[7].map(id=>({id}))}));
    const found=a.matchLiveTrainer(party.reverse());total++;
    if(found){identified++;assert.equal(found.id,id);assert.equal(found.difficulty,mode);}
   }
  }
 }
 assert(identified>2000);console.log('Unambiguous simulated parties',identified,'/',total);
 assert.equal(matched.id,333);assert.equal(matched.difficulty,'challenge');
 assert.equal(a.matchLiveTrainer(team.slice(1)),null);
 assert.equal(ai.trainerMask(333,'challenge'),0x107);
 // Preserve the actual ability, type and item methods used by trapping checks.
 const testStatus=(name,opts={})=>ai.advise({...args,r2:[low[0],{...wish,enName:name}],p1Spe:120,
  state:{...state,p2:{trainerId:333},oppDiff:'challenge',p1Mode:'custom'},...opts,
  p1Calc:Object.assign(p1.clone(),{originalCurHP:354,maxHP:()=>354,types:['Water']},opts.p1Calc),
  p2Calc:Object.assign(p2.clone(),opts.p2Calc)});
 const briochien=[row('Play Rough',0,15,18),row('Body Slam',0,10,12),wish,row('Crunch',0,9,11)];
 const base=testStatus('Wish',{r2:briochien});
 assert.equal(base.likely,null);assert.equal(base.leaders.map(r=>r.enName).join('/'),'Play Rough/Wish');
 assert.equal(base.others.length,2);
 const taunted={...state,p1Mode:'custom',p2:{conditions:{taunt:true}}};
 const locked=testStatus('Wish',{r2:briochien,state:taunted});
 assert.equal(locked.likely.enName,'Play Rough');assert.equal(locked.others.length,2);
 for(const m of a.moveList.filter(m=>m.catEn==='Status')){
  const advice=testStatus(m.enName,{state:taunted});
  assert.equal(advice.likely.enName,'Play Rough',m.enName);assert.equal(advice.others.length,0);
 }
 assert.equal(testStatus('Thunder Wave').likely.enName,'Thunder Wave');
 assert.equal(testStatus('Thunder Wave',{p1Calc:{types:['Ground'],originalCurHP:100,maxHP:()=>100}}).likely.enName,'Play Rough');
 assert.equal(testStatus('Yawn',{p1Calc:{status:'psn',types:['Ground'],originalCurHP:100,maxHP:()=>100}}).likely.enName,'Play Rough');
 assert.equal(testStatus('Yawn').leaders.length,2);
 const openingId=Array.from({length:2000},(_,i)=>i+1).find(id=>ai.trainerMask(id,'challenge')&8);
 const lead={...state,p1Mode:'custom',p2:{trainerId:openingId,openingTurn:true},oppDiff:'challenge'};
 assert.equal(testStatus('Yawn',{state:lead}).likely.enName,'Yawn');
 lead.p2.openingTurn=false;assert.equal(testStatus('Yawn',{state:lead}).leaders.length,2);
 assert.equal(testStatus('Swords Dance').likely.enName,'Swords Dance');
 assert.equal(testStatus('Swords Dance',{p2Calc:{originalCurHP:25,maxHP:()=>100}}).likely.enName,'Play Rough');
 assert.equal(testStatus('Thunder Wave',{r2:[row('Surf',0,355,360),{...wish,enName:'Thunder Wave'}]}).likely.enName,'Surf');
 assert.equal(ai.advise({...args,r2:[low[0],{...wish,pp:0}]}).likely.enName,'Play Rough');
 assert.equal(ai.advise({...args,r2:[wish]}).likely.enName,'Wish');
 assert.equal(advice.best.enName,'Quick Attack');assert(!advice.danger);
 assert.equal(advice.switches.length,1);assert.equal(advice.switches[0].hazard,127);
 args.r1.pop();args.r1.pop();assert(ai.advise(args).danger);state.field.isTrickRoom=true;assert(!ai.advise(args).danger);
 state.live={onField:[0,1]};assert.equal(ai.advise(args).switches.length,0);


 // Run the real UI with a minimal event/markup fixture. No layout or
 // browser behavior is inferred from this test.
 const elements=new Map(),frames=new Map();
 let frame=0,renders=0,send;
 function el(id){
  if(!elements.has(id))elements.set(id,{id,dataset:{},style:{},classList:{toggle(){}},
   addEventListener(key,fn){this[key]=fn},append(){},insertBefore(){},setAttribute(){},getAttribute(){},
   querySelector(){return null},querySelectorAll(){return []},
   set innerHTML(x){this.html=x;if(id==='c-root')renders++},get innerHTML(){return this.html}});
  return elements.get(id);
 }
 let message={phase:'off',paired:false,detail:'off',download:'download'};
 Object.assign(context,{
  requestAnimationFrame(fn){frames.set(++frame,fn);return frame},cancelAnimationFrame:i=>frames.delete(i),
  document:{getElementById:el,createElement:el,querySelector:()=>null,documentElement:el('html'),body:el('body'),addEventListener(){}},
  addEventListener(){},BB2LiveSession:{offText:'off',subscribe(fn){send=fn;return ()=>send=null},current:()=>message},
  BB2CalcAdapter:{...context.BB2CalcAdapter,createAdapter:async()=>({...a,ensureRegionLoaded:async()=>{}})}
 });
 vm.runInContext(fs.readFileSync(path.join(docs,'calc','bb2-calc-app.js'),'utf8'),context);
 await new Promise(resolve=>setImmediate(resolve));
 const rootEl=el('c-root'),manual=rootEl.html;
 assert(el('c-live-note').textContent.includes('Live Sync'));
 function emit(snapshot){
  message={phase:snapshot?'active':'waiting',paired:true,snapshot:structuredClone(snapshot)};
  send(message);
  for(const fn of frames.values())fn();
  frames.clear();
 }
 function active(slot,species){
  return {slot,species,level:50,form:0,nature:1,ability:9,stats:[109,87,122,130,130],maxHp:180,hp:145,
   ivs:[30,31,31,31,31,31],evs:[0,0,0,0,0,0],types:[12],status:'',heldItem:234,
   stages:[0,0,0,0,0,0,0],moves:[{id:85,pp:1},{id:98,pp:18},{id:347,pp:5},{id:57,pp:2}]};
 }
 const allies=[active(1,25),active(2,25)],foes=[active(1,4),active(2,7)];
 const battle={active:true,source:'overlay167',format:'Singles',playerParty:allies,opponentParty:foes,field:{},
  player:allies[0],opponent:foes[0]};
 const snapshot={party:[],session:'a',battle};
 emit(snapshot);assert(rootEl.html.includes('c-advice'));assert(rootEl.html.includes('145/180'));
 const count=renders;emit(snapshot);assert.equal(renders,count);
 allies[0].moves[3]={id:446,pp:20};emit(snapshot);
 allies[0].moves[3].pp--;emit(snapshot);
 assert(rootEl.html.includes('checked data-f-chk="p2SR"'));
 battle.opponentSide={stealthRock:false};emit(snapshot);
 assert(!rootEl.html.includes('checked data-f-chk="p2SR"'));
 delete battle.opponentSide;
 const spend=(side,name)=>{
  side.moves[3]={id:a.moveList.find(m=>m.enName===name).id,pp:8};emit(snapshot);
  side.moves[3].pp--;emit(snapshot);
 };
 const tauntLabel=a.localizeMoveName('Taunt'),wishLabel=a.localizeMoveName('Wish');
 const summary=()=>rootEl.html.match(/<aside class="c-advice">([^]*?)<\/aside>/)?.[1]||'';
 foes[0].moves[2]={id:273,pp:10};emit(snapshot);
 assert(summary().includes(wishLabel));
 spend(allies[0],'Taunt');
 assert(rootEl.html.includes('≈ '+tauntLabel));assert(!summary().includes(wishLabel));
 for(let i=0;i<3;i++)spend(allies[0],'Thunderbolt');
 assert(summary().includes(wishLabel));
 foes[0].conditions={taunt:true};emit(snapshot);
 assert(rootEl.html.includes('Live Sync · #1 · '+tauntLabel));assert(!summary().includes(wishLabel));
 foes[0].conditions.taunt=false;emit(snapshot);assert(summary().includes(wishLabel));
 spend(allies[0],'Taunt');assert(summary().includes(wishLabel));
 spend(foes[0],'Spikes');assert(rootEl.html.includes('data-f-spikes="p1Spikes:1" aria-pressed="true"'));
 spend(allies[0],'Rapid Spin');assert(rootEl.html.includes('data-f-spikes="p1Spikes:0" aria-pressed="true"'));
 spend(allies[0],'Tailwind');assert(rootEl.html.includes('checked data-f-chk="p1Tailwind"'));
 for(let i=0;i<4;i++)spend(allies[0],'Thunderbolt');
 assert(!rootEl.html.includes('checked data-f-chk="p1Tailwind"'));
 allies[0].hp=97;allies[0].stages[2]=2;allies[0].moves[0].pp=0;
 emit(snapshot);assert(rootEl.html.includes('97/180'));assert(rootEl.html.includes('0 PP'));
 assert.match(rootEl.html,/data-boost="spa">[^]*?<option value="2" selected>/);
 allies[0].hp=0;emit(snapshot);assert(rootEl.html.includes('(0/180)'));
 allies.reverse();foes.reverse();battle.player=allies[0];battle.opponent=foes[0];
 emit(snapshot);assert.equal(rootEl.html.split('Live Sync · #2').length,3);
 battle.format='Doubles';emit(snapshot);assert.equal(rootEl.html.split('c-on-field').length,5);
 emit({session:'a',partyComplete:false,party:[
  {...active(1,25),id:25,moves:[85],hp:undefined,battleValid:true},
  {...active(2,7),id:7,moves:[85],battleValid:undefined}
 ]});
 assert(rootEl.html.includes('Live Sync · #1'));assert(!rootEl.html.includes('Live Sync · #2'));
 emit(null);assert(!rootEl.html.includes('Live Sync · #2'));
 send({phase:'off',paired:false,detail:'off'});
 for(const fn of frames.values())fn();
 assert.equal(rootEl.html,manual);
}
