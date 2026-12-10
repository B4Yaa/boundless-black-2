
{const D=BB2Core.getDex(),T=D.types,C=D.colours,by={};
 D.mons.forEach(m=>by[m.k]=m);
 const tbody=document.querySelector('.dextable tbody'),q=document.getElementById('dexq'),e=BB2Core.escapeHTML;
 const chip=t=>`<span class="type" style="--t:${C[t]}">${T[t]}</span>`;
 const ab=a=>D.abilities[a]||['?',''];
 /* search: name or type from the row, abilities from the data */
 let searchReady=false;
 function prepareSearch(){if(searchReady)return;window.BB2_prepareDexRows?.();searchReady=true;
 tbody.querySelectorAll('tr[data-k]').forEach(r=>{const m=by[r.dataset.k];r.dataset.q+=' '+[...m.a,m.h||0].filter(Boolean).flatMap(a=>[ab(a)[0],...BB2Search.aliases('abilities',a)]).join(' ')+' '+m.d+' '+BB2Search.aliases('pokemon',m.k).join(' ')+' '+window.BB2WildHeld.aliases(m.k)});}
 q.addEventListener('input',()=>{const w=q.value.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");closeRows();if(w)prepareSearch();
  tbody.querySelectorAll('tr[data-k]').forEach(r=>r.hidden=(!!w&&!Number.isFinite(BB2Search.score(r.dataset.q,w)))||!(window.bb2Profile?.matches(r)??true))});
 function moves(list,head,cell){
  return `<div class="dscroll"><table class="dmoves"><tr><th>${head}</th><th>${BB2_T("Capacité")}</th><th>Type</th><th>Cat.</th><th class="n">${BB2_T("Puis.")}</th><th class="n">${BB2_T("Préc.")}</th><th class="n">PP</th></tr>`+
   list.map(([x,id])=>{const v=D.moves[id];if(!v)return'';return `<tr><td>${cell(x)}</td><td>${e(v[0])}</td><td>${chip(v[1])}</td><td>${D.cats[v[2]]||''}</td>`+
   `<td class="n">${v[3]||'—'}</td><td class="n">${v[4]&&v[4]<=100?v[4]:'—'}</td><td class="n">${v[5]}</td></tr>`}).join('')+'</table></div>'}
 function family(k){   /* the entries joined to k by evolutions (Megas included) */
  const seen=new Set([k]),todo=[k];
  while(todo.length){const x=todo.pop();D.edges.forEach(([a,b])=>{const y=a===x?b:b===x?a:null;if(y&&!seen.has(y)){seen.add(y);todo.push(y)}})}
  return D.edges.filter(([a])=>seen.has(a))}
 const link=(k,cur)=>`<a href="#dex/${k}" data-dex="${k}"${k===cur?' aria-current="true"':''}>${e(by[k]?by[k].n:k)}</a>`;
 function details(m){
  const S=[BB2_T("PV"),BB2_T("Att."),BB2_T("Déf."),BB2_T("Att. Spé."),BB2_T("Déf. Spé."),BB2_T("Vit.")],max=Math.max(180,...m.s);
  let h=`<section><h4>${BB2_T("Statistiques de base · ")}${m.s.reduce((a,b)=>a+b,0)}</h4><div class="dbars">`+m.s.map((v,i)=>`<span>${S[i]}</span><b>${v}</b><i style="width:${v/max*100}%"></i>`).join('')+'</div></section>';
  h+=`<section class="dabil"><h4>${BB2_T("Talents")}</h4>`+m.a.map(a=>`<p><b>${e(ab(a)[0])}</b><span>${e(ab(a)[1])}</span></p>`).join('')+
   (m.h?`<p><b>${e(ab(m.h)[0])} <small class="dtag">${BB2_T("Caché")}</small></b><span>${e(ab(m.h)[1])}</span></p>`:'')+'</section>';
  h+=window.bb2Obtention?.render(m)||'';
  h+=window.BB2WildHeld.renderDex(m.k);
  const f=family(m.k);
  h+=`<section><h4>${BB2_T("Évolution")}</h4>`+(f.length?`<ul class="devo">`+f.map(([a,b,how])=>`<li>${link(a,m.k)} → ${link(b,m.k)} <span>${window.bb2EvoItems?.render(how)??e(how)}</span></li>`).join('')+'</ul>':BB2_T('<p class="dsame">N’évolue pas.</p>'))+'</section>';
  if(m.same){h+=`<section class="wide"><h4>${BB2_T("Capacités")}</h4><p class="dsame">${BB2_T("Identique à ")}${link(m.same,m.k)}.</p></section>`;return h}
  let left="",right="";
  if(m.lv&&m.lv.length)left+=`<section class="wide"><h4>${BB2_T("Capacités par niveau")}</h4>${moves(m.lv,BB2_T("Niv."),x=>x||BB2_T("Évo."))}</section>`;
  if(m.tm&&m.tm.length)right+=`<section class="wide"><h4>${BB2_T("CT et CS")}</h4>${moves(m.tm,BB2_T("CT/CS"),x=>x)}</section>`;
  const tutor=window.BB2ItemCatalogue?.tutorsFor(m.k)||[];
  if(tutor.length)left+=`<section class="wide"><h4>${e(BB2_I18N.t('tutors.title'))}</h4>${moves(tutor,e(BB2_I18N.t('tutors.cost_or_location')),x=>e(x))}</section>`;
  if(m.egg&&m.egg.length)left+=`<section class="wide"><h4>${BB2_T("Capacités Œuf")}</h4>${moves(m.egg.map(id=>['',id]),'',x=>x)}</section>`;
  if(left||right)h+=`<div class="dex-move-columns${left&&right?'':' dex-move-single'}">${[left,right].filter(Boolean).map(column=>`<div class="dex-move-column">${column}</div>`).join('')}</div>`;
  return h}
 function closeRows(){tbody.querySelectorAll('.dexd').forEach(x=>x.remove());tbody.querySelectorAll('[aria-expanded]').forEach(x=>x.removeAttribute('aria-expanded'))}
 function openRow(k,scroll){if(!Object.hasOwn(by,k))return;if(scroll)window.bb2Profile?.resetFilter();const r=tbody.querySelector(`tr[data-k="${k}"]`);if(!r)return;const was=r.getAttribute('aria-expanded');closeRows();if(was&&!scroll)return;
  r.hidden=false;r.setAttribute('aria-expanded','true');const d=document.createElement('tr');d.className='dexd';
  d.innerHTML=`<td colspan="12"><div class="dbox">${details(by[k])}</div></td>`;r.after(d);
  history.replaceState(null,'','#dex/'+k);if(scroll){const top=document.querySelector('.topbar');   /* the row just under the sticky bar */
  scrollTo(0,r.getBoundingClientRect().top+scrollY-(top?top.offsetHeight:0)-8)}}
 tbody.addEventListener('click',ev=>{if(ev.target.closest('.pf-dex-check,[data-wh-item]'))return;const a=ev.target.closest('[data-dex]');if(a){ev.preventDefault();q.value='';tbody.querySelectorAll('tr[hidden]').forEach(r=>r.hidden=false);return openRow(a.dataset.dex,true)}
  const r=ev.target.closest('tr[data-k]');if(r)openRow(r.dataset.k,false)});
 /* sorting by a column; No. again restores the Dex order */
 let key='d',dir=1;
 document.querySelectorAll('.dextable th[data-sort]').forEach(th=>th.addEventListener('click',()=>{const k=th.dataset.sort;dir=k===key?-dir:(k==='d'||k==='n'?1:-1);key=k;closeRows();
  document.querySelectorAll('.dextable th').forEach(x=>x.removeAttribute('aria-sort'));th.setAttribute('aria-sort',dir>0?'ascending':'descending');
  const val=r=>{const m=by[r.dataset.k];return k==='d'?m.d:k==='n'?m.n:k==='b'?m.s.reduce((a,b)=>a+b,0):m.s[+k]};
  const rows=[...tbody.querySelectorAll('tr[data-k]')],order=new Map(rows.map((r,i)=>[r,i]));
  rows.sort((a,b)=>{const x=val(a),y=val(b);return (x<y?-1:x>y?1:order.get(a)-order.get(b))*dir}).forEach(r=>tbody.appendChild(r))}));
 addEventListener('bb2:ready',()=>{
  const dex=document.getElementById('dex'),dexBar=dex?.querySelector('.dexbar'),bar=dexBar?.querySelector('.pf-dex-tools');
  if(dex&&dexBar&&bar&&!dexBar.querySelector('.dex-toolbar')){
   const lbl=()=>window.BB2_I18N?BB2_I18N.t('trainers.filters'):'Filters';
   const dexRow=document.createElement('div');dexRow.className='dex-toolbar';
   const dexFtog=document.createElement('button');dexFtog.type='button';dexFtog.className='dex-ftog';dexFtog.setAttribute('aria-pressed','false');
   dexRow.append(q,dexFtog);
   const barHead=document.createElement('div');barHead.className='dex-drawer-head';
   const barTitle=document.createElement('span');barTitle.textContent=lbl();
   const barClose=document.createElement('button');barClose.type='button';barClose.className='dex-drawer-close';barClose.textContent='✕';
   barHead.append(barTitle,barClose);bar.prepend(barHead);
   let openF=false;
   const syncF=()=>{bar.hidden=!openF;dexFtog.setAttribute('aria-pressed',String(openF));dexFtog.textContent=lbl()+' '+(openF?'▾':'▸');};
   dexFtog.addEventListener('click',()=>{openF=!openF;syncF();});
   barClose.addEventListener('click',()=>{openF=false;syncF();});
   dexBar.prepend(dexRow);syncF();
   document.addEventListener('click',e=>{if(e.target.closest('[data-tab="dex"]')&&bar.querySelector('button[aria-pressed="true"]')){openF=true;syncF();}});
   const syncTop=()=>{const hdr=document.querySelector('header.topbar');dex.style.setProperty('--dex-top-h',(hdr?Math.round(hdr.getBoundingClientRect().height):0)+'px');};
   syncTop();addEventListener('resize',syncTop);
  }
  const h=location.hash.match(/^#dex\/(.+)$/);if(h){show('dex');openRow(h[1],true)}
 })}
