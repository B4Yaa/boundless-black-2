import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read=f=>JSON.parse(fs.readFileSync(path.join(root,f),'utf8'));
const hash=f=>createHash('sha256').update(fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n')).digest('hex');
export function build(){
 const game=read('docs/data/dex-game.json'),fr=read('docs/i18n/fr/dex.json'),en=read('docs/i18n/en/dex.json');
 const ref=read('tools/items-reference-v55.json'),raw=read('tools/rom-dex-details-v52.json');
 assert.deepEqual(ref.source,game.source);assert.deepEqual(raw.source,game.source);
 for(const [section,h] of Object.entries(ref.fragmentHashes))assert.equal(hash(`docs/fragments/${section}.html`),h);
 const norm=x=>x.normalize('NFKC').trim().toLowerCase();
 const byName=new Map();
 ref.itemNames.forEach((name,id)=>{if(!name?.trim())return;const key=norm(name);if(!byName.has(key))byName.set(key,[]);byName.get(key).push(id);});
 const machines=raw.tmTable.map(m=>{
  const ids=byName.get(norm(m.code))||[];
  assert.equal(ids.length,1,`machine name: ${m.code}`);
  assert(m.itemId===undefined||m.itemId===ids[0]);
  assert(fr.moves[m.moveId]&&en.moves[m.moveId]&&game.moves[m.moveId]);
  const row=ref.tmRows.find(r=>r.code===m.code);
  assert(row&&row.fr===fr.moves[m.moveId],`machine label: ${m.code}`);
  return {...m,itemId:ids[0]};
 });
 assert.equal(new Set(machines.map(x=>x.code)).size,126);
 const groups=Object.entries(raw.shardTutors.groups).map(([color,list])=>{
  const rows=list.map(x=>{
   assert(fr.moves[x.moveId]&&en.moves[x.moveId]&&game.moves[x.moveId]);
   const other=ref.collaborator.shardTutors.find(r=>r[0]===x.group&&r[2]===x.moveId);
   assert(other&&other[1]===x.cost,`tutor cost mismatch: ${x.moveId}`);
   return {...x};
  }).sort((a,b)=>a.slot-b.slot);
  assert.equal(new Set(rows.map(x=>x.bitIdx)).size,rows.length);
  return {color,id:rows[0].group,locationEn:ref.collaborator.shardTutors.find(r=>r[0]===rows[0].group)[3],moves:rows};
 }).sort((a,b)=>a.id-b.id);
 const monTutors={},extraTm=[],unmatched=[];
 const sets=new Map(machines.map(x=>[x.bitIdx,x]));
 let checked=0;
 for(const mon of game.mons){
  const r=raw.entries[mon.k];assert(r);
  if(r.inherits)continue;
  const ids=[];
  for(const g of groups)for(const bit of r.shardTutorBits[g.color]){
   const m=g.moves.find(x=>x.bitIdx===bit);assert(m,`unknown tutor bit: ${mon.k}/${g.color}/${bit}`);
   ids.push(m.moveId);
  }
  monTutors[mon.k]=ids;
  if(Object.hasOwn(ref.collaborator.compatible,mon.k)){
   const a=[...ids].sort((a,b)=>a-b),b=[...ref.collaborator.compatible[mon.k]].sort((a,b)=>a-b);
   assert.deepEqual(a,b,`collaborator compatibility: ${mon.k}`);checked++;
  }
  const historical=new Map(mon.tm||[]);
  const actual=new Map(r.tmBits.map(bit=>{const m=sets.get(bit);assert(m,`unknown TM bit ${bit}`);return [m.code,m.moveId];}));
  for(const [code,id] of historical)assert.equal(actual.get(code),id,`historical TM missing ${mon.k}/${code}`);
  const added=[...actual].filter(([code])=>!historical.has(code));
  if(added.length)extraTm.push({key:mon.k,added});
 }
 const tmCorroborated=extraTm.reduce((n,r)=>n+r.added.filter(([code])=>ref.collaborator.extraTmConfirmed?.[r.key]?.includes(code)).length,0);
 const items=ref.items.map((r,index)=>{
  const candidates=byName.get(norm(r.en))||[];
  const valid=candidates.length===1&&(!r.terrainIds.length||(r.terrainIds.length===1&&r.terrainIds[0]===candidates[0]));
  const itemId=valid?candidates[0]:null;
  if(!valid)unmatched.push({index,...r,candidates});
  return {index,itemId,candidates:valid?undefined:candidates};
 });
 const tutorCount=groups.reduce((n,g)=>n+g.moves.length,0);
 const compatibilityCount=Object.values(monTutors).reduce((n,a)=>n+a.length,0);
 const catalogue={schema:1,source:game.source,fragmentHashes:ref.fragmentHashes,machines,items,groups,monTutors};
 const audit={schema:1,source:game.source,counts:{machines:machines.length,items:items.length,itemsMapped:items.filter(i=>i.itemId!==null).length,tutorCount,compatibilityCount,compatibleEntries:Object.keys(monTutors).length,collaboratorChecks:checked,extraTmEntries:extraTm.length,extraTmCount:extraTm.reduce((n,x)=>n+x.added.length,0),tmCorroborated},unmatchedItems:unmatched,extraTm,specialTutors:ref.collaborator.specialTutors,notes:['Item locations and flags retained from guide. Exact English-name matches only; duplicate names and missing matches remain unresolved.','Raw extra TM compatibility flags are corroborated by the collaborator catalogue but not enabled pending gameplay validation.','Shard tutor locations are from collaborator guide, not extracted script positions.','Battle-form inheritance retained; special tutor rules not decoded.']};
 return {catalogue,audit};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const dir=process.argv[2];if(!dir)throw Error('Usage: node tools/build-items-v55.mjs <new output folder>');
 const out=path.resolve(dir);
 if(fs.existsSync(out))throw Error('Output already exists; choose a new directory');
 // Never generate directly in a runtime directory.
 const relative=path.relative(path.join(root,'docs'),out);
 if(relative===''||(!relative.startsWith('..'+path.sep)&&relative!=='..'&&!path.isAbsolute(relative)))throw Error('Refusing to write inside docs');
 const {catalogue,audit}=build();fs.mkdirSync(out,{recursive:true});
 for(const [name,data] of [['items-game.json',catalogue],['items-audit-v55.json',audit]])fs.writeFileSync(path.join(out,name),JSON.stringify(data)+'\n');
 console.log(JSON.stringify(audit.counts,null,2));
}
