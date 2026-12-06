import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {build,verify,compare,inputs,readCanonicalText} from './rom-pipeline.mjs';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const baseline=path.join(root,'tools','rom-data');
const m=verify(baseline);
for(const [f,h] of Object.entries(m.docHashes)){
  assert.equal(crypto.createHash('sha256').update(readCanonicalText(path.join(root,f))).digest('hex'),h,`V4 reference changed: ${f}. Generate a fresh candidate snapshot before migrating.`);
}
const load=f=>JSON.parse(fs.readFileSync(path.join(baseline,f),'utf8'));
const report=load('report.json'), mappings=load('pokedex-mapping.json'), tracking=load('tracking-reference.json');
const counts=report.counts;
assert.equal(counts.documentedPokemon,mappings.length);
assert.equal(counts.matchedPokemon,mappings.filter(r=>r.status==='stats-types-match').length);
assert.equal(counts.documentedZones,tracking.zoneIds.length);
assert.equal(counts.trainers,load('trainers.json').length);
assert.equal(counts.trainerMembers,load('trainers.json').reduce((n,t)=>n+t.party.length,0));
assert(Object.values(compare(baseline,baseline).datasets).every(x=>!x.changed));
console.log('OK: candidate files, reference hashes, mapping counts, trainer counts, self-comparison');
// Exercise the exact failure seen after a Windows Git checkout, including
// unchanged UTF-8 bytes, canonical reference hashing and genuine tampering.
const crlfTemp=fs.mkdtempSync(path.join(os.tmpdir(),'bb2-pipeline-crlf-'));
try {
  const toCRLF=b=>Buffer.from(b.toString('latin1').replace(/\r?\n/g,'\r\n'),'latin1');
  for(const f of ['manifest.json',...Object.keys(m.files)]){
    fs.writeFileSync(path.join(crlfTemp,f),toCRLF(fs.readFileSync(path.join(baseline,f))));
  }
  assert.deepEqual(verify(crlfTemp),m);
  assert(Object.values(compare(baseline,crlfTemp).datasets).every(x=>!x.changed));
  const reference=path.join(crlfTemp,'reference.json');
  for(const [f,h] of Object.entries(m.docHashes)){
    fs.writeFileSync(reference,toCRLF(fs.readFileSync(path.join(root,f))));
    assert.equal(crypto.createHash('sha256').update(readCanonicalText(reference)).digest('hex'),h);
  }
  const speciesFile=path.join(crlfTemp,'species.json');
  const bytes=fs.readFileSync(speciesFile);
  // A same-length mutation must still fail SHA-256 verification.
  const changed=Buffer.from(bytes);
  const position=changed.indexOf(0x22);
  assert(position>=0);
  changed[position]=0x27;
  fs.writeFileSync(speciesFile,changed);
  assert.throws(()=>verify(crlfTemp),/hash mismatch/);
  fs.writeFileSync(speciesFile,Buffer.concat([bytes,Buffer.from(' ')]));
  assert.throws(()=>verify(crlfTemp),/size mismatch/);
  console.log('OK: Windows CRLF checkout, unchanged hashes, LF/CRLF comparison, reference hashes and tamper rejection.');
} finally {fs.rmSync(crlfTemp,{recursive:true,force:true});}

const input=process.argv[2];
if(input){
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'bb2-pipeline-test-'));
  try{
    const original=path.join(temp,'original');
    build(input,root,original);
    verify(original);
    const diff=compare(baseline,original);
    assert.deepEqual(diff.sourceFilesChanged,[],'Raw exports differ from the supplied baseline');
    assert(Object.values(diff.datasets).every(x=>!x.changed),'Rebuild is not identical');
    assert.throws(()=>build(input,root,original),/already exists/);
    assert.throws(()=>build(input,root,path.join(root,'docs','DO-NOT-WRITE')), /Unsafe output/);
    const modified=path.join(temp,'input');
    fs.mkdirSync(modified);
    for(const f of inputs)fs.copyFileSync(path.join(input,f),path.join(modified,f));
    const dexPath=path.join(modified,'pokedex_and_moves.json');
    const dex=JSON.parse(fs.readFileSync(dexPath,'utf8').replace(/^\uFEFF/,''));
    dex.moves[0].power++;
    fs.writeFileSync(dexPath,JSON.stringify(dex));
    const changed=path.join(temp,'changed');
    build(modified,root,changed);
    assert(compare(original,changed).datasets['moves.json'].modified.includes(dex.moves[0].id));
    dex.moves.push(dex.moves[0]);fs.writeFileSync(dexPath,JSON.stringify(dex));
    assert.throws(()=>build(modified,root,path.join(temp,'bad')),/duplicate/);
    fs.appendFileSync(path.join(changed,'moves.json'),' ');
    assert.throws(()=>verify(changed),/mismatch/);
    console.log('OK: deterministic rebuild, protected output, changed record, duplicate rejection and tamper detection');
  }finally{fs.rmSync(temp,{recursive:true,force:true});}
}
