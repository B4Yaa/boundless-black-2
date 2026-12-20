
(function(){
 const D=BB2Core.getDex();
 const by=new Map(D.mons.map(m=>[m.k,m]));
 const norm=s=>String(s||'').normalize('NFC')
   .replace(/[’‘]/g,"'").replace(/\s+/g,' ').trim().toLowerCase();
 const txt=(el,s)=>el?.querySelector(s)?.textContent.trim()||'';
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({
   '&':'&amp;','<':'&lt;','>':'&gt;',
   '"':'&quot;',"'":'&#39;'
 }[c]));

 const names=new Map(D.mons.flatMap(m=>[m.n,m.frName].filter(Boolean).map(n=>[norm(n),m.k])));
 const index=new Map(),records=[],routes=[];
 const seasons=[BB2_T("Printemps"),BB2_T("Été"),BB2_T("Automne"),BB2_T("Hiver")];
 const phases={
   pre:BB2_T("Avant la Ligue"),
   post:BB2_T("Après la Ligue"),
   johto:window.BB2_LANG==='ja'?'ジョウト':'Johto'
 };

 function keyFor(name){
   const n=norm(name);
   return names.get(n)
     ||names.get(n.replace(/ chromatique$/,''))
     ||names.get(n.replace(/^(vivaldaim|haydaim) forme (été|automne|hiver|printemps)$/,'$1'))
     ||names.get(n.replace(/^tritosor mer (orient|occident)$/,'tritosor'));
 }

 function add(k,record){
   if(!k)return;
   record.id=records.length;
   records.push(record);
   if(!index.has(k))index.set(k,[]);
   index.get(k).push(record);
 }

 function direct(k){return index.get(k)||[]}

 // Rencontres sauvages et Trouées Cachées
 document.querySelectorAll('#wild .route').forEach((route,i)=>{
   route.dataset.obtainRoute=String(i);
   routes.push(route);
   if(route.dataset.wlAlias!==undefined)return;

   const label=txt(route,'header h2'),phase=(route.dataset.phase||'').split(' ').map(x=>phases[x]).filter(Boolean).join(' / ');
   const methodNames=new Map();
   route.querySelectorAll('.method ol > li').forEach(row=>{
     const name=row.querySelector('.name');
     if(!name)return;

     const k=name.dataset.romPokedexKey||keyFor(name.dataset.bb2Fr||name.textContent);
     if(!k)return;

     name.dataset.obtainKey=k;
     const method=row.closest('.method');
     if(!methodNames.has(method))methodNames.set(method,txt(method,'h3'));

     add(k,{
       kind:'wild',route:String(i),el:row,
       label,
       method:methodNames.get(method),
       odds:txt(row,'.odds'),
       level:txt(row,'.lv'),
       phase,
       seasons:(row.dataset.seasons||'').split(' ')
         .filter(Boolean).map(x=>seasons[+x])
         .filter(Boolean).join(', ')
     });
   });
 });

 // Légendaires et rencontres secrètes
 for(const tab of ['legendaries','secrets']){
   document.querySelectorAll('#'+tab+' .legend').forEach(card=>{
     const name=txt(card,'.lname'),canonical=card.querySelector('.lname')?.dataset.bb2Fr||name,k=keyFor(canonical);

     const facts=[...card.querySelectorAll('.lfacts dt')].map(dt=>
       dt.textContent.trim()+' : '+
       (dt.nextElementSibling?.textContent.trim()||'')
     );

     const rec={
       kind:tab,el:card,
       label:txt(card,'.lfacts dd')||name,
       detail:[txt(card,'.llv'),txt(card,'.lneeds'),...facts]
         .filter(Boolean).join(' · ')
     };

     add(k,rec);

     // Récompenses de Pikachu à casquette
     if(canonical==='Pikachu Casquette Originale'){
       for(const m of D.mons){
         if((m.frName||m.n).startsWith('Pikachu Casquette')&&m.k!==k)
           add(m.k,{...rec});
       }
     }
   });
 }

 // Ultra-Exploration
 document.querySelectorAll('#warp-ride .wrgrade').forEach(group=>{
   group.querySelectorAll('.wrmons li').forEach(row=>{
     const name=txt(row,'span:last-child');

     add(keyFor(row.querySelector('span:last-child')?.dataset.bb2Fr||name),{
       kind:'warp-ride',el:row,
       label:BB2_T("Ultra-Brèche · ")+txt(group,'h2'),
       detail:txt(group,'.wrhead p')
     });
   });
 });

 // Chaînes d'évolution du hack
 const evo=D.edges.filter(([a,b])=>
   by.get(a)?.d!==by.get(b)?.d
 );

 const dexLink=k=>'<a href="#dex/'+esc(k)+'" data-dex="'+esc(k)+'">'+
   esc(by.get(k)?.n||k)+'</a>';

 const wildLink=(k,r,label,all=false)=>
   '<a href="#wild" '+(all?'class="ob-all" ':'')+
   'data-obtain-wild="'+esc(k)+'" data-obtain-route="'+esc(r)+'">'+
   esc(label)+'</a>';

 const specialLink=r=>
   '<a href="#'+r.kind+'" data-obtain-record="'+r.id+'">'+
   esc(r.label)+'</a>';

 function descendants(k){
   const seen=new Set([k]),queue=[k],result=[];

   while(queue.length){
     const x=queue.shift();

     for(const [a,b] of evo){
       if(a!==x||seen.has(b))continue;
       seen.add(b);
       queue.push(b);
       if(direct(b).length)result.push(b);
     }
   }
   return result;
 }

 const noBreed=new Set([
   772,773,789,790,791,792,803,804,
   808,809,891,892,999,1000
 ]);

 // Incense breeding: native overlay 36, table 0x021D217C.
 // Same nine rules in B2, BB2 v1.0.9 FR/EN and v1.0.10 EN.
 const incenseBreeding=new Map([
   ['298-0',{item:254,fallback:'183-0',parents:['183-0','184-0']}],
   ['360-0',{item:255,fallback:'202-0',parents:['202-0']}],
   ['439-0',{item:314,fallback:'122-0',parents:['122-0']}],
   ['438-0',{item:315,fallback:'185-0',parents:['185-0']}],
   ['446-0',{item:316,fallback:'143-0',parents:['143-0']}],
   ['458-0',{item:317,fallback:'226-0',parents:['226-0']}],
   ['406-0',{item:318,fallback:'315-0',parents:['315-0','407-0']}],
   ['440-0',{item:319,fallback:'113-0',parents:['113-0','242-0']}],
   ['433-0',{item:320,fallback:'358-0',parents:['358-0']}],
 ]);

 function render(m){
   const linked=window.bb2Profile?.linkedCaptureForm?.(m.k);
   if(linked&&by.has(linked)){
     return BB2_T("<section class=\"wide obtain-panel\"><h4>Comment l’obtenir ?</h4>")+
       '<div class="ob-group">'+esc(BB2_I18N.t('profile.unobtainable_form'))+'</div>'+
       '<p class="ob-note">'+esc(BB2_I18N.t('profile.linked_form_completion',{name:by.get(linked).n}))+'</p>'+
       '<div class="obtain-card">'+dexLink(linked)+'</div></section>';
   }
   const found=direct(m.k);
   const wild=found.filter(r=>r.kind==='wild');
   const special=found.filter(r=>r.kind!=='wild');

   let h=BB2_T("<section class=\"wide obtain-panel\"><h4>Comment l’obtenir ?</h4>");
   let has=false;

   // Rencontres sauvages
   if(wild.length){
     has=true;
     const groups=new Map();

     for(const r of wild){
       if(!groups.has(r.route))groups.set(r.route,[]);
       groups.get(r.route).push(r);
     }

     h+=BB2_T("<div class=\"ob-group\">Rencontres sauvages · ")+
       groups.size+(groups.size===1?' zone':' zones')+'</div>';

     h+='<div class="obtain-grid">';

     for(const [id,list] of groups){
       h+='<div class="obtain-card">'+
         wildLink(m.k,id,list[0].label);

       const details=new Set(list.map(r=>[
         r.method,r.level,r.odds,r.phase,r.seasons
       ].filter(Boolean).join(' · ')));

       for(const line of details)
         h+='<p>'+esc(line)+'</p>';

       h+='</div>';
     }

     h+='</div>'+
       wildLink(m.k,'',BB2_T("Voir toutes les rencontres sauvages"),true);

     h+=BB2_T("<p class=\"ob-note\">Le lien affiche toutes les étapes de l’histoire. Les filtres de saison restent disponibles.</p>");
   }

   // Rencontres spéciales
   if(special.length){
     has=true;
     h+=BB2_T("<div class=\"ob-group\">Rencontres spéciales</div>");
     h+='<div class="obtain-grid">';

     for(const r of special){
       h+='<div class="obtain-card">'+specialLink(r)+
         '<p>'+esc(r.detail)+'</p></div>';
     }

     h+='</div>';
   }

   // Pokémon de départ
   if(['Vipélierre','Gruikui','Moustillon'].includes(m.frName||m.n)){
     has=true;
     h+=BB2_T("<div class=\"ob-group\">Pokémon de départ</div>")+
       BB2_T("<div class=\"obtain-card\">Choix du Pokémon de départ à Pavonnay.</div>");
   }

   // Évolutions et transformations
   const incoming=D.edges.filter(([a,b])=>b===m.k);

   if(incoming.length){
     has=true;
     h+=BB2_T("<div class=\"ob-group\">Évolution ou transformation</div>");

     for(const [a,b,how] of incoming){
       h+='<div class="obtain-card">'+dexLink(a)+
         ' → '+esc(m.n)+'<p>'+(window.bb2EvoItems?.render(how)??esc(how))+'</p></div>';
     }
   }

   // Reproduction avec encens : également affichée si une rencontre directe existe.
   const incense=incenseBreeding.get(m.k);
   if(incense){
     const t=(key,params)=>esc(BB2_I18N.t('obtention.incense_'+key,params));
     const parents=incense.parents.filter(k=>by.has(k));
     h+='<div class="ob-group">'+t('heading')+'</div>';
     h+='<div class="obtain-card">';
     if(!has)h+=t('no_direct');
     h+='<p>'+t('parents')+' '+parents.map(dexLink).join(' / ')+'</p>';
     h+='<p>'+t('required')+' <strong>'+t('item_'+incense.item)+'</strong></p>';
     h+='<p>'+t('without',{name:by.get(incense.fallback)?.n||incense.fallback})+'</p>';
     h+='<p>'+t('shop')+'</p></div>';
     has=true;
   }

   // Reproduction : méthode indirecte
   if(!has&&!incoming.length&&!m.same&&!noBreed.has(m.d)){
     const parents=descendants(m.k);

     if(parents.length){
       has=true;
       h+=BB2_T("<div class=\"ob-group\">Reproduction</div>");
       h+=BB2_T("<div class=\"obtain-card\">Aucune rencontre directe répertoriée.");

       if((m.frName||m.n)==='Griknot'&&parents.includes(names.get('carmache'))){
         h+=BB2_T("<p>Obtenir ")+dexLink(names.get('carmache'))+
           BB2_T(" puis le faire se reproduire avec un Pokémon compatible à la Pension.</p>");
       }else{
         h+=BB2_T("<p>Piste d’obtention : faire se reproduire un Pokémon de cette famille, par exemple ")+
           dexLink(parents[0])+
           '.</p>';
       }

       if(parents.some(k=>by.get(k)?.d>649)&&!['624-0','215-1'].includes(m.k))h+='<p class="ob-note">'+esc(BB2_I18N.t('obtention.breeding_newer_v110'))+'</p>';
       h+='</div>';
     }
   }

   // v1.0.10 breeding fix: documented examples, independent of wild availability.
   if(m.k==='624-0'||m.k==='954-0'||m.k==='215-1'||m.k==='853-0'){
     has=true;
     const [parent,offspring]=m.k==='624-0'||m.k==='954-0'?['954-0','624-0']:['853-0','215-1'];
     h+='<p class="ob-note">'+esc(BB2_I18N.t('obtention.breeding_v110',{parent:by.get(parent).n,offspring:by.get(offspring).n}))+'</p>';
   }

   // Renvoi vers une autre forme
   if(!has&&m.same&&by.has(m.same)){
     has=true;
     h+=BB2_T("<p class=\"ob-note\">Méthode spécifique à cette forme non répertoriée. Voir aussi ")+
       dexLink(m.same)+'.</p>';
   }

   // Aucune donnée disponible
   if(!has){
     h+=BB2_T("<p class=\"ob-note\">Aucune méthode d’obtention répertoriée pour cette fiche dans la documentation actuelle.</p>");
   }

   return h+'</section>';
 }

 window.bb2Obtention={render,locations:k=>direct(k).slice(),hasSpecial:k=>direct(k).some(r=>r.kind!=='wild')};

 // Navigation entre le Pokédex et les rencontres
 const input=document.getElementById('search-q-wild');

 function clearExact(){
   delete input.dataset.obtainKey;
   delete input.dataset.obtainRoute;
   delete input.dataset.obtainQuery;
 }

 input.addEventListener('input',e=>{
   if(e.isTrusted)clearExact();
 },true);

 input.addEventListener('keydown',e=>{
   if(e.key==='Escape')clearExact();
 },true);

 function go(tab){
   const b=document.querySelector('[data-tab="'+tab+'"]');
   if(!b)return;

   history.pushState(null,'','#'+tab);
   b.click();
 }

 document.addEventListener('click',e=>{
   const a=e.target.closest(
     '[data-obtain-wild],[data-obtain-record]'
   );

   if(!a)return;
   if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;

   e.preventDefault();

   if(a.hasAttribute('data-obtain-wild')){
     const k=a.dataset.obtainWild;
     const r=a.dataset.obtainRoute;

     const list=direct(k).filter(x=>
       x.kind==='wild'&&(!r||x.route===r)
     );

     go('wild');

     document.querySelector('[data-phase-pick="all"]')?.click();

     if(!list.some(x=>!x.el.hidden)){
       const season=list.find(x=>x.el.dataset.seasons)
         ?.el.dataset.seasons.split(' ')[0];

       if(season!==undefined)
         document.querySelector(
           '[data-season-pick="'+season+'"]'
         )?.click();
     }

     input.value=by.get(k).n+
       (r?' · '+txt(routes[+r],'header h2'):'');

     input.dataset.obtainKey=k;
     input.dataset.obtainRoute=r;
     input.dataset.obtainQuery=input.value;

     input.dispatchEvent(new Event('input',{bubbles:true}));
     scrollTo(0,0);

   }else{
     const rec=records[+a.dataset.obtainRecord];
     if(!rec)return;

     go(rec.kind);

     if(rec.kind==='legendaries'){
       window.bb2ResetLegendFilters?.();
       const q=document.getElementById('search-q-legendaries');

       if(q){
         q.value='';
         q.dispatchEvent(new Event('input',{bubbles:true}));
       }
     }

     requestAnimationFrame(()=>{
       const top=document.querySelector('.topbar');
       const offset=top&&getComputedStyle(top).position==='sticky'
         ?top.offsetHeight:0;

       rec.el.style.scrollMarginTop=(offset+8)+'px';

       rec.el.scrollIntoView({
         block:'start',inline:'nearest'
       });

       rec.el.classList.add('ob-highlight');

       setTimeout(()=>{
         rec.el.classList.remove('ob-highlight');
       },2200);
     });
   }
 });


})();
