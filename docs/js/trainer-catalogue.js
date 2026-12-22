/* V5.3 — render verified ROM movesets in the existing trainer cards.
 * Enhanced with V6-native QoL vertical UI, Region/Chapter/Mode/Starter/Search/Boss/Tracker filters,
 * Width/Grid(Mosaic)/Party(1-2-3-6)/Stats(IV-EV-Tot) controls, instant accordion collapse, and Explore Zone sync.
 */
(() => {
  'use strict';

  const norm = (s) => String(s ?? '').normalize('NFC').replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const must = (ok, message) => { if (!ok) throw Error('Trainer catalogue: ' + message); };

  // Keep per-element metadata for live stat recalculation on Mode change (no global DOM mutation leaks)
  const POKE_META = new WeakMap(), STAT_RENDERED = new WeakMap();
  let statsViewport=null;

  // 25 Natures in official Gen III-IX index order (0..24)
  // Stat indices: 1=Atk, 2=Def, 3=SpA, 4=SpD, 5=Spe
  const NATURES = [
    { key: 'trainers.nat_hardy', en: 'Hardy', fr: 'Hardi', it: 'Ardita', up: 0, down: 0 },
    { key: 'trainers.nat_lonely', en: 'Lonely', fr: 'Solo', it: 'Schiva', up: 1, down: 2 },
    { key: 'trainers.nat_brave', en: 'Brave', fr: 'Brave', it: 'Audace', up: 1, down: 5 },
    { key: 'trainers.nat_adamant', en: 'Adamant', fr: 'Rigide', it: 'Decisa', up: 1, down: 3 },
    { key: 'trainers.nat_naughty', en: 'Naughty', fr: 'Mauvais', it: 'Birbona', up: 1, down: 4 },
    { key: 'trainers.nat_bold', en: 'Bold', fr: 'Assuré', it: 'Sicura', up: 2, down: 1 },
    { key: 'trainers.nat_docile', en: 'Docile', fr: 'Docile', it: 'Docile', up: 0, down: 0 },
    { key: 'trainers.nat_relaxed', en: 'Relaxed', fr: 'Relax', it: 'Placida', up: 2, down: 5 },
    { key: 'trainers.nat_impish', en: 'Impish', fr: 'Malin', it: 'Scaltra', up: 2, down: 3 },
    { key: 'trainers.nat_lax', en: 'Lax', fr: 'Lâche', it: 'Fiacca', up: 2, down: 4 },
    { key: 'trainers.nat_timid', en: 'Timid', fr: 'Timide', it: 'Timida', up: 5, down: 1 },
    { key: 'trainers.nat_hasty', en: 'Hasty', fr: 'Pressé', it: 'Lesta', up: 5, down: 2 },
    { key: 'trainers.nat_serious', en: 'Serious', fr: 'Sérieux', it: 'Seria', up: 0, down: 0 },
    { key: 'trainers.nat_jolly', en: 'Jolly', fr: 'Jovial', it: 'Allegra', up: 5, down: 3 },
    { key: 'trainers.nat_naive', en: 'Naive', fr: 'Naïf', it: 'Ingenua', up: 5, down: 4 },
    { key: 'trainers.nat_modest', en: 'Modest', fr: 'Modeste', it: 'Modesta', up: 3, down: 1 },
    { key: 'trainers.nat_mild', en: 'Mild', fr: 'Doux', it: 'Mite', up: 3, down: 2 },
    { key: 'trainers.nat_quiet', en: 'Quiet', fr: 'Discret', it: 'Quieta', up: 3, down: 5 },
    { key: 'trainers.nat_bashful', en: 'Bashful', fr: 'Pudique', it: 'Ritrosa', up: 0, down: 0 },
    { key: 'trainers.nat_rash', en: 'Rash', fr: 'Foufou', it: 'Ardente', up: 3, down: 4 },
    { key: 'trainers.nat_calm', en: 'Calm', fr: 'Calme', it: 'Calma', up: 4, down: 1 },
    { key: 'trainers.nat_gentle', en: 'Gentle', fr: 'Gentil', it: 'Gentile', up: 4, down: 2 },
    { key: 'trainers.nat_sassy', en: 'Sassy', fr: 'Malpoli', it: 'Vivace', up: 4, down: 5 },
    { key: 'trainers.nat_careful', en: 'Careful', fr: 'Prudent', it: 'Cauta', up: 4, down: 3 },
    { key: 'trainers.nat_quirky', en: 'Quirky', fr: 'Bizarre', it: 'Furba', up: 0, down: 0 },
  ];

  const NAT_LOOKUP = new Map();
  NATURES.forEach((n) => {
    NAT_LOOKUP.set(n.en.toLowerCase(), n);
    NAT_LOOKUP.set(n.fr.toLowerCase(), n);
    NAT_LOOKUP.set(n.it.toLowerCase(), n);
  });

  function findNature(value){
    const name=norm(value).toLowerCase();
    if(['es','ja'].includes(window.BB2_LANG)){const local=NATURES.find(n=>norm(T(n.key)).toLowerCase()===name);if(local)return local;}
    return NAT_LOOKUP.get(name);
  }

  function calcHp(b, iv, ev, lv) {
    return b === 1 ? 1 : Math.floor(((2 * b + iv + Math.floor(ev / 4)) * lv) / 100) + lv + 10;
  }

  function calcStat(b, iv, ev, lv, mult) {
    const raw = Math.floor(((2 * b + iv + Math.floor(ev / 4)) * lv) / 100) + 5;
    if (mult > 1) return Math.floor((raw * 11) / 10);
    if (mult < 1) return Math.floor((raw * 9) / 10);
    return raw;
  }

  function T(key, params) {
    return window.BB2_I18N ? window.BB2_I18N.t(key, params) : key;
  }

  function currentMode() {
    const btn = document.querySelector('#tr-modeBar [aria-pressed="true"], [data-mode-pick][aria-pressed="true"]');
    if (btn) return btn.dataset.md || btn.dataset.modePick || 'normal';
    try { return localStorage.getItem('mode') || 'normal'; } catch { return 'normal'; }
  }

  function getEffectiveLevel(poke, meta, md=currentMode()) {
    const lvEl = poke.querySelector('.plv');
    if (lvEl && lvEl.dataset.lv) {
      const lv = Number(lvEl.dataset.lv) || 1;
      const dl = Number(lvEl.dataset.dl || 0);
      return md === 'easy' ? Math.max(1, lv - dl) : md === 'challenge' ? lv + dl : lv;
    }
    const lv = meta?.lv || 1;
    const dl = meta?.dl || 0;
    return md === 'easy' ? Math.max(1, lv - dl) : md === 'challenge' ? lv + dl : lv;
  }

  function selectedVariant(poke) {
    const card = poke.closest('.trainer');
    if (card?.hasAttribute('data-by-starter')) {
      return card.querySelector('[data-v]:not([hidden])')?.dataset.v ?? '0';
    }
    return card?.querySelector('.vchip[aria-pressed="true"]')?.dataset.pick ?? '0';
  }

  function renderFacts(poke, member, dex, mon) {
    const doc = poke.ownerDocument;
    const facts = poke.querySelector('.facts');
    if (member.trainerId != null) poke.dataset.romTrainerId = String(member.trainerId);
    else delete poke.dataset.romTrainerId;
    if (!facts) return;
    facts.replaceChildren();
    function append(text, cls='fact') {
      const node = doc.createElement('span');
      node.className = cls;
      node.textContent = text;
      facts.append(node);
      return node;
    }
    const ids = member.candidates?.map(row => row[2])
      ?? (member.abilityId ? [member.abilityId] : mon.a || []);
    const abilities = [...new Set(ids.map(id => dex.abilities[id]?.[0]).filter(Boolean))];
    if (abilities.length) {
      const ab = append(abilities.join(' / '));
      if (member.abilityId && member.abilityId === mon.h) {
        ab.classList.add('tr-fact-ha');
        const badge = doc.createElement('span');
        badge.className = 'tr-habadge';
        badge.title = T('trainers.hidden_ability');
        badge.textContent = T('trainers.ha_short');
        ab.appendChild(badge);
      }
    }
    if (Number.isInteger(member.natureId)) {
      append(T(NATURES[member.natureId].key), 'fact tr-nat');
    } else if (member.candidates) {
      append(member.candidates.map(([,id]) => T(NATURES[id].key)).join(' / '), 'fact tr-candidates');
    }
    const item = member.nativeFacts?.item;
    if (item) {
      const held = doc.createElement('span');
      held.className = 'held';
      const index = ['fr','en','it','es'].indexOf(window.BB2_LANG);
      held.textContent = window.BB2_LANG === 'ja'
        ? BB2_I18N.domain('items', item[1], item[0]) : item[index] || item[1];
      append('').appendChild(held);
    }
  }

  function buildStatTable(doc, poke, meta, mode=currentMode()) {
    const {base}=meta;
    const pick=meta.byVariant ? selectedVariant(poke) : undefined;
    const variant=meta.byVariant?.[pick ?? '0'];
    const ivs=variant?.ivs??meta.ivs, evs=variant?.evs??meta.evs;
    const nat=Number.isInteger(variant?.natureId)?NATURES[variant.natureId]:meta.nat;
    if (!Array.isArray(base) || base.length < 6) return;
    const lv = getEffectiveLevel(poke, meta, mode);
    const lang=doc.documentElement.lang;
    let tbl = poke.querySelector(':scope > .tr-stbl');
    const previous=STAT_RENDERED.get(poke);
    if(tbl&&previous?.table===tbl&&previous.meta===meta&&previous.lv===lv&&previous.pick===pick&&previous.lang===lang)return;
    if (variant && meta.updateFacts) meta.updateFacts(variant);
    const statLabels = [
      T('trainers.stat_hp'), T('trainers.stat_atk'), T('trainers.stat_def'),
      T('trainers.stat_spa'), T('trainers.stat_spd'), T('trainers.stat_spe'),
    ];
    const totLabel = T('trainers.tot');

    if (!tbl) {
      tbl = doc.createElement('table');
      tbl.className = 'tr-stbl';
      poke.appendChild(tbl);
    }

    const tot = base.map((b, i) => {
      if (!Number.isInteger(ivs[i]) || !Number.isInteger(evs[i])) return '—';
      if (i === 0) return calcHp(b, ivs[0], evs[0], lv);
      const mult = nat && nat.up === i ? 1.1 : nat && nat.down === i ? 0.9 : 1;
      const total=calcStat(b, ivs[i], evs[i], lv, mult);
      return nat ? total : `~${total}`;
    });

    tbl.title=({ja:'—：ROMデータで未設定。~：補正なしの性格で算出した推定値。',fr:'— : valeur non disponible dans la ROM ; ~ : total estimé avec une nature neutre.',es:'—: valor no disponible en la ROM; ~: total estimado con una naturaleza neutra.',it:'—: valore non disponibile nella ROM; ~: totale stimato con natura neutra.',en:'—: value unavailable in ROM data; ~: total estimated with a neutral nature.'})[lang]||'—: unavailable; ~: neutral nature estimate.';
    tbl.innerHTML =
      `<tr><th></th>${statLabels.map((x) => `<th>${x}</th>`).join('')}</tr>` +
      `<tr class="tr-row-iv"><td>${T('trainers.ivs')}</td>${ivs.map((v) => `<td>${v??'—'}</td>`).join('')}</tr>` +
      `<tr class="tr-row-ev"><td>${T('trainers.evs')}</td>${evs.map((v) => `<td>${v??'—'}</td>`).join('')}</tr>` +
      `<tr class="tot tr-row-tot"><td>${totLabel}</td>${tot.map((v, i) => {
        const cls = nat && nat.up === i ? ' class="natp"' : nat && nat.down === i ? ' class="natm"' : '';
        return `<td${cls}>${v}</td>`;
      }).join('')}</tr>`;
    STAT_RENDERED.set(poke,{table:tbl,meta,lv,pick,lang});
    poke.removeAttribute?.('data-tr-stat-pending');
  }

  function buildDexLookup(dex) {
    const byKey = new Map();
    const byName = new Map();
    for (const m of dex.mons || []) {
      byKey.set(m.k, m);
      for (const n of [m.n, m.frName, m.enName]) {
        const kn = norm(n).toLowerCase();
        if (kn && !byName.has(kn)) byName.set(kn, m);
      }
    }
    const findByName = (rawName) => {
      const words = norm(rawName).toLowerCase().split(' ');
      while (words.length) {
        const hit = byName.get(words.join(' '));
        if (hit) return hit;
        words.pop();
      }
      return null;
    };
    return { byKey, findByName };
  }

 function prepareVerified(root,id,catalogue,fragment,translation,offset){
  const norm=s=>String(s??'').normalize('NFC').replace(/\s+/g,' ').trim();
  const section=catalogue?.sections?.[id];
  must(catalogue?.schema===2&&section,'unsupported section '+id);
  must(section.fragmentSha256===fragment.sha256&&section.translationSha256===translation.sha256,'source revision mismatch');
  const articles=[...root.querySelectorAll('article.trainer')];
  must(articles.length===(offset===null?section.articleCount:36),'article count mismatch');
  const plan=[],seen=new Set();
  for(const entry of section.grids){
   if(offset!==null&&(entry.article<offset||entry.article>=offset+articles.length))continue;
   const key=entry.article+':'+entry.grid;
   must(!seen.has(key),'duplicate grid '+key);seen.add(key);
   const grid=articles[entry.article-(offset??0)]?.querySelectorAll('.party-grid')[entry.grid];
   must(grid,'unexpected grid '+key);
   const pokes=[...grid.querySelectorAll('.poke')];
   must(pokes.length===entry.members.length,'party size mismatch '+key);
   for(const [slot,row] of entry.members.entries()){
    const [label,levelText,rawLevel,delta,variant,oldNames,oldIds,ids,source,identity]=row;
    const poke=pokes[slot],name=poke.querySelector('.pname'),level=poke.querySelector('.plv');
    must(name&&level,'missing member '+key+':'+slot);
    const copy=name.cloneNode(true);copy.querySelector('.plv')?.remove();
    const variantNode=poke.closest('.vcard');
    must(norm(copy.textContent)===label&&norm(level.textContent)===levelText&&
     (level.getAttribute('data-lv')===null||Number(level.dataset.lv)===rawLevel)&&
     level.getAttribute('data-dl')===delta&&(variantNode?.getAttribute('data-v')??null)===variant,
     'identity, variant or level mismatch '+key+':'+slot);
    const list=poke.querySelector('.pmoves'),old=[...(list?.querySelectorAll('li')??[])].map(li=>norm(li.textContent));
    must(same(old,oldNames),'legacy moves mismatch '+key+':'+slot);
    must(['explicit-rom-slots','facility-explicit','level-up-derived'].includes(source)&&Array.isArray(ids)&&ids.length>0&&ids.length<=4&&ids.every(n=>Number.isSafeInteger(n)&&n>0),'invalid slots '+key+':'+slot);
    must(list,'missing move list '+key+':'+slot);
    plan.push({poke,list,oldIds,ids,source,identity,article:entry.article,grid:entry.grid,slot});
   }
  }
  must(seen.size===root.querySelectorAll('article.trainer .party-grid').length&&plan.length===root.querySelectorAll('article.trainer .party-grid .poke').length,'incomplete catalogue coverage');
  return {plan,extra:catalogue.extraMoves};
 }
 function renderVerified(prepared,dex){
  const {plan,extra}=prepared;
  const en=window.BB2_I18N.usesEnglishData;
  function label(id){
   const v=dex.moves[id],fallback=extra[id];
   if(v)return [v[0],v[1]];
   if(fallback)return [en?window.BB2_I18N.domain('moves',fallback.en,fallback.en):fallback.fr,fallback.type];
   throw Error('Trainer catalogue: missing localized move '+id);
  }
  for(const {ids,source,oldIds} of plan)if(source!=='level-up-derived'||!same(oldIds,ids))for(const id of ids){
   const [name,type]=label(id);must(typeof name==='string'&&dex.types[type]&&dex.colours[type],'invalid localized move '+id);
  }
  for(const {poke,list,oldIds,ids,source,identity} of plan){
   const [trainerIds,species,form,romSlot]=identity;
   if(romSlot!==null)poke.dataset.romPartySlot=String(romSlot);
   if(trainerIds.length===1)poke.dataset.romTrainerId=String(trainerIds[0]);
   // Multiple matching records may agree on moves without sharing a trainer ID.
   poke.dataset.romSpeciesId=String(species);poke.dataset.romForm=String(form);
   poke.dataset.romMovesSource=source;
   poke.dataset.romMovesStatus=source==='level-up-derived'&&same(oldIds,ids)?'preserved-derived':same(oldIds,ids)?'same':'different';
   if(source==='level-up-derived'&&same(oldIds,ids))continue;
   const doc=poke.ownerDocument;
   const existing=[...list.children];
   if(existing.length===ids.length&&existing.every(li=>li.tagName==='LI'&&li.firstElementChild?.classList.contains('dot'))){
    for(const [i,id] of ids.entries()){
      const [name,type]=label(id),li=existing[i],dot=li.firstElementChild;
      li.dataset.romMoveId=String(id);
      if(dot.style.getPropertyValue('--t')!==dex.colours[type])dot.style.setProperty('--t',dex.colours[type]);
      if(dot.title!==dex.types[type])dot.title=dex.types[type];
      const text=dot.nextSibling;
      if(text?.nodeType===3&&text.nextSibling===null){if(text.nodeValue!==name)text.nodeValue=name;}
      else li.replaceChildren(dot,doc.createTextNode(name));
    }
   }else{
    const nodes=ids.map(id=>{
      const [name,type]=label(id);
      const li=doc.createElement('li');li.dataset.romMoveId=String(id);
      const dot=doc.createElement('span');dot.className='dot';dot.style.setProperty('--t',dex.colours[type]);dot.title=dex.types[type];
      li.append(dot,doc.createTextNode(name));return li;
    });
    list.replaceChildren(...nodes);
   }
  }
 }
  function prepare(root,id,catalogue,fragment,translation,meta,offset=null) {
    const verified=prepareVerified(root,id,catalogue,fragment,translation,offset);
    const articles=[...root.querySelectorAll('article.trainer')];
    const verifiedByPoke=new Map(verified.plan.map(row=>[row.poke,row]));
    const plan=[];
    for(const party of meta?.sections?.[id]?.parties||[]){
      const grid=articles[party.articleIndex-(offset??0)]?.querySelectorAll('.party-grid')[party.gridIndex];
      const pokes=[...(grid?.querySelectorAll('.poke')||[])];
      if(pokes.length!==party.members.length)continue;
      for(const [i,m] of party.members.entries()){
        const poke=pokes[i];
        const row=verifiedByPoke.get(poke);
        if(!row||row.identity[1]!==m.speciesId||row.identity[2]!==m.form)continue;
        plan.push({poke,member:m,fieldEffects:party.fieldEffects});
      }
    }
    const statGrids=meta?.sections?.[id]?.statGrids;
    must(statGrids,'missing audited stats '+id);
    const oldByPoke=new Map(plan.map(x=>[x.poke,x]));
    const statsPlan=verified.plan.map(row=>{
      const m=statGrids[row.article+':'+row.grid]?.[row.slot];
      must(m&&m.speciesId===row.identity[1]&&m.form===row.identity[2],'stat identity mismatch '+row.article+':'+row.slot);
      const old=oldByPoke.get(row.poke);
      return {poke:row.poke,member:{...old?.member,...m},fieldEffects:old?.fieldEffects};
    });
    return {verified,plan:statsPlan};
  }
  function render(prepared,dex){
    renderVerified(prepared.verified,dex);
    const plan=prepared.plan;
    const {byKey,findByName}=buildDexLookup(dex);
    const planByPoke=new Map(plan.map(x=>[x.poke,x.member]));
    const fieldRendered=new WeakSet();
    for(const {poke,fieldEffects} of plan){
      if(!fieldEffects?.length)continue;
      const card=poke.closest('article.trainer');
      if(!card||fieldRendered.has(card))continue;
      fieldRendered.add(card);card.dataset.fieldEffects=fieldEffects.join(' ');
      const who=card.querySelector(':scope > .who');
      if(!who)continue;
      for(const fx of fieldEffects){const badge=card.ownerDocument.createElement('span');badge.className='tr-badge fieldb field-'+fx;badge.dataset.field=fx;badge.textContent=T('field.'+fx);who.append(badge);}
    }
    // Enhance all .poke cards in #trainers and #venues with IV / EV / TOT stat tables + HA & Nature badges from internal data
    const rootPoke = prepared.verified.plan[0]?.poke;
    const trainersMain = rootPoke ? rootPoke.closest('#trainers, #venues') : null;
    if (!trainersMain) return;

    const doc = trainersMain.ownerDocument,mode=currentMode();

    trainersMain.querySelectorAll('.poke').forEach((poke) => {
      const m = planByPoke.get(poke) || null;
      let mon = m ? (byKey.get(m.pokedexKey) || byKey.get(m.speciesId+'-0')) : null;
      if (!mon) {
        const pname = poke.querySelector('.pname');
        if (pname) {
          const copy = pname.cloneNode(true);
          copy.querySelector('.plv')?.remove();
          mon = findByName(copy.textContent);
        }
      }
      if (!m || !mon || !Array.isArray(mon.s) || mon.s.length < 6) return;

      // Only the active ROM record supplies facts. Translated fragment text can be stale.
      const nat = NATURES[m.natureId] || null;
      const updateFacts = record => renderFacts(poke, record, dex, mon);
      updateFacts(m.byVariant?.[selectedVariant(poke)] ?? m);

      const ivs = m.ivs ?? Array(6).fill(null);
      const evs = m.evs ?? Array(6).fill(null);
      const lvEl = poke.querySelector('.plv');
      const lv = m?.rawLevel || Number(lvEl?.dataset.lv) || 1;
      const dl = Number(m?.guideDifficultyDelta ?? lvEl?.dataset.dl ?? 0) || 0;

      const meta = { base: mon.s, ivs, evs, nat, lv, dl, byVariant:m.byVariant, updateFacts:m.byVariant ? updateFacts : null };
      POKE_META.set(poke, meta);
      poke.dataset.trStat = JSON.stringify({ b: mon.s, i: ivs, e: evs, n: nat ? NATURES.indexOf(nat) : -1, l: lv, d: dl, v:m.byVariant });
      // Keep audited stat metadata without allocating every table at startup.
      if(trainersMain.id==='trainers'&&typeof IntersectionObserver!=='undefined')poke.setAttribute('data-tr-stat-pending','');
      else buildStatTable(doc, poke, meta,mode);
    });
  }

  function refreshVariants(root) {
    root.querySelectorAll('.trainer[data-by-starter]').forEach(card => refreshStatTablesInScope(card));
  }
  window.BB2TrainerCatalogue = Object.freeze({ prepare, render, refreshVariants, appendTower });

  // ================= V6 Trainers QoL & Graphic Port Controller =================
  const STORAGE_KEY = 'bb2_tr_state_v2';
  const normCh = (c) => String(c || '').toLowerCase().replace(/[\s_-]+/g, '');

  const st = {
    reg: 'unova',
    ch: 'all',
    st: '0',
    md: 'normal',
    q: '',
    bossOnly: false,
    compact: false,
    status: 'all',
    filtersOpen: false,
    vizOpen: false,
    width: 'full',
    tlayout: 'mosaic',
    pcols: 'auto',
    showIv: true,
    showEv: true,
    showTot: true,
  };

  try {
    const sv = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (sv && typeof sv === 'object') {
      if(typeof sv.q==='string')st.q=sv.q.slice(0,200);
      if(typeof sv.bossOnly==='boolean')st.bossOnly=sv.bossOnly;
      if(typeof sv.compact==='boolean')st.compact=sv.compact;
      if(['all','done','missing','auto','manual'].includes(sv.status))st.status=sv.status;
      if (sv.reg) st.reg = sv.reg;
      if (sv.ch && (sv.chapterFilterVersion === 1 || normCh(sv.ch) !== 'g1')) st.ch = sv.ch;
      if (sv.st != null) st.st = String(sv.st);
      if (sv.md) st.md = sv.md;
      if (typeof sv.filtersOpen === 'boolean') st.filtersOpen = sv.filtersOpen;
      if (sv.width) st.width = sv.width;
      if (sv.tlayout) st.tlayout = sv.tlayout;
      if (sv.pcols) st.pcols = sv.pcols;
      if (typeof sv.showIv === 'boolean') st.showIv = sv.showIv;
      if (typeof sv.showEv === 'boolean') st.showEv = sv.showEv;
      if (typeof sv.showTot === 'boolean') st.showTot = sv.showTot;
      if (sv.chapterFilterVersion !== 1) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
          ...sv, ch: st.ch, chapterFilterVersion: 1
        }));
      }
    } else {
      const oldSt = localStorage.getItem('starter');
      if (oldSt === '0' || oldSt === '1' || oldSt === '2') st.st = oldSt;
      const oldMd = localStorage.getItem('mode');
      if (oldMd === 'easy' || oldMd === 'normal' || oldMd === 'challenge') st.md = oldMd;
    }
  } catch {}

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        q:st.q,bossOnly:st.bossOnly,compact:st.compact,status:st.status,
        reg: st.reg,
        ch: st.ch, chapterFilterVersion: 1,
        st: st.st,
        md: st.md,
        filtersOpen: st.filtersOpen,
        width: st.width,
        tlayout: st.tlayout,
        pcols: st.pcols,
        showIv: st.showIv,
        showEv: st.showEv,
        showTot: st.showTot,
      }));
      localStorage.setItem('starter', st.st);
      localStorage.setItem('mode', st.md);
    } catch {}
  }

  function isBossCard(el) {
    const c = (el.querySelector('.tclass')?.dataset.bb2Fr || el.querySelector('.tclass')?.textContent || '').trim();
    const n = (el.querySelector('.tname')?.dataset.bb2Fr || el.querySelector('.tname')?.textContent || '').trim();
    const classes = [
      'Champion', 'Championne', 'Conseil 4', 'Maître de la Ligue',
      'Chef Métro', 'Major', 'GAME FREAK',
      'Homme Mystérieux', 'Danseuse en Kimono',
      'Mère Chimère', 'Dresseur Boss',
      '⒆⒇ Dresseur', 'Dresseur Pokémon', 'Admin',
      'Présidente de la Fondation Æther',
    ];
    return classes.includes(c)
      || /^(Boss|Admin) de la Team/.test(c)
      || (/^Team (Plasma|Flare)$/.test(c) && n !== 'Sbire');
  }

  function buildRegionsMeta() {
    return [
      {
        id: 'unova',
        label: T('trainers.region_unova'),
        chapters: [
          { id: 'g1', label: T('trainers.ch_u_g1'), cap: 15, nextCap: 21 },
          { id: 'g2', label: T('trainers.ch_u_g2'), cap: 21, nextCap: 28 },
          { id: 'g3', label: T('trainers.ch_u_g3'), cap: 28, nextCap: 34 },
          { id: 'g4', label: T('trainers.ch_u_g4'), cap: 34, nextCap: 38 },
          { id: 'g5', label: T('trainers.ch_u_g5'), cap: 38, nextCap: 45 },
          { id: 'g6', label: T('trainers.ch_u_g6'), cap: 45, nextCap: 53 },
          { id: 'g7', label: T('trainers.ch_u_g7'), cap: 53, nextCap: 58 },
          { id: 'g8', label: T('trainers.ch_u_g8'), cap: 58, nextCap: 74 },
          { id: 'pre_league', label: T('trainers.ch_u_pre_league'), cap: 74, nextCap: 74 },
          { id: 'league', label: T('trainers.ch_u_league'), cap: 74, nextCap: 0 },
          { id: 'league_rematch', label: T('trainers.ch_u_league_rematch'), cap: 0, nextCap: 0 },
          { id: 'post_league', label: T('trainers.ch_u_post_league'), cap: 0, nextCap: 0 },
        ],
      },
      {
        id: 'johto',
        label: T('trainers.region_johto'),
        chapters: [
          { id: 'g1', label: T('trainers.ch_j_g1'), cap: null },
          { id: 'g2', label: T('trainers.ch_j_g2'), cap: null },
          { id: 'g3', label: T('trainers.ch_j_g3'), cap: null },
          { id: 'g4', label: T('trainers.ch_j_g4'), cap: null },
          { id: 'g5', label: T('trainers.ch_j_g5'), cap: null },
          { id: 'g6', label: T('trainers.ch_j_g6'), cap: null },
          { id: 'g7', label: T('trainers.ch_j_g7'), cap: null },
          { id: 'g8', label: T('trainers.ch_j_g8'), cap: null },
          { id: 'pre_league', label: T('trainers.ch_j_pre_league'), cap: null },
          { id: 'league', label: T('trainers.ch_j_league'), cap: null },
          { id: 'post_league', label: T('trainers.ch_j_post_league'), cap: null },
        ],
      },
    ];
  }

  // Classify each .place section & its trainer cards dynamically using V6's native data-phase + language-independent i18n slot IDs
  function classifyPlaces(places) {
    // [bb2I18nSlot, fallbackFrName, chapterId, cap, nextCap]
    const UNOVA_BOUNDS = [
      ['8344', 'Arène de Pavonnay', 'g1', 15, 21],
      ['8700', "Arène d'Ondes-sur-Mer", 'g2', 21, 28],
      ['10161', 'Arène de Volucité', 'g3', 28, 34],
      ['12305', 'Arène de Méanville', 'g4', 34, 38],
      ['13089', 'Arène de Port Yoneuve', 'g5', 38, 45],
      ['15060', 'Arène de Parsemille', 'g6', 45, 53],
      ['18696', 'Arène de Janusia', 'g7', 53, 58],
      ['19672', 'Arène de Papeloa', 'g8', 58, 74],
      ['21806', 'Route Victoire', 'pre_league', 74, 74],
      ['22774', 'Ligue Pokémon', 'league', 74, 0],
      ['23429', 'Revanche de la Ligue Pokémon', 'league_rematch', 0, 0],
    ];
    // [bb2I18nSlotOrNull, matchRegexOrNames, chapterId]
    const JOHTO_BOUNDS = [
      ['29639', ["Phare d'Oliville"], 'g1'],
      [null, ['Route 47', 'Percorso 47'], 'g2'],
      ['31700', ['Tour Carillon'], 'g3'],
      [null, ['Route 29', 'Percorso 29'], 'g4'],
      ['33583', ['Puits Ramoloss'], 'g5'],
      ['34485', ['Doublonville'], 'g6'],
      ['35885', ['Acajou'], 'g7'],
      ['36871', ['Antre du Dragon'], 'g8'],
      ['37702', ['Route Victoire (Johto)'], 'pre_league'],
      ['37767', ['Plateau Indigo'], 'league'],
    ];

    let uIdx = 0;
    let jIdx = 0;
    const placeName = (p) => {
      const h2 = p.querySelector(':scope > h2');
      if (!h2) return '';
      const clone = h2.cloneNode(true);
      clone.querySelectorAll('small, .tr-hcap, .bb2-tracker-group-count').forEach((n) => n.remove());
      return norm(clone.textContent);
    };
    const placeSlot = (p) => p.querySelector(':scope > h2')?.dataset?.bb2I18n || null;

    const records = [];
    for (const place of places) {
      const ph = (place.dataset.phase || '').split(/\s+/).filter(Boolean);
      const h2Text = placeName(place);
      const slot = placeSlot(place);
      const region = ph.includes('johto') ? 'johto' : 'unova';
      let chapter = 'post_league';
      let capInfo = null;

      if (region === 'johto') {
        if (jIdx < JOHTO_BOUNDS.length) {
          const [bSlot, bNames, bCh] = JOHTO_BOUNDS[jIdx];
          chapter = bCh;
          if ((bSlot && slot === bSlot) || bNames.includes(h2Text)) jIdx++;
        } else {
          chapter = 'post_league';
        }
      } else {
        if (uIdx < UNOVA_BOUNDS.length) {
          const [bSlot, bFr, ch, cap, nextCap] = UNOVA_BOUNDS[uIdx];
          chapter = ch;
          if ((bSlot && slot === bSlot) || h2Text === bFr) {
            if (cap > 0 && ch !== 'pre_league') capInfo = [cap, nextCap];
            uIdx++;
          }
        } else {
          chapter = 'post_league';
        }
      }

      const cards = [...place.querySelectorAll('.trainer')].map((card) => {
        const cph = (card.dataset.phase || place.dataset.phase || '').split(/\s+/).filter(Boolean);
        return {
          el: card,
          phases: cph,
          boss: isBossCard(card),
          ally: card.classList.contains('bb2-tracker-ally'),
        };
      });

      records.push({
        el: place,
        h2: place.querySelector(':scope > h2'),
        zoneText: h2Text.toLowerCase(),
        region,
        phases: ph,
        chapter,
        capInfo,
        cards,
        pools: place.classList.contains('tr-tower')?[...place.querySelectorAll('.tr-tower-pools > details[data-zones]')]:[],
      });
    }
    return records;
  }

  let uiRefs = null;
  let placeRecords = [];
  let regionsMeta = [];
  let mounted = false;

  function activeChapters() {
    if (st.reg === 'all') return [];
    return regionsMeta.find((r) => r.id === st.reg)?.chapters || [];
  }

  function findChapterObj(regId, chId) {
    const nk = normCh(chId);
    if (regId && regId !== 'all') {
      const r = regionsMeta.find((x) => x.id === regId);
      const f = r?.chapters.find((c) => normCh(c.id) === nk);
      if (f) return f;
    }
    for (const r of regionsMeta) {
      const f = r.chapters.find((c) => normCh(c.id) === nk);
      if (f) return f;
    }
    return null;
  }

  function esc(s) {
    return String(s ?? '').replace(/[&<>"]/g, (c) => '&#' + c.charCodeAt(0) + ';');
  }

  function createStatsBarHtml() {
    return (
      `<div class="tr-bar" data-disp-group="stats">` +
      `<span>${esc(T('trainers.stats'))}</span>` +
      `<button type="button" class="tr-chip" data-stat-toggle="showIv">${esc(T('trainers.ivs'))}</button>` +
      `<button type="button" class="tr-chip" data-stat-toggle="showEv">${esc(T('trainers.evs'))}</button>` +
      `<button type="button" class="tr-chip" data-stat-toggle="showTot">${esc(T('trainers.totals'))}</button>` +
      `</div>`
    );
  }

  function createGridBarHtml(includeWidth = true) {
    return (
      (includeWidth
        ? `<div class="tr-bar" data-disp-group="width">` +
          `<span>${esc(T('trainers.width'))}</span>` +
          `<button type="button" class="tr-chip" data-width="default">${esc(T('trainers.normal'))}</button>` +
          `<button type="button" class="tr-chip" data-width="wide">${esc(T('trainers.wide'))}</button>` +
          `<button type="button" class="tr-chip" data-width="full">${esc(T('trainers.full'))}</button>` +
          `</div>`
        : '') +
      `<div class="tr-bar" data-disp-group="tlayout">` +
      `<span>${esc(T('trainers.grid'))}</span>` +
      `<button type="button" class="tr-chip" data-tlayout="mosaic">${esc(T('trainers.mosaic'))}</button>` +
      `<button type="button" class="tr-chip" data-tlayout="auto">${esc(T('trainers.adaptive'))}</button>` +
      `<button type="button" class="tr-chip" data-tlayout="1">${esc(T('trainers.col_1'))}</button>` +
      `<button type="button" class="tr-chip" data-tlayout="2">${esc(T('trainers.col_2'))}</button>` +
      `<button type="button" class="tr-chip" data-tlayout="3">${esc(T('trainers.col_3'))}</button>` +
      `<button type="button" class="tr-chip" data-tlayout="4">${esc(T('trainers.col_4'))}</button>` +
      `</div>` +
      `<div class="tr-bar" data-disp-group="pcols">` +
      `<span>${esc(T('trainers.party'))}</span>` +
      `<button type="button" class="tr-chip" data-pcols="auto">${esc(T('trainers.auto'))}</button>` +
      `<button type="button" class="tr-chip" data-pcols="1">1</button>` +
      `<button type="button" class="tr-chip" data-pcols="2">2</button>` +
      `<button type="button" class="tr-chip" data-pcols="3">3</button>` +
      `<button type="button" class="tr-chip" data-pcols="6">6</button>` +
      `</div>`
    );
  }

  function applyDisplayToElement(container, gridEl) {
    if (!container) return;
    container.classList.toggle('tr-hide-iv', !st.showIv);
    container.classList.toggle('tr-hide-ev', !st.showEv);
    container.classList.toggle('tr-hide-tot', !st.showTot);
    if (st.pcols === 'auto') container.removeAttribute('data-pcols');
    else container.setAttribute('data-pcols', st.pcols);

    const target = gridEl || container;
    target.setAttribute('data-tlayout', st.tlayout);
    if (/^\d+$/.test(st.tlayout)) target.style.setProperty('--tr-cols', st.tlayout);
    else target.style.removeProperty('--tr-cols');

    const pColRule = /^\d+$/.test(st.pcols) ? `repeat(${st.pcols}, minmax(0, 1fr))` : '';
    container.querySelectorAll('.party-grid').forEach((pg) => {
      if (pColRule) pg.style.gridTemplateColumns = pColRule;
      else pg.style.removeProperty('grid-template-columns');
    });
  }

  function syncDisplayBarButtons(scopeEl) {
    if (!scopeEl) return;
    scopeEl.querySelectorAll('[data-width]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.width === st.width)));
    scopeEl.querySelectorAll('[data-tlayout]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tlayout === st.tlayout)));
    scopeEl.querySelectorAll('[data-pcols]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pcols === st.pcols)));
    scopeEl.querySelectorAll('[data-stat-toggle]').forEach((b) => b.setAttribute('aria-pressed', String(!!st[b.dataset.statToggle])));
  }

  function bindDisplayBarEvents(scopeEl, onUpdate) {
    if (!scopeEl) return;
    scopeEl.addEventListener('click', (ev) => {
      const wBtn = ev.target.closest('button[data-width]');
      if (wBtn) { st.width = wBtn.dataset.width; saveState(); onUpdate(); return; }
      const lBtn = ev.target.closest('button[data-tlayout]');
      if (lBtn) { st.tlayout = lBtn.dataset.tlayout; saveState(); onUpdate(); return; }
      const pBtn = ev.target.closest('button[data-pcols]');
      if (pBtn) { st.pcols = pBtn.dataset.pcols; saveState(); onUpdate(); return; }
      const sBtn = ev.target.closest('button[data-stat-toggle]');
      if (sBtn) {
        const k = sBtn.dataset.statToggle;
        st[k] = !st[k];
        saveState();
        onUpdate();
      }
    });
  }

  function refreshStatTablesInScope(scopeEl,mode=currentMode()) {
    if (!scopeEl) return;
    if(scopeEl.id==='trainers'&&statsViewport){statsViewport.refresh();return;}
    scopeEl.querySelectorAll('.poke').forEach((poke) => {
      let meta = POKE_META.get(poke);
      if (!meta && poke.dataset.trStat) {
        try {
          const s = JSON.parse(poke.dataset.trStat);
          meta = { base: s.b, ivs: s.i, evs: s.e, nat: s.n >= 0 ? NATURES[s.n] : null, lv: s.l, dl: s.d, byVariant:s.v };
          POKE_META.set(poke, meta);
        } catch {}
      }
      if (meta) buildStatTable(poke.ownerDocument, poke, meta,mode);
    });
  }

  const statSearchCache=new WeakMap();
  function statSearchText(card,mode){
    const pick=card.querySelector('.vchip[aria-pressed="true"]')?.dataset.pick??'0';
    const key=mode+'|'+pick;
    const cached=statSearchCache.get(card);
    if(cached?.key===key)return cached.text;
    const labels=['stat_hp','stat_atk','stat_def','stat_spa','stat_spd','stat_spe','ivs','evs','tot'].map(k=>T('trainers.'+k)).join(' ');
    const rows=[];
    for(const poke of card.querySelectorAll('.poke[data-tr-stat]')){
      const m=POKE_META.get(poke);if(!m)continue;
      const v=m.byVariant?.[pick],ivs=v?.ivs??m.ivs,evs=v?.evs??m.evs,nat=Number.isInteger(v?.natureId)?NATURES[v.natureId]:m.nat;
      const lv=getEffectiveLevel(poke,m,mode);
      const totals=m.base.map((b,i)=>{
        if(!Number.isInteger(ivs[i])||!Number.isInteger(evs[i]))return '—';
        if(i===0)return calcHp(b,ivs[0],evs[0],lv);
        const value=calcStat(b,ivs[i],evs[i],lv,nat&&nat.up===i?1.1:nat&&nat.down===i?0.9:1);
        return nat?value:'~'+value;
      });
      rows.push([...ivs,...evs,...totals].map(x=>x??'—').join(' '));
    }
    const text=labels+' '+rows.join(' ');
    statSearchCache.set(card,{key,text});
    return text;
  }
  function releaseCardStats(card){
    for(const poke of card.querySelectorAll('.poke[data-tr-stat]')){
      const table=poke.querySelector(':scope > .tr-stbl');
      if(!table)continue;
      poke.setAttribute('data-tr-stat-pending','');
      table.remove();
      STAT_RENDERED.delete(poke);
    }
  }
  function cardShowsTeams(card){
    return !st.compact&&!card.closest('#trainers')?.hidden&&
      !card.hidden&&!card.closest('.place')?.hidden&&
      !((card.classList.contains('bb2-tracker-done')||card.classList.contains('is-done'))&&!card.classList.contains('is-expanded'));
  }
  function updateViewportStats(card,near){
    if(near&&cardShowsTeams(card))refreshStatTablesInScope(card,st.md);
    else releaseCardStats(card);
  }
  function mountViewportStats(){
    if(statsViewport||typeof IntersectionObserver==='undefined')return;
    statsViewport=BB2Core.observeViewport(placeRecords.flatMap(zone=>zone.cards.map(card=>card.el)),updateViewportStats,{rootMargin:'800px 0px',batch:3});
  }

  function createExploreDisplayBar(gridEl) {
    const bar = document.createElement('div');
    bar.className = 'tr-ex-bar';
    bar.innerHTML = createGridBarHtml(false) + createStatsBarHtml();
    const apply = () => {
      applyDisplayToElement(gridEl, gridEl);
      syncDisplayBarButtons(bar);
      if (uiRefs) syncBars();
    };
    bindDisplayBarEvents(bar, apply);
    apply();
    return bar;
  }

  const CALC_BOUND = new WeakSet();

  function buildCalcUrl(card) {
    const src = card.dataset.calcSrc || 'trainers';
    const art = card.dataset.calcArt || '0';
    const activeVchip = card.querySelector('.vchip[aria-pressed="true"]');
    let varIdx = '0';
    if (activeVchip) {
      varIdx = activeVchip.dataset.pick ?? '0';
    } else if (card.hasAttribute('data-by-starter')) {
      const visV = card.querySelector('[data-v]:not([hidden])');
      varIdx = visV ? (visV.dataset.v ?? st.st ?? '0') : (st.st ?? '0');
    }
    const diff = currentMode();
    const lang = window.BB2_I18N?.lang || 'fr';
    return (
      'calc/index.html?src=' + encodeURIComponent(src) +
      '&art=' + encodeURIComponent(art) +
      '&var=' + encodeURIComponent(varIdx) +
      '&diff=' + encodeURIComponent(diff) +
      '&lang=' + encodeURIComponent(lang)
    );
  }

  function attachCalcButton(card, src, artIdx) {
    if (!card) return;
    if (src !== undefined) card.dataset.calcSrc = src;
    if (artIdx !== undefined) card.dataset.calcArt = String(artIdx);
    const who = card.querySelector(':scope > .who');
    if (!who) return;
    let btn = who.querySelector(':scope > .tr-calc-btn');
    if (!btn) {
      btn = card.ownerDocument.createElement('a');
      btn.className = 'tr-calc-btn';
      btn.title = T('calc.open_in_calc');
      btn.setAttribute('aria-label', T('calc.open_in_calc'));
      btn.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="8" y1="11" x2="8.01" y2="11"/><line x1="12" y1="11" x2="12.01" y2="11"/><line x1="16" y1="11" x2="16.01" y2="11"/><line x1="8" y1="15" x2="8.01" y2="15"/><line x1="12" y1="15" x2="12.01" y2="15"/><line x1="16" y1="15" x2="16.01" y2="15"/><line x1="8" y1="19" x2="8.01" y2="19"/><line x1="12" y1="19" x2="16" y2="19"/></svg>';
      const fold = who.querySelector(':scope > .tr-fold-btn');
      if (fold) who.insertBefore(btn, fold);
      else who.appendChild(btn);
    }
    btn.removeAttribute('target');
    btn.href = buildCalcUrl(card);
    if (!CALC_BOUND.has(btn)) {
      CALC_BOUND.add(btn);
      const refreshUrl = () => { btn.href = buildCalcUrl(card); };
      btn.addEventListener('pointerdown', refreshUrl);
      btn.addEventListener('click', refreshUrl);
    }
  }

  function attachFoldControls(card) {
    const who = card.querySelector(':scope > .who');
    if (!who || who.querySelector('.tr-fold-btn')) return;
    const btn = card.ownerDocument.createElement('button');
    btn.type = 'button';
    btn.className = 'tr-fold-btn';
    btn.setAttribute('aria-expanded', 'false');
    btn.title = T('trainers.expand_trainer');
    btn.textContent = '▸';
    who.appendChild(btn);
  }

  function updateFoldButton(card) {
    const btn = card.querySelector('.tr-fold-btn');
    if (!btn) return;
    const exp = card.classList.contains('is-expanded');
    const expanded=String(exp),text=exp?'▾':'▸',title=exp?T('trainers.collapse_trainer'):T('trainers.expand_trainer');
    if(btn.getAttribute('aria-expanded')!==expanded)btn.setAttribute('aria-expanded',expanded);
    if(btn.textContent!==text)btn.textContent=text;
    if(btn.title!==title)btn.title=title;
  }

  function enhanceExploreCard(cardWrap) {
    const trainerEl = cardWrap.querySelector('.trainer');
    if (!trainerEl) return;
    attachCalcButton(trainerEl);
    attachFoldControls(trainerEl);
    // Explorer clones can originate from offscreen cards without tables.
    // The audited data attribute is authoritative for their statistics.
    refreshStatTablesInScope(trainerEl,st.md);
    cardWrap.addEventListener('click', (ev) => {
      const fold = ev.target.closest('.tr-fold-btn');
      if (fold) {
        trainerEl.classList.toggle('is-expanded');
        updateFoldButton(trainerEl);
        return;
      }
      const vchip = ev.target.closest('.vchip');
      if (vchip) {
        const pick = vchip.dataset.pick;
        trainerEl.querySelectorAll('.vchip').forEach((x) => x.setAttribute('aria-pressed', String(x === vchip)));
        trainerEl.querySelectorAll('[data-v]').forEach((x) => { x.hidden = x.dataset.v !== pick; });
        refreshStatTablesInScope(trainerEl);
      }
    });
  }

  function buildChapterBar() {
    if (!uiRefs) return;
    const chs = activeChapters();
    uiRefs.chBar.querySelectorAll('button').forEach((b) => b.remove());
    if (!chs.length) {
      st.ch = 'all';
      uiRefs.chWrap.hidden = true;
      return;
    }
    uiRefs.chWrap.hidden = false;
    const allBtn = document.createElement('button');
    allBtn.type = 'button';
    allBtn.className = 'tr-chip';
    allBtn.dataset.ch = 'all';
    allBtn.textContent = T('trainers.all');
    uiRefs.chBar.appendChild(allBtn);

    let matched = st.ch === 'all';
    for (const c of chs) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tr-chip';
      b.dataset.ch = c.id;
      b.textContent = c.label;
      if (normCh(c.id) === normCh(st.ch)) {
        st.ch = c.id;
        matched = true;
      }
      uiRefs.chBar.appendChild(b);
    }
    if (!matched) st.ch = 'all';
  }

  function updateTrackerSummary() {
    if (!uiRefs) return;
    const api = window.bb2ExploreProgress;
    if (api?.getTrainerStats) {
      const s = api.getTrainerStats();
      uiRefs.tcount.textContent = `${s.complete} / ${s.total}${T('trainers.trainers_defeated')}`;
    }
    uiRefs.stale.hidden = window.bb2Profile?.trainerDataStatus?.() !== 'stale';
  }

  function syncTrackerState() {
    if (!mounted || !uiRefs) return;
    const root = document.getElementById('trainers');
    root?.querySelectorAll('.trainer').forEach((card) => {
      const isDone = card.classList.contains('bb2-tracker-done');
      if (!isDone) card.classList.remove('is-expanded');
      updateFoldButton(card);
    });
    updateTrackerSummary();
    // The tracker can affect filtering only when status or text search is active.
    if(st.status!=='all'||st.q.trim())applyFilters();
    statsViewport?.refresh();
  }

  function applyStarterAndModeToDom() {
    const root = document.getElementById('trainers');
    if (!root) return;
    // Starter
    root.querySelectorAll('.trainer[data-by-starter] [data-v]').forEach((x) => {
      x.hidden = x.dataset.v !== st.st;
    });
    // Mode level scaling
    refreshVariants(root);
    root.querySelectorAll('.plv[data-dl]').forEach((x) => {
      const lv = Number(x.dataset.lv || 1), d = Number(x.dataset.dl || 0);
      const eff = st.md === 'easy' ? Math.max(1, lv - d) : st.md === 'challenge' ? lv + d : lv;
      x.textContent = T('trainers.lv_prefix') + eff;
    });
    // Normal vs Challenge chips
    const wantChipMode = st.md === 'challenge' ? 'challenge' : 'normal';
    root.querySelectorAll(`.vchip[data-mode="${wantChipMode}"]`).forEach((b) => {
      if (b.getAttribute('aria-pressed') !== 'true') b.click();
    });
    // Recompute all Total stat rows cleanly
    refreshStatTablesInScope(root,st.md);
    // Re-sync hidden input checkboxes / navigation state pills if needed
    document.querySelectorAll('[data-starter-pick]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.starterPick === st.st)));
    document.querySelectorAll('[data-mode-pick]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.modePick === st.md)));
  }

  function syncBars() {
    if (!uiRefs) return;
    uiRefs.regBar.querySelectorAll('[data-reg]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.reg === st.reg)));
    uiRefs.chBar.querySelectorAll('[data-ch]').forEach((b) => b.setAttribute('aria-pressed', String(normCh(b.dataset.ch) === normCh(st.ch))));
    uiRefs.starterBar.querySelectorAll('[data-st]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.st === st.st)));
    uiRefs.modeBar.querySelectorAll('[data-md]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.md === st.md)));
    uiRefs.bossBtn.setAttribute('aria-pressed', String(st.bossOnly));
    uiRefs.compactBtn.setAttribute('aria-pressed', String(st.compact));
    uiRefs.compactBtn.textContent = st.compact ? T('trainers.show_teams') : T('trainers.hide_teams');
    uiRefs.mod.classList.toggle('is-compact', st.compact);
    uiRefs.trackerControls.hidden = !st.compact && st.status === 'all';
    uiRefs.statusSelect.value = st.status;
    uiRefs.fdrawer.hidden = !st.filtersOpen;
    uiRefs.ftog.setAttribute('aria-pressed', String(st.filtersOpen));
    uiRefs.ftog.textContent = T('trainers.filters') + ' ' + (st.filtersOpen ? '▾' : '▸');
    uiRefs.vdrawer.hidden = !st.vizOpen;
    uiRefs.vtog.setAttribute('aria-pressed', String(st.vizOpen));
    uiRefs.vtog.textContent = '⚙ ' + T('ui.visualization') + ' ' + (st.vizOpen ? '▾' : '▸');

    const root = document.getElementById('trainers');
    if (root) {
      root.classList.toggle('tr-w-wide', st.width === 'wide');
      root.classList.toggle('tr-w-full', st.width === 'full');
    }
    applyDisplayToElement(uiRefs.mod, uiRefs.mod);
    syncDisplayBarButtons(uiRefs.sticky);
  }

  function cardStatusOk(card) {
    if (st.status === 'all') return true;
    const cb = card.querySelector('.bb2-tracker-cell input[type="checkbox"]');
    if (!cb) return false;
    const done = card.classList.contains('bb2-tracker-done');
    const hint = (card.querySelector('.bb2-tracker-hint')?.textContent || '').trim().toLowerCase();
    const isAuto = hint === 'auto';
    if (st.status === 'done') return done;
    if (st.status === 'missing') return !done;
    if (st.status === 'auto') return isAuto;
    if (st.status === 'manual') return done && !isAuto;
    return true;
  }

  function updateTrainerFilterNotice() {
    if (!uiRefs) return;
    const lang = String(window.BB2_LANG || document.documentElement.lang || 'en').toLowerCase().split('-')[0];
    const copy = ({
      fr: ['Filtres actifs', 'R\u00e9initialiser les filtres', 'Recherche'],
      en: ['Active filters', 'Reset filters', 'Search'],
      it: ['Filtri attivi', 'Reimposta filtri', 'Ricerca'],
      es: ['Filtros activos', 'Restablecer filtros', 'B\u00fasqueda'],
      ja: ['有効な絞り込み', '絞り込みをリセット', '検索'],
    })[lang] || ['Active filters', 'Reset filters', 'Search'];
    const active = [];
    if (normCh(st.ch) !== 'all') {
      const chapter = findChapterObj(st.reg, st.ch);
      active.push(T('trainers.chapter') + ': ' + (chapter?.label || st.ch));
    }
    if (st.bossOnly) active.push(T('trainers.bosses'));
    if (st.status !== 'all') {
      const key = ({done: 'defeated', missing: 'not_defeated', auto: 'automatic', manual: 'manually_checked'})[st.status];
      active.push(T('trainers.battle_status') + ': ' + (key ? T('trainers.' + key) : st.status));
    }
    if (st.q.trim()) active.push(copy[2] + ': ' + st.q.trim());

    let notice = uiRefs.filterNotice;
    if (!notice) {
      const toolbar = uiRefs.sticky.querySelector('.tr-toolbar');
      if (!toolbar) return;
      notice = document.createElement('div');
      notice.id = 'tr-filter-notice';
      Object.assign(notice.style, {
        alignItems: 'center', justifyContent: 'flex-start', flexWrap: 'nowrap',
        flex: '0 1 auto', minWidth: '0', maxWidth: '100%',
        gap: '6px', padding: '3px 4px 3px 8px', margin: '0',
        border: '1px solid rgba(218, 164, 70, .5)', borderRadius: '8px',
        background: 'rgba(218, 164, 70, .08)', fontSize: '.85rem'
      });
      const label = document.createElement('span');
      label.setAttribute('role', 'status');
      label.style.overflowWrap = 'anywhere';
      label.style.minWidth = '0';
      label.style.flex = '0 1 auto';
      label.style.maxWidth = 'min(42vw, 460px)';
      const reset = document.createElement('button');
      reset.type = 'button';
      reset.className = 'tr-btn';
      reset.id = 'tr-reset-filters';
      reset.style.flexShrink = '0';
      reset.style.padding = '4px 8px';
      reset.style.fontSize = '.78rem';
      reset.addEventListener('click', () => {
        st.ch = 'all';
        st.q = '';
        st.bossOnly = false;
        st.status = 'all';
        uiRefs.q.value = '';
        buildChapterBar();
        saveState();
        syncBars();
        applyFilters();
      });
      notice.append(label, reset);
      uiRefs.bossBtn.after(notice);
      uiRefs.filterNotice = notice;
    }
    notice.firstElementChild.textContent = copy[0] + ': ' + active.join(' \u00b7 ');
    notice.lastElementChild.textContent = copy[1];
    notice.hidden = active.length === 0;
    notice.style.display = active.length ? 'flex' : 'none';
  }

  function applyFilters() {
    if (!uiRefs) return;
    updateTrainerFilterNotice();
    const w = st.q.trim().toLowerCase();
    const wantCh = normCh(st.ch);

    // Top level-cap line
    if (uiRefs.topCapLine) {
      if (st.ch !== 'all' && !w) {
        const chObj = findChapterObj(st.reg, st.ch);
        if (chObj && chObj.cap != null) {
          uiRefs.topCapLine.hidden = false;
          uiRefs.topCapLine.firstElementChild.textContent =
            chObj.cap > 0 ? `${T('trainers.cur_cap')}: Lv ${chObj.cap}` : T('trainers.no_cap');
        } else {
          uiRefs.topCapLine.hidden = true;
        }
      } else {
        uiRefs.topCapLine.hidden = true;
      }
    }

    let visibleZones = 0;
    for (const zr of placeRecords) {
      let regionMatch = st.reg === 'all' || zr.region === st.reg;
      let chapterMatch = true;
      if (wantCh !== 'all') {
        const zChNorm = normCh(zr.chapter);
        if (wantCh === 'postleague') {
          chapterMatch = zChNorm === 'postleague' || zr.phases.includes('post');
        } else {
          chapterMatch = zChNorm === wantCh;
        }
      }

      if (!regionMatch || !chapterMatch) {
        zr.el.hidden = true;
        if (zr.capLines) zr.capLines.forEach((cl) => { cl.hidden = true; });
        continue;
      }

      let visibleInZone = 0;
      // A rotating trainer belongs to a zone pool, never to a permanent
      // win slot. Keep matching groups discoverable through trainer search.
      const poolZones=new Set();
      for(const pool of zr.pools){
        const match=w&&!st.bossOnly&&[...pool.querySelectorAll('.vn-pool')].some(card=>Number.isFinite(BB2Search.score(card.dataset.vnSearch,w)));
        if(match){
          if(!pool.open){pool.open=true;pool.dataset.searchOpened='1';}
          for(const zone of pool.dataset.zones.split(','))poolZones.add(zone);
        }else if(pool.dataset.searchOpened){pool.open=false;delete pool.dataset.searchOpened;}
      }
      const hitZone=w&&Number.isFinite(BB2Search.score(zr.zoneText+' '+BB2Search.node(zr.h2),w));
      for (const c of zr.cards) {
        let ok = true;
        if (st.bossOnly && !c.boss) ok = false;
        if (ok && wantCh !== 'all' && zr.phases.includes('pre') && zr.phases.includes('post')) {
          if (wantCh === 'postleague') ok = c.phases.includes('post');
          else ok = c.phases.includes('pre');
        }
        if (ok && !cardStatusOk(c.el)) ok = false;
        if (ok && w && !hitZone && !poolZones.has(c.el.dataset.towerZone)) {
          ok=Number.isFinite(BB2Search.score((c.el.textContent || '')+' '+BB2Search.node(c.el.querySelector('.tname'))+' '+BB2Search.node(c.el.querySelector('.tclass'))+' '+statSearchText(c.el,st.md),w));
        }
        if(c.el.hidden===ok)c.el.hidden=!ok;
        if (ok) visibleInZone++;
      }

      zr.el.hidden = visibleInZone === 0;
      const count=String(Math.max(1,visibleInZone));
      if(zr.el.style.getPropertyValue('--tr-adaptive-count')!==count)zr.el.style.setProperty('--tr-adaptive-count',count);
      if (visibleInZone > 0) {
        visibleZones++;
        const smallCnt = zr.h2?.querySelector(':scope > small:not(.bb2-tracker-group-count)');
        if (smallCnt&&smallCnt.textContent!==String(visibleInZone)) smallCnt.textContent=String(visibleInZone);
      }
      if (zr.capLines) {
        const showCaps = visibleInZone > 0 && !w;
        zr.capLines.forEach((cl) => { cl.hidden = !showCaps; });
      }
    }

    if(uiRefs.emptyMsg.hidden!==(visibleZones>0))uiRefs.emptyMsg.hidden=visibleZones>0;
    statsViewport?.refresh();
    BB2Core.requestLayout();
  }

  function setupTopbarOffset() {
    BB2Core.observeTopbarOffset('--tr-top-h');
  }

  function mount(root) {
    if (!root || mounted) return;
    const rawPlaces = [...root.querySelectorAll(':scope > section.place')];
    if (!rawPlaces.length) return;
    mounted = true;

    regionsMeta = buildRegionsMeta();
    placeRecords = classifyPlaces(rawPlaces);

    if (st.reg !== 'all' && !regionsMeta.some((r) => r.id === st.reg)) {
      st.reg = regionsMeta[0]?.id || 'all';
    }

    const mod = document.createElement('div');
    mod.className = 'tr-mod';
    mod.innerHTML = `
      <div class="tr-sticky" id="tr-sticky">
        <div class="tr-toolbar">
          <input type="search" class="tr-qbox" id="tr-q" placeholder="${esc(T('trainers.search_placeholder'))}" autocomplete="off">
          <div class="tr-bar" id="tr-regBar">
            <span>${esc(T('trainers.region'))}</span>
            <button type="button" class="tr-chip" data-reg="all" aria-pressed="false">${esc(T('trainers.all'))}</button>
            ${regionsMeta.map((r) => `<button type="button" class="tr-chip" data-reg="${esc(r.id)}" aria-pressed="false">${esc(r.label)}</button>`).join('')}
          </div>
          <button type="button" class="tr-btn" id="tr-boss" aria-pressed="false">${esc(T('trainers.bosses'))}</button>
          <div class="tr-tracker-controls" id="tr-tracker-controls" hidden>
            <select class="tr-select" id="tr-status" aria-label="${esc(T('trainers.battle_status'))}">
              <option value="all">${esc(T('trainers.all'))}</option>
              <option value="done">${esc(T('trainers.defeated'))}</option>
              <option value="missing">${esc(T('trainers.not_defeated'))}</option>
              <option value="auto">${esc(T('trainers.automatic'))}</option>
              <option value="manual">${esc(T('trainers.manually_checked'))}</option>
            </select>
            <strong class="tr-tcount" id="tr-tcount"></strong>
            <span class="tr-stale" id="tr-stale" hidden>${esc(T('trainers.reimport_the_save'))}</span>
          </div>
          <div class="tr-toggles">
            <button type="button" class="tr-ftog" id="tr-ftog" aria-pressed="false">${esc(T('trainers.filters'))} ▸</button>
            <button type="button" class="tr-vtog" id="tr-vtog" aria-pressed="false">⚙ ${esc(T('ui.visualization'))} ▸</button>
          </div>
        </div>
        <div class="tr-fdrawer" id="tr-fdrawer" hidden>
          <div class="tr-drawer-head">
            <span>${esc(T('trainers.filters'))}</span>
            <button type="button" class="tr-drawer-close" data-tr-close="f">✕</button>
          </div>
          <div class="tr-row" id="tr-chWrap">
            <span class="tr-row-lbl">${esc(T('trainers.chapter'))}</span>
            <div class="tr-row-chips" id="tr-chBar"></div>
          </div>
          <div class="tr-row">
            <span class="tr-row-lbl">${esc(T('trainers.starter'))}</span>
            <div class="tr-row-chips" id="tr-starterBar">
              <button type="button" class="tr-chip" data-st="0" aria-pressed="true">${esc(T('trainers.starter_snivy'))}</button>
              <button type="button" class="tr-chip" data-st="1" aria-pressed="false">${esc(T('trainers.starter_tepig'))}</button>
              <button type="button" class="tr-chip" data-st="2" aria-pressed="false">${esc(T('trainers.starter_oshawott'))}</button>
            </div>
          </div>
          <div class="tr-row">
            <span class="tr-row-lbl">${esc(T('trainers.mode'))}</span>
            <div class="tr-row-chips" id="tr-modeBar">
              <button type="button" class="tr-chip" data-md="easy" aria-pressed="false">${esc(T('trainers.easy'))}</button>
              <button type="button" class="tr-chip" data-md="normal" aria-pressed="true">${esc(T('trainers.normal'))}</button>
              <button type="button" class="tr-chip" data-md="challenge" aria-pressed="false">${esc(T('trainers.challenge'))}</button>
            </div>
          </div>
        </div>
        <div class="tr-vdrawer" id="tr-vdrawer" hidden>
          <div class="tr-drawer-head">
            <span>${esc(T('ui.visualization'))}</span>
            <button type="button" class="tr-drawer-close" data-tr-close="v">✕</button>
          </div>
          <div class="tr-row">
            <span class="tr-row-lbl">${esc(T('trainers.width'))}</span>
            <div class="tr-row-chips">
              <button type="button" class="tr-chip" data-width="default">${esc(T('trainers.normal'))}</button>
              <button type="button" class="tr-chip" data-width="wide">${esc(T('trainers.wide'))}</button>
              <button type="button" class="tr-chip" data-width="full">${esc(T('trainers.full'))}</button>
            </div>
          </div>
          <div class="tr-row">
            <span class="tr-row-lbl">${esc(T('trainers.grid'))}</span>
            <div class="tr-row-chips">
              <button type="button" class="tr-chip" data-tlayout="mosaic">${esc(T('trainers.mosaic'))}</button>
              <button type="button" class="tr-chip" data-tlayout="auto">${esc(T('trainers.adaptive'))}</button>
              <button type="button" class="tr-chip" data-tlayout="1">${esc(T('trainers.col_1'))}</button>
              <button type="button" class="tr-chip" data-tlayout="2">${esc(T('trainers.col_2'))}</button>
              <button type="button" class="tr-chip" data-tlayout="3">${esc(T('trainers.col_3'))}</button>
              <button type="button" class="tr-chip" data-tlayout="4">${esc(T('trainers.col_4'))}</button>
            </div>
          </div>
          <div class="tr-row">
            <span class="tr-row-lbl">${esc(T('trainers.party'))}</span>
            <div class="tr-row-chips">
              <button type="button" class="tr-chip" data-pcols="auto">${esc(T('trainers.auto'))}</button>
              <button type="button" class="tr-chip" data-pcols="1">1</button>
              <button type="button" class="tr-chip" data-pcols="2">2</button>
              <button type="button" class="tr-chip" data-pcols="3">3</button>
              <button type="button" class="tr-chip" data-pcols="6">6</button>
            </div>
          </div>
          <div class="tr-row">
            <span class="tr-row-lbl">${esc(T('trainers.stats'))}</span>
            <div class="tr-row-chips">
              <button type="button" class="tr-chip" data-stat-toggle="showIv">${esc(T('trainers.ivs'))}</button>
              <button type="button" class="tr-chip" data-stat-toggle="showEv">${esc(T('trainers.evs'))}</button>
              <button type="button" class="tr-chip" data-stat-toggle="showTot">${esc(T('trainers.totals'))}</button>
              <button type="button" class="tr-btn" id="tr-compact" aria-pressed="false">${esc(T('trainers.hide_teams'))}</button>
            </div>
          </div>
        </div>
      </div>
      <div class="tr-zones" id="tr-zones"></div>
    `;

    const zonesBox = mod.querySelector('#tr-zones');
    const topCapLine = document.createElement('div');
    topCapLine.className = 'tr-capline';
    topCapLine.innerHTML = '<span></span>';
    topCapLine.hidden = true;
    zonesBox.appendChild(topCapLine);

    // Move existing .place elements into .tr-zones, wrapping trainers in .tr-tgrid and adding cap badges/dividers
    let globalArtIdx = 0;
    for (const zr of placeRecords) {
      if (zr.h2 && window.BB2_I18N?.domain) {
        const tn = [...zr.h2.childNodes].find((n) => n.nodeType === 3 && norm(n.nodeValue));
        if (tn) {
          const orig = norm(tn.nodeValue);
          const tr = window.BB2_I18N.domain('locations', orig, orig);
          if (tr && tr !== orig) {
            tn.nodeValue = tr;
            zr.zoneText = tr.toLowerCase();
          }
        }
      }
      if (zr.capInfo && zr.h2) {
        const hcap = document.createElement('span');
        hcap.className = 'tr-hcap';
        hcap.textContent = `${T('trainers.level_cap')} Lv ${zr.capInfo[0]}`;
        const small = zr.h2.querySelector(':scope > small:not(.bb2-tracker-group-count)');
        if (small) zr.h2.insertBefore(hcap, small);
        else zr.h2.appendChild(hcap);
      }

      const tgrid = document.createElement('div');
      tgrid.className = 'tr-tgrid';
      for (const c of zr.cards) {
        if (c.boss) {
          c.el.classList.add('tr-boss');
          const who = c.el.querySelector(':scope > .who');
          const tname = who?.querySelector('.tname');
          if (tname && !who.querySelector('.tr-badge.bossb')) {
            const b = document.createElement('span');
            b.className = 'tr-badge bossb';
            b.textContent = T('trainers.boss');
            tname.after(b);
          }
        }
        if (c.ally) {
          const who = c.el.querySelector(':scope > .who');
          const tname = who?.querySelector('.tname');
          if (tname && !who.querySelector('.tr-badge.allyb')) {
            const b = document.createElement('span');
            b.className = 'tr-badge allyb';
            b.textContent = T('trainers.ally');
            tname.after(b);
          }
        }
        if (window.BB2_I18N?.domain) {
          const tname = c.el.querySelector(':scope > .who .tname');
          if (tname) {
            const orig = norm(tname.textContent);
            const tr = window.BB2_I18N.domain('characters', orig, orig);
            if (tr && tr !== orig) tname.textContent = tr;
          }
        }
        attachCalcButton(c.el, c.el.dataset.calcSrc||'trainers', c.el.dataset.calcArt??globalArtIdx);
        globalArtIdx++;
        attachFoldControls(c.el);
        tgrid.appendChild(c.el);
      }
      zr.el.appendChild(tgrid);
      zonesBox.appendChild(zr.el);

      if (zr.capInfo) {
        const capCur = document.createElement('div');
        capCur.className = 'tr-capline';
        const zTitle = zr.h2 ? norm(zr.h2.cloneNode(true).childNodes[0]?.textContent || zr.zoneText) : zr.zoneText;
        capCur.innerHTML = `<span>${esc(T('trainers.level_cap'))} Lv ${zr.capInfo[0]} · ${esc(zTitle)}</span>`;
        const capNext = document.createElement('div');
        capNext.className = 'tr-capline next';
        capNext.innerHTML = `<span>${zr.capInfo[1] ? `${esc(T('trainers.new_cap'))}: Lv ${zr.capInfo[1]}` : esc(T('trainers.no_cap'))}</span>`;
        zonesBox.appendChild(capCur);
        zonesBox.appendChild(capNext);
        zr.capLines = [capCur, capNext];
      }
    }

    const emptyMsg = document.createElement('p');
    emptyMsg.className = 'tr-empty';
    emptyMsg.textContent = T('trainers.empty');
    emptyMsg.hidden = true;
    zonesBox.appendChild(emptyMsg);

    root.replaceChildren(mod);

    uiRefs = {
      mod,
      sticky: mod.querySelector('#tr-sticky'),
      ftog: mod.querySelector('#tr-ftog'),
      vtog: mod.querySelector('#tr-vtog'),
      fdrawer: mod.querySelector('#tr-fdrawer'),
      vdrawer: mod.querySelector('#tr-vdrawer'),
      q: mod.querySelector('#tr-q'),
      bossBtn: mod.querySelector('#tr-boss'),
      compactBtn: mod.querySelector('#tr-compact'),
      trackerControls: mod.querySelector('#tr-tracker-controls'),
      statusSelect: mod.querySelector('#tr-status'),
      tcount: mod.querySelector('#tr-tcount'),
      stale: mod.querySelector('#tr-stale'),
      regBar: mod.querySelector('#tr-regBar'),
      starterBar: mod.querySelector('#tr-starterBar'),
      modeBar: mod.querySelector('#tr-modeBar'),
      chWrap: mod.querySelector('#tr-chWrap'),
      chBar: mod.querySelector('#tr-chBar'),
      zones: zonesBox,
      topCapLine,
      emptyMsg,
    };

    uiRefs.q.value=st.q;
    setupTopbarOffset();
    bindDisplayBarEvents(uiRefs.sticky, () => {
      syncBars();
      applyFilters();
    });

    uiRefs.ftog.addEventListener('click', () => {
      st.filtersOpen = !st.filtersOpen;
      if (st.filtersOpen) st.vizOpen = false;
      saveState();
      syncBars();
    });

    uiRefs.vtog.addEventListener('click', () => {
      st.vizOpen = !st.vizOpen;
      if (st.vizOpen) st.filtersOpen = false;
      syncBars();
    });

    uiRefs.sticky.addEventListener('click', (ev) => {
      const c = ev.target.closest('[data-tr-close]');
      if (!c) return;
      if (c.dataset.trClose === 'f') { st.filtersOpen = false; saveState(); }
      if (c.dataset.trClose === 'v') st.vizOpen = false;
      syncBars();
    });

    uiRefs.regBar.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-reg]');
      if (!b) return;
      st.reg = b.dataset.reg;
      buildChapterBar();
      saveState();
      syncBars();
      applyFilters();
      scrollTo(0, 0);
    });

    uiRefs.chBar.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-ch]');
      if (!b) return;
      st.ch = b.dataset.ch;
      saveState();
      syncBars();
      applyFilters();
      scrollTo(0, 0);
    });

    uiRefs.starterBar.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-st]');
      if (!b) return;
      st.st = b.dataset.st;
      saveState();
      applyStarterAndModeToDom();
      syncBars();
    });

    uiRefs.modeBar.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-md]');
      if (!b) return;
      st.md = b.dataset.md;
      saveState();
      applyStarterAndModeToDom();
      syncBars();
    });

    uiRefs.bossBtn.addEventListener('click', () => {
      st.bossOnly = !st.bossOnly;saveState();
      syncBars();
      applyFilters();
    });

    uiRefs.compactBtn.addEventListener('click', () => {
      st.compact = !st.compact;
      if (!st.compact) st.status = 'all';saveState();
      syncBars();
      applyFilters();
    });

    uiRefs.statusSelect.addEventListener('change', () => {
      st.status = uiRefs.statusSelect.value;saveState();
      syncBars();
      applyFilters();
    });

    let qTimer;
    uiRefs.q.addEventListener('input', () => {
      clearTimeout(qTimer);
      st.q=uiRefs.q.value;saveState();
      qTimer = setTimeout(() => {
        applyFilters();
      }, 120);
    });

    // Fold / unfold accordion clicks + vchip stat recalculations
    uiRefs.zones.addEventListener('click', (ev) => {
      const fold = ev.target.closest('.tr-fold-btn');
      if (fold) {
        const card = fold.closest('.trainer');
        if (!card) return;
        card.classList.toggle('is-expanded');
        updateFoldButton(card);
        if(statsViewport)updateViewportStats(card,true);
        return;
      }
      const vchip = ev.target.closest('.vchip');
      if (vchip) {
        const card = vchip.closest('.trainer');
        if (card) requestAnimationFrame(() => refreshStatTablesInScope(card));
      }
    });

    // Instant fold when checkbox is toggled on a trainer card
    uiRefs.zones.addEventListener('change', (ev) => {
      const cb = ev.target.closest('.bb2-tracker-cell input[type="checkbox"]');
      if (!cb) return;
      const card = cb.closest('.trainer');
      if (card) card.classList.remove('is-expanded');
      requestAnimationFrame(syncTrackerState);
    });

    // The tracker hook updates its DOM before calling syncTrackerState.
    // Listening to both events here repeated the same full catalogue pass.
    buildChapterBar();
    mountViewportStats();
    applyStarterAndModeToDom();
    syncTrackerState();
    syncBars();
    applyFilters();
  }

  function openCompactTracker() {
    if (!uiRefs) return;
    st.reg = 'all';
    st.ch = 'all';
    st.bossOnly = false;
    st.q = '';
    st.status = 'all';
    st.compact = true;
    if (uiRefs.q) uiRefs.q.value = '';saveState();
    buildChapterBar();
    syncBars();
    applyFilters();
    scrollTo(0, 0);
  }

  window.bb2Trainers = Object.freeze({
    mount,
    createExploreDisplayBar,
    enhanceExploreCard,
    syncTrackerState,
    openCompactTracker,
    getChapterHints:()=>placeRecords.map(r=>({name:r.zoneText,region:r.region,chapter:r.chapter,phases:r.phases})),
    revealCard(card){if(!uiRefs||!card)return;st.reg='all';st.ch='all';st.bossOnly=false;st.q='';st.status='all';if(uiRefs.q)uiRefs.q.value='';saveState();buildChapterBar();syncBars();applyFilters();if(!card.classList.contains('is-expanded'))card.querySelector('.tr-fold-btn')?.click();},
    refreshExploreModeStats: refreshStatTablesInScope,
  });

  // =========================================================================
  // Venues QoL vertical layout & toolbar (native V6 fragments/venues.html)
  // =========================================================================
  const VN_STORAGE_KEY = 'bb2_vn_state_v2';
  const vst = {
    vi: 0,
    q: '',
    filtersOpen: false,
    vizOpen: false,
    width: 'full',
    vlayout: 'mosaic',
    vpcols: 'auto',
    showIv: true,
    showEv: true,
    showTot: true,
  };
  try {
    const sv = JSON.parse(localStorage.getItem(VN_STORAGE_KEY) || 'null');
    if (sv && typeof sv === 'object') {
      if(typeof sv.q==='string')vst.q=sv.q.slice(0,200);
      if (Number.isInteger(sv.vi) && sv.vi >= 0) vst.vi = sv.vi;
      if (typeof sv.filtersOpen === 'boolean') vst.filtersOpen = sv.filtersOpen;
      if (sv.width) vst.width = sv.width;
      if (sv.vlayout) vst.vlayout = sv.vlayout;
      if (sv.vpcols) vst.vpcols = sv.vpcols;
      if (typeof sv.showIv === 'boolean') vst.showIv = sv.showIv;
      if (typeof sv.showEv === 'boolean') vst.showEv = sv.showEv;
      if (typeof sv.showTot === 'boolean') vst.showTot = sv.showTot;
    }
  } catch {}

  function saveVenueState() {
    try {
      localStorage.setItem(VN_STORAGE_KEY, JSON.stringify({
        q:vst.q,
        vi: vst.vi,
        filtersOpen: vst.filtersOpen,
        width: vst.width,
        vlayout: vst.vlayout,
        vpcols: vst.vpcols,
        showIv: vst.showIv,
        showEv: vst.showEv,
        showTot: vst.showTot,
      }));
    } catch {}
  }

  let vnMounted = false;



  // Source venue cards 369..394 are rotating pools. Only the ten fixed
  // opponents 395..404 receive persistent trainer references 789..798.
  function appendTower(target,holder,catalogue,fragment,translation,meta,facilities,groups){
    const sec=holder.querySelector('section.place.venue');
    const prepared=prepare(holder,'venues',catalogue,fragment,translation,meta,369);
    window.BB2_translateScope(holder);
    render(prepared,window.BB2Core.getDex());
    mountVenues(holder,facilities,groups,true);
    const tier=i=>sec.querySelector('[data-tier-only="'+i+'"]');
    const label=i=>sec.querySelector('[data-tier-pick="'+i+'"]').textContent.trim();
    const bosses=[...tier(8).querySelectorAll('article.trainer')];
    must(bosses.length===10&&target.querySelectorAll('.trainer').length===789,'tower references');
    const place=document.createElement('section');
    place.className='place tr-tower';
    place.dataset.phase='post';
    const title=document.createElement('h2');
    title.textContent=label(0)+' · '+sec.querySelector('h2').textContent.trim();
    const status=document.createElement('div');
    status.className='tr-tower-run';
    place.append(title,status);
    const words=({
      fr:['Dernier défi enregistré · Gratte-Ciel Noir / Arbre Creux Blanc','Zone','Étage','Victoires hors boss','Les numéros indiquent les emplacements battus. Ils changent à chaque tentative.'],
      en:['Last recorded challenge · Black Tower / White Treehollow','Area','Floor','Non-boss wins','Numbers mark defeated slots. Assignments change each run.'],
      it:['Ultima sfida registrata · Grattacielo Nero / Antro Bianco','Area','Piano','Vittorie senza boss','I numeri indicano le posizioni sconfitte. Cambiano a ogni tentativo.'],
      es:['Último reto registrado · Rascacielos Negro / Cavernogal Blanco','Área','Planta','Victorias sin jefe','Los números indican las posiciones derrotadas. Cambian en cada intento.'],
      ja:['直近の挑戦記録 · 黒の摩天楼 / 白の樹洞','エリア','フロア','ボス以外の勝利数','数字は倒した相手の配置番号です。挑戦ごとに変わります。']
    })[window.BB2_LANG||'fr'];
    let last='';
    function update(){
      const run=window.bb2Profile?.getTowerProgress?.()?.run;
      const stamp=JSON.stringify(run||null);
      if(stamp===last)return;
      last=stamp;
      status.hidden=!run;
      status.replaceChildren();
      if(!run)return;
      const heading=document.createElement('strong');
      heading.textContent=words[0]+' · '+words[1]+' '+run.zone;
      status.append(heading);
      run.floors.forEach((slots,i)=>{
        const row=document.createElement('div');
        row.textContent=words[2]+' '+(i+1)+' · '+words[3]+'   '+slots.length;
        for(const n of slots){
          const chip=document.createElement('span');
          chip.textContent='✓ '+n;
          row.append(chip);
        }
        status.append(row);
      });
      const note=document.createElement('small');
      note.textContent=words[4];
      status.append(note);
    }
    update();
    window.addEventListener('bb2-profile-progress',update);
    const pools=document.createElement('div');
    pools.className='tr-tower-pools';
    for(let i=0;i<8;i++){
      const group=document.createElement('details'),head=document.createElement('summary');
      if(i)group.dataset.zones=['','1','2','3,4','5,6','7,8','9,10','1,2,3,4,5,6,7,8,9,10'][i];
      head.textContent=label(i);
      if(i===0)head.textContent=[...tier(0).querySelectorAll('th')].slice(1).map(x=>x.textContent).join(' · ');
      group.append(head,...tier(i).children);
      pools.append(group);
    }
    place.append(pools);
    for(const [i,card] of bosses.entries()){
      card.dataset.phase='post';
      card.dataset.towerZone=String(i+1);
      place.append(card);
    }
    target.append(place);
  }

  function mountVenues(root,nativeFacilities,nativeGroups,towerOnly=false) {
    if (!root || (!towerOnly && vnMounted)) return;
    const sections = [...root.querySelectorAll(':scope > section.place.venue')];
    if (!sections.length) return;
    if(!towerOnly){
      vnMounted = true;
      if (vst.vi >= sections.length) vst.vi = 0;
    }

    const dex = (window.BB2Core && window.BB2Core.getDex) ? window.BB2Core.getDex() : window.BB2_DEX;
    const dexLookup = dex ? buildDexLookup(dex) : null;
    const moveTypeByName = new Map();
    if (dex && dex.moves) {
      for (const mv of Object.values(dex.moves)) {
        if (Array.isArray(mv) && typeof mv[0] === 'string') {
          const k = norm(mv[0]).toLowerCase();
          if (!moveTypeByName.has(k)) moveTypeByName.set(k, mv[1]);
        }
      }
    }

    const lvPrefix = (window.BB2_T ? window.BB2_T('Niv. ') : 'Lv ');
    const poolMetaMap = new WeakMap();
    const nativeSets=Object.fromEntries(Object.entries(nativeFacilities||{}).filter(([k])=>k.endsWith('Sets')).map(([k,rows])=>[k,new Map(rows.map(r=>[r.id,r]))]));
    const langIndex=(['fr','en','it','es'].includes(window.BB2_LANG)?['fr','en','it','es'].indexOf(window.BB2_LANG):1);
    function nativeEntry(r){
      const mon=dexLookup?.byKey.get(r.key);if(!mon)return null;
      const name=mon.n,natName=NATURES[r.nature]?T(NATURES[r.nature].key):'',item=(window.BB2_LANG==='ja'&&r.item?BB2_I18N.domain('items',r.item[1],r.item[0]):r.item?.[langIndex])||'',moves=r.moves.map(i=>dex.moves[i]?.[0]).filter(Boolean);
      return {key:r.key,name,imgSrc:window.bb2Profile?.getNormalSprite?.(r.key)||'',imgW:64,imgH:64,item,natName,evs:r.evs,moves,searchText:[name,item,natName,...moves].join(' ').toLowerCase()};
    }

    function buildPoolGrid(det) {
      const info = poolMetaMap.get(det);
      if (!info || info.built) return;
      info.built = true;
      const doc = det.ownerDocument;
      const frag = doc.createDocumentFragment();
      // Group hints describe a range, not the IVs of an individual draw.
      const ivs = Array(6).fill(null);

      for (const entry of info.sets) {
        const mon = dexLookup ? (dexLookup.byKey.get(entry.key)||dexLookup.findByName(entry.name)) : null;
        const poke = doc.createElement('div');
        poke.className = 'poke';
        poke.dataset.vnSearch = entry.searchText;

        const top = doc.createElement('div');
        top.className = 'top';
        const pic = doc.createElement('div');
        pic.className = 'pic';
        if (entry.imgSrc) {
          const im = doc.createElement('img');
          im.loading = 'lazy';
          im.src = entry.imgSrc;
          im.alt = entry.name;
          if (entry.imgW) im.width = Number(entry.imgW);
          if (entry.imgH) im.height = Number(entry.imgH);
          pic.appendChild(im);
        }

        const pinfo = doc.createElement('div');
        pinfo.className = 'info';
        const pname = doc.createElement('p');
        pname.className = 'pname';
        pname.append(doc.createTextNode(entry.name + ' '));
        const plv = doc.createElement('span');
        plv.className = 'plv';
        plv.textContent = `${lvPrefix}${info.lv}`;
        pname.appendChild(plv);
        pinfo.appendChild(pname);

        if (mon && Array.isArray(mon.t) && dex) {
          const typesP = doc.createElement('p');
          typesP.className = 'types';
          for (const tIdx of mon.t) {
            const sp = doc.createElement('span');
            sp.className = 'type';
            sp.style.setProperty('--t', dex.colours[tIdx] || '#888');
            sp.textContent = dex.types[tIdx] || '';
            typesP.appendChild(sp);
          }
          pinfo.appendChild(typesP);
        }

        const factsP = doc.createElement('p');
        factsP.className = 'facts';
        if (mon && Array.isArray(mon.a) && dex && dex.abilities) {
          const abNames = [...new Set(mon.a.map((aid) => dex.abilities[aid]?.[0]).filter(Boolean))];
          if (abNames.length) {
            const abSpan = doc.createElement('span');
            abSpan.className = 'fact';
            abSpan.textContent = abNames.join(' / ');
            factsP.appendChild(abSpan);
            poke.dataset.vnSearch += ' ' + abNames.join(' ').toLowerCase();
          }
        }
        const nat = findNature(entry.natName) || null;
        if (entry.natName) {
          const natSpan = doc.createElement('span');
          natSpan.className = 'fact tr-nat';
          natSpan.textContent = entry.natName;
          factsP.appendChild(natSpan);
        }
        if (entry.item) {
          const itemSpan = doc.createElement('span');
          itemSpan.className = 'fact vn-held';
          itemSpan.textContent = entry.item;
          factsP.appendChild(itemSpan);
        }
        pinfo.appendChild(factsP);

        top.append(pic, pinfo);
        poke.appendChild(top);

        const ul = doc.createElement('ul');
        ul.className = 'pmoves';
        for (const mvName of entry.moves) {
          const li = doc.createElement('li');
          const tIdx = moveTypeByName.get(mvName.toLowerCase());
          const dot = doc.createElement('span');
          dot.className = 'dot';
          dot.style.setProperty('--t', (dex && tIdx !== undefined && dex.colours[tIdx]) ? dex.colours[tIdx] : '#888');
          if (dex && tIdx !== undefined && dex.types[tIdx]) dot.title = dex.types[tIdx];
          li.append(dot, doc.createTextNode(mvName));
          ul.appendChild(li);
        }
        poke.appendChild(ul);

        if (mon && Array.isArray(mon.s) && mon.s.length >= 6) {
          const statMeta = { base: mon.s, ivs, evs: entry.evs, nat, lv: info.lv, dl: 0 };
          POKE_META.set(poke, statMeta);
          buildStatTable(doc, poke, statMeta);
        }

        frag.appendChild(poke);
      }

      info.grid.appendChild(frag);
      applyVenuePartyCols(det);
    }

    // Record each venue article.trainer's original sequential index BEFORE pool cards are converted to <details>
    [...root.querySelectorAll('article.trainer')].forEach((card, idx) => {
      card.dataset.calcSrc = 'venues';
      card.dataset.calcArt = String(idx+(towerOnly?369:0));
    });

    if(!towerOnly){
      const city=root.querySelector('h2[data-bb2-i18n="62586"]')?.closest('section');
      if(city){
        const market=city.querySelector('[data-tier-only="9"]');
        const title=document.createElement('h3');
        title.className='sport';
        title.textContent=city.querySelector('[data-tier-pick="9"]').textContent.trim();
        city.replaceChildren(city.querySelector('h2'),title,...market.children);
      }
    }

    // Upgrade pool trainer cards (.ssets) into collapsible <details class="trainer vn-pool"> accordions
    sections.forEach((sec) => {
      sec.querySelectorAll('article.trainer').forEach((card) => {
        const ssetsBox = card.querySelector(':scope > .ssets');
        if (!ssetsBox) return;
        const ssetSpans = [...ssetsBox.querySelectorAll('.sset')];
        if (!ssetSpans.length) return;

        const whoEl = card.querySelector(':scope > .who');
        const snamesEl = card.querySelector(':scope > details.snames');
        const tclassEl = whoEl?.querySelector('.tclass');
        const tnameEl = whoEl?.querySelector('.tname');
        const capEl = whoEl?.querySelector('.cap');
        const tnamesEl = whoEl?.querySelector('.tnames');

        const lv = nativeGroups?.[card.dataset.calcArt]?.level;
        const iv = null;
        const native = nativeGroups?.[card.dataset.calcArt];
        const sets = native?.setIds.map(id => nativeEntry(nativeSets[native.bank].get(id)));
        const certified = sets?.length > 0 && sets.every(Boolean);
        must(certified, 'missing native facility group '+card.dataset.calcArt);

        const det = document.createElement('details');
        det.className = towerOnly?'vn-pool':'trainer vn-pool';
        for (const attr of card.attributes) {
          if (attr.name !== 'class') det.setAttribute(attr.name, attr.value);
        }

        const summary = document.createElement('summary');
        summary.className = 'who';

        const firstImg = ssetSpans[0].querySelector('img');
        if (firstImg) {
          const pic = document.createElement('div');
          pic.className = 'pic';
          const cloneImg = firstImg.cloneNode(true);
          cloneImg.loading = 'lazy';
          pic.appendChild(cloneImg);
          summary.appendChild(pic);
        }
        if (tclassEl) summary.appendChild(tclassEl);
        if (tnameEl) summary.appendChild(tnameEl);
        if (capEl) {
          capEl.classList.add('vn-badge');
          summary.appendChild(capEl);
        }
        if (tnamesEl) {
          const ivBadge = document.createElement('span');
          ivBadge.className = 'vn-badge ivb';
          ivBadge.textContent = norm(tnamesEl.textContent);
          summary.appendChild(ivBadge);
        }
        const cntBadge = document.createElement('span');
        cntBadge.className = 'vn-badge cntb';
        cntBadge.textContent = T('venues.sets_count', { count: sets.length });
        summary.appendChild(cntBadge);

        det.appendChild(summary);
        if (snamesEl) det.appendChild(snamesEl);


        const grid = document.createElement('div');
        grid.className = 'party-grid vn-pool-grid';
        det.appendChild(grid);

        const headerHay = `${summary.textContent || ''} ${snamesEl ? snamesEl.textContent : ''}`.toLowerCase();
        const setsHay = sets.map((s) => s.searchText).join(' ');
        det.dataset.vnSearch = `${headerHay} ${setsHay}`;
        det.dataset.vnHeaderSearch = headerHay;

        poolMetaMap.set(det, { sets, iv, lv, grid, built: false });

        det.addEventListener('toggle', () => {
          if (det.open) {
            buildPoolGrid(det);
            if(!towerOnly)filterPoolCards(det, vst.q.trim().toLowerCase());
          }
        });

        card.replaceWith(det);
      });
    });

    if(towerOnly)return;
    root.querySelectorAll('.trainer').forEach((card) => {
      if (window.BB2_I18N?.domain) {
        const tname = card.querySelector(':scope > .who .tname');
        if (tname) {
          const orig = norm(tname.textContent);
          const tr = window.BB2_I18N.domain('characters', orig, orig);
          if (tr && tr !== orig) tname.textContent = tr;
        }
      }
      attachCalcButton(card, 'venues', card.dataset.calcArt);
    });

    // Browse every active native set (including groups whose guide mapping is ambiguous).
    for(const sec of sections){
      const fr=sec.querySelector('h2')?.dataset.bb2Fr||sec.querySelector('h2')?.textContent||'';
      const legacyHeading=sec.querySelector('h2')?.getAttribute('data-bb2-i18n');
      const bankOptions=Array.from(sec.querySelectorAll('[data-calc-art]')).map(x=>nativeGroups?.[x.dataset.calcArt]?.bank).filter(Boolean);
      let bankNames=[...new Set(bankOptions)];
      if(!bankNames.length&&(/pwt|tournament|tournoi|torneo/i.test(fr)||sec.querySelectorAll('[data-calc-art]').length>100))bankNames=['pwtDriftveilSets','pwtBasicSets','pwtAdvSets'];
      if(!bankNames.length)continue;
      const det=document.createElement('details');det.className='vn-native-browser';det.style.margin='12px 0';
      const summary=document.createElement('summary');summary.textContent=T('venues.v110_native_title');det.append(summary);
      det.addEventListener('toggle',()=>{if(!det.open||det.dataset.built)return;det.dataset.built='1';
       const make=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e;};
       const note=make('p',T('venues.v110_native_note')),select=make('select'),input=make('input'),pool=make('input'),prev=make('button',T('venues.v110_native_previous')),next=make('button',T('venues.v110_native_next')),label=make('span'),list=make('div');
       list.className='party-grid';input.type='search';input.placeholder=T('venues.v110_native_search');pool.type='number';pool.min='0';pool.placeholder=T('venues.v110_native_pool');pool.setAttribute('aria-label',pool.placeholder);
       for(const b of bankNames)select.append(new Option(b.replace(/Sets$/,''),b));
       det.append(note,select,input,pool,prev,label,next,list);let page=0;
       function draw(){const b=select.value,q=norm(input.value).toLowerCase(),pid=pool.value===''?null:Number(pool.value),pools=nativeFacilities[b.replace('Sets','Trainers')]||[],ids=pid===null?null:new Set(pools.find(x=>x.id===pid)?.sets||[]);
        const matches=[...(nativeSets[b]?.values()||[])].filter(r=>!ids||ids.has(r.id)).map(r=>[r,nativeEntry(r)]).filter(([r,e])=>e&&(!q||String(r.id)===q||norm(e.searchText).includes(q)));const max=Math.max(0,Math.ceil(matches.length/30)-1);page=Math.max(0,Math.min(page,max));label.textContent=` ${page+1} / ${max+1} (${matches.length}) `;prev.disabled=page===0;next.disabled=page===max;list.replaceChildren();
        for(const [r,e] of matches.slice(page*30,page*30+30)){const card=make('article');card.className='poke';const h=make('p',`#${r.id} · ${e.name}`);h.className='pname';card.append(h,make('p',[e.item,e.natName].filter(Boolean).join(' · ')));const ul=make('ul');ul.className='pmoves';for(const mv of e.moves)ul.append(make('li',mv));card.append(ul,make('p',r.evs.join(' / ')));list.append(card);}
       }
       for(const el of [input,pool,select])el.addEventListener('input',()=>{page=0;draw();});prev.onclick=()=>{page--;draw();};next.onclick=()=>{page++;draw();};draw();
      });sec.append(det);
    }
    const venueBtns = sections.map((sec, i) => {
      const h2 = sec.querySelector(':scope > h2');
      const title = norm(h2 ? h2.textContent : `Venue ${i + 1}`);
      return `<button type="button" class="vn-chip" data-vn-vi="${i}" aria-pressed="${i === vst.vi}">${esc(title)}</button>`;
    }).join('');

    const sticky = document.createElement('div');
    sticky.className = 'vn-sticky';
    sticky.innerHTML =
      `<div class="vn-toolbar">` +
        `<input class="vn-qbox" id="vn-q" type="search" placeholder="${esc(T('venues.search_placeholder'))}" autocomplete="off">` +
        `<div class="vn-foldbar" id="vn-foldbar" hidden>` +
          `<div class="vn-bar">` +
            `<button type="button" class="vn-chip" id="vn-exp-all">${esc(T('venues.expand_all'))}</button>` +
            `<button type="button" class="vn-chip" id="vn-col-all">${esc(T('venues.collapse_all'))}</button>` +
          `</div>` +
        `</div>` +
        `<div class="vn-toggles">` +
          `<button type="button" class="vn-ftog" id="vn-ftog" aria-pressed="${vst.filtersOpen}">${esc(T('trainers.filters'))} ${vst.filtersOpen ? '▾' : '▸'}</button>` +
          `<button type="button" class="vn-vtog" id="vn-vtog" aria-pressed="false">⚙ ${esc(T('ui.visualization'))} ▸</button>` +
        `</div>` +
      `</div>` +
      `<div class="vn-fdrawer" id="vn-fdrawer"${vst.filtersOpen ? '' : ' hidden'}>` +
        `<div class="vn-drawer-head">` +
          `<span>${esc(T('trainers.filters'))}</span>` +
          `<button type="button" class="vn-drawer-close" data-vn-close="f">✕</button>` +
        `</div>` +
        `<div class="vn-row">` +
          `<span class="vn-row-lbl">${esc(T('venues.venue'))}</span>` +
          `<div class="vn-row-chips">${venueBtns}</div>` +
        `</div>` +
        `<div class="vn-row" id="vn-tierRow" hidden>` +
          `<span class="vn-row-lbl" id="vn-tierLbl"></span>` +
          `<div class="vn-row-chips" id="vn-tierBar"></div>` +
        `</div>` +
      `</div>` +
      `<div class="vn-vdrawer" id="vn-vdrawer" hidden>` +
        `<div class="vn-drawer-head">` +
          `<span>${esc(T('ui.visualization'))}</span>` +
          `<button type="button" class="vn-drawer-close" data-vn-close="v">✕</button>` +
        `</div>` +
        `<div class="vn-row">` +
          `<span class="vn-row-lbl">${esc(T('trainers.width'))}</span>` +
          `<div class="vn-row-chips">` +
            `<button type="button" class="vn-chip" data-vn-width="default">${esc(T('trainers.normal'))}</button>` +
            `<button type="button" class="vn-chip" data-vn-width="wide">${esc(T('trainers.wide'))}</button>` +
            `<button type="button" class="vn-chip" data-vn-width="full">${esc(T('trainers.full'))}</button>` +
          `</div>` +
        `</div>` +
        `<div class="vn-row">` +
          `<span class="vn-row-lbl">${esc(T('trainers.grid'))}</span>` +
          `<div class="vn-row-chips">` +
            `<button type="button" class="vn-chip" data-vn-layout="mosaic">${esc(T('trainers.mosaic'))}</button>` +
            `<button type="button" class="vn-chip" data-vn-layout="auto">${esc(T('trainers.adaptive'))}</button>` +
            `<button type="button" class="vn-chip" data-vn-layout="1">${esc(T('trainers.col_1'))}</button>` +
            `<button type="button" class="vn-chip" data-vn-layout="2">${esc(T('trainers.col_2'))}</button>` +
            `<button type="button" class="vn-chip" data-vn-layout="3">${esc(T('trainers.col_3'))}</button>` +
            `<button type="button" class="vn-chip" data-vn-layout="4">${esc(T('trainers.col_4'))}</button>` +
          `</div>` +
        `</div>` +
        `<div class="vn-row">` +
          `<span class="vn-row-lbl">${esc(T('trainers.party'))}</span>` +
          `<div class="vn-row-chips">` +
            `<button type="button" class="vn-chip" data-vn-pcols="auto">${esc(T('trainers.auto'))}</button>` +
            `<button type="button" class="vn-chip" data-vn-pcols="1">1</button>` +
            `<button type="button" class="vn-chip" data-vn-pcols="2">2</button>` +
            `<button type="button" class="vn-chip" data-vn-pcols="3">3</button>` +
            `<button type="button" class="vn-chip" data-vn-pcols="6">6</button>` +
          `</div>` +
        `</div>` +
        `<div class="vn-row">` +
          `<span class="vn-row-lbl">${esc(T('trainers.stats'))}</span>` +
          `<div class="vn-row-chips">` +
            `<button type="button" class="vn-chip" data-vn-stat="showIv">${esc(T('trainers.ivs'))}</button>` +
            `<button type="button" class="vn-chip" data-vn-stat="showEv">${esc(T('trainers.evs'))}</button>` +
            `<button type="button" class="vn-chip" data-vn-stat="showTot">${esc(T('trainers.totals'))}</button>` +
          `</div>` +
        `</div>` +
      `</div>`;

    root.insertBefore(sticky, root.firstChild);

    const emptyMsg = document.createElement('p');
    emptyMsg.className = 'vn-empty';
    emptyMsg.textContent = T('venues.empty');
    emptyMsg.hidden = true;
    root.appendChild(emptyMsg);

    const ftog = sticky.querySelector('#vn-ftog');
    const vtog = sticky.querySelector('#vn-vtog');
    const fdrawer = sticky.querySelector('#vn-fdrawer');
    const vdrawer = sticky.querySelector('#vn-vdrawer');
    const tierRow = sticky.querySelector('#vn-tierRow');
    const tierLbl = sticky.querySelector('#vn-tierLbl');
    const tierBar = sticky.querySelector('#vn-tierBar');
    const foldBar = sticky.querySelector('#vn-foldbar');
    const qInput = sticky.querySelector('#vn-q');qInput.value=vst.q;

    function rebuildVenueTierBar() {
      const activeSec = sections[vst.vi];
      const nativeTb = activeSec?.querySelector(':scope > .tierbar');
      tierBar.replaceChildren();
      if (!nativeTb) {
        tierRow.hidden = true;
        return;
      }
      const origBtns = [...nativeTb.querySelectorAll('button[data-tier-pick]')];
      if (!origBtns.length) {
        tierRow.hidden = true;
        return;
      }
      tierRow.hidden = false;
      const lblEl = nativeTb.querySelector(':scope > span');
      tierLbl.textContent = norm(lblEl ? lblEl.textContent : '');
      for (const orig of origBtns) {
        const mb = document.createElement('button');
        mb.type = 'button';
        mb.className = 'vn-chip';
        mb.dataset.vnTier = orig.dataset.tierPick;
        mb.setAttribute('aria-pressed', orig.getAttribute('aria-pressed') || 'false');
        mb.textContent = norm(orig.textContent);
        mb.addEventListener('click', () => {
          orig.click();
          tierBar.querySelectorAll('button[data-vn-tier]').forEach((x) => {
            x.setAttribute('aria-pressed', String(x === mb));
          });
          requestAnimationFrame(applyVenueFilter);
        });
        tierBar.appendChild(mb);
      }
    }

    function applyVenuePartyCols(scope) {
      const rule = /^\d+$/.test(vst.vpcols) ? `repeat(${vst.vpcols}, minmax(0, 1fr))` : '';
      scope.querySelectorAll('.party-grid').forEach((pg) => {
        if (rule) pg.style.gridTemplateColumns = rule;
        else pg.style.removeProperty('grid-template-columns');
      });
    }

    function filterPoolCards(det, w) {
      const info = poolMetaMap.get(det);
      if (!info || !info.built) return;
      const headerHit = !w || Number.isFinite(BB2Search.score(det.dataset.vnHeaderSearch||'',w));
      info.grid.querySelectorAll(':scope > .poke').forEach((p) => {
        if (!w || headerHit) {
          p.hidden = false;
        } else {
          p.hidden = !Number.isFinite(BB2Search.score(p.dataset.vnSearch||'',w));
        }
      });
    }

    function activeContainers(sec) {
      const tierBlocks = [...sec.querySelectorAll(':scope > [data-tier-only]')];
      return tierBlocks.length ? tierBlocks.filter((b) => !b.hidden) : [sec];
    }

    function applyVenueFilter() {
      const w = vst.q.trim().toLowerCase();
      sections.forEach((sec, i) => {
        sec.hidden = (i !== vst.vi);
      });
      const activeSec = sections[vst.vi];
      if (!activeSec) return;

      let visibleCount = 0;
      let hasVisiblePools = false;
      const containers = activeContainers(activeSec);

      // Reset hidden state from previous search on all trainers & h3.sport in active venue
      activeSec.querySelectorAll('.trainer[data-vn-qhide]').forEach((el) => {
        delete el.dataset.vnQhide;
        el.hidden = false;
      });
      activeSec.querySelectorAll('h3.sport[data-vn-qhide]').forEach((el) => {
        delete el.dataset.vnQhide;
        el.hidden = false;
      });

      containers.forEach((box) => {
        const subways = [...box.querySelectorAll(':scope > .subway')];
        if (!w && subways.length) visibleCount += subways.length;

        const cards = [...box.querySelectorAll(':scope > .trainer')];
        cards.forEach((card) => {
          if (card.hidden) return;
          const isPool = card.matches('details.trainer.vn-pool');
          if (!w) {
            visibleCount++;
            if (isPool) {
              hasVisiblePools = true;
              if (card.open) filterPoolCards(card, '');
            }
            return;
          }
          const hay = isPool ? (card.dataset.vnSearch || '') : (card.textContent || '').toLowerCase();
          const hit = Number.isFinite(BB2Search.score(hay+' '+BB2Search.node(card.querySelector('.tname')),w));
          if (!hit) {
            card.dataset.vnQhide = '1';
            card.hidden = true;
          } else {
            visibleCount++;
            if (isPool) {
              hasVisiblePools = true;
              if (card.open) filterPoolCards(card, w);
            }
          }
        });

        // Hide h3.sport headings that have no visible trainers immediately following them
        if (w) {
          const children = [...box.children];
          for (let ci = 0; ci < children.length; ci++) {
            const el = children[ci];
            if (el.matches('h3.sport')) {
              let hasVis = false;
              for (let nj = ci + 1; nj < children.length; nj++) {
                const nxt = children[nj];
                if (nxt.matches('h3.sport')) break;
                if (nxt.matches('.trainer') && !nxt.hidden) {
                  hasVis = true;
                  break;
                }
              }
              if (!hasVis) {
                el.dataset.vnQhide = '1';
                el.hidden = true;
              }
            }
          }
        }
      });

      foldBar.hidden = !hasVisiblePools;
      emptyMsg.hidden = !(w && visibleCount === 0);
      applyVenuePartyCols(activeSec);
    }

    function syncVenueBars() {
      sticky.querySelectorAll('button[data-vn-vi]').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.vnVi === vst.vi)));
      sticky.querySelectorAll('button[data-vn-width]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.vnWidth === vst.width)));
      sticky.querySelectorAll('button[data-vn-layout]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.vnLayout === vst.vlayout)));
      sticky.querySelectorAll('button[data-vn-pcols]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.vnPcols === vst.vpcols)));
      sticky.querySelectorAll('button[data-vn-stat]').forEach((b) => b.setAttribute('aria-pressed', String(!!vst[b.dataset.vnStat])));
      fdrawer.hidden = !vst.filtersOpen;
      ftog.setAttribute('aria-pressed', String(vst.filtersOpen));
      ftog.textContent = T('trainers.filters') + ' ' + (vst.filtersOpen ? '▾' : '▸');
      vdrawer.hidden = !vst.vizOpen;
      vtog.setAttribute('aria-pressed', String(vst.vizOpen));
      vtog.textContent = '⚙ ' + T('ui.visualization') + ' ' + (vst.vizOpen ? '▾' : '▸');

      root.classList.toggle('vn-w-wide', vst.width === 'wide');
      root.classList.toggle('vn-w-full', vst.width === 'full');
      root.classList.toggle('tr-hide-iv', !vst.showIv);
      root.classList.toggle('tr-hide-ev', !vst.showEv);
      root.classList.toggle('tr-hide-tot', !vst.showTot);
      root.setAttribute('data-vlayout', vst.vlayout);
      if (vst.vpcols === 'auto') root.removeAttribute('data-vpcols');
      else root.setAttribute('data-vpcols', vst.vpcols);
    }

    sticky.addEventListener('click', (ev) => {
      const b = ev.target.closest('button');
      if (!b) return;
      if (b === ftog) {
        vst.filtersOpen = !vst.filtersOpen;
        if (vst.filtersOpen) vst.vizOpen = false;
        saveVenueState();
        syncVenueBars();
        return;
      }
      if (b === vtog) {
        vst.vizOpen = !vst.vizOpen;
        if (vst.vizOpen) vst.filtersOpen = false;
        syncVenueBars();
        return;
      }
      if (b.dataset.vnClose) {
        if (b.dataset.vnClose === 'f') { vst.filtersOpen = false; saveVenueState(); }
        if (b.dataset.vnClose === 'v') vst.vizOpen = false;
        syncVenueBars();
        return;
      }
      if (b.id === 'vn-exp-all') {
        const activeSec = sections[vst.vi];
        if (activeSec) {
          const w = vst.q.trim().toLowerCase();
          activeContainers(activeSec).forEach((box) => {
            box.querySelectorAll(':scope > details.trainer.vn-pool').forEach((d) => {
              if (!d.hidden) {
                buildPoolGrid(d);
                filterPoolCards(d, w);
                d.open = true;
              }
            });
          });
        }
        return;
      }
      if (b.id === 'vn-col-all') {
        const activeSec = sections[vst.vi];
        if (activeSec) {
          activeContainers(activeSec).forEach((box) => {
            box.querySelectorAll(':scope > details.trainer.vn-pool').forEach((d) => {
              d.open = false;
            });
          });
        }
        return;
      }
      if (b.dataset.vnVi != null) {
        vst.vi = +b.dataset.vnVi;
        saveVenueState();
        rebuildVenueTierBar();
        syncVenueBars();
        applyVenueFilter();
        return;
      }
      if (b.dataset.vnWidth) {
        vst.width = b.dataset.vnWidth;
        saveVenueState();
        syncVenueBars();
        return;
      }
      if (b.dataset.vnLayout) {
        vst.vlayout = b.dataset.vnLayout;
        saveVenueState();
        syncVenueBars();
        return;
      }
      if (b.dataset.vnPcols) {
        vst.vpcols = b.dataset.vnPcols;
        saveVenueState();
        syncVenueBars();
        if (sections[vst.vi]) applyVenuePartyCols(sections[vst.vi]);
        return;
      }
      if (b.dataset.vnStat) {
        vst[b.dataset.vnStat] = !vst[b.dataset.vnStat];
        saveVenueState();
        syncVenueBars();
      }
    });

    // Re-sync search filter after native navigation.js switches a tier
    root.addEventListener('click', (ev) => {
      if (ev.target.closest('[data-tier-pick]')) {
        requestAnimationFrame(applyVenueFilter);
      }
    });

    let qTimer = null;
    qInput.addEventListener('input', () => {
      clearTimeout(qTimer);
      vst.q=qInput.value;saveVenueState();
      qTimer = setTimeout(() => {
        applyVenueFilter();
      }, 100);
    });

    BB2Core.observeTopbarOffset('--vn-top-h',root);

    rebuildVenueTierBar();
    syncVenueBars();
    applyVenueFilter();
  }

  window.bb2Venues = Object.freeze({ mount: mountVenues });
})();
