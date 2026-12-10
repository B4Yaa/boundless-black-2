// Install the missing wild-held-item sprites locally from PokeAPI/sprites.
// IDs below are BB2 ROM IDs, not PokeAPI item IDs. Match by English item name.
// Run: node tools/install-wild-held-item-sprites.mjs
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

const docs=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../docs');
const dataPath=path.join(docs,'data/wild-held-items.json');
const manifestPath=path.join(docs,'data/manifest.json');
const source='https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/';
const sprites={
  33:['Moomoo Milk','moomoo-milk'],44:['Sacred Ash','sacred-ash'],94:['Honey','honey'],
  149:['Cheri Berry','cheri-berry'],150:['Chesto Berry','chesto-berry'],151:['Pecha Berry','pecha-berry'],
  152:['Rawst Berry','rawst-berry'],153:['Aspear Berry','aspear-berry'],155:['Oran Berry','oran-berry'],
  156:['Persim Berry','persim-berry'],199:['Babiri Berry','babiri-berry'],217:['Quick Claw','quick-claw'],
  222:['SilverPowder','silver-powder'],224:['Cleanse Tag','cleanse-tag'],229:['Everstone','everstone'],
  230:['Focus Band','focus-band'],236:['Light Ball','light-ball'],237:['Soft Sand','soft-sand'],
  241:['Black Belt','black-belt'],244:['Sharp Beak','sharp-beak'],257:['Metal Powder','metal-powder'],
  258:['Thick Club','thick-club'],259:['Stick','stick'],274:['Quick Powder','quick-powder'],
  278:['Iron Ball','iron-ball'],279:['Lagging Tail','lagging-tail'],296:['Big Root','big-root'],
  545:['Absorb Bulb','absorb-bulb'],546:['Cell Battery','cell-battery'],571:['Pretty Wing','pretty-wing'],
  806:['Red Nectar','red-nectar'],807:['Yellow Nectar','yellow-nectar'],808:['Pink Nectar','pink-nectar'],809:['Purple Nectar','purple-nectar']
};
const sha=b=>createHash('sha256').update(b).digest('hex');
const normalized=b=>Buffer.from(b.toString('utf8').replace(/\r\n/g,'\n'));
const pngSignature=Buffer.from([137,80,78,71,13,10,26,10]);
function validatePNG(b,label){
  assert(b.length>=45 && b.length<=100000 && b.subarray(0,8).equals(pngSignature),`Not a PNG: ${label}`);
  assert.equal(b.toString('ascii',12,16),'IHDR',`Missing IHDR: ${label}`);
  const w=b.readUInt32BE(16),h=b.readUInt32BE(20);
  assert(w>0&&h>0&&w<=128&&h<=128,`Unexpected sprite size ${w}x${h}: ${label}`);
  let off=8,hasData=false,ended=false;
  while(off+12<=b.length){const n=b.readUInt32BE(off),type=b.toString('ascii',off+4,off+8);assert(n<=b.length-off-12,`Truncated PNG: ${label}`);off+=12+n;if(type==='IDAT')hasData=true;if(type==='IEND'){assert(n===0&&off===b.length,`Invalid IEND: ${label}`);ended=true;break;}}
  assert(hasData&&ended,`Incomplete PNG: ${label}`);
}
async function download(slug){
  let last;
  for(let i=0;i<3;i++){
    try{
      const res=await fetch(source+slug+'.png',{signal:AbortSignal.timeout(20000)});
      if(!res.ok)throw Error(`HTTP ${res.status}`);
      const b=Buffer.from(await res.arrayBuffer());validatePNG(b,slug);return b;
    }catch(e){last=e;if(i<2)await new Promise(r=>setTimeout(r,500*(i+1)));}
  }
  throw Error(`Unable to download ${source}${slug}.png: ${last?.message}`);
}
async function main(){
  const raw=await fs.readFile(dataPath),data=JSON.parse(raw),manifest=JSON.parse(await fs.readFile(manifestPath,'utf8'));
  assert.equal(data.schema,1,'Unsupported wild held-item data');
  const entry=manifest.data?.wildHeldItems;
  assert(entry?.path==='data/wild-held-items.json'&&[sha(raw),sha(normalized(raw))].includes(entry.sha256),'Wild held-item manifest mismatch; install V1 first.');
  const plan=[];
  for(const [id,item] of Object.entries(data.items)){
    if(item.icon){await fs.access(path.join(docs,item.icon));continue;}
    const pair=sprites[id];assert(pair&&pair[0]===item.names.en,`Unknown or changed ROM item ${id}: ${item.names.en}`);
    const rel=`img/items-rom/item-${id.padStart(4,'0')}.png`;
    plan.push({id,slug:pair[1],rel,target:path.join(docs,rel)});
  }
  if(!plan.length){console.log(`OK: all ${Object.keys(data.items).length} wild held items already have local sprites.`);return;}
  // Fetch and validate every missing sprite before changing any catalogue files.
  for(let i=0;i<plan.length;i+=6){await Promise.all(plan.slice(i,i+6).map(async p=>{p.bytes=await download(p.slug);console.log(`OK: ${p.id} ${p.slug}`);}));}
  await fs.mkdir(path.join(docs,'img/items-rom'),{recursive:true});
  for(const p of plan){await fs.writeFile(p.target,p.bytes);data.items[p.id].icon=p.rel;}
  for(const [id,item] of Object.entries(data.items)){assert(item.icon,`Missing sprite: ${id}`);await fs.access(path.join(docs,item.icon));}
  const next=Buffer.from(JSON.stringify(data)+'\n');
  entry.sha256=sha(next);entry.bytes=next.length;
  await fs.writeFile(dataPath,next);
  await fs.writeFile(manifestPath,JSON.stringify(manifest,null,2)+'\n');
  console.log(`OK: ${plan.length} sprites installed; ${Object.keys(data.items).length}/${Object.keys(data.items).length} wild held items have local sprites. Manifest refreshed.`);
}
main().catch(e=>{console.error('ERROR:',e.message);process.exitCode=1;});
