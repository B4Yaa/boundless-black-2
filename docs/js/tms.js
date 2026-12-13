
(function(){
const root=document.getElementById('tms');
if(!root)return;
const q=root.querySelector('#tm-search'), kind=root.querySelector('#tm-kind'), method=root.querySelector('#tm-method');
const norm=s=>s.normalize('NFKC').normalize('NFD').replace(/[\u0300-\u036f]/g,'').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const rows=Array.from(root.querySelectorAll('.tm-row'));
try{const s=JSON.parse(localStorage.getItem('bb2-tm-filters-v1')||'{}');q.value=typeof s.q==='string'?s.q.slice(0,200):'';if([...kind.options].some(o=>o.value===s.kind))kind.value=s.kind;if([...method.options].some(o=>o.value===s.method))method.value=s.method;}catch{}
function update(){
try{localStorage.setItem('bb2-tm-filters-v1',JSON.stringify({q:q.value,kind:kind.value,method:method.value}));}catch{}
const tokens=norm(q.value).split(/\s+/).filter(Boolean);
let n=0;
for(const row of rows){
const heading=row.querySelector('.tm-name').textContent;
const base=tokens.length?norm(heading+' '+BB2Search.node(row.querySelector('.tm-name b'))+' '+row.dataset.kind+' '+(row.dataset.kind==='CT'?'TM':'HM')+' '+Number(row.dataset.code.slice(2))):'';
let matched=false;
for(const source of row.querySelectorAll('.tm-source')){
const ok=(!method.value||source.dataset.method===method.value)&&(!tokens.length||Number.isFinite(BB2Search.score(base+' '+norm(source.textContent),tokens.join(' '))));
source.hidden=!ok;
matched=matched||ok;
}
row.hidden=(!matched||(kind.value&&row.dataset.kind!==kind.value));
if(!row.hidden)n++;
}
for(const section of root.querySelectorAll('.tm-section')){
const count=Array.from(section.querySelectorAll('.tm-row')).filter(r=>!r.hidden).length;
section.hidden=count===0;
section.querySelector('.tm-section-count').textContent=count;
}
root.querySelector('#tm-count').textContent=n+' / '+rows.length+BB2_T(' CT/CS');
root.querySelector('#tm-empty').hidden=n!==0;
}
q.addEventListener('input',update);kind.addEventListener('change',update);method.addEventListener('change',update);
update();
})();
