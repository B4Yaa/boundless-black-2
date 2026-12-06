
(function(){
const root=document.getElementById('tms');
if(!root)return;
const q=root.querySelector('#tm-search'), kind=root.querySelector('#tm-kind'), method=root.querySelector('#tm-method');
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const rows=Array.from(root.querySelectorAll('.tm-row'));
function update(){
const tokens=norm(q.value).split(/\s+/).filter(Boolean);
let n=0;
for(const row of rows){
const heading=row.querySelector('.tm-name').textContent;
const base=norm(heading+' '+row.dataset.kind+' '+(row.dataset.kind==='CT'?'TM':'HM')+' '+Number(row.dataset.code.slice(2)));
let matched=false;
for(const source of row.querySelectorAll('.tm-source')){
const ok=(!method.value||source.dataset.method===method.value)&&tokens.every(t=>(base+' '+norm(source.textContent)).includes(t));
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
