import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build,verify} from './rom-pipeline.mjs';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''));
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const hashText=f=>sha(fs.readFileSync(f,'utf8').replace(/\r\n/g,'\n'));
const norm=s=>String(s??'').normalize('NFC').replace(/[’‘]/g,"'").replace(/\s+/g,' ').trim();
const decode=s=>String(s??'').replace(/&#(x[0-9a-f]+|\d+);/gi,(_,n)=>String.fromCodePoint(n[0].toLowerCase()==='x'?parseInt(n.slice(1),16):Number(n))).replace(/&(amp|quot|apos|lt|gt|nbsp);/g,(_,n)=>({amp:'&',quot:'"',apos:"'",lt:'<',gt:'>',nbsp:' '})[n]);
const text=s=>norm(decode(String(s??'').replace(/<[^>]*>/g,'')));
const attr=(s,k)=>s?.match(new RegExp(`\\b${k}="([^"]*)"`))?.[1]??null;
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const unique=a=>[...new Set(a)];
const sorted=a=>[...a].sort();
const kinds={'Hautes herbes':'grass','Herbes doubles':'darkGrass','Herbes mouvantes, nuages de poussière, ombres':'rustlingGrass','Surf':'surf','Surf, remous':'ripplingSurf','Pêche':'fish','Pêche, remous':'ripplingFish'};
const sameKind={'Identique aux hautes herbes':'grass','Identique au Surf':'surf','Identique à la pêche':'fish'};
const seasons=['Printemps','Été','Automne','Hiver'];
const romanSeasons=['Spring','Summer','Autumn','Winter'];
const sharedForms=new Set([422,423,585,586]); // historical shared-personal display keys; raw form retained
const isLevel=x=>Number.isSafeInteger(x)&&x>=1&&x<=100;
function resolveWithin(repo,snapshot,candidate){
 const manifest=read(path.join(snapshot,'manifest.json'));
 assert.equal(manifest.schema,2);assert.equal(manifest.status,'candidate-only');
 const source=verify(candidate);
 const report=read(path.join(candidate,'report.json'));
 assert.deepEqual(report.sourceRom,manifest.rom);assert.deepEqual(report.sourceManifestFiles,manifest.files);
 for(const [name,meta] of Object.entries(manifest.files)){
  const bytes=fs.readFileSync(path.join(snapshot,name));
  assert.equal(bytes.length,meta.bytes,`source size ${name}`);assert.equal(sha(bytes),meta.sha256,`source hash ${name}`);
 }
 const get=f=>read(path.join(repo,f));
 const game=get('docs/data/dex-game.json'), fr=get('docs/i18n/fr/dex.json'), en=get('docs/i18n/en/dex.json');
 assert.equal(game.source.rom.sha256,manifest.rom.sha256,'Regenerate and review V5.2 for this ROM first');
 const sourceInfo={rom:manifest.rom,extractorVersion:manifest.extractorVersion,wildSha256:manifest.files['wild_and_grottos.json'].sha256};
 const raw=read(path.join(snapshot,'wild_and_grottos.json'));
 const mapping=read(path.join(candidate,'pokedex-mapping.json'));
 const byPair=new Map(mapping.map(m=>[`${m.speciesId}:${m.form}`,m.key]));
 const known=new Set(game.mons.map(m=>m.k));
 function rawKey(x){
  const k=byPair.get(`${x.species}:${x.form}`)??(sharedForms.has(x.species)?byPair.get(`${x.species}:0`):null);
  return known.has(k)?k:null;
 }
 const names=new Map();
 for(const labels of [fr.pokemon,en.pokemon])for(const [k,n] of Object.entries(labels)){
  const name=norm(n).toLowerCase(),a=names.get(name)??new Set();a.add(k);names.set(name,a);
 }
 const lookup=n=>{const a=names.get(norm(n).toLowerCase());return a?.size===1?[...a][0]:null;};
 const patch=get('docs/i18n/en-runtime.json').patches;
 const local=(attrs,body)=>norm(patch[attr(attrs,'data-bb2-i18n')]?.text??text(body));
 const catalogue={schema:1,source:sourceInfo,fragmentSha256:hashText(path.join(repo,'docs/fragments/wild.html')),translationSha256:hashText(path.join(repo,'docs/i18n/en-runtime.json')),zonesSha256:hashText(path.join(repo,'docs/data/explore-zones.json')),routes:[]};
 const audit={schema:1,source:sourceInfo,counts:{routes:0,methods:0,matchedMethodSeasons:0,unmatchedMethodSeasons:0,matchedRows:0,levelChanges:0,weightDifferences:0,shortcutVerified:0,shortcutUnverified:0,grottoCandidates:0,grottoUnmatched:0,grottoLevelFieldsDifferent:0},unresolved:[],weightDifferences:[],levelChanges:[],shortcuts:[],grottos:[],limitations:[
  'ROM wild slot weights are synthesized by extractor constants, not read from the ROM; all historical encounter probabilities are retained. Fishing weights particularly differ.',
  'Only exact ordered display-key sequences from a location name candidate may be applied. When multiple raw signatures exist, existing level ranges can disambiguate them; no correction is inferred from a remaining ambiguity.',
  'Castelia Park is mapped to the Castelia City header only with exact ordered party evidence. Shared seasonal forms retain raw form IDs and the existing display name and sprite.',
  'Grotto locations are candidates by unique exact species set and minimum levels. Raw upper level values are systematically one above the guide; interpretation is not yet verified, so ranges, items and odds are preserved.',
  'Existing same-as-method shortcuts are audited without expanding or removing them. No new location or objective is added by guesswork.'
 ]};
 const byLocation=new Map(),tableMap=new Map(raw.wildEncounters.map(t=>[t.id,t]));
 assert.equal(tableMap.size,raw.wildEncounters.length);
 for(const h of raw.zoneHeaders){
  if(h.wildId===null||!tableMap.has(h.wildId)||!h.locName)continue;
  const n=norm(h.locName),s=byLocation.get(n)??new Set();s.add(h.wildId);byLocation.set(n,s);
 }
 function locationIds(n){
  const wanted=n==='Castelia Park'?'Castelia City':n;
  const hit=[...byLocation.keys()].filter(k=>wanted===k||[' :',':',' (',' '].some(x=>wanted.startsWith(k+x))).sort((a,b)=>b.length-a.length);
  return hit.length?{name:hit[0],ids:[...byLocation.get(hit[0])].sort((a,b)=>a-b)}:{name:null,ids:[]};
 }
 const romSignature=slots=>JSON.stringify(slots.map(r=>[r.species,r.form,r.minLv,r.maxLv,r.weight]));
 const validSlot=r=>rawKey(r)&&isLevel(r.minLv)&&isLevel(r.maxLv)&&r.minLv<=r.maxLv;
 const html=fs.readFileSync(path.join(repo,'docs/fragments/wild.html'),'utf8');
 const sections=[...html.matchAll(/<section\b([^>]*\bclass="route"[^>]*)>([\s\S]*?)<\/section>/g)];
 assert.equal(sections.length,([...html.matchAll(/<section\b[^>]*\bclass="route"[^>]*>/g)]).length);
 const usedGrottos=new Set();
 const uniqueRows=new Set();
 for(const [ri,section] of sections.entries()){
  const body=section[2],heading=body.match(/<h2\b([^>]*)>([\s\S]*?)<\/h2>/);assert(heading);
  const routeFr=text(heading[2]),routeEn=local(heading[1],heading[2]),loc=locationIds(routeEn);
  const rec={index:ri,nameFr:routeFr,methods:[]};
  audit.counts.routes++;
  const methodMatches=[...body.matchAll(/<p\b[^>]*class="season"[^>]*>([\s\S]*?)<\/p>|<div class="method( grotto)?">([\s\S]*?)<\/div>/g)];
  let groupSeason=null,group=0,mi=0;
  const all=[];
  for(const match of methodMatches){
   if(match[1]!==undefined){const i=seasons.indexOf(text(match[1]));groupSeason=i<0?null:i;group++;continue;}
   const b=match[3],heading=b.match(/<h3\b([^>]*)>([\s\S]*?)<\/h3>/);assert(heading);
   const nameFr=text(heading[2]),kind=kinds[nameFr],methodIndex=mi++;
   audit.counts.methods++;
   const rows=[...b.matchAll(/<li\b([^>]*)>([\s\S]*?)<\/li>/g)].map(([,attrs,body],index)=>{
    const nm=body.match(/<span\b([^>]*class="name"[^>]*)>([\s\S]*?)<\/span>/),lv=body.match(/<span class="lv"><small\b[^>]*>[\s\S]*?<\/small>([\s\S]*?)<\/span>/),od=body.match(/<span class="odds">([\s\S]*?)<\/span>/);
    assert(nm&&lv&&od,'Unsupported encounter row');
    const nameFr=text(nm[2]),nameEn=local(nm[1],nm[2]);
    const key=lookup(nameFr)??lookup(nameEn)??(/^Vivaldaim Forme (Été|Automne|Hiver|Printemps)$/.test(nameFr)?'585-0':null);
    const nums=text(lv[1]).match(/\d+/g)?.map(Number)??[];
    assert(nums.length>=1&&nums.length<=2&&nums.every(isLevel),'Unsupported level text');
    const sv=attr(attrs,'data-seasons');
    return {index,nameFr,key,levelText:text(lv[1]),min:nums[0],max:nums.at(-1),odds:text(od[1]),seasons:sv===null?null:sv.split(/\s+/).map(Number)};
   });
   const info={methodIndex,nameFr,kind,groupSeason,group,rows,matched:[]};all.push(info);
   if(match[2]){
    const keys=sorted(unique(rows.map(r=>r.key)));
    const hits=raw.hiddenGrottos.filter(g=>rows.every(r=>r.key)&&eq(keys,sorted(unique(g.pokemon.black2.flat().filter(r=>r.species).map(rawKey))))&&rows.every(r=>g.pokemon.black2.flat().filter(x=>rawKey(x)===r.key).every(x=>x.minLv===r.min)));
    if(hits.length!==1||usedGrottos.has(hits[0].id)){
     audit.counts.grottoUnmatched++;audit.grottos.push({routeIndex:ri,methodIndex,name:routeEn,candidateIds:hits.map(g=>g.id),status:'unresolved'});continue;
    }
    const g=hits[0];usedGrottos.add(g.id);audit.counts.grottoCandidates++;
    const ranges=rows.map(r=>({name:r.nameFr,key:r.key,guide:[r.min,r.max],raw:unique(g.pokemon.black2.flat().filter(x=>rawKey(x)===r.key).map(x=>JSON.stringify([x.minLv,x.maxLv]))).map(JSON.parse)}));
    audit.counts.grottoLevelFieldsDifferent+=ranges.filter(r=>r.raw.some(a=>!eq(a,r.guide))).length;
    audit.grottos.push({routeIndex:ri,methodIndex,name:routeEn,id:g.id,status:'candidate-only',ranges});continue;
   }
   if(!kind){audit.unresolved.push({routeIndex:ri,methodIndex,reason:'unknown-method',nameFr});continue;}
   if(!rows.length)continue;
   const seasonsToCheck=groupSeason!==null?[groupSeason]:rows.some(r=>r.seasons!==null)?[0,1,2,3]:[null];
   const plan=new Map();
   let complete=true;
   for(const season of seasonsToCheck){
    const visible=rows.filter(r=>r.seasons===null||r.seasons.includes(season));
    const hits=[];
    for(const id of loc.ids)for(const [si,seasonData] of tableMap.get(id).seasons.entries()){
     if(season!==null&&seasonData.season!==null&&seasonData.season!==romanSeasons[season])continue;
     const slots=seasonData.tables[kind];
     if(slots.length===visible.length&&slots.every(validSlot)&&visible.every((r,i)=>r.key===rawKey(slots[i])))hits.push({id,si,slots,rate:seasonData.rates[kind]});
    }
    let candidates=hits,evidence='location-and-ordered-keys';
    if(unique(hits.map(h=>romSignature(h.slots))).length>1){
     candidates=hits.filter(h=>h.slots.every((x,i)=>x.minLv===visible[i].min&&x.maxLv===visible[i].max));
     evidence='location-ordered-keys-and-levels';
    }
    if(!candidates.length||unique(candidates.map(h=>romSignature(h.slots))).length!==1){
     complete=false;audit.counts.unmatchedMethodSeasons++;audit.unresolved.push({routeIndex:ri,methodIndex,season,kind,location:routeEn,reason:hits.length?'ambiguous-raw-signature':'no-exact-ordered-keys',candidateIds:unique(hits.map(h=>h.id)),locationIds:loc.ids});continue;
    }
    const hit=candidates[0];
    info.matched.push({season,candidates,visible});
    for(const [i,row] of visible.entries()){
     const x=hit.slots[i];
     const entry=plan.get(row.index)??{index:row.index,key:row.key,nameFr:row.nameFr,levelText:row.levelText,odds:row.odds,variants:[]};
     entry.variants.push([season,x.species,x.form,x.minLv,x.maxLv,x.weight]);
     plan.set(row.index,entry);
    }
    audit.counts.matchedMethodSeasons++;
   }
   // A seasonal row is only rendered if every season that uses it has a
   // resolved source and the visible levels are identical across those seasons.
   if(!complete||plan.size!==rows.length)continue;
   const valid=[...plan.values()].every(row=>unique(row.variants.map(x=>JSON.stringify(x.slice(3,5)))).length===1);
   if(!valid){audit.unresolved.push({routeIndex:ri,methodIndex,reason:'shared-row-level-conflict'});continue;}
   const sourceRefs=info.matched.map(h=>({season:h.season,refs:h.candidates.map(c=>[c.id,c.si,c.rate])}));
   const method={index:methodIndex,nameFr,kind,rows:[...plan.values()].sort((a,b)=>a.index-b.index),sourceRefs};
   rec.methods.push(method);
   for(const row of method.rows){
    assert(!uniqueRows.has(`${ri}:${methodIndex}:${row.index}`));uniqueRows.add(`${ri}:${methodIndex}:${row.index}`);
    const [,species,form,min,max,weight]=row.variants[0],old=rows[row.index];
    if(min!==old.min||max!==old.max){audit.counts.levelChanges++;audit.levelChanges.push({routeIndex:ri,methodIndex,row:row.index,key:row.key,old:[old.min,old.max],new:[min,max]});}
    if(row.variants.some(v=>`${v[5]}%`!==row.odds)){audit.counts.weightDifferences++;audit.weightDifferences.push({routeIndex:ri,methodIndex,row:row.index,kind,key:row.key,guide:row.odds,extractorWeights:unique(row.variants.map(v=>v[5]))});}
   }
  }
  // Existing shortcuts: compare against the same source table(s) as the
  // explicit sibling, never silently expand a differing or ambiguous method.
  for(const info of all.filter(m=>m.kind&&!m.rows.length)){
   // Get original "same" text by method index from the already parsed blocks.
   const b=methodMatches.filter(m=>m[3]!==undefined)[info.methodIndex][3];
   const same=b.match(/<p\b[^>]*class="same"[^>]*>([\s\S]*?)<\/p>/);
   const target=sameKind[text(same?.[1])];
   const refs=all.filter(m=>m.group===info.group&&m.kind===target&&m.rows.length&&m.matched.length);
   const ok=refs.length===1&&refs[0].matched.every(h=>h.candidates.every(c=>{
    const s=tableMap.get(c.id).seasons[c.si],a=s.tables[info.kind],b=s.tables[target];
    return a.length>0&&romSignature(a)===romSignature(b);
   }));
   audit.counts[ok?'shortcutVerified':'shortcutUnverified']++;
   audit.shortcuts.push({routeIndex:ri,methodIndex:info.methodIndex,kind:info.kind,target,status:ok?'same-raw-slots':'preserved-unverified'});
  }
  catalogue.routes.push(rec);
 }
 audit.counts.matchedRows=uniqueRows.size;
 audit.counts.migratedMethods=catalogue.routes.reduce((a,r)=>a+r.methods.length,0);
 audit.counts.migratedRoutes=catalogue.routes.filter(r=>r.methods.length).length;
 audit.counts.rawTables=raw.wildEncounters.length;audit.counts.rawGrottos=raw.hiddenGrottos.length;audit.counts.zoneHeaders=raw.zoneHeaders.length;
 audit.unassignedGrottos=raw.hiddenGrottos.map(g=>g.id).filter(id=>!usedGrottos.has(id));
 audit.counts.rawTablesReferenced=unique(catalogue.routes.flatMap(r=>r.methods.flatMap(m=>m.sourceRefs.flatMap(s=>s.refs.map(x=>x[0]))))).length;
 const archive={schema:1,source:sourceInfo,...raw};
 return {catalogue,audit,archive};
}
export {resolveWithin as generate};
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{
  const [snapshot,out]=process.argv.slice(2);assert(snapshot&&out,'Usage: node tools/build-wild-v54.mjs <extractor-output> <new-preview-directory>');
  const dest=path.resolve(out);
  function real(p){if(fs.existsSync(p))return fs.realpathSync(p);return path.join(real(path.dirname(p)),path.basename(p));}
  const under=(x,y)=>{const a=path.relative(y,x);return a===''||(!a.startsWith('..'+path.sep)&&a!=='..'&&!path.isAbsolute(a));};
  for(const d of [path.join(root,'docs'),path.join(root,'.git'),snapshot])assert(!under(real(dest),real(d))&&!under(real(d),real(dest)),'Unsafe output');
  assert(!fs.existsSync(dest),'Output already exists');
  fs.mkdirSync(dest,{recursive:true});
  const candidate=path.join(dest,'candidate');build(snapshot,root,candidate);
  const {catalogue,audit,archive}=resolveWithin(root,snapshot,candidate);
  for(const [f,v] of Object.entries({'docs/data/wild-game.json':catalogue,'tools/wild-audit-v54.json':audit,'tools/wild-rom-v54.json':archive})){
   const target=path.join(dest,f);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,JSON.stringify(v)+'\n');
  }
  const next=read(path.join(root,'docs/data/manifest.json'));next.revision='refactor54';
  next.data.wildGame={path:'data/wild-game.json',sha256:hashText(path.join(dest,'docs/data/wild-game.json'))};
  fs.writeFileSync(path.join(dest,'docs/data/manifest.json'),JSON.stringify(next,null,2)+'\n');
  console.log(JSON.stringify(audit.counts,null,2));console.log('OK: preview generated, no live files modified.');
 }catch(e){console.error('ERROR:',e.stack);process.exitCode=1;}
}
