// National numbers are for display. Only ROM keys are used for matching saves.
(()=>{
'use strict';
const data=window.BB2PlanData;
const base=k=>k.split('-')[0]+'-0';
function level(m){
 if(m.level>0&&m.level<=100)return m.level;
 const curve=data.growth[data.traits[m.key]?.[0]];
 if(!curve||!Number.isInteger(m.exp)||m.exp<0)return null;
 let n=1;
 while(n<100&&m.exp>=curve[n+1])n++;
 return n;
}
function create(dex,wild){
 const by=new Map(dex.mons.map(m=>[m.k,m])),out=new Map(),parent=new Map();
 const bases=dex.mons.filter(m=>m.k.endsWith('-0'));
 for(const [a,b,label] of dex.edges){
  const pair=data.methods[a+'>'+b];
  if(!pair)continue;
  if(!out.has(a))out.set(a,[]);
  out.get(a).push({a,b,label,method:pair[0],param:pair[1]});
  if(!parent.has(b)||a===base(a))parent.set(b,a);
 }
 const wildIds=new Set(wild.map(w=>base(w.key)));
 function baby(k){
  if(k==='490-0')return '489-0';
  const seen=new Set();
  while(parent.has(k)&&!seen.has(k)){seen.add(k);k=parent.get(k);}
  return k;
 }
 const canBreed=m=>{
  const groups=data.traits[m.key]?.slice(1,3);
  return groups&&groups.every(g=>g>0&&g<15)&&![772,773,789,790,791,792,803,804,808,809,891,892,999,1000].includes(by.get(m.key)?.d);
 };
 function run(input,pref={}){
  const {mons,eggs,bag,missing,complete,favorites,league,johto,surf,rod}=input;
  const counts=new Map();
  for(const m of mons)counts.set(base(m.key),(counts.get(base(m.key))||0)+1);
  const targets=pref.living?new Set(bases.filter(m=>!counts.has(m.k)).map(m=>m.k)):new Set(missing);
  const plans=new Map(),locations=new Map();
  const add=rec=>{
   const id=base(rec.key);
   if(!targets.has(id)||pref.available&&rec.lacks?.length)return;
   if(pref.noWild&&rec.kind==='breed'&&!rec.noWild)return;
   if(!plans.has(id))plans.set(id,[]);
   plans.get(id).push(rec);
  };
  const safe=m=>!(pref.shiny&&m.shiny||pref.party&&m.box<0||pref.rare&&base(m.key)!==m.key||
   pref.event&&m.event||pref.favorites&&favorites.has(m.key));
  const usable=mons.filter(m=>by.has(m.key)&&safe(m));
  const carriers=new Map();
  for(const m of usable)if(m.heldItem&&!carriers.has(m.heldItem))carriers.set(m.heldItem,m);
  const has=(id,m)=>bag?.includes(id)||m?.heldItem===id||carriers.has(id);
  function walk(m,k,lv,path=[],spent=0){
   if(path.length>=3)return;
   for(const e of out.get(k)||[]){
    const {method:t,param:p,b}=e;
    if(path.some(x=>x.a===b))continue;
    if(([17,23].includes(t)&&m.gender!==0)||([18,24].includes(t)&&m.gender!==1))continue;
    if(t===45&&Number.isInteger(m.nature)){
     const amped=[0,2,3,4,6,8,9,11,13,14,19,22,24].includes(m.nature);
     if(amped!==(b===base(b)))continue;
    }
    const trade=[5,6,7].includes(t),stone=[8,17,18,44].includes(t);
    const needs=[8,17,18,19,20,41,44].includes(t)?[p]:trade?[731,...(t===6?[p]:[])]:t===15?[4]:[];
    const isLevel=!trade&&!stone&&t!==41;
    const min=[4,9,10,11,12,13,14,15,23,24,32,33,34,35,43,45].includes(t)?p&255:1;
    const next=isLevel&&lv?Math.max(lv+1,min):lv;
    if(next>100)continue;
    const steps=spent+(isLevel&&lv?next-lv:0);
    if(pref.limit&&(!lv||steps>5))continue;
    const chain=path.concat({...e,needs,next,isLevel});
    // Trading is an alternative to using a cord. Do not require both.
    if(trade&&(!has(731,m)||pref.noItems)&&!pref.noTrade)needs.shift();
    const items=chain.flatMap(x=>x.needs);
    if(pref.noItems&&items.length)continue;
    const lacks=items.filter(id=>!has(id,m));
    if(pref.noTrade&&trade&&!has(731,m))continue;
    const simple=[4,14,23,24,45].includes(t)||stone;
    const condition=!simple||m.heldItem===229||!lv||items.some(id=>!bag?.includes(id));
    const score=lacks.length?78:trade&&items.includes(731)?9:condition?42+steps:steps<=1?3+steps:Math.min(65,7+steps*3);
    add({kind:'evo',key:b,score,items,lacks,condition,chain,steps,m,
     gain:new Set(chain.map(x=>base(x.b)).filter(id=>targets.has(id))).size});
    // Only project deterministic intermediate steps. Preserve each new Living Dex entry.
    if([4,14].includes(t)&&!condition&&!lacks.length&&!items.length&&(!pref.living||counts.has(base(b))))
     walk(m,b,next,chain,steps);
   }
  }
  for(const m of usable){
   if(pref.living&&(!complete||counts.get(base(m.key))<2))continue;
   walk(m,m.key,level(m));
  }
  for(const m of eggs)if(by.has(base(m.key))&&safe(m))add({kind:'egg',key:base(m.key),score:5,m});
  if(!pref.noBreed){
   const pool=usable.filter(canBreed),ditto=pool.find(m=>m.key==='132-0');
   const males=pool.filter(m=>m.gender===0&&m.key!=='132-0');
   const emitted=new Set();
   // With no Ditto, prefer an actual pair before suggesting a missing partner.
   if(!ditto)pool.sort((a,b)=>Number(b.gender===1)-Number(a.gender===1));
   for(const m of pool){
    if(m.key==='132-0'||emitted.has(m.key))continue;
    const groups=data.traits[m.key].slice(1,3);
    const mate=ditto||(m.gender===1&&males.find(x=>data.traits[x.key].slice(1,3).some(g=>groups.includes(g))));
    if(!mate&&pref.owned)continue;
    emitted.add(m.key);
    const first=baby(m.key),root=base(first),inc=data.incense[parseInt(root)];
    const options=[[root,inc?.[0]]];
    if(inc)options.push([inc[1]+'-0',null]);
    const twin={'29-0':'32-0','32-0':'29-0','313-0':'314-0','314-0':'313-0'}[root];
    if(twin)options.push([twin,null]);
    for(const [key,item] of options){
     if(!targets.has(key)||pref.noItems&&item||!mate&&wildIds.has(key))continue;
     const lacks=item&&!has(item,m)&&mate?.heldItem!==item?[item]:[];
     const regional=first!==root||m.key!==base(m.key);
     const random=!!twin;
     const score=!mate?94:lacks.length?82:regional?55:random?47:26+(wildIds.has(key)?6:0);
     add({kind:mate?'breed':'partner',key,m,mate,items:item?[item]:[],lacks,regional,random,
      remove:inc&&!item?inc[0]:null,score,noWild:!wildIds.has(key)});
    }
   }
  }
  if(!pref.owned)for(const w of wild){
   const id=base(w.key);
   if(!targets.has(id))continue;
   if(pref.season!==''&&pref.season!=null&&w.seasons.length&&!w.seasons.includes(+pref.season))continue;
   const locked=!input.visited.has(w.i)&&((w.phase.includes('johto')&&!johto)||(w.phase.includes('post')&&!league));
   const water=/surf/i.test(w.method),fishing=/fish/i.test(w.method);
   const gear=(water&&!surf)||(fishing&&!rod);
   if(pref.access&&(!input.visited.has(w.i)||gear))continue;
   const score=10+Math.round(38/(1+w.rate/9))+(!w.method?15:0)+(gear?27:0)+(locked?55:0)+(/rippling|rustling/.test(w.method)?12:0)+(w.seasons.length&&pref.season===''?4:0);
   const rec={...w,score,locked,gear,kind:'wild'};
   add(rec);
   if(!locations.has(w.i))locations.set(w.i,new Map());
   const set=locations.get(w.i);
   if(!set.has(id)||set.get(id).score>score)set.set(id,rec);
  }
  // One stop at a time, removing species already covered by earlier stops.
  const route=[],covered=new Set();
  while(locations.size){
   let best=null;
   for(const [i,set] of locations){
    const encounters=[...set].filter(([key])=>!covered.has(key)).map(([,v])=>v);
    if(!encounters.length)continue;
    const rank=encounters.reduce((n,r)=>n+1/(8+r.score),0);
    if(!best||rank>best.rank)best={i,rank,encounters};
   }
   if(!best)break;
   locations.delete(best.i);
   const potential=new Set();
   for(const w of best.encounters){
    covered.add(base(w.key));
    for(const e of out.get(w.key)||[])if(targets.has(base(e.b)))potential.add(base(e.b));
   }
   best.extra=[...potential].filter(k=>!covered.has(k)).length;
   route.push(best);
  }
  for(const rows of plans.values())rows.sort((a,b)=>a.score-b.score||(b.gain||1)-(a.gain||1));
  return {plans,route,targets,covered,carriers};
 }
 return {by,run,level};
}
window.BB2DexPlan={create,level};
})();
