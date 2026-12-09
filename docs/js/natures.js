
window.BB2Lazy.onMount("natures",function(){
 const stats=[BB2_T("Attaque"),BB2_T("Défense"),BB2_T("Att. Spé."),BB2_T("Déf. Spé."),BB2_T("Vitesse")];
 const full=[BB2_T("Attaque"),BB2_T("Défense"),BB2_T("Attaque Spéciale"),BB2_T("Défense Spéciale"),BB2_T("Vitesse")];
 const names=[
 [BB2_T("Hardi"),BB2_T("Solo"),BB2_T("Rigide"),BB2_T("Mauvais"),BB2_I18N.t('trainers.nat_brave')],
 [BB2_T("Assuré"),BB2_I18N.t('trainers.nat_docile'),BB2_T("Malin"),BB2_T("Lâche"),BB2_T("Relax")],
 [BB2_T("Modeste"),BB2_T("Doux"),BB2_T("Pudique"),BB2_T("Foufou"),BB2_T("Discret")],
 [BB2_T("Calme"),BB2_T("Gentil"),BB2_T("Prudent"),BB2_T("Bizarre"),BB2_T("Malpoli")],
 [BB2_T("Timide"),BB2_T("Pressé"),BB2_T("Jovial"),BB2_T("Naïf"),BB2_T("Sérieux")]
 ];
 const root=document.getElementById('natures');
 const head=root.querySelector('#nat-head');
 const body=root.querySelector('#nat-body');
 head.innerHTML='<tr><th>+ / −</th>'+stats.map(s=>
 '<th scope="col">'+s+'<br><span class="nat-down">−10 %</span></th>'
 ).join('')+'</tr>';

 names.forEach((row,i)=>{
  const tr=document.createElement('tr');
  tr.innerHTML='<th scope="row">'+stats[i]+
  '<br><span class="nat-up">+10 %</span></th>';
  row.forEach((name,j)=>{
   const td=document.createElement('td');
   if(i===j)td.className='neutral';
   const b=document.createElement('button');
   b.type='button';
   b.textContent=name;
   b.setAttribute('aria-pressed','false');
   b.addEventListener('click',()=>select(i,j,td));
   td.appendChild(b);
   tr.appendChild(td);
  });
  body.appendChild(tr);
 });

 function select(i,j,td){
  root.querySelectorAll('td').forEach(x=>{
   x.classList.remove('selected');
   x.querySelector('button').setAttribute('aria-pressed','false');
  });
  td.classList.add('selected');
  td.querySelector('button').setAttribute('aria-pressed','true');
  root.querySelector('#nat-name').textContent=names[i][j];
  root.querySelector('#nat-effects').innerHTML=i===j
   ? BB2_T("<span class=\"nat-muted\">Nature neutre : aucune modification.</span>")
   : '<span class="nat-up">↑ '+full[i]+' +10 %</span>'+
     '<span class="nat-down">↓ '+full[j]+' −10 %</span>';
 }
 select(0,2,body.rows[0].cells[3]);
});
