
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
 // Use a single semantic table for both presentations; mobile CSS reflows rows.
 const learnsetMobile=matchMedia('(max-width: 899px), (pointer:coarse) and (max-width:1100px)');
 const learnsetLabels=()=>({move:BB2_T("Capacité"),type:BB2_T("Type"),cat:'Cat.',power:BB2_T("Puis."),acc:BB2_T("Préc."),pp:'PP'});
 function moves(list,head,cell){
  const L=learnsetLabels();
  const cols=[['source',head],['name',L.move],['type',L.type],['category',L.cat],['power',L.power],['accuracy',L.acc],['pp',L.pp]];
  const field=(role,label,value)=>`<td role="cell" class="move-${role}${['power','accuracy','pp'].includes(role)?' n':''}" data-label="${e(label)}">${value}</td>`;
  return `<div class="dscroll"><table class="dmoves${head?'':' move-no-source'}" role="table"><thead role="rowgroup"><tr role="row">${cols.map(([r,l])=>`<th role="columnheader" scope="col" class="move-${r}${['power','accuracy','pp'].includes(r)?' n':''}">${l}</th>`).join('')}</tr></thead><tbody role="rowgroup">`+
   list.map(([x,id])=>{const v=D.moves[id];if(!v)return '';return `<tr role="row">${field('source',head,cell(x))}${field('name',L.move,e(v[0]))}${field('type',L.type,chip(v[1]))}${field('category',L.cat,e(D.cats[v[2]]||''))}${field('power',L.power,v[3]||'—')}${field('accuracy',L.acc,v[4]&&v[4]<=100?v[4]:'—')}${field('pp',L.pp,v[5])}</tr>`}).join('')+'</tbody></table></div>';
 }
 function moveGroup(title,list,head,cell){
  const valid=list.filter(([,id])=>D.moves[id]);if(!valid.length)return '';
  return `<section class="wide dex-learnset"><h4 class="dex-learnset-heading">${title}</h4><details class="dex-learnset-details"${learnsetMobile.matches?'':' open'}><summary><span class="dex-learnset-title">${title}</span><span class="dex-learnset-count">${valid.length}</span><span class="dex-learnset-arrow" aria-hidden="true"></span></summary>${moves(valid,head,cell)}</details></section>`;
 }
 // Switch to the full desktop layout when crossing the mobile breakpoint.
 learnsetMobile.addEventListener('change',()=>tbody.querySelectorAll('.dex-learnset-details').forEach(d=>{d.open=!learnsetMobile.matches;}));
 function family(k){   /* the entries joined to k by evolutions (Megas included) */
  const seen=new Set([k]),todo=[k];
  while(todo.length){const x=todo.pop();D.edges.forEach(([a,b])=>{const y=a===x?b:b===x?a:null;if(y&&!seen.has(y)){seen.add(y);todo.push(y)}})}
  return D.edges.filter(([a])=>seen.has(a))}
 /* ROM v1.0.10: ARM9 season/hour table at 0x0208ff98. Evolution methods
    2/19/32/36 use non-night; 3/20/33/37/41 use night; 43 uses evening.
    Own Tempo Rockruff checks method 43 before method 32. Keys are stable ROM species/form IDs. */
 const evoTimeKinds=Object.freeze({"19-1>20-1":"night","133-0>196-0":"day","133-0>197-0":"night","207-0>472-0":"night","215-0>461-0":"night","215-1>853-0":"day","217-0>1011-0":"night","264-1>727-0":"night","406-0>315-0":"day","433-0>358-0":"night","440-0>113-0":"day","447-0>448-0":"day","894-0>895-0":"day","963-0>964-0":"night","777-0>778-0":"day","723-0>724-0":"day","723-0>724-1":"night","723-1>724-2":"evening","723-1>724-0":"dayNoDusk","723-1>724-1":"night","838-0>839-0":"day","1053-0>1001-0":"day","1053-0>1002-0":"night","796-0>797-0":"night","926-0>927-0":"night"});
 const evoSeasons=[
  {icon:'🌸',months:'01 / 05 / 09',start:5,dusk:17,night:20},
  {icon:'☀️',months:'02 / 06 / 10',start:4,dusk:19,night:21},
  {icon:'🍂',months:'03 / 07 / 11',start:6,dusk:17,night:20},
  {icon:'❄️',months:'04 / 08 / 12',start:7,dusk:17,night:19}
 ];
 const evoTimeLabels={
  ja:{title:"ゲーム内の時間帯",seasons:["春","夏","秋","冬"],except:"（夕方を除く）",legend:"ゲーム内の季節（月）："},
  fr:{title:'Horaires en jeu',seasons:['Printemps','Été','Automne','Hiver'],except:' (hors soirée)',legend:'Saisons en jeu (mois) :'},
  en:{title:'In-game hours',seasons:['Spring','Summer','Autumn','Winter'],except:' (excluding evening)',legend:'In-game seasons (months):'},
  it:{title:'Orari di gioco',seasons:['Primavera','Estate','Autunno','Inverno'],except:' (esclusa la sera)',legend:'Stagioni di gioco (mesi):'},
  es:{title:'Horarios del juego',seasons:['Primavera','Verano','Otoño','Invierno'],except:' (excepto el atardecer)',legend:'Estaciones del juego (meses):'}
 };
 const evoTimeLang=()=>evoTimeLabels[(window.BB2_I18N?.locale||document.documentElement.lang||'en').split('-')[0]]||evoTimeLabels.en;
 const evoTimeFormat=(hour,minute)=>String(hour).padStart(2,'0')+':'+minute;
 function evoHours(kind,season){
  const [start,end]=kind==='night'?[season.night,season.start]:kind==='evening'?[season.dusk,season.night]:kind==='dayNoDusk'?[season.start,season.dusk]:[season.start,season.night];
  return evoTimeFormat(start,'00')+'–'+evoTimeFormat((end+23)%24,'59');
 }
 function evoTimeLine(a,b){
  const kind=evoTimeKinds[a+'>'+b];if(!kind)return '';
  const labels=evoTimeLang();
  return `<small class="devo-hours" aria-label="${e(labels.title)}">`+evoSeasons.map((season,i)=>`<span title="${e(labels.seasons[i]+' ('+season.months+')')}">${season.icon} ${e(labels.seasons[i])} ${e(evoHours(kind,season))}</span>`).join('')+'</small>';
 }
 function evoTimeLegend(f){
  if(!f.some(([a,b])=>evoTimeKinds[a+'>'+b]))return '';
  const labels=evoTimeLang();
  return `<p class="devo-hours-legend">${e(labels.legend)} `+evoSeasons.map((season,i)=>`${season.icon} ${e(labels.seasons[i])} ${season.months}`).join(' · ')+'</p>';
 }
 const link=(k,cur)=>`<a href="#dex/${k}" data-dex="${k}"${k===cur?' aria-current="true"':''}>${e(by[k]?by[k].n:k)}</a>`;
 const kubfuScrollNote=()=>window.BB2EvolutionScrolls?.text();
 function kubfuEvolutionNote(m){
  if(!['1069-0','962-0','962-1'].includes(m.k))return '';
  const local=kubfuScrollNote();
  return local?`<p class="dsame">${e(local.obtain)}</p>`:'';
 }
 function scrollEvolutionMethod(a,b,how){
  const scrolls=window.BB2EvolutionScrolls,i=scrolls?.index(a,b)??-1;
  if(i<0)return window.bb2EvoItems?.render(how)??e(how);
  const name=scrolls.text().names[i];
  return `<a class="evo-item" href="#key-items/${encodeURIComponent(name)}">${e(name)}</a>`;
 }
 const rotomGuides={
  fr:{title:'Comment changer de forme',steps:'Avec Motisma dans votre équipe, rendez-vous au centre commercial de la Route 9. Au rez-de-chaussée, entrez dans la réserve à droite de l’escalier (voir la première image). Interagissez avec les cartons et choisissez un appareil électroménager. « Recall » permet de revenir à la forme normale.',devices:['Recall (forme normale)','Four à micro-ondes','Machine à laver','Réfrigérateur','Ventilateur électrique','Tondeuse'],captions:['Entrée de la réserve au rez-de-chaussée','Cartons et menu de sélection des appareils'],completion:'Une seule capture de Motisma suffit à valider ses six formes dans le suivi du Pokédex.'},
  en:{title:'How to change forms',steps:'With Rotom in your party, go to Shopping Mall Nine on Route 9. On the ground floor, enter the storage room to the right of the stairs (see the first screenshot). Interact with the boxes and choose an appliance. Select “Recall” to return to the normal form.',devices:['Recall (normal form)','Microwave oven','Washing machine','Refrigerator','Electric fan','Lawnmower'],captions:['Storage room entrance on the ground floor','Boxes and appliance selection menu'],completion:'Catching one Rotom completes all six forms in the Pokédex tracker.'},
  it:{title:'Come cambiare forma',steps:'Con Rotom in squadra, vai al Centro Commerciale del Percorso 9. Al piano terra, entra nel magazzino a destra delle scale (vedi la prima immagine). Interagisci con gli scatoloni e scegli un elettrodomestico. Seleziona «Recall» per tornare alla forma normale.',devices:['Recall (forma normale)','Forno a microonde','Lavatrice','Frigorifero','Ventilatore elettrico','Tosaerba'],captions:['Ingresso del magazzino al piano terra','Scatoloni e menu degli elettrodomestici'],completion:'Catturare un solo Rotom completa tutte e sei le forme nel Pokédex.'},
  es:{title:'Cómo cambiar de forma',steps:'Con Rotom en tu equipo, ve al Centro Comercial de la Ruta 9. En la planta baja, entra en el almacén a la derecha de las escaleras (consulta la primera imagen). Interactúa con las cajas y elige un electrodoméstico. Selecciona «Recall» para volver a la forma normal.',devices:['Recall (forma normal)','Horno microondas','Lavadora','Frigorífico','Ventilador eléctrico','Cortacésped'],captions:['Entrada al almacén en la planta baja','Cajas y menú de electrodomésticos'],completion:'Capturar un solo Rotom completa sus seis formas en el seguimiento de la Pokédex.'},
  ja:{title:'フォルムチェンジの方法',steps:'ロトムを手持ちに入れ、9番道路のショッピングモール R9へ。1階の階段右側にある倉庫に入り（1枚目の画像）、段ボール箱を調べて家電を選びます。「Recall」を選ぶと通常のフォルムに戻ります。',devices:['Recall（通常のフォルム）','電子レンジ','洗濯機','冷蔵庫','扇風機','芝刈り機'],captions:['1階の倉庫の入口','段ボール箱と家電の選択メニュー'],completion:'ロトムを1匹捕まえると、図鑑の進捗で6つのフォルムがすべて達成済みになります。'}
 };
 function rotomFormGuide(m){
  if(!/^479-[0-5]$/.test(m.k))return '';
  const lang=(window.BB2_LANG||window.BB2_I18N?.locale||'en').split('-')[0],g=rotomGuides[lang]||rotomGuides.en;
  const list=g.devices.map((device,i)=>`<li>${link('479-'+i,m.k)} — ${e(device)}</li>`).join('');
  const images=['entrance','appliances'].map((name,i)=>`<figure style="margin:0;max-width:360px;min-width:0"><img loading="lazy" decoding="async" src="img/form-guides/rotom-${name}.png" alt="${e(g.captions[i])}" width="${i?906:905}" height="${i?679:682}" style="display:block;width:100%;height:auto;border-radius:8px;image-rendering:auto"><figcaption style="margin-top:5px;font-size:.85em;color:var(--muted)">${e(g.captions[i])}</figcaption></figure>`).join('');
  return `<section class="wide" data-bb2-rotom-guide><h4>${e(g.title)}</h4><p class="dsame">${e(g.steps)}</p><ul class="devo">${list}</ul><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),360px));gap:12px;margin:12px 0">${images}</div><p class="dsame">${e(g.completion)}</p></section>`;
 }
 function details(m){
  const S=[BB2_T("PV"),BB2_T("Att."),BB2_T("Déf."),BB2_T("Att. Spé."),BB2_T("Déf. Spé."),BB2_T("Vit.")],max=Math.max(180,...m.s);
  let h=`<section><h4>${BB2_T("Statistiques de base · ")}${m.s.reduce((a,b)=>a+b,0)}</h4><div class="dbars">`+m.s.map((v,i)=>`<span>${S[i]}</span><b>${v}</b><i style="width:${v/max*100}%"></i>`).join('')+'</div></section>';
  h+=`<section class="dabil"><h4>${BB2_T("Talents")}</h4>`+m.a.map(a=>`<p><b>${e(ab(a)[0])}</b><span>${e(ab(a)[1])}</span></p>`).join('')+
   (m.h?`<p><b>${e(ab(m.h)[0])} <small class="dtag">${BB2_T("Caché")}</small></b><span>${e(ab(m.h)[1])}</span></p>`:'')+'</section>';
  h+=window.bb2Obtention?.render(m)||'';
  h+=window.BB2WildHeld.renderDex(m.k);
  h+=rotomFormGuide(m);
  const f=family(m.k);
  h+=`<section><h4>${BB2_T("Évolution")}</h4>`+(f.length?`<ul class="devo">`+f.map(([a,b,how])=>`<li>${link(a,m.k)} → ${link(b,m.k)} <span>${scrollEvolutionMethod(a,b,how)}${evoTimeKinds[a+'>'+b]==='dayNoDusk'?e(evoTimeLang().except):''}</span>${evoTimeLine(a,b)}</li>`).join('')+'</ul>'+evoTimeLegend(f):BB2_T('<p class="dsame">N’évolue pas.</p>'))+kubfuEvolutionNote(m)+'</section>';
  if(m.same){h+=`<section class="wide"><h4>${BB2_T("Capacités")}</h4><p class="dsame">${BB2_T("Identique à ")}${link(m.same,m.k)}.</p></section>`;return h}
  let left="",right="";
  if(m.lv&&m.lv.length)left+=moveGroup(BB2_T("Capacités par niveau"),m.lv,BB2_T("Niv."),x=>x||BB2_T("Évo."));
  if(m.tm&&m.tm.length)right+=moveGroup(BB2_T("CT et CS"),m.tm,BB2_T("CT/CS"),x=>e(x));
  const tutor=window.BB2ItemCatalogue?.tutorsFor(m.k)||[];
  if(tutor.length)left+=moveGroup(e(BB2_I18N.t('tutors.title')),tutor,BB2_I18N.t('tutors.cost_or_location'),x=>e(x));
  if(m.egg&&m.egg.length)left+=moveGroup(BB2_T("Capacités Œuf"),m.egg.map(id=>['',id]),'',x=>x);
  if(left||right)h+=`<div class="dex-move-columns${left&&right?'':' dex-move-single'}">${[left,right].filter(Boolean).map(column=>`<div class="dex-move-column">${column}</div>`).join('')}</div>`;
  return h}
 function closeRows(){tbody.querySelectorAll('.dexd').forEach(x=>x.remove());tbody.querySelectorAll('[aria-expanded]').forEach(x=>x.removeAttribute('aria-expanded'))}
 function openRow(k,scroll){if(!Object.hasOwn(by,k))return;if(scroll)window.bb2Profile?.resetFilter();const r=tbody.querySelector(`tr[data-k="${k}"]`);if(!r)return;const was=r.getAttribute('aria-expanded');closeRows();if(was&&!scroll)return;
  r.hidden=false;r.setAttribute('aria-expanded','true');const d=document.createElement('tr');d.className='dexd';
  d.innerHTML=`<td colspan="12"><div class="dbox">${details(by[k])}</div></td>`;r.after(d);
  const next=new URL('#dex/'+k,location.href).href;if(location.href!==next)history.replaceState(null,'',next);if(scroll){const top=document.querySelector('.topbar');   /* the row just under the sticky bar */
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
   document.addEventListener('click',e=>{if(!document.documentElement.classList.contains('bb2-mobile')&&e.target.closest('[data-tab="dex"]')&&bar.querySelector('button[aria-pressed="true"]')){openF=true;syncF();}});
   BB2Core.observeTopbarOffset('--dex-top-h',dex);
  }
  const h=location.hash.match(/^#dex\/(.+)$/);if(h){show('dex');openRow(h[1],true)}
 })}
