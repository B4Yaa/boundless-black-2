import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build,verify} from './rom-pipeline.mjs';
import {audit} from './audit-trainers.mjs';

const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''));
const norm=s=>String(s??'').normalize('NFC').replace(/\s+/g,' ').trim();
const decode=s=>String(s??'').replace(/&#(x[0-9a-f]+|\d+);/gi,(_,n)=>String.fromCodePoint(n[0].toLowerCase()==='x'?parseInt(n.slice(1),16):Number(n))).replace(/&(amp|quot|apos|lt|gt|nbsp);/g,(_,n)=>({amp:'&',quot:'"',apos:"'",lt:'<',gt:'>',nbsp:' '})[n]);
const text=s=>norm(decode(String(s??'').replace(/<[^>]*>/g,'')));
const attr=(s,k)=>s?.match(new RegExp(`\\b${k}="([^"]*)"`))?.[1]??null;
const paragraph=(s,k)=>s.match(new RegExp(`<p\\b([^>]*\\bclass="${k}"[^>]*)>([\\s\\S]*?)<\\/p>`));
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const hashText=f=>sha(fs.readFileSync(f,'utf8').replace(/\r\n/g,'\n'));
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const sig=(name,cls,party)=>JSON.stringify([norm(name),norm(cls),party.map(m=>[norm(m.name),m.level])]);
const isId=x=>Number.isSafeInteger(x)&&x>0;

export function generate(repo,snapshot,candidate){
 const manifest=read(path.join(snapshot,'manifest.json'));
 assert.equal(manifest.schema,2);assert.equal(manifest.status,'candidate-only');
 const source=verify(candidate);
 const report=read(path.join(candidate,'report.json'));
 assert.deepEqual(report.sourceRom,manifest.rom);
 assert.deepEqual(report.sourceManifestFiles,manifest.files);
 for(const [name,meta] of Object.entries(manifest.files)){
  const bytes=fs.readFileSync(path.join(snapshot,name));
  assert.equal(bytes.length,meta.bytes,`source size ${name}`);
  assert.equal(sha(bytes),meta.sha256,`source hash ${name}`);
 }
 const get=f=>read(path.join(repo,f));
 const game=get('docs/data/dex-game.json'), fr=get('docs/i18n/fr/dex.json'), en=get('docs/i18n/en/dex.json');
 assert.equal(game.source.rom.sha256,manifest.rom.sha256,'Regenerate and review the V5.2 Pokédex for this ROM first.');
 const previousAudit=audit(candidate,repo);
 const tracked=new Map();
 for(const r of previousAudit.results){
  // Restrict additional matching wherever a known tracking ID exists, even if it
  // conflicted with the guide party during the earlier audit.
  if(Number.isInteger(r.trainerId))for(const loc of r.locations){
   if(!Number.isInteger(loc.ref))continue;
   const ids=tracked.get(loc.ref)??new Set();ids.add(r.trainerId);tracked.set(loc.ref,ids);
  }
 }
 const labels=read(path.join(candidate,'labels.json')), docNames=labels.documentation.en.species;
 const trainers=read(path.join(candidate,'trainers.json'));
 const bySig=new Map();
 for(const t of trainers){
  const who=labels.romEnglish.trainers[t.id];
  if(!who?.name||!who?.className||!t.party.length)continue;
  const party=t.party.map(m=>({name:m.personalCandidate&&docNames[m.personalCandidate.pokedexKey],level:m.rawLevel}));
  if(party.some(m=>!m.name||!isId(m.level)))continue;
  const k=sig(who.name,who.className,party);
  const hits=bySig.get(k)??[];hits.push(t);bySig.set(k,hits);
 }
 const moveNames=new Map();
 for(const [id,n] of Object.entries(en.moves)){
  const k=norm(n),hits=moveNames.get(k)??[];hits.push(Number(id));moveNames.set(k,hits);
 }
 const moveId=n=>{const ids=moveNames.get(norm(n))??[];return ids.length===1?ids[0]:null;};
 const mappedMove=id=>isId(id)&&Object.hasOwn(game.moves,id)&&Object.hasOwn(fr.moves,id)&&Object.hasOwn(en.moves,id)&&Number.isInteger(game.moves[id][0])&&!!game.colours[game.moves[id][0]];
 const catalogue={schema:1,source:{rom:manifest.rom,extractorVersion:manifest.extractorVersion,trainersSha256:manifest.files['trainers_unified.json'].sha256,facilitiesSha256:manifest.files['facilities.json'].sha256},sections:{}};
 const auditResult={schema:1,source:catalogue.source,trackingReference:{profileSha256:hashText(path.join(repo,'docs/profile.js')),zonesSha256:hashText(path.join(repo,'docs/data/explore-zones.json'))},sections:{},limitations:[
  'Location is not verified by ROM scripts; existing tracking IDs constrain trainer matching.',
  'Untracked guide parties are matched only on a unique exact English name, class, ordered distinct Pokédex form labels and raw levels.',
  'Starter variants embedded in a single grid, ambiguous matches and mismatched tracked identities are not changed.',
  'Only explicit ROM move slots with complete FR/EN labels and a uniquely identified legacy moveset are used at runtime. Derived moves, talents, IVs, EVs, held items, difficulty offsets and all tracking data remain unchanged.',
  'Regular trainer parties inside venues can be matched; randomized facility pools are not equated with named trainers without a decoded identity mapping.'
 ]};
 for(const section of ['trainers','venues']){
  const file=path.join(repo,'docs/fragments',section+'.html');
  const html=fs.readFileSync(file,'utf8'), patches=get('docs/i18n/en-'+section+'.json');
  const articles=[...html.matchAll(/<article\b([^>]*\bclass="trainer"[^>]*)>([\s\S]*?)<\/article>/g)];
  assert(articles.length===([...html.matchAll(/<article\b[^>]*\bclass="trainer"[^>]*>/g)]).length);
  const local=(m,field='text')=>m?norm(patches[attr(m[1],'data-bb2-i18n')]?.[field]??text(m[2])):'';
  const cat={fragmentSha256:hashText(file),translationSha256:hashText(path.join(repo,'docs/i18n/en-'+section+'.json')),articleCount:articles.length,parties:[]};
  const counts={articles:articles.length,partyGrids:0,matchedParties:0,matchedMembers:0,explicitApplied:0,explicitUnchanged:0,explicitChanged:0,derivedPreserved:0,unlocalizedOrUnresolvedPreserved:0};
  const results=[];
  for(const [articleIndex,article] of articles.entries()){
   const body=article[2],name=local(paragraph(body,'tname')),cls=local(paragraph(body,'tclass'));
   const grids=body.split(/<div class="party-grid"[^>]*>/).slice(1);
   counts.partyGrids+=grids.length;
   if(!grids.length){results.push({articleIndex,name,cls,status:'no-ordered-party'});continue;}
   for(const [gridIndex,grid] of grids.entries()){
    const entry={articleIndex,gridIndex,name,cls};
    if(/\bclass="vcard"/.test(grid)){results.push({...entry,status:'starter-variant-preserved'});continue;}
    const chunks=grid.split(/<div class="poke">/).slice(1);
    const guide=chunks.map(chunk=>{
     const pn=paragraph(chunk,'pname'),lv=chunk.match(/<span\b([^>]*\bclass="plv"[^>]*)>([\s\S]*?)<\/span>/);
     if(!pn||!lv)return null;
     const nameFr=text(pn[2].replace(/<span\b[^>]*class="plv"[^>]*>[\s\S]*?<\/span>/,''));
     const name=norm(patches[attr(pn[1],'data-bb2-i18n')]?.text??nameFr);
     const levelText=text(lv[2]);
     const raw=attr(lv[1],'data-lv')??levelText.match(/^\D*(\d+)$/)?.[1];
     const delta=attr(lv[1],'data-dl');
     if(!raw||!/^\d+$/.test(raw)||!isId(Number(raw)))return null;
     const ul=chunk.match(/<ul class="pmoves">([\s\S]*?)<\/ul>/);
     const moves=ul?[...ul[1].matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)].map(li=>{
      const dot=li[1].match(/<span\b([^>]*class="dot"[^>]*)>[\s\S]*?<\/span>/);
      return {fr:text(li[1]),en:norm(patches[attr(dot?.[1],'data-bb2-i18n')]?.tail??text(li[1]))};
     }):[];
     return {name,nameFr,level:Number(raw),levelText,delta,moveNamesFr:moves.map(x=>x.fr),moveIds:moves.map(x=>moveId(x.en))};
    });
    if(!guide.length||guide.some(x=>!x)||!name||!cls){results.push({...entry,status:'unsupported-party'});continue;}
    const hits=bySig.get(sig(name,cls,guide))??[];
    const known=section==='trainers'?tracked.get(articleIndex):null;
    const valid=known?hits.filter(t=>known.has(t.id)):hits;
    if(valid.length!==1||(known&&known.size!==1)){
     results.push({...entry,status:known?'tracking-conflict-or-unresolved':hits.length?'ambiguous-identity':'no-exact-identity',candidateIds:hits.map(t=>t.id),trackingIds:known?[...known]:[]});continue;
    }
    const tr=valid[0];
    const party={articleIndex,gridIndex,trainerId:tr.id,evidence:known?'tracking-and-exact-party':'unique-exact-identity-and-party',members:[]};
    counts.matchedParties++;
    for(const [slot,m] of tr.party.entries()){
     const old=guide[slot];
     const rawSlots=m.moveSlots;
     const explicit=m.movesSource==='explicit-rom-slots';
     const safe=explicit&&Array.isArray(rawSlots)&&rawSlots.length===4&&rawSlots.every(id=>id===0||isId(id))&&eq(rawSlots.filter(Boolean),m.moveIds)&&m.moveIds.length>0&&m.moveIds.every(mappedMove)&&old.moveIds.length>0&&old.moveIds.every(isId);
     const status=safe?(eq(old.moveIds,m.moveIds)?'same':'different'):explicit?'preserved-unresolved':'preserved-derived';
     counts.matchedMembers++;
     if(safe){counts.explicitApplied++;counts[status==='same'?'explicitUnchanged':'explicitChanged']++;}
     else counts[explicit?'unlocalizedOrUnresolvedPreserved':'derivedPreserved']++;
     party.members.push({slot,pokedexKey:m.personalCandidate.pokedexKey,speciesId:m.speciesId,form:m.form,personalId:m.personalId,
      rawLevel:m.rawLevel,guideDifficultyDelta:old.delta,guideNameFr:old.nameFr,guideLevelText:old.levelText,
      guideMoveNamesFr:old.moveNamesFr,guideMoveIds:old.moveIds,moveSlots:rawSlots,moveIds:m.moveIds,movesSource:m.movesSource,status,
      abilityId:m.abilityId,possibleAbilityIds:m.possibleAbilityIds,itemId:m.itemId,natureId:m.natureId,ivs:m.ivs??(Number.isInteger(m.iv)&&m.iv>=0&&m.iv<=31?[m.iv,m.iv,m.iv,m.iv,m.iv,m.iv]:null),evs:m.evs});
    }
    cat.parties.push(party);results.push({...entry,status:'matched',trainerId:tr.id,evidence:party.evidence});
   }
  }
  catalogue.sections[section]=cat;
  const statusCounts=Object.fromEntries([...new Set(results.map(r=>r.status))].map(s=>[s,results.filter(r=>r.status===s).length]));
  auditResult.sections[section]={counts,statusCounts,results,changes:cat.parties.flatMap(t=>t.members.filter(m=>m.status==='different').map(m=>({trainerId:t.trainerId,articleIndex:t.articleIndex,gridIndex:t.gridIndex,slot:m.slot,name:en.pokemon[m.pokedexKey],old:m.guideMoveIds.map(id=>en.moves[id]),new:m.moveIds.map(id=>en.moves[id]),oldFr:m.guideMoveNamesFr,newFr:m.moveIds.map(id=>fr.moves[id])})))};
 }
 // Preserve all bank IDs, including zero/empty placeholders, and validate active
 // set references. Do not equate bank ID with a historical guide trainer ID.
 const facilities=read(path.join(snapshot,'facilities.json'));
 const facilityCatalogue={schema:1,source:catalogue.source,banks:facilities,stats:{}};
 const pools={subwayTrainers:'subwaySets',pwtBasicTrainers:'pwtBasicSets',pwtBasicAces:'pwtBasicSets',pwtAdvTrainers:'pwtAdvSets',pwtAdvAces:'pwtAdvSets',towerTrainers:'towerSets'};
 for(const [bank,rows] of Object.entries(facilities)){
  assert(Array.isArray(rows)&&new Set(rows.map(r=>r.id)).size===rows.length,'bad facility bank '+bank);
  if(bank.endsWith('Sets')){
   const active=rows.filter(r=>r.recordStatus==='active'),empty=rows.filter(r=>r.recordStatus==='empty-placeholder');
   assert.equal(active.length+empty.length,rows.length,'unresolved facility set '+bank);
   assert(empty.every(r=>/^0+$/.test(r.rawHex)),'nonzero placeholder '+bank);
   assert(active.every(r=>isId(r.species)&&Number.isInteger(r.personalId)&&r.moves.every(x=>x===0||Object.hasOwn(game.moves,x))),'invalid facility set '+bank);
   facilityCatalogue.stats[bank]={active:active.length,empty:empty.length};
  }else if(pools[bank]){
   const byId=new Map(facilities[pools[bank]].map(r=>[r.id,r]));
   const refs=rows.flatMap(r=>r.setIds??[]);
   facilityCatalogue.stats[bank]={records:rows.length,missingSetRefs:refs.filter(id=>!byId.has(id)).length,emptySetRefs:refs.filter(id=>byId.get(id)?.recordStatus==='empty-placeholder').length};
  }
 }
 auditResult.facilities=facilityCatalogue.stats;
 return {catalogue,auditResult,facilityCatalogue};
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{
  const [snapshot,out]=process.argv.slice(2);assert(snapshot&&out,'Usage: node tools/build-trainers-v53.mjs <extractor-output> <new-preview-directory>');
  const dest=path.resolve(out);
  function real(p){if(fs.existsSync(p))return fs.realpathSync(p);return path.join(real(path.dirname(p)),path.basename(p));}
  const under=(x,y)=>{const a=path.relative(y,x);return a===''||(!a.startsWith('..'+path.sep)&&a!=='..'&&!path.isAbsolute(a));};
  for(const d of [path.join(root,'docs'),path.join(root,'.git'),snapshot])assert(!under(real(dest),real(d))&&!under(real(d),real(dest)),'Unsafe output');
  assert(!fs.existsSync(dest),'Output already exists');
  fs.mkdirSync(dest,{recursive:true});
  const candidate=path.join(dest,'candidate');
  build(snapshot,root,candidate);
  const {catalogue,auditResult,facilityCatalogue}=generate(root,snapshot,candidate);
  const files={'docs/data/trainers-game.json':catalogue,'tools/trainer-audit-v53.json':auditResult,'tools/facilities-rom-v53.json':facilityCatalogue};
  for(const [f,v] of Object.entries(files)){const target=path.join(dest,f);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,JSON.stringify(v)+'\n');}
  const next=read(path.join(root,'docs/data/manifest.json'));
  next.revision='refactor53';
  next.data.trainersGame={path:'data/trainers-game.json',sha256:hashText(path.join(dest,'docs/data/trainers-game.json'))};
  fs.writeFileSync(path.join(dest,'docs/data/manifest.json'),JSON.stringify(next,null,2)+'\n');
  console.log(JSON.stringify(Object.fromEntries(Object.entries(auditResult.sections).map(([k,v])=>[k,v.counts])),null,2));
  console.log('OK: preview generated, no live files modified.');
 }catch(e){console.error('ERROR:',e.stack);process.exitCode=1;}
}
