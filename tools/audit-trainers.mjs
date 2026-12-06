import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {verify} from './rom-pipeline.mjs';

const read=(f)=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''));
const clean=s=>String(s??'').normalize('NFC').replace(/\s+/g,' ').trim();
const decode=s=>String(s??'').replace(/&#(x[0-9a-f]+|\d+);/gi,(_,n)=>String.fromCodePoint(n[0].toLowerCase()==='x'?parseInt(n.slice(1),16):Number(n))).replace(/&(amp|quot|apos|lt|gt|nbsp);/g,(_,n)=>({amp:'&',quot:'"',apos:"'",lt:'<',gt:'>',nbsp:' '})[n]);
const text=s=>clean(decode(String(s??'').replace(/<[^>]*>/g,'')));
const attr=(s,k)=>s?.match(new RegExp(`\\b${k}="([^"]*)"`))?.[1]??null;
const paragraph=(s,k)=>s.match(new RegExp(`<p\\b([^>]*\\bclass="${k}"[^>]*)>([\\s\\S]*?)<\\/p>`));
const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);

export function audit(snapshot,repo){
  const manifest=verify(snapshot);
  const files=['docs/profile.js','docs/data/explore-zones.json','docs/fragments/trainers.html','docs/i18n/en-trainers.json','docs/i18n/en-core.json','docs/js/navigation.js'];
  const sourceHashes=Object.fromEntries(files.map(f=>[f,sha(path.join(repo,f))]));
  const profile=fs.readFileSync(path.join(repo,files[0]),'utf8');
  // Read the existing literal mapping without executing any browser code.
  const mapMatch=profile.match(/const trainerMap=new Map\(Object\.entries\((\{[^\n]*\})\)\);/);
  assert(mapMatch,'Existing tracking map was not found; audit must be adapted.');
  const tracking=JSON.parse(mapMatch[1]),zones=read(path.join(repo,files[1]));
  const html=fs.readFileSync(path.join(repo,files[2]),'utf8'),translations=read(path.join(repo,files[3]));
  const articles=[...html.matchAll(/<article\b([^>]*\bclass="trainer"[^>]*)>([\s\S]*?)<\/article>/g)];
  assert(articles.length&&articles.length===([...html.matchAll(/<article\b[^>]*\bclass="trainer"[^>]*>/g)]).length,'Unexpected trainer fragment structure');
  const docMoves=read(path.join(repo,files[4])).dex.moves;
  const nameToIds=new Map();
  for(const [id,v] of Object.entries(docMoves)){const name=clean(v[0]);const a=nameToIds.get(name)??[];a.push(Number(id));nameToIds.set(name,a);}
  const rawTrainers=read(path.join(snapshot,'trainers.json'));
  const byId=new Map(rawTrainers.map(t=>[t.id,t]));
  const allLabels=read(path.join(snapshot,'labels.json'));
  const labels=allLabels.romEnglish,docSpecies=allLabels.documentation.en.species;
  const translated=(m,field='text')=>{if(!m)return '';return clean(translations[attr(m[1],'data-bb2-i18n')]?.[field]??text(m[2]));};
  function guideParty(body){
    if(/\bclass="vcard"/.test(body))return null; // skip alternate starter/mode teams
    const chunks=body.split(/<div class="poke">/).slice(1);
    return chunks.map(chunk=>{
      const p=paragraph(chunk,'pname');
      const lv=chunk.match(/<span\b([^>]*\bclass="plv"[^>]*)>/);
      if(!p||!lv)return null;
      const name=clean(translations[attr(p[1],'data-bb2-i18n')]?.text??text(p[2].replace(/<span\b[^>]*class="plv"[^>]*>[\s\S]*?<\/span>/,'')));
      const raw=attr(lv[1],'data-lv'),delta=attr(lv[1],'data-dl');
      if(raw===null||delta===null||!/^\d+$/.test(raw)||!/^\d+$/.test(delta))return null;
      const ul=chunk.match(/<ul class="pmoves">([\s\S]*?)<\/ul>/);
      const moveNames=ul?[...ul[1].matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)].map(li=>{
        const dot=li[1].match(/<span\b([^>]*class="dot"[^>]*)>[\s\S]*?<\/span>/);
        return clean(translations[attr(dot?.[1],'data-bb2-i18n')]?.tail??text(li[1]));
      }):[];
      return {name,baseLevel:Number(raw),difficultyDelta:Number(delta),moveNames,moveIds:moveNames.map(name=>{const ids=nameToIds.get(name)??[];return ids.length===1?ids[0]:null;})};
    });
  }
  const byKey=new Map();
  for(const z of zones)for(const tr of z.trainers){
    if(!tr.key)continue;
    const a=byKey.get(tr.key)??[];
    a.push({zoneId:z.id,zoneName:z.name,ref:tr.ref});byKey.set(tr.key,a);
  }
  const results=[];
  for(const [key,locations] of byKey){
    const row={trackingKey:key,locations,source:'existing-documentation-tracking-map',romLocationVerified:false};
    const track=tracking[key];
    if(!track||!Number.isSafeInteger(track.id)){results.push({...row,status:'no-direct-tracking-id'});continue;}
    row.trainerId=track.id;row.region=track.region;
    const tr=byId.get(track.id);
    const refs=[...new Set(locations.map(z=>z.ref))];
    if(!tr||refs.length!==1||!Number.isSafeInteger(refs[0])||!articles[refs[0]]){results.push({...row,status:'unresolved-reference'});continue;}
    row.guideRef=refs[0]; const body=articles[refs[0]][2];
    const name=translated(paragraph(body,'tname')),cls=translated(paragraph(body,'tclass'));
    const romName=clean(labels.trainers[tr.id]?.name),romClass=clean(labels.trainers[tr.id]?.className);
    row.guideName=name;row.romName=romName;row.guideClass=cls;row.romClass=romClass;
    // A name alone is not sufficient. Require existing tracking ID, exact English
    // identity and equal ordered party species names. Do not equate special forms.
    const party=guideParty(body);
    if(!party||party.some(x=>x===null)){results.push({...row,status:'variant-or-unsupported-party'});continue;}
    if(!name||name!==romName||!cls||cls!==romClass||party.length!==tr.party.length||!party.every((x,i)=>{
      const member=tr.party[i],candidate=member.personalCandidate;
      // Use the already stats/types-checked site key, including long names
      // truncated in the ROM (e.g. Dudnsparce). Never infer a different ID.
      const docName=candidate?clean(docSpecies[candidate.pokedexKey]):'';
      return !!candidate&&(x.name===docName||x.name===clean(member.rawName));
    })){
      results.push({...row,status:'identity-or-party-difference'});continue;
    }
    const members=party.map((g,i)=>{
      const m=tr.party[i];
      const rawLevel=m.rawLevel??m.lv;
      const explicit=m.movesSource==='explicit-rom-slots';
      const comparable=explicit&&g.moveIds.length>0&&g.moveIds.every(Number.isSafeInteger);
      return {slot:i,speciesId:m.speciesId,form:m.form,name:g.name,rawLevel,
        guideBaseLevel:g.baseLevel,guideDifficultyDelta:g.difficultyDelta,
        guideEasyLevel:Math.max(1,g.baseLevel-g.difficultyDelta),guideChallengeLevel:g.baseLevel+g.difficultyDelta,
        baseLevelMatches:rawLevel===g.baseLevel,guideMoveNames:g.moveNames,guideMoveIds:g.moveIds,
        romMoveIds:m.moveIds,romMoveNames:m.rawMoves,movesSource:m.movesSource,
        movesStatus:!explicit?'derived-not-compared':!comparable?'unresolved-guide-move':eq(g.moveIds,m.moveIds)?'same':'different'};
    });
    results.push({...row,status:'guide-location-candidate',members});
  }
  const accepted=results.filter(r=>r.status==='guide-location-candidate');
  // One ROM ID may refer to several tracked keys/locations: retain all evidence.
  const counts={trackingKeys:results.length,uniqueTrainerCandidates:new Set(accepted.map(r=>r.trainerId)).size,
    statuses:Object.fromEntries([...new Set(results.map(r=>r.status))].map(s=>[s,results.filter(r=>r.status===s).length])),
    membersCompared:accepted.reduce((n,r)=>n+r.members.length,0),
    baseLevelDifferences:accepted.flatMap(r=>r.members).filter(m=>!m.baseLevelMatches).length,
    explicitMoveDifferences:accepted.flatMap(r=>r.members).filter(m=>m.movesStatus==='different').length,
    trainersWithMoveDifferences:new Set(accepted.filter(r=>r.members.some(m=>m.movesStatus==='different')).map(r=>r.trainerId)).size,
    explicitMovesMatching:accepted.flatMap(r=>r.members).filter(m=>m.movesStatus==='same').length};
  return {status:'candidate-only',sourceRom:read(path.join(snapshot,'report.json')).sourceRom??null,
    snapshotHashes:manifest.files,sourceHashes,counts,limitations:[
      'Guide location candidates are historical tracking references, not decoded ROM scripts.',
      'Only exact trainer name/class and ordered party labels are accepted, with verified Pokédex mapping for truncated ROM names. Alternate teams and ambiguous guide references require manual review.',
      'Guide difficulty offsets are preserved; their runtime equivalence to the ROM is not independently established.',
      'Move comparison only uses explicit ROM slots and uniquely named guide moves; no automatic publication or tracking modification.'
    ],results};
}

const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{
    const [snapshot,out]=process.argv.slice(2);
    assert(snapshot&&out,'Usage: node tools/audit-trainers.mjs <candidate-dir> <new-report.json>');
    const dest=path.resolve(out);
    // Write only a new file, never overwrite a tracked guide or snapshot.
    assert(dest.endsWith('.json'),'Report must be JSON');
    const realParent=fs.realpathSync(path.dirname(dest));
    const under=(x,y)=>{const a=path.relative(y,x);return a===''||(!a.startsWith('..'+path.sep)&&a!=='..'&&!path.isAbsolute(a));};
    assert(!under(realParent,fs.realpathSync(path.join(root,'docs')))&&!under(realParent,fs.realpathSync(snapshot))&&!(fs.existsSync(path.join(root,'.git'))&&under(realParent,fs.realpathSync(path.join(root,'.git')))),'Unsafe report location');
    const result=audit(snapshot,root);
    fs.writeFileSync(dest,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
    console.log(JSON.stringify(result.counts,null,2));console.log('OK: guide audit written; runtime files untouched.');
  }catch(e){console.error('ERROR:',e.message);process.exitCode=1;}
}
