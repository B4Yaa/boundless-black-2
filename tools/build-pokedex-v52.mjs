// V5.2: build a reviewable catalogue from a verified V5.1.2 ROM snapshot.
// Usage: node tools/build-pokedex-v52.mjs <snapshot-dir> <new-preview-dir>
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const repo=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const [snapshot,out]=process.argv.slice(2);
if(!snapshot||!out||process.argv.length!==4)throw Error('Usage: node tools/build-pokedex-v52.mjs <snapshot-dir> <new-preview-dir>');
const src=path.resolve(snapshot), dest=path.resolve(out);
const docs=path.join(repo,'docs');
function within(child,parent){const rel=path.relative(parent,child);return rel===''||(!rel.startsWith('..'+path.sep)&&rel!=='..'&&!path.isAbsolute(rel));}
assert(!within(dest,docs)&&!within(dest,src),'Preview must be outside docs and the source snapshot');
assert(!fs.existsSync(dest),'Preview already exists; choose a new directory');
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const get=f=>read(path.join(docs,f));
const sha=b=>createHash('sha256').update(b).digest('hex');
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const source=read(path.join(src,'manifest.json'));
assert.equal(source.schema,2);assert(/^[a-f0-9]{64}$/.test(source.rom?.sha256||''),'Missing ROM fingerprint');
assert(source.files?.['pokedex_and_moves.json'],'Missing source catalogue hash');
for(const [file,entry] of Object.entries(source.files)){
 assert(/^[a-zA-Z0-9_.-]+$/.test(file)&&file!=='.'&&file!=='..','Unsafe snapshot filename');
 const b=fs.readFileSync(path.join(src,file));
 assert.equal(b.length,entry.bytes,'Source size '+file);assert.equal(sha(b),entry.sha256,'Source hash '+file);
}
const raw=read(path.join(src,'pokedex_and_moves.json'));
const fr=get('data/pokedex.json'), oldEn=get('i18n/en-core.json'), en=oldEn.dex;
const by=(arr,key='id')=>{const out=new Map();for(const x of arr){assert(!out.has(x[key]),'Duplicate '+key+': '+x[key]);out.set(x[key],x);}return out;};
const personal=by(raw.species), rawMoves=by(raw.moves), rawAbilities=by(raw.abilities), tm=by(raw.tmTable,'bitIdx');
const fmons=by(fr.mons,'k'), emons=by(en.mons,'k');
assert.equal(fmons.size,1317);assert.equal(emons.size,1317);
assert.equal(new Set(fr.mons.map(x=>x.d)).size,1025);
assert.deepEqual([...fmons.keys()],[...emons.keys()]);
const game={schema:1,source:{rom:source.rom,extractorVersion:source.extractorVersion,pokedexSha256:source.files['pokedex_and_moves.json'].sha256},colours:fr.colours,mons:[],moves:{},abilities:raw.abilities.map(a=>a.id),edges:fr.edges.map(e=>e.slice(0,2))};
assert.deepEqual(game.edges,en.edges.map(e=>e.slice(0,2)));
for(const x of raw.moves){
 assert([x.type,x.cat,x.power,x.acc,x.pp,x.priority].every(Number.isInteger),'Invalid move '+x.id);
 assert(x.type>=0&&x.type<fr.types.length&&x.cat>=0&&x.cat<fr.cats.length,'Move type/category '+x.id);
 const bytes=Buffer.from(x.rawHex,'hex');assert(bytes.length>=7,'Missing raw move '+x.id);
 assert.deepEqual([x.type,x.cat,x.power,x.acc,x.pp,x.priority],[bytes[0],bytes[2],bytes[3],bytes[4],bytes[5],bytes.readInt8(6)],'Binary move mismatch '+x.id);
 game.moves[x.id]=[x.type,x.cat,x.power,x.acc,x.pp,x.priority];
}
const report={schema:1,source:game.source,policy:{
 statsTypes:'ROM; mismatches against reference are review candidates, not silently published',
 abilities:'ROM for non-inherited forms; explicit historical battle-form display overrides retained',
 learnsets:'ROM for non-inherited forms; same links retained for battle forms',
 tm:'Decoded ROM compatibility flags; existing entries must remain a subset; newly decoded bits retained as candidates pending in-game validation',
 evolutions:'Historical localized descriptions preserved; raw method/target records stored separately',
 tutors:'Raw compatibility and tables stored separately, no new UI in V5.2'
 },counts:{species:0,forms:0,statsTypesMatched:0,abilityMatched:0,learnsetsMatched:0,eggMatched:0,moveNumericsMatched:0,inheritedForms:0,battleAbilityOverrides:0,tmMatched:0,tmDifferent:0,tmAdded:0,tmRemoved:0},differences:{statsTypes:[],ability:[],learnset:[],egg:[],moves:[],tm:[],battleOverrides:[]}};
const details={schema:1,source:game.source,entries:{},tmTable:raw.tmTable,extraTms:raw.extraTms,shardTutors:raw.shardTutors,romEnglishLabels:{moves:Object.fromEntries(raw.moves.map(x=>[x.id,x.name])),abilities:Object.fromEntries(raw.abilities.map(x=>[x.id,{name:x.name,description:x.desc}]))}};
const tmCode=s=>s.replace(/^CT/,'TM').replace(/^CS/,'HM');
const tmSort=(a,b)=>a[0].startsWith('TM')!==b[0].startsWith('TM')?(a[0].startsWith('TM')?-1:1):a[0].localeCompare(b[0],'en');
const normalTm=list=>list.map(([c,id])=>[tmCode(c),id]).sort(tmSort);
const listKey=x=>JSON.stringify(x);
for(const [key,f] of fmons){
 const e=emons.get(key), [id,form]=key.split('-').map(Number), base=personal.get(id);
 assert(base&&Number.isInteger(form)&&form>=0,'Unknown species '+key);
 assert(form===0||(form<base.formCount&&base.formStatsIdx>0),'Unresolved form '+key);
 const r=personal.get(form?base.formStatsIdx+form-1:id);
 assert(r,'Missing personal '+key);
 assert.equal(f.d,e.d);assert.deepEqual(f.s,e.s);assert.deepEqual(f.t,e.t);
 assert.deepEqual(f.a,e.a);assert.equal(f.h,e.h);assert.equal(f.same,e.same);assert.equal(f.tag,e.tag);
 assert.deepEqual(f.lv,e.lv);assert.deepEqual(f.egg,e.egg);assert.deepEqual(normalTm(f.tm??[]),normalTm(e.tm??[]));
 // Cross-check available binary fields independently of the decoded export.
 const bin=Buffer.from(r.rawPersonalHex,'hex');assert(bin.length>=0x4c,'Missing raw personal '+key);
 assert.deepEqual(r.baseStats,[bin[0],bin[1],bin[2],bin[4],bin[5],bin[3]]);
 assert.deepEqual(r.types,bin[6]===bin[7]?[bin[6]]:[bin[6],bin[7]]);
 assert.deepEqual(r.abilities,[bin[24]|bin[53]<<8,bin[25]|bin[54]<<8,bin[26]|bin[55]<<8]);
 const binaryTm=[];for(let bit=0;bit<=100;bit++)if(bin[0x28+(bit>>3)]&(1<<(bit&7)))binaryTm.push(bit);
 assert.deepEqual(r.tmBits.filter(b=>b<=100),binaryTm,'Personal TM flags '+key);
 const m={k:key,d:f.d,t:r.types,s:r.baseStats,a:[...new Set(r.abilities.slice(0,2).filter(Boolean))]};
 if(r.abilities[2]&&!m.a.includes(r.abilities[2]))m.h=r.abilities[2];
 if(eq(m.s,f.s)&&eq(m.t,f.t))report.counts.statsTypesMatched++;
 else report.differences.statsTypes.push({key,previous:{stats:f.s,types:f.t},rom:{stats:m.s,types:m.t}});
 if(f.tag)m.tag=f.tag;
 const romLv=r.learnset.map(x=>[x.level,x.moveId]);
 const oldAbilities=[f.a,f.h??0], romAbilities=[m.a,m.h??0];
 if(f.same){
  report.counts.inheritedForms++;
  m.same=f.same;
  if(!eq(oldAbilities,romAbilities)){report.counts.battleAbilityOverrides++;report.differences.battleOverrides.push({key,display:oldAbilities,romSlots:r.abilities});}
  // The documented battle form has its own ability but uses the base-form learnset.
  m.a=f.a;delete m.h;if(f.h)m.h=f.h;
 } else {
  if(eq(oldAbilities,romAbilities))report.counts.abilityMatched++;
  else report.differences.ability.push({key,previous:oldAbilities,rom:romAbilities});
  m.lv=romLv;
  if(eq(m.lv,f.lv??[]))report.counts.learnsetsMatched++;else report.differences.learnset.push({key,previous:f.lv??[],rom:m.lv});
  const romTm=r.tmBits.map(bit=>{const x=tm.get(bit);assert(x,'Unknown TM bit '+bit+' '+key);return [x.code,x.moveId];}).sort(tmSort);
  const old=normalTm(f.tm??[]);
  const a=new Set(old.map(listKey)),b=new Set(romTm.map(listKey));
  const added=romTm.filter(x=>!a.has(listKey(x))),removed=old.filter(x=>!b.has(listKey(x)));
  if(added.length||removed.length){report.counts.tmDifferent++;report.counts.tmAdded+=added.length;report.counts.tmRemoved+=removed.length;report.differences.tm.push({key,added,removed});}
  else report.counts.tmMatched++;
  // Preserve the validated historical display subset. The additional bit-level
  // compatibility is available for review; a flag alone does not prove usability in battle/game scripts.
  const validated=new Map(romTm.map(x=>[listKey(x),x]));
  m.tm=(f.tm??[]).map(([code,mid])=>validated.get(listKey([tmCode(code),mid]))??[tmCode(code),mid]);
  if(eq(r.eggMoves,f.egg??[]))report.counts.eggMatched++;else report.differences.egg.push({key,previous:f.egg??[],rom:r.eggMoves});
  if(Object.hasOwn(f,'egg')||r.eggMoves.length)m.egg=r.eggMoves;
 }
 for(const a of [...m.a,m.h].filter(Boolean))assert(rawAbilities.has(a),'Missing ability '+a+' '+key);
 for(const a of [...(m.lv??[]).map(x=>x[1]),...(m.tm??[]).map(x=>x[1]),...(m.egg??[])])assert(rawMoves.has(a),'Missing move '+a+' '+key);
 game.mons.push(m);
 details.entries[key]={personalId:r.id,speciesId:id,form,romAbilitySlots:r.abilities,tmBits:r.tmBits,specialTutorBits:r.specialTutorBits,shardTutorBits:r.shardTutorBits,evos:r.evos,romLearnset:r.learnset,eggMoves:r.eggMoves,inherits:f.same??null};
 report.counts[form===0?'species':'forms']++;
}
for(const [id,v] of Object.entries(fr.moves)){
 assert(en.moves[id]&&game.moves[id],'Missing localized move '+id);
 assert.deepEqual(v.slice(1),en.moves[id].slice(1));
 if(eq(v.slice(1),game.moves[id].slice(0,5)))report.counts.moveNumericsMatched++;
 else report.differences.moves.push({id:Number(id),previous:v.slice(1),rom:game.moves[id]});
}
for(const id of Object.keys(fr.abilities))assert(rawAbilities.has(Number(id))&&en.abilities[id],'Missing localized ability '+id);
for(const [a,b] of game.edges)assert(fmons.has(a)&&fmons.has(b),'Invalid evolution link '+a+' '+b);
const levelEvos={matched:0,candidates:[],other:0};
for(const [a,b,label] of fr.edges){
 const match=/^Niv\. (\d+)$/.exec(label);
 if(!match){levelEvos.other++;continue;}
 const source=details.entries[a], target=details.entries[b], level=Number(match[1]);
 const records=source.evos.filter(x=>x.target===target.speciesId||x.target===target.personalId);
 if(records.some(x=>x.method===4&&x.param===level))levelEvos.matched++;
 else levelEvos.candidates.push({from:a,to:b,displayLevel:level,romRecordsForTarget:records});
}
report.simpleLevelEvolutionAudit=levelEvos;
for(const m of game.mons)if(m.same)assert(fmons.has(m.same),'Invalid inherited form '+m.k);
const labels=(d,lang)=>({schema:1,types:d.types,cats:d.cats,pokemon:Object.fromEntries(d.mons.map(m=>[m.k,m.n])),moves:Object.fromEntries(Object.entries(d.moves).map(([id,v])=>[id,v[0]])),abilities:d.abilities,evolutions:d.edges.map(e=>e[2]),tmPrefix:lang==='fr'?{TM:'CT',HM:'CS'}:{TM:'TM',HM:'HM'}});
const frLabels=labels(fr,'fr'),enLabels=labels(en,'en');
for(const m of game.mons){
 for(const a of [...m.a,m.h].filter(Boolean))assert(frLabels.abilities[a]&&enLabels.abilities[a],'Missing displayed ability '+a);
 for(const id of [...(m.lv??[]).map(x=>x[1]),...(m.tm??[]).map(x=>x[1]),...(m.egg??[])])assert(frLabels.moves[id]&&enLabels.moves[id],'Missing displayed move '+id);
}
report.reviewRequired=Object.entries(report.differences).filter(([k,v])=>v.length&&!['battleOverrides','tm'].includes(k)).map(([k])=>k);
if(report.counts.tmRemoved)report.reviewRequired.push('removedTMCompatibility');
const {dex:unused,...runtimeEnglish}=oldEn;
// The builder never overwrites live files. For future ROMs, compare this preview
// and review mismatches, especially static HTML and evolution/script overrides.
const outputs={'docs/data/dex-game.json':game,'docs/i18n/fr/dex.json':frLabels,'docs/i18n/en/dex.json':enLabels,'docs/i18n/en-runtime.json':runtimeEnglish,'tools/rom-dex-details-v52.json':details,'tools/pokedex-audit-v52.json':report};
const encoded=Object.fromEntries(Object.entries(outputs).map(([name,value])=>[name,JSON.stringify(value)+'\n']));
const nextManifest=get('data/manifest.json');nextManifest.revision='refactor52';
for(const [key,rel] of Object.entries({dexGame:'data/dex-game.json',dexFr:'i18n/fr/dex.json',dexEn:'i18n/en/dex.json',englishRuntime:'i18n/en-runtime.json'})){
 nextManifest.data[key]={path:rel,sha256:sha(encoded['docs/'+rel])};
}
encoded['docs/data/manifest.json']=JSON.stringify(nextManifest,null,2)+'\n';
for(const [name,value] of Object.entries(encoded)){const f=path.join(dest,name);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,value);}
console.log(JSON.stringify(report.counts,null,2));
console.log('Review required:',report.reviewRequired.length?report.reviewRequired.join(', '):'none beyond known form/TM candidates');
console.log('Preview created:',dest);
