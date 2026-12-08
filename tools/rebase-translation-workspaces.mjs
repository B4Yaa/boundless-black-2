// Extend existing review workspaces to the current source without losing reviewed entries.
// This does not activate or overwrite any live language pack.
import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {sources,prepare,validate} from './translation-workspace.mjs';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url))), work=path.join(root,'tools/translations-v56');
const read=f=>JSON.parse(fs.readFileSync(f,'utf8')),write=(f,v)=>fs.writeFileSync(f,JSON.stringify(v,null,2)+'\n');
const src=sources(),temp=fs.mkdtempSync(path.join(os.tmpdir(),'bb2-workspaces-'));
try{
 const plans=[];
 for(const lang of ['it','es']){
  const old=path.join(work,lang),next=path.join(temp,lang),meta=read(path.join(old,'workspace.json'));
  prepare(lang,next);
  const fresh=read(path.join(next,'workspace.json'));fresh.source=meta.source;fresh.uiDraft=meta.uiDraft;write(path.join(next,'workspace.json'),fresh);
  const coverage={};let retained=0,newRows=0;
  for(const name of fresh.files){
   const oldFile=path.join(old,name),rows=read(path.join(next,name));
   const previous=fs.existsSync(oldFile)?read(oldFile):[],byId=new Map(previous.map(r=>[r.id,r]));
   const found=new Set();
   for(const row of rows){const prior=byId.get(row.id);if(prior&&prior.english===row.english&&prior.kind===row.kind&&JSON.stringify(prior.targets)===JSON.stringify(row.targets)){
    row.status=prior.status;row.translation=prior.translation;if(prior.origin!==undefined)row.origin=prior.origin;found.add(prior.id);retained++;
   }else newRows++;}
   // Refuse to silently discard any translation, even from a stale source.
   const lost=previous.filter(r=>!found.has(r.id)&&r.status!=='missing');assert.equal(lost.length,0,lang+'/'+name+': translations need manual rebase: '+lost.map(r=>r.id).join(', '));
   write(path.join(next,name),rows);
   const c={entries:rows.length,targets:0,candidate:0,approved:0,missing:0,candidateTargets:0,approvedTargets:0,missingTargets:0};for(const r of rows){c.targets+=r.targets.length;c[r.status]++;c[r.status+'Targets']+=r.targets.length;}coverage[name.slice(0,-5)]=c;
  }
  write(path.join(next,'coverage.json'),coverage);validate(next,src);plans.push({old,next});console.log('OK '+lang+': '+retained+' existing rows retained, '+newRows+' new review rows.');
 }
 // Both workspaces validated before applying either one. Old files not in the new inventory remain untouched.
 for(const {old,next} of plans)fs.cpSync(next,old,{recursive:true});
}finally{fs.rmSync(temp,{recursive:true,force:true});}
