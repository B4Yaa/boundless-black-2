import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

export const SCHEMA = 1;
export const inputs = ['pokedex_and_moves.json','trainers_unified.json','wild_and_grottos.json','location_items.json'];
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.dirname(here);
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
// Generated candidate JSON and tracked guide references have canonical LF bytes.
// Preserve every other byte, including UTF-8 bytes and any BOM. Never use this
// for raw extractor exports: their source manifest must match exact bytes.
export function readCanonicalText(file) {
  const b=fs.readFileSync(file);
  return Buffer.from(b.toString('latin1').replace(/\r\n/g,'\n'),'latin1');
}
const read = f => JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''));
const eq = (a,b) => JSON.stringify(a) === JSON.stringify(b);
const has = (o,k) => Object.hasOwn(o,k);
const without = (o,...keys) => Object.fromEntries(Object.entries(o).filter(([k])=>!keys.includes(k)));
const arr = (o,k) => {assert(Array.isArray(o?.[k]),`Missing array: ${k}`);return o[k];};
function index(rows,field,label) {
  const m = new Map();
  for (const row of rows) {
    const id = row?.[field];
    assert(Number.isSafeInteger(id) && id>=0,`${label}: invalid ${field}`);
    assert(!m.has(id),`${label}: duplicate ${id}`);
    m.set(id,row);
  }
  return m;
}
function keyed(rows,field,label) {
  const out = new Map();
  for(const r of rows) {assert(typeof r[field]==='string' && !out.has(r[field]),`${label}: invalid/duplicate ${field} ${r[field]}`);out.set(r[field],r);}
  return out;
}
const nonzero = a => Array.isArray(a)&&a.some(Boolean);
const nameKey = s => String(s??'').trim();
const num = (s,prefix) => {
  const m=String(s??'').match(new RegExp(`^${prefix} #(\\d+)$`));
  return m?Number(m[1]):null;
};
function safeOut(out,repo,src) {
  // Resolve nearest existing ancestor, including symlinks, before checking paths.
  function real(p) {const r=path.resolve(p);if(fs.existsSync(r))return fs.realpathSync(r);const parent=path.dirname(r);return path.join(real(parent),path.basename(r));}
  const dest=real(out), protectedDirs=[real(path.join(repo,'docs')),real(src),real(path.join(repo,'.git'))];
  const within=(a,b)=>{if(process.platform==='win32'){a=a.toLowerCase();b=b.toLowerCase();}return a===b||a.startsWith(b+path.sep);};
  for(const d of protectedDirs) assert(!within(dest,d)&&!within(d,dest),`Unsafe output: ${dest}`);
  assert(!fs.existsSync(dest),`Output already exists: ${dest}. Choose a new directory.`);
  return dest;
}
export function build(inputDir,repo,outDir) {
  const input=path.resolve(inputDir), output=safeOut(outDir,repo,input);
  const sourceHashes=Object.fromEntries(inputs.map(f=>[f,sha(fs.readFileSync(path.join(input,f)))]));
  const sourceManifestPath=path.join(input,'manifest.json');
  let sourceManifest=null;
  if(fs.existsSync(sourceManifestPath)){
    const m=read(sourceManifestPath);
    assert.equal(m.schema,2,'Unsupported extractor manifest');
    assert.equal(m.status,'candidate-only');
    assert(/^[a-f0-9]{64}$/.test(m.rom?.sha256??''),'Invalid source ROM fingerprint');
    const required=[...inputs,'facilities.json','trainers_raw.json','rom_inventory.json','extraction_report.json','trainers_unified.js'];
    assert.deepEqual(Object.keys(m.files).sort(),required.sort(),'Incomplete extractor manifest');
    for(const f of required){const b=fs.readFileSync(path.join(input,f));assert.equal(b.length,m.files[f].bytes,`Source size mismatch: ${f}`);assert.equal(sha(b),m.files[f].sha256,`Source hash mismatch: ${f}`);}
    sourceManifest=m;
  }
  const [dex,trainers,wild,item]=inputs.map(f=>read(path.join(input,f)));
  const species=arr(dex,'species'), moves=arr(dex,'moves'), abilities=arr(dex,'abilities');
  const sm=index(species,'id','species'), mm=index(moves,'id','moves'), am=index(abilities,'id','abilities');
  assert(Array.isArray(trainers),'trainers_unified.json must be an array');
  index(trainers,'id','trainers');
  const wildRows=arr(wild,'wildEncounters'), grottoRows=arr(wild,'hiddenGrottos'), headers=arr(wild,'zoneHeaders');
  const wm=index(wildRows,'id','wild encounters');index(grottoRows,'id','grottos');index(headers,'id','zone headers');
  const items=arr(item.itemsCatalog,'items');
  for(const k of ['tmTable','extraTms']) arr(dex,k);
  assert(dex.shardTutors && typeof dex.shardTutors==='object','Missing shardTutors');
  const docPath='docs/data/pokedex.json',enPath='docs/i18n/en-core.json',zonePath='docs/data/explore-zones.json';
  const fr=read(path.join(repo,docPath)), en=read(path.join(repo,enPath)).dex, zones=read(path.join(repo,zonePath));
  const frByKey=keyed(arr(fr,'mons'),'k','FR Pokédex'), enByKey=keyed(arr(en,'mons'),'k','EN Pokédex');
  assert(frByKey.size===enByKey.size && [...frByKey.keys()].every(k=>enByKey.has(k)),'FR/EN keys differ');
  assert(Array.isArray(zones),'Zone dataset must be an array');
  keyed(zones,'id','zones');
  const docHashes=Object.fromEntries([docPath,enPath,zonePath].map(f=>[f,sha(readCanonicalText(path.join(repo,f)))]));
  const issues={};
  function issue(kind,detail) {(issues[kind]??=[]).push(detail);}
  const mappings=[];
  const extraMatches={abilitySets:0,learnsets:0,eggMoves:0};
  const sortedIds=a=>[...new Set(a.filter(Boolean))].sort((a,b)=>a-b);
  const verified = new Map();
  function recordFor(id,form) {
    const base=sm.get(id);
    if(!base)return null;
    if(form===0)return base;
    if(form>0 && form<base.formCount && base.formStatsIdx>0)return sm.get(base.formStatsIdx+form-1)??null;
    return null;
  }
  for(const [key,f] of frByKey) {
    assert(/^\d+-\d+$/.test(key),`Invalid Pokédex key ${key}`);
    const [id,form]=key.split('-').map(Number), e=enByKey.get(key);
    const r=recordFor(id,form);
    const matches=!!r&&eq(r.baseStats,f.s)&&eq(r.types,f.t)&&eq(r.baseStats,e.s)&&eq(r.types,e.t);
    const entry={key,speciesId:id,form,nationalId:f.d,personalId:r?.id??null,
      status:matches?'stats-types-match':r?'difference':'unresolved'};
    if(matches) {
      verified.set(key,r);
      const abilityIds=sortedIds(r.abilities), guideAbilityIds=sortedIds([...f.a,f.h]);
      const rawLevels=r.learnset.map(x=>[x.level,x.moveId]);
      entry.checks={
        abilitySet: eq(abilityIds,guideAbilityIds)&&eq(abilityIds,sortedIds([...e.a,e.h])),
        learnset: eq(rawLevels,f.lv??[])&&eq(rawLevels,e.lv??[]),
        eggMoves: eq(r.eggMoves,f.egg??[])&&eq(r.eggMoves,e.egg??[])
      };
      if(entry.checks.abilitySet)extraMatches.abilitySets++;
      else issue('abilitySetDifference',{key,rom:abilityIds,doc:guideAbilityIds});
      if(entry.checks.learnset)extraMatches.learnsets++;
      else issue('learnsetDifference',{key});
      if(entry.checks.eggMoves)extraMatches.eggMoves++;
      else issue('eggMoveDifference',{key});
    }
    else issue('pokedexMapping',entry);
    mappings.push(entry);
  }
  const docMoves=Object.entries(fr.moves).map(([k,f])=>{
    const id=Number(k),r=mm.get(id),e=en.moves[k];
    const fields=r?[r.type,r.cat,r.power,r.acc,r.pp]:null;
    const matches=!!r&&!!e&&eq(f.slice(1),fields)&&eq(e.slice(1),fields);
    if(!matches)issue('moveDifference',{id,doc:f.slice(1),rom:fields});
    return {id,status:matches?'numeric-fields-match':r?'difference':'unresolved'};
  });
  const docAbilities=Object.keys(fr.abilities).map(k=>{
    const id=Number(k),r=am.get(id);
    if(!r)issue('missingAbility',{id});
    return {id,status:r?'id-present':'unresolved'};
  });
  const moveByName=new Map();
  for(const m of moves){const k=nameKey(m.name);if(!k)continue;const a=moveByName.get(k)??[];a.push(m.id);moveByName.set(k,a);}
  const native=!!sourceManifest;
  const formAlias=(id,form)=>{
    if(!native||!Number.isInteger(form)||form<=0)return null;
    const base=sm.get(id),key=`${id}-0`;
    return base&&base.formStatsIdx===0&&form<base.formCount&&verified.has(key)?key:null;
  };
  const trainerLabels={}, trainerCandidates=[];
  let trainerFormAliases=0,wildFormAliases=0,nativeMoveCount=0,nativeExplicitCount=0,nativeDerivedCount=0,nativeItemCount=0;
  let memberCount=0,memberMapped=0,memberMissingMoves=0,memberZeroStats=0,memberMissingAbilities=0,trainerMissingLocations=0,itemIdCount=0;
  let explicitMoves=0,matchedMoves=0;
  for(const t of trainers){
    const party=arr(t,'party'); if(!t.location)trainerMissingLocations++;
    trainerLabels[t.id]={name:t.name,className:t.className};
    const partyOut=party.map((m,slot)=>{
      memberCount++;
      assert(Number.isSafeInteger(m.speciesId)&&Number.isSafeInteger(m.form),`Bad trainer species/form: ${t.id}:${slot}`);
      const key=`${m.speciesId}-${m.form}`, alias=verified.has(key)?null:formAlias(m.speciesId,m.form);
      const displayKey=alias??key,r=verified.get(displayKey);
      if(r)memberMapped++; else issue('trainerUnmappedSpecies',{trainerId:t.id,slot,key});
      if(alias){trainerFormAliases++;issue('trainerSharedPersonalForm',{trainerId:t.id,slot,rawKey:key,displayCandidate:alias});}
      if(!nonzero(m.base))memberZeroStats++;
      if(!m.abil)memberMissingAbilities++;
      const rawMoves=arr(m,'moves');
      if(!rawMoves.length)memberMissingMoves++;
      const fromIds=Array.isArray(m.moveIds);
      if(native)assert(fromIds,`Missing native moveIds: ${t.id}:${slot}`);
      if(fromIds){
        assert(m.moveIds.every(id=>Number.isSafeInteger(id)&&id>0&&mm.has(id)),`Unknown native move ID: ${t.id}:${slot}`);
        assert.equal(m.moveIds.length,rawMoves.length,`Native move count differs: ${t.id}:${slot}`);
        if(m.movesSource==='explicit-rom-slots'){
          assert(Array.isArray(m.moveSlots)&&m.moveSlots.length===4&&m.moveSlots.every(id=>Number.isSafeInteger(id)&&id>=0),`Invalid raw move slots: ${t.id}:${slot}`);
          assert.deepEqual(m.moveSlots.filter(Boolean),m.moveIds,`Explicit move slots differ from IDs: ${t.id}:${slot}`);
          nativeExplicitCount+=m.moveIds.length;
        }else if(m.movesSource==='level-up-derived')nativeDerivedCount+=m.moveIds.length;
        nativeMoveCount+=m.moveIds.length;
      }
      const moveIds=rawMoves.map((name,i)=>{
        if(fromIds){
          const id=m.moveIds[i];explicitMoves++;matchedMoves++;
          if(nameKey(mm.get(id).name)!==nameKey(name))issue('nativeMoveLabelDifference',{trainerId:t.id,slot,id,label:name,canonical:mm.get(id).name});
          return id;
        }
        explicitMoves++;
        const ids=moveByName.get(nameKey(name))??[];
        const numeric=num(name,'Move');
        const id=ids.length===1?ids[0]:ids.length===0&&numeric!==null&&mm.has(numeric)?numeric:null;
        if(id===null)issue('unresolvedTrainerMove',{trainerId:t.id,slot,name,candidateIds:ids});
        else matchedMoves++;
        return id;
      });
      let itemId=num(m.item,'Item');
      if(Object.hasOwn(m,'itemId')){
        assert(Number.isSafeInteger(m.itemId)&&m.itemId>=0,`Invalid native item ID: ${t.id}:${slot}`);
        itemId=m.itemId;
        if(itemId>0){
          nativeItemCount++;
          if(!item.romItemNames?.[itemId])issue('unknownNativeHeldItem',{trainerId:t.id,slot,itemId});
        }
      }else if(native)throw Error(`Missing native item ID: ${t.id}:${slot}`);
      if(itemId!==null&&(!native||itemId!==0))itemIdCount++;
      // Keep raw exported values and proposed enrichment separate. Slot 0
      // does not establish a deterministic ability; never guess moves or items.
      const candidate=r?{pokedexKey:displayKey,personalId:r.id,baseStats:r.baseStats,types:r.types,
        rawPossibleAbilityIds:[...new Set(r.abilities.filter(Boolean))],abilitySetMatchesGuide:eq(sortedIds(r.abilities),sortedIds([...frByKey.get(displayKey).a,frByKey.get(displayKey).h])),
        ...(alias?{rawFormKey:key,mappingStatus:'shared-personal-display-candidate'}:{})}:null;
      return {...without(m,'name','item','abil','moves'),rawName:m.name,rawItem:m.item,rawAbility:m.abil,
        rawMoves,moveIds,itemId,personalCandidate:candidate};
    });
    trainerCandidates.push({...without(t,'name','className','party'),party:partyOut});
  }
  let missingWildSpecies=0,unmappedWildForms=0,missingWildRefs=0;
  for(const row of wildRows)for(const season of arr(row,'seasons')){
    assert(season.tables&&typeof season.tables==='object',`Missing encounter tables: ${row.id}`);
    for(const [method,slots] of Object.entries(season.tables)){
      assert(Array.isArray(slots),`Invalid encounter slots ${row.id}/${method}`);
      for(const m of slots){
        if(!sm.has(m.species)){missingWildSpecies++;issue('wildMissingSpecies',{wildId:row.id,method,species:m.species});}
        if(!verified.has(`${m.species}-${m.form}`)){
          const alias=formAlias(m.species,m.form);
          if(alias){wildFormAliases++;issue('wildSharedPersonalForm',{wildId:row.id,season:season.season,method,species:m.species,form:m.form,displayCandidate:alias});}
          else {unmappedWildForms++;issue('wildUnmappedForm',{wildId:row.id,season:season.season,method,species:m.species,form:m.form});}
        }
      }
    }
  }
  for(const h of headers)if(h.wildId!==null&&h.wildId!==undefined&&!wm.has(h.wildId)){
    missingWildRefs++;issue('missingWildReference',{zoneHeaderId:h.id,wildId:h.wildId});
  }
  const tracking={zoneIds:zones.map(z=>z.id),keys:{}};
  for(const cat of ['trainers','items','tms','legends']){
    const keys=new Set();
    for(const z of zones)for(const x of arr(z,cat))if(x.key)keys.add(x.key);
    tracking.keys[cat]=[...keys].sort();
  }
  const labels={romEnglish:{
    species:Object.fromEntries(species.filter(x=>x.name).map(x=>[x.id,x.name])),
    moves:Object.fromEntries(moves.map(x=>[x.id,x.name])),
    abilities:Object.fromEntries(abilities.map(x=>[x.id,{name:x.name,description:x.desc}])),
    trainers:trainerLabels,locations:Object.fromEntries(headers.map(x=>[x.id,x.locName]))
  },documentation:{
    fr:{species:Object.fromEntries([...frByKey].map(([k,x])=>[k,x.n])),moves:Object.fromEntries(Object.entries(fr.moves).map(([k,v])=>[k,v[0]])),abilities:fr.abilities},
    en:{species:Object.fromEntries([...enByKey].map(([k,x])=>[k,x.n])),moves:Object.fromEntries(Object.entries(en.moves).map(([k,v])=>[k,v[0]])),abilities:en.abilities}
  }};
  const files={
    'species.json':species.map(x=>without(x,'name')),
    'moves.json':moves.map(x=>without(x,'name')),
    'abilities.json':abilities.map(x=>without(x,'name','desc')),
    'pokedex-mapping.json':mappings,
    'move-mapping.json':docMoves,'ability-mapping.json':docAbilities,
    'trainers.json':trainerCandidates,
    'wild.json':wildRows,'grottos.json':grottoRows,
    'zone-headers.json':headers.map(x=>without(x,'locName')),
    'tutors-and-tms.json':{tmTable:dex.tmTable,extraTms:dex.extraTms,shardTutors:dex.shardTutors},
    'items-catalog.json':item,
    'labels.json':labels,'tracking-reference.json':tracking,
    'report.json':{
      schema:SCHEMA,status:'candidate-only',sourceHashes,docHashes,
      ...(native?{sourceRom:sourceManifest.rom,sourceManifestFiles:sourceManifest.files,sourceExtractorVersion:sourceManifest.extractorVersion??null,sourceGeneration:sourceManifest.generation??null,
        nativeIds:{moves:nativeMoveCount,explicitSlots:nativeExplicitCount,derivedMoves:nativeDerivedCount,heldItems:nativeItemCount,trainerSharedPersonalForms:trainerFormAliases,wildSharedPersonalForms:wildFormAliases}}:{}),
      counts:{personalRecords:species.length,rawNamedSpecies:species.filter(x=>x.name).length,
        rawZeroStats:species.filter(x=>!nonzero(x.baseStats)).length,moves:moves.length,abilities:abilities.length,
        documentedPokemon:mappings.length,matchedPokemon:verified.size,additionalPokemonFieldMatches:extraMatches,
        documentedMoves:docMoves.length,matchedMoves:docMoves.filter(x=>x.status==='numeric-fields-match').length,
        documentedAbilities:docAbilities.length,presentAbilityIds:docAbilities.filter(x=>x.status==='id-present').length,
        trainers:trainers.length,trainerMembers:memberCount,trainerMembersMapped:memberMapped,trainerMembersZeroStats:memberZeroStats,
        trainerMembersMissingAbilities:memberMissingAbilities,trainerMembersMissingMoves:memberMissingMoves,trainerMissingLocations,
        trainerMoveNames:explicitMoves,trainerMoveIdsMatched:matchedMoves,trainerItemIdsRecovered:itemIdCount,
        wildTables:wildRows.length,grottos:grottoRows.length,zoneHeaders:headers.length,missingWildRefs,
        missingWildSpecies,unmappedWildForms,itemCatalogEntries:items.length,documentedZones:zones.length,
        trackingKeys:Object.fromEntries(Object.entries(tracking.keys).map(([k,v])=>[k,v.length])),
        textBanks:Object.fromEntries(Object.entries(dex.texts??{}).map(([k,v])=>[k,Array.isArray(v)?v.length:null])),
        romItemNames:Array.isArray(item.romItemNames)?item.romItemNames.length:null},
      issues,limitations:[
        'Candidate only: no runtime integration or automatic publication.',
        'Personal mapping checks base stats and types in both FR and EN. Ability sets, exact ordered learnsets and egg moves are audited separately; differences must not overwrite the guide.',
        'Trainer location, save flags, move slots, nature, IVs and EVs are not validated against the ROM.',
        'Empty ability, move or item text is not proof of absence. No missing moves are guessed.',
        'No mapping between ROM trainer IDs and documentation tracking keys is inferred.',
        'Item catalog includes historical guide/terrain data; not a full ROM extraction.',
        'Wild/grotto tables are not mapped to documentation zones by names alone.',
        'Tracking key counts include optional entries and only keys in explore-zones.json; they are not the profile completion totals.',
        native?'ROM identity is provided by the verified extractor manifest. Raw levels and explicit slots are preserved; shared-personal aliases are display candidates, not form substitutions.':'Input hashes identify export files, not the ROM itself.'
      ]}
  };
  fs.mkdirSync(path.dirname(output),{recursive:true});
  const tmp=fs.mkdtempSync(path.join(path.dirname(output),'.bb2-rom-'));
  try{
    const manifest={schema:SCHEMA,status:'candidate-only',sourceHashes,docHashes,files:{}};
    for(const [f,v] of Object.entries(files)){
      const data=JSON.stringify(v)+'\n';
      fs.writeFileSync(path.join(tmp,f),data);
      manifest.files[f]={sha256:sha(data),bytes:Buffer.byteLength(data)};
    }
    fs.writeFileSync(path.join(tmp,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
    fs.renameSync(tmp,output);
  }catch(e){fs.rmSync(tmp,{recursive:true,force:true});throw e;}
  return files['report.json'];
}
export function verify(dir){
  const m=read(path.join(dir,'manifest.json'));
  assert.equal(m.schema,SCHEMA);assert.equal(m.status,'candidate-only');
  const expected=['species.json','moves.json','abilities.json','pokedex-mapping.json','move-mapping.json','ability-mapping.json','trainers.json','wild.json','grottos.json','zone-headers.json','tutors-and-tms.json','items-catalog.json','labels.json','tracking-reference.json','report.json'];
  assert.deepEqual(Object.keys(m.files).sort(),expected.sort(),'Manifest files differ');
  for(const [f,meta] of Object.entries(m.files)){const b=readCanonicalText(path.join(dir,f));assert.equal(b.length,meta.bytes,`${f}: size mismatch`);assert.equal(sha(b),meta.sha256,`${f}: hash mismatch`);JSON.parse(b.toString('utf8'));}
  const r=read(path.join(dir,'report.json'));
  assert.deepEqual(r.sourceHashes,m.sourceHashes);assert.deepEqual(r.docHashes,m.docHashes);
  return m;
}
export function compare(oldDir,newDir) {
  const a=verify(oldDir),b=verify(newDir);
  const result={sourceFilesChanged:inputs.filter(f=>a.sourceHashes[f]!==b.sourceHashes[f]),docFilesChanged:Object.keys(a.docHashes).filter(f=>a.docHashes[f]!==b.docHashes[f]),datasets:{}};
  const keys={'species.json':'id','moves.json':'id','abilities.json':'id','pokedex-mapping.json':'key','move-mapping.json':'id','ability-mapping.json':'id','trainers.json':'id','wild.json':'id','grottos.json':'id','zone-headers.json':'id'};
  for(const f of Object.keys(a.files)){
    if(a.files[f].sha256===b.files[f].sha256){result.datasets[f]={changed:false};continue;}
    const field=keys[f];if(!field){result.datasets[f]={changed:true};continue;}
    const x=new Map(read(path.join(oldDir,f)).map(r=>[r[field],r])),y=new Map(read(path.join(newDir,f)).map(r=>[r[field],r]));
    result.datasets[f]={changed:true,added:[...y.keys()].filter(k=>!x.has(k)),removed:[...x.keys()].filter(k=>!y.has(k)),modified:[...y.keys()].filter(k=>x.has(k)&&!eq(x.get(k),y.get(k)))};
  }
  return result;
}
function main(){
  const [cmd,...args]=process.argv.slice(2);
  if(cmd==='build'&&args.length===2){
    const report=build(args[0],root,args[1]);
    console.log(JSON.stringify(report.counts,null,2));console.log('OK: candidate snapshot created; production data unchanged.');
  }else if(cmd==='verify'&&args.length===1){const m=verify(args[0]);console.log(`OK: ${Object.keys(m.files).length} candidate files verified.`);}
  else if(cmd==='compare'&&args.length===2)console.log(JSON.stringify(compare(...args),null,2));
  else throw new Error('Usage: node tools/rom-pipeline.mjs build <exports-dir> <new-output-dir> | verify <snapshot-dir> | compare <old-dir> <new-dir>');
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{main();}catch(e){console.error('ERROR:',e.message);process.exitCode=1;}
}
