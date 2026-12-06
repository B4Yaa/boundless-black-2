import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build,verify} from './rom-pipeline.mjs';
import {audit} from './audit-trainers.mjs';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const input=process.argv[2];
if(!input){console.error('Usage: node tools/validate-rom-pipeline-v512.mjs <verified V5.1.x export folder>');process.exit(1);}
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'bb2-v512-'));
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
try{
  const dest=path.join(tmp,'candidate');
  const r=build(input,root,dest);verify(dest);
  assert(r.sourceRom&&r.nativeIds,'A verified native export is required');
  const raw=read(path.join(input,'trainers_unified.json')),normalized=read(path.join(dest,'trainers.json'));
  const byId=new Map(normalized.map(t=>[t.id,t]));
  for(const t of raw){
    const c=byId.get(t.id);
    assert(c);assert.equal(c.party.length,t.party.length);
    for(const [i,p] of t.party.entries()){
      const q=c.party[i];
      for(const field of ['speciesId','form','lv','moveIds','itemId','movesSource','moveSlots'])assert.deepEqual(q[field],p[field],`${t.id}:${i}:${field}`);
    }
  }
  assert.equal(r.nativeIds.moves,r.nativeIds.explicitSlots+r.nativeIds.derivedMoves);
  assert.throws(()=>build(input,root,dest),/already exists/);
  const a=audit(dest,root);
  assert(a.counts.trackingKeys>0);assert(a.counts.uniqueTrainerCandidates>0);
  assert(a.results.every(x=>x.romLocationVerified===false));
  const copy=path.join(tmp,'tampered');
  fs.cpSync(input,copy,{recursive:true});
  fs.appendFileSync(path.join(copy,'trainers_unified.json'),' ');
  assert.throws(()=>build(copy,root,path.join(tmp,'invalid')),/Source size mismatch|Source hash mismatch/);
  console.log('OK: native IDs, raw levels, explicit slots, forms, item IDs, candidate audit, output protection, input tamper rejection.');
  console.log(JSON.stringify({nativeIds:r.nativeIds,audit:a.counts},null,2));
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
