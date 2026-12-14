// Performance regression: exact search semantics, all alias mappings and numeric matching.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {performance} from 'node:perf_hooks';
const read=p=>fs.readFileSync(new URL('../docs/'+p,import.meta.url),'utf8');
const c={};c.window=c;vm.createContext(c);
for(const p of ['js/companion-aliases.js','js/companion-search.js'])vm.runInContext(read(p),c);
const aliases=c.BB2SearchAliases;
const counts={pokemon:1317,moves:653,abilities:326,items:2870,locations:16,slots:5876,labels:6411};
for(const [k,n] of Object.entries(counts))assert.equal(Object.keys(aliases[k]).length,n);
assert.equal(createHash('sha256').update(JSON.stringify(aliases)).digest('hex'),'64784a07e74fa01536b70fd49c478a76f61b25f0fa20bf36933393e2a14745ae','Alias mappings changed relative to the audited V1 input; review and update this fingerprint if translations intentionally change.');
// The four translated sea routes deliberately share their search aliases.
for(const number of [17,21,40,41]){
  const expected=[`Chenal ${number}`,`Route ${number}`,`Percorso ${number}`,`Ruta ${number}`];
  for(const name of expected)assert.deepEqual(Array.from(aliases.locations[name]),expected);
}
// Reference algorithm from the pre-optimization implementation.
const norm=v=>String(v??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/œ/g,'oe').replace(/æ/g,'ae').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
function distance(a,b){if(a===b)return 0;let prev=Array.from({length:b.length+1},(_,i)=>i),older;for(let i=1;i<=a.length;i++){const row=[i];for(let j=1;j<=b.length;j++){let v=Math.min(row[j-1]+1,prev[j]+1,prev[j-1]+(a[i-1]!==b[j-1]));if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])v=Math.min(v,older[j-2]+1);row.push(v);}older=prev;prev=row;}return prev[b.length];}
function tokenScore(hay,t){if(/^\d+$/.test(t))return hay.split(' ').includes(t)?0:Infinity;if(hay.includes(t))return 0;if(t.length<4||t.length>48)return Infinity;const max=t.length>=8?2:1;let best=Infinity;for(const w of hay.split(' ')){if(w.length<3||/^\d+$/.test(w))continue;if(Math.abs(w.length-t.length)<=max)best=Math.min(best,distance(w,t));}return best<=max?best:Infinity;}
function score(hay,query){const h=norm(hay),q=norm(query);if(!q)return 0;let sum=0;for(const t of q.split(' ')){const v=tokenScore(h,t);if(!Number.isFinite(v))return Infinity;sum+=v;}return sum;}

const rows=Object.entries(aliases.pokemon).map(([k,v])=>v.join(' ')+' '+k.split('-')[0]);
const queries=['bulbasaur','bulbizare','rayqauza','mega rayq','drifblim','aflamanoir','heatmor','giratina','flame orb','25','route 2','œuf','', 'charizrd','garchomp','salamence','pikachu','evolucion','zzzzzz'];
c.rows=rows;c.queries=queries;c.performance=performance;
const referenceCode=`const norm=${norm.toString()};${distance.toString()};${tokenScore.toString()};${score.toString()};`;
vm.runInContext(referenceCode,c);
const result=vm.runInContext(`(()=>{
 const bench=fn=>{const out=[],start=performance.now();for(const q of queries)for(const h of rows)out.push(fn(h,q));return {out,ms:performance.now()-start};};
 bench(score);bench(BB2Search.score);
 const old=bench(score),next=bench(BB2Search.score);return {old:old.out,next:next.out,oldMs:old.ms,newMs:next.ms};
})()`,c);
const {old,next,oldMs,newMs}=result;
assert.deepEqual(next,old);
assert.equal(c.BB2Search.score('Route 20','2'),Infinity);
assert.equal(c.BB2Search.score('Route 2','2'),0);
console.log(`OK: ${old.length} identical search scores; all ${Object.values(counts).reduce((a,b)=>a+b,0)} alias keys unchanged.`);
console.log(`Local Node search benchmark (not browser load time): ${oldMs.toFixed(1)} ms -> ${newMs.toFixed(1)} ms.`);
