/* V5.4: apply verified wild encounter levels and numeric species references
 * before the existing filters, Pokédex location index and progression boot.
 * Enhanced with V6-native Wild Pokémon QoL vertical grid UI, colored odds, grouped levels,
 * season pills, inline legendaries, and Explore Zone visual sync.
 */
(() => {
  'use strict';

  const norm = (s) => String(s ?? '').normalize('NFC').replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();
  const must = (ok, msg) => { if (!ok) throw Error('Wild catalogue: ' + msg); };

  function prepare(root, catalogue, manifest, game) {
    must(catalogue?.schema === 1 && Array.isArray(catalogue.routes), 'unsupported schema');
    must(catalogue.fragmentSha256 === manifest.sections.wild.sha256 && catalogue.translationSha256 === manifest.data.englishRuntime.sha256 && catalogue.zonesSha256 === manifest.data.exploreZones.sha256, 'source revision mismatch');
    must(catalogue.source?.rom?.sha256 === game.source?.rom?.sha256, 'ROM revision mismatch');
    const routes = [...root.querySelectorAll(':scope > .route')], keys = new Set(game.mons.map((m) => m.k));
    must(routes.length === catalogue.routes.length, 'route count mismatch');
    const plan = [], seen = new Set();
    for (const [ri, route] of catalogue.routes.entries()) {
      const el = routes[ri]; must(route.index === ri && norm(el.querySelector('header h2')?.textContent) === route.nameFr, 'route identity mismatch ' + ri);
      const methods = [...el.querySelectorAll('.method')];
      for (const method of route.methods) {
        const target = methods[method.index];
        must(target && !target.classList.contains('grotto') && norm(target.querySelector('h3')?.textContent) === method.nameFr, 'method identity mismatch ' + ri + ':' + method.index);
        const rows = [...target.querySelectorAll('ol > li')];
        must(rows.length === method.rows.length, 'row count mismatch');
        for (const [i, r] of method.rows.entries()) {
          const row = rows[i], name = row.querySelector('.name'), lv = row.querySelector('.lv'), small = lv?.querySelector('small'), odds = row.querySelector('.odds'), id = ri + ':' + method.index + ':' + i;
          must(!seen.has(id), 'duplicate row ' + id); seen.add(id);
          must(r.index === i && name && lv && small && odds && keys.has(r.key), 'invalid encounter row ' + id);
          const levelText = [...lv.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('');
          must(norm(name.textContent) === r.nameFr && norm(levelText) === r.levelText && norm(odds.textContent) === r.odds, 'historical row mismatch ' + id);
          must(Array.isArray(r.variants) && r.variants.length && r.variants.every((v) => Array.isArray(v) && v.length === 6 && Number.isInteger(v[1]) && v[1] > 0 && Number.isInteger(v[2]) && v[2] >= 0 && Number.isInteger(v[3]) && Number.isInteger(v[4]) && v[3] >= 1 && v[4] <= 100 && v[3] <= v[4] && v[3] === r.variants[0][3] && v[4] === r.variants[0][4]), 'invalid ROM levels ' + id);
          plan.push({ row, name, lv, small, r, method });
        }
      }
    }
    // The historical first Dragonspiral card is a subset of the next card,
    // not a distinct floor. Verify both encounter data and ROM table references.
    const signatures = route => new Set(route.methods.flatMap(m => m.rows.flatMap(r => r.variants.map(v => JSON.stringify([m.kind,r.key,...v])))));
    const references = route => new Set(route.methods.flatMap(m => m.sourceRefs.flatMap(r => r.refs.map(ref => JSON.stringify([m.kind,...ref])))));
    const old = catalogue.routes[88], complete = catalogue.routes[89];
    if (old?.nameFr === 'Tour Dragospire' && complete?.nameFr === old.nameFr) {
      const newer = signatures(complete), refs = references(complete);
      if ([...signatures(old)].every(x => newer.has(x)) && [...references(old)].every(x => refs.has(x))) {
        routes[88].dataset.wlAlias = '89';
        for (let i=89;i<=91;i++) {
          if(catalogue.routes[i]?.nameFr!==old.nameFr) break;
          routes[i].dataset.wlPart=String(i-88);routes[i].dataset.wlParts='3';
        }
      }
    }
    return plan;
  }

  function render(plan) {
    for (const { row, name, lv, small, r, method } of plan) {
      const [, species, form, min, max] = r.variants[0];
      name.dataset.romPokedexKey = r.key;
      row.dataset.romSpeciesId = String(species);
      if (r.variants.every((v) => v[2] === form)) row.dataset.romForm = String(form);
      row.dataset.romMinLevel = String(min); row.dataset.romMaxLevel = String(max);
      row.dataset.romMethod = method.kind;
      const display = min === max ? String(min) : `${min}–${max}`;
      if (display !== r.levelText) {
        for (const n of [...lv.childNodes]) if (n.nodeType === 3) n.remove();
        small.after(lv.ownerDocument.createTextNode(' ' + display));
      }
    }
  }

  window.BB2WildCatalogue = Object.freeze({ prepare, render });

  // ================= V6 Wild Pokémon QoL Graphic Port =================
  const STORAGE_KEY = 'bb2_wild_state_v2';
  const SEASON_ICONS = ['🌸', '☀️', '🍂', '❄️'];

  const T = (key, params) => (window.BB2_I18N ? window.BB2_I18N.t(key, params) : key);
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const normPlain = (s) => norm(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  function setMethodHeadingText(h3, text) {
    if (!h3) return;
    let span = h3.querySelector(':scope > .wl-mtitle');
    if (!span) {
      const hlv = h3.querySelector(':scope > .wl-hlv');
      span = h3.ownerDocument.createElement('span');
      span.className = 'wl-mtitle';
      while (h3.firstChild && h3.firstChild !== hlv) span.appendChild(h3.firstChild);
      if (hlv) h3.insertBefore(span, hlv);
      else h3.appendChild(span);
    }
    span.textContent = text;
  }

  function mergeSameMethods(methodsWrap) {
    if (!methodsWrap) return;
    let curGroup = [];
    const groups = [curGroup];
    for (const child of methodsWrap.children) {
      if (child.classList.contains('season')) {
        curGroup = [];
        groups.push(curGroup);
      } else if (child.classList.contains('method')) {
        curGroup.push(child);
      }
    }

    for (const group of groups) {
      const nonSame = [];
      for (const m of group) {
        if (m.dataset.wlMerged === '1') {
          m.hidden = true;
          continue;
        }
        const sameEl = m.querySelector(':scope > .same');
        if (!sameEl) {
          if (m.querySelector('ol > li')) nonSame.push(m);
          continue;
        }
        const sameKey = normPlain(sameEl.dataset.bb2Fr || sameEl.textContent);
        const want = (sameKey.includes('hautes herbes') || sameKey.includes('grass') || sameKey.includes('erba')) ? 'hautes herbes'
          : sameKey.includes('surf') ? 'surf'
          : (sameKey.includes('peche') || sameKey.includes('fishing') || sameKey.includes('pesca')) ? 'peche' : '';
        const target = nonSame.slice().reverse().find((cand) => {
          const ch3 = cand.querySelector(':scope > h3');
          const ck = normPlain(ch3?.dataset.bb2Fr || ch3?.textContent || '');
          return ck === want || (want === 'hautes herbes' && (ck === 'grass' || ck === 'erba')) || (want === 'peche' && (ck === 'fishing' || ck === 'pesca'));
        }) || nonSame.at(-1);

        const srcTitle = norm(m.querySelector(':scope > h3')?.textContent || '');
        if (target && srcTitle) {
          const th3 = target.querySelector(':scope > h3');
          const baseTitle = th3?.querySelector('.wl-mtitle')?.textContent || norm(th3?.textContent || '');
          if (baseTitle && !baseTitle.toLowerCase().includes(srcTitle.toLowerCase())) {
            setMethodHeadingText(th3, `${baseTitle} - ${srcTitle}`);
          }
          m.dataset.wlMerged = '1';
          m.hidden = true;
        }
      }
    }
  }

  function seasonNames() {
    return [T('wild.spring'), T('wild.summer'), T('wild.autumn'), T('wild.winter')];
  }

  function seasonIcon(idx, label) {
    return `<span class="wl-season-icon" role="img" aria-label="${esc(label)}" title="${esc(label)}">${SEASON_ICONS[idx]}</span>`;
  }

  function decorateSeasonLabels(scope) {
    const names = seasonNames();
    const frNames = ['Printemps', 'Été', 'Automne', 'Hiver'];
    for (const button of scope.querySelectorAll('button[data-season-pick]')) {
      const idx = Number(button.dataset.seasonPick);
      if (!SEASON_ICONS[idx]) continue;
      button.title = names[idx];
      button.setAttribute('aria-label', names[idx]);
      button.removeAttribute('data-bb2-i18n');
      button.innerHTML = seasonIcon(idx, names[idx]);
    }
    for (const heading of scope.querySelectorAll('.season')) {
      const label = norm(heading.textContent);
      const idx = names.findIndex((name, i) => norm(name) === label || frNames[i] === label);
      if (idx < 0) continue;
      heading.removeAttribute('data-bb2-i18n');
      heading.innerHTML = seasonIcon(idx, names[idx]);
    }
  }

  function oddsClass(txt) {
    const v = parseFloat(String(txt || '').replace(',', '.'));
    if (Number.isNaN(v)) return '';
    return v >= 20 ? 'wl-o-hi' : v >= 10 ? 'wl-o-md' : v >= 4 ? 'wl-o-lo' : 'wl-o-vl';
  }

  const enhancedMethods=new WeakMap(),methodRows=new WeakMap(),oddsDecorated=new WeakSet();
  const rowsFor=method=>{let rows=methodRows.get(method);if(!rows){rows=[...method.querySelectorAll('ol > li')];methodRows.set(method,rows);}return rows;};
  const setHidden=(node,value)=>{if(node.hidden!==value)node.hidden=value;};
  function enhanceMethodEl(methodEl, seasonFilter = 'all') {
    const ol = methodEl.querySelector('ol');
    if (!ol) return;
    const rows = rowsFor(methodEl);
    const visRows = rows.filter((r) => !r.hidden);
    // Odds and verified levels are immutable after hydration. Repaint only if
    // the season or the actual visible row sequence changed (clones have new keys).
    const previous=enhancedMethods.get(methodEl);
    if(previous?.season===seasonFilter&&previous.rows.length===visRows.length&&previous.rows.every((row,i)=>row===visRows[i]))return;
    enhancedMethods.set(methodEl,{season:seasonFilter,rows:visRows});
    const sNames = seasonNames();

    for (const r of rows) {
      const oddsEl = r.querySelector('.odds');
      if (oddsEl&&!oddsDecorated.has(oddsEl)) {
        oddsDecorated.add(oddsEl);
        oddsEl.classList.remove('wl-o-hi', 'wl-o-md', 'wl-o-lo', 'wl-o-vl');
        const oc = oddsClass(oddsEl.textContent);
        if (oc) oddsEl.classList.add(oc);
      }

      // Season pills when partial season and filter is 'all'
      let pills = r.querySelector('.wl-season-pills');
      if (r.dataset.seasons) {
        const sArr = r.dataset.seasons.split(/\s+/).filter(Boolean);
        if (sArr.length > 0 && sArr.length < 4 && seasonFilter === 'all') {
          if (!pills) {
            pills = r.ownerDocument.createElement('span');
            pills.className = 'wl-season-pills';
            pills.innerHTML = sArr.map((idx) => {
              const j = Number(idx);
              return SEASON_ICONS[j] ? seasonIcon(j, sNames[j]) : '';
            }).join('');
            const lvEl = r.querySelector('.lv');
            if (lvEl) r.insertBefore(pills, lvEl);
            else r.appendChild(pills);
          }
          pills.hidden = false;
        } else if (pills) {
          pills.hidden = true;
        }
      }
      r.classList.remove('wl-sepl', 'wl-sepo', 'wl-same-lv');
    }

    const h3 = methodEl.querySelector(':scope > h3');
    let hlv = h3?.querySelector('.wl-hlv');
    if (!visRows.length) {
      if (hlv) hlv.remove();
      ol.classList.remove('wl-onelv');
      return;
    }

    const lvVals = visRows.map((r) => norm(r.querySelector('.lv')?.textContent || ''));
    const allSameLv = visRows.length > 1 && lvVals[0] && lvVals.every((v) => v === lvVals[0]);

    if (allSameLv && h3) {
      ol.classList.add('wl-onelv');
      if (!hlv) {
        hlv = h3.ownerDocument.createElement('span');
        hlv.className = 'wl-hlv';
        h3.appendChild(hlv);
      }
      hlv.textContent = lvVals[0];
    } else {
      ol.classList.remove('wl-onelv');
      if (hlv) hlv.remove();
    }

    visRows.forEach((r, idx) => {
      if (idx === 0) return;
      const prevLv = lvVals[idx - 1];
      const curLv = lvVals[idx];
      const prevOdds = norm(visRows[idx - 1].querySelector('.odds')?.textContent || '');
      const curOdds = norm(r.querySelector('.odds')?.textContent || '');
      if (!allSameLv && curLv !== prevLv) {
        r.classList.add('wl-sepl');
      } else {
        if (!allSameLv && curLv === prevLv) r.classList.add('wl-same-lv');
        if (curOdds !== prevOdds) r.classList.add('wl-sepo');
      }
    });
  }

  function enhanceExploreWild(methodsContainer) {
    if (!methodsContainer) return;
    mergeSameMethods(methodsContainer);
    window.BB2WildHeld?.mountEncounters(methodsContainer);
    methodsContainer.querySelectorAll('.method').forEach((m) => {
      if (m.dataset.wlMerged === '1') { m.hidden = true; return; }
      enhanceMethodEl(m, 'all');
    });
  }

  const st = {
    reg: 'all',
    story: 'all',
    season: 'all',
    hideCompleted: false,
    q: '',
    filtersOpen: false,
    vizOpen: false,
    width: 'full',
    wlayout: 'mosaic',
  };

  try {
    const sv = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (sv && typeof sv === 'object') {
      if (typeof sv.q==='string') st.q=sv.q.slice(0,200);
      if (sv.reg) st.reg = sv.reg;
      if (sv.story) st.story = sv.story;
      if (sv.season) st.season = sv.season;
      st.hideCompleted = sv.hideCompleted === true;
      if (typeof sv.filtersOpen === 'boolean') st.filtersOpen = sv.filtersOpen;
      if (sv.width) st.width = sv.width;
      if (sv.wlayout) st.wlayout = sv.wlayout;
    }
  } catch {}

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        q: st.q,
        reg: st.reg,
        story: st.story,
        season: st.season,
        hideCompleted: st.hideCompleted,
        filtersOpen: st.filtersOpen,
        width: st.width,
        wlayout: st.wlayout,
      }));
    } catch {}
  }

  let uiRefs = null;
  let routeRecords = [];
  let mounted = false;
  const mountedEncounterRoutes = new WeakSet();
  function mountVisibleEncounters(route, near) {
    if (!near || mountedEncounterRoutes.has(route) || !window.BB2WildHeld) return;
    window.BB2WildHeld.mountEncounters(route);
    mountedEncounterRoutes.add(route);
  }

  // Divide consecutive routes into independent columns without measuring cards.
  // Zero-weight (filtered/alias) routes retain their original DOM order.
  function planWildColumns(weights, limit) {
    const visible = weights.filter(w => w > 0).length;
    const count = Math.max(1, Math.min(limit, visible));
    const groups = Array.from({length: count}, () => []);
    let column = 0, used = 0, usedVisible = 0, remainingVisible = visible;
    let remainingWeight = weights.reduce((sum, w) => sum + w, 0);
    for (let i = 0; i < weights.length; i++) {
      const w = weights[i], left = count - column - 1;
      const target = remainingWeight / (left + 1);
      if (w > 0 && left > 0 && usedVisible > 0 &&
          (remainingVisible === left || Math.abs(used - target) <= Math.abs(used + w - target))) {
        remainingWeight -= used;
        column++;
        used = 0;
        usedVisible = 0;
      }
      groups[column].push(i);
      used += w;
      if (w > 0) { usedVisible++; remainingVisible--; }
    }
    return groups;
  }

  let columnWidth = 0, columnKey = '', columnFrame = 0;
  function syncColumns() {
    if (!uiRefs || document.getElementById('wild').hidden) return;
    const {zones, emptyMsg} = uiRefs;
    const isStack = st.wlayout === 'mosaic' || st.wlayout === 'auto';
    if (!isStack) {
      if (columnKey === 'flat') return;
      zones.replaceChildren(...routeRecords.map(r => r.el), emptyMsg);
      zones.removeAttribute('data-wl-columns');
      zones.style.removeProperty('--wl-columns');
      columnKey = 'flat';
      return;
    }
    const width = columnWidth || zones.clientWidth;
    if (!width) return;
    columnWidth = width;
    const min = st.wlayout === 'mosaic' ? 340 : 440;
    const limit = Math.max(1, Math.floor((width + 14) / (min + 14)));
    const groups = planWildColumns(routeRecords.map(r => r.el.hidden ? 0 : r.weight), limit);
    // Repartition only on meaningful filter/width changes, not on tab return.
    const key = groups.map(g => g.length).join(',');
    if (key === columnKey) return;
    const columns = groups.map(group => {
      const col = document.createElement('div');
      col.className = 'wl-column';
      for (const index of group) col.appendChild(routeRecords[index].el);
      return col;
    });
    zones.style.setProperty('--wl-columns', String(columns.length));
    zones.setAttribute('data-wl-columns', '');
    zones.replaceChildren(...columns, emptyMsg);
    columnKey = key;
  }

  function scheduleColumns() {
    if (columnFrame) return;
    columnFrame = requestAnimationFrame(() => { columnFrame = 0; syncColumns(); scheduleRenderWindow(); });
  }

  function watchColumnWidth() {
    if (typeof ResizeObserver === 'undefined') {
      addEventListener('resize', () => {
        if (document.getElementById('wild').hidden) return;
        columnWidth = 0;
        invalidateParkHeights();
        scheduleColumns();
      });
      return;
    }
    const observer = new ResizeObserver(entries => {
      const width = Math.round(entries[0].contentRect.width);
      if (width > 0 && width !== columnWidth) {
        columnWidth = width;
        invalidateParkHeights();
        scheduleColumns();
      }
    });
    observer.observe(uiRefs.zones);
  }

  function syncBars() {
    if (!uiRefs) return;
    uiRefs.sticky.querySelectorAll('button[data-w-width]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.wWidth === st.width)));
    uiRefs.sticky.querySelectorAll('button[data-w-layout]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.wLayout === st.wlayout)));
    uiRefs.sticky.querySelectorAll('button[data-w-reg]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.wReg === st.reg)));
    uiRefs.sticky.querySelectorAll('button[data-w-story]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.wStory === st.story)));
    uiRefs.sticky.querySelectorAll('button[data-w-season]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.wSeason === st.season)));
    uiRefs.hideCompleted.setAttribute('aria-pressed', String(st.hideCompleted));
    uiRefs.fdrawer.hidden = !st.filtersOpen;
    uiRefs.ftog.setAttribute('aria-pressed', String(st.filtersOpen));
    uiRefs.ftog.textContent = T('trainers.filters') + (st.hideCompleted ? ' • ' : ' ') + (st.filtersOpen ? '▾' : '▸');
    uiRefs.vdrawer.hidden = !st.vizOpen;
    uiRefs.vtog.setAttribute('aria-pressed', String(st.vizOpen));
    uiRefs.vtog.textContent = '⚙ ' + T('ui.visualization') + ' ' + (st.vizOpen ? '▾' : '▸');

    const root = document.getElementById('wild');
    if (root) {
      root.classList.toggle('wl-w-wide', st.width === 'wide');
      root.classList.toggle('wl-w-full', st.width === 'full');
    }
    if (uiRefs.mod.getAttribute('data-wlayout') !== st.wlayout) {
      uiRefs.mod.setAttribute('data-wlayout', st.wlayout);
      invalidateParkHeights();
    }
    scheduleColumns();
  }

  // Keep the actual route nodes (including every encounter) in the catalogue.
  // Park only their visual bodies. Native automatic display locks are not used.
  const RENDER_ENTER = 600, RENDER_EXIT = 1500;
  let renderFrame = 0, renderRuns = 0, lastRenderMs = 0, peakActive = 0;
  function routeRenderAction(parked, hidden, top, bottom, viewport, focused) {
    if (hidden) return parked ? 0 : -1;
    if (parked) return (focused || (bottom >= -RENDER_ENTER && top <= viewport + RENDER_ENTER)) ? 1 : 0;
    return !focused && (bottom < -RENDER_EXIT || top > viewport + RENDER_EXIT) ? -1 : 0;
  }
  function invalidateParkHeights() {
    for (const {el} of routeRecords) el.style.removeProperty('--wl-park-height');
  }
  function setRouteParked(route, parked, height = 0) {
    if (parked === route.hasAttribute('data-wl-parked')) return false;
    if (parked) {
      if (height > 0) route.style.setProperty('--wl-park-height', Math.ceil(height) + 'px');
      route.setAttribute('data-wl-parked', '');
    } else {
      route.removeAttribute('data-wl-parked');
      mountVisibleEncounters(route, true);
    }
    return true;
  }
  function syncRenderWindow() {
    const root = document.getElementById('wild');
    if (!uiRefs || !root || root.hidden || document.visibilityState === 'hidden') return;
    const start = performance.now(), viewport = window.innerHeight;
    const focused = document.activeElement;
    const park = [], unpark = [];
    let active = 0;
    // All geometry reads precede writes, so this never forces a layout per card.
    for (const {el} of routeRecords) {
      const parked = el.hasAttribute('data-wl-parked');
      if (el.hidden) { if (!parked) park.push([el, 0]); continue; }
      const rect = el.getBoundingClientRect();
      if (!rect.width) continue;
      const action = routeRenderAction(parked, false, rect.top, rect.bottom, viewport, focused && el.contains(focused));
      if (action < 0) park.push([el, rect.height]);
      else if (action > 0) unpark.push(el);
      if (action > 0 || (!parked && action === 0)) active++;
    }
    // Release far-away bodies before activating the next window.
    for (const [el, height] of park) setRouteParked(el, true, height);
    for (const el of unpark) setRouteParked(el, false);
    renderRuns++;
    lastRenderMs = performance.now() - start;
    peakActive = Math.max(peakActive, active);
    // Actual card heights can differ from their reserve; settle on the next
    // animation frame. Hysteresis prevents mount/unmount oscillation.
    if (park.length || unpark.length) scheduleRenderWindow();
  }
  function scheduleRenderWindow() {
    if (renderFrame || !uiRefs || document.getElementById('wild')?.hidden) return;
    renderFrame = requestAnimationFrame(() => { renderFrame = 0; syncRenderWindow(); });
  }
  function renderStats() {
    const visible = routeRecords.filter(({el}) => !el.hidden);
    const active = visible.filter(({el}) => !el.hasAttribute('data-wl-parked'));
    return {strategy:'explicit-body-window', routes:routeRecords.length, visible:visible.length,
      active:active.length, parked:visible.length-active.length, peakActive, renderRuns,
      activeRows:active.reduce((n,{el})=>n+el.querySelectorAll('.method:not([hidden]) ol > li:not([hidden])').length,0),
      lastRenderMs:Math.round(lastRenderMs*100)/100};
  }

  // An explicit location link may reveal one finished zone until the next filter change.
  let revealedIndex = null;
  function syncRouteVisibility() {
    let visibleCount = 0;
    for (const rr of routeRecords) {
      const completed = rr.launcher?.classList.contains('ex-complete');
      if (rr.idx === revealedIndex && !completed) revealedIndex = null;
      setHidden(rr.el, !rr.weight || (st.hideCompleted && rr.idx !== revealedIndex && !!completed));
      if (!rr.el.hidden) visibleCount++;
    }
    setHidden(uiRefs.emptyMsg, visibleCount > 0);
    syncColumns();
    scheduleRenderWindow();
    BB2Core.requestLayout();
  }

  function applyFilters(revealIndex = null) {
    if (!uiRefs) return;
    revealedIndex = revealIndex;
    const w = st.q.trim().toLowerCase();

    const legacy=document.getElementById('search-q-wild');
    const exact=legacy?.dataset.obtainKey,route=legacy?.dataset.obtainRoute;
    document.querySelectorAll('#wild [data-doc-search-hidden]').forEach(x=>x.removeAttribute('data-doc-search-hidden'));
    for (const rr of routeRecords) {
      rr.weight = 0;
      if (rr.el.dataset.wlAlias !== undefined) continue;
      // Region & Story filter
      const canonicalRoute = route === '88' && routeRecords[88]?.el.dataset.wlAlias === '89' ? '89' : route;
      const regOk = exact ? (!canonicalRoute||rr.el.dataset.obtainRoute===canonicalRoute) : st.reg === 'all' || rr.region === st.reg;
      let storyOk = true;
      if (st.story !== 'all' && rr.region === 'unova') {
        storyOk = rr.phases.includes(st.story);
      } else if (st.story !== 'all' && rr.region === 'johto' && st.reg === 'all') {
        storyOk = st.story === 'post';
      }

      if (!regOk || !storyOk) continue;

      const zoneHit = !exact&&(!w || Number.isFinite(BB2Search.score(rr.zoneText+' '+BB2Search.node(rr.el.querySelector('h2')),w)));
      let anyMethodVis = false, weight = 62;

      const effectiveSeason=st.season;
      rr.el.querySelectorAll('button[data-season-pick]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.seasonPick===effectiveSeason)));
      // Filter methods & season rows
      if (rr.methodsWrap) {
        setHidden(rr.methodsWrap,false);
        for (const m of rr.methods) {
          if (m.dataset.wlMerged === '1') {
            setHidden(m,true);
            continue;
          }
          // Season visibility on method itself
          const mSeasons = m.dataset.seasons ? m.dataset.seasons.split(/\s+/).filter(Boolean) : null;
          if (mSeasons && effectiveSeason !== 'all' && !mSeasons.includes(effectiveSeason)) {
            setHidden(m,true);
            continue;
          }
          const rows = rowsFor(m);
          const methodTitleHit = zoneHit || !w || Number.isFinite(BB2Search.score((m.querySelector('h3')?.textContent || '')+' '+BB2Search.node(m.querySelector('h3')),w));
          let anyRowVis = false, visibleRows = 0;
          for (const li of rows) {
            const rSeasons = li.dataset.seasons ? li.dataset.seasons.split(/\s+/).filter(Boolean) : null;
            const seasonOk = !rSeasons || effectiveSeason === 'all' || rSeasons.includes(effectiveSeason);
            const node=exact||(!zoneHit&&w)?li.querySelector('.name'):null;
            // No fuzzy work for an empty query or a matching zone: every row already matches.
            const nameHit=!w||zoneHit||Number.isFinite(BB2Search.score(
              (node?.textContent || '')+' '+BB2Search.node(node)+' '+BB2Search.aliases('pokemon',node?.dataset.obtainKey||node?.dataset.romPokedexKey).join(' ')+' '+(window.BB2WildHeld?.encounterAliases(li)||''),w));
            const searchOk = exact ? node?.dataset.obtainKey===exact : methodTitleHit || nameHit;
            setHidden(li,!(seasonOk && searchOk));
            li.classList.toggle('wl-mhit', Boolean(w && !zoneHit && seasonOk && nameHit));
            if (!li.hidden) { anyRowVis = true; visibleRows++; }
          }
          // Handle ".same" reference methods (no ol > li)
          if (!rows.length) {
            setHidden(m,!!exact || !methodTitleHit);
            if (!m.hidden) { anyMethodVis = true; weight += 58; }
          } else {
            setHidden(m,!anyRowVis);
            if (anyRowVis) {
              enhanceMethodEl(m, effectiveSeason);
              anyMethodVis = true;
              weight += 54 + 44 * visibleRows;
            }
          }
        }
        // Season headers inside .methods
        rr.methodsWrap.querySelectorAll(':scope > .season').forEach((sh) => {
          const sArr = sh.dataset.seasons ? sh.dataset.seasons.split(/\s+/).filter(Boolean) : null;
          setHidden(sh,Boolean(sArr && effectiveSeason !== 'all' && !sArr.includes(effectiveSeason)));
          if (!sh.hidden) weight += 36;
        });
      }

      if (anyMethodVis) {
        rr.weight = weight;
        const reserve = weight + 'px';
        if (rr.el.style.getPropertyValue('--wl-route-height') !== reserve) {
          rr.el.style.setProperty('--wl-route-height', reserve);
          rr.el.style.removeProperty('--wl-park-height');
        }
      }
    }

    syncRouteVisibility();
  }

  function setupTopbarOffset() {
    BB2Core.observeTopbarOffset('--wl-top-h');
  }

  let headingsReady=false;
  function prepareHeadings(){
    if(headingsReady)return;
    const rawRoutes=[...document.querySelectorAll('#wild > section.route')];
    if(!rawRoutes.length)return;
    headingsReady=true;
    const exploreData=(window.BB2_I18N?.usesEnglishData&&window.BB2_EN?.zones)||window.BB2_EXPLORE_ZONES||[];
    rawRoutes.forEach((routeEl,idx)=>{
      const ez=exploreData[idx];
      // Translate unslotted identical FR/EN route headings (e.g. "Route 20") via domains.locations
      const h2 = routeEl.querySelector('header h2');
      if (h2 && window.BB2_I18N?.domain) {
        const tn = [...h2.childNodes].find((n) => n.nodeType === 3 && norm(n.nodeValue));
        if (tn) {
          const orig = norm(tn.nodeValue);
          const tr = window.BB2_I18N.domain('locations', orig, orig);
          if (tr && tr !== orig) tn.nodeValue = tr;
        }
      }
      if (ez && ez.parts > 1 && h2 && !h2.querySelector('.wl-sector')) {
        const badge = document.createElement('small');
        badge.className = 'wl-sector';
        badge.textContent = `${routeEl.dataset.wlPart || ez.part}/${routeEl.dataset.wlParts || ez.parts}`;
        h2.appendChild(badge);
      }

    });
  }

  function mount() {
    const root = document.getElementById('wild');
    if (!root || mounted) return;
    const rawRoutes = [...root.querySelectorAll(':scope > section.route')];
    if (!rawRoutes.length) return;
    mounted = true;
    prepareHeadings();
    // Held-item controls are allocated per route as it approaches the viewport.

    const mod = document.createElement('div');
    mod.className = 'wl-mod';
    mod.innerHTML = `
      <div class="wl-sticky" id="wl-sticky">
        <div class="wl-toolbar">
          <input type="search" class="wl-qbox" id="wl-q" placeholder="${esc(T('wild.search_placeholder'))}" autocomplete="off">
          <div class="wl-bar" id="wl-regBar">
            <span>${esc(T('trainers.region'))}</span>
            <button type="button" class="wl-chip" data-w-reg="all">${esc(T('trainers.all'))}</button>
            <button type="button" class="wl-chip" data-w-reg="unova">${esc(T('trainers.region_unova'))}</button>
            <button type="button" class="wl-chip" data-w-reg="johto">${esc(T('trainers.region_johto'))}</button>
          </div>
          <div class="wl-toggles">
            <button type="button" class="wl-ftog" id="wl-ftog" aria-pressed="false">${esc(T('trainers.filters'))} ▸</button>
            <button type="button" class="wl-vtog" id="wl-vtog" aria-pressed="false">⚙ ${esc(T('ui.visualization'))} ▸</button>
          </div>
        </div>
        <div class="wl-fdrawer" id="wl-fdrawer" hidden>
          <div class="wl-drawer-head">
            <span>${esc(T('trainers.filters'))}</span>
            <button type="button" class="wl-drawer-close" data-w-close="f">✕</button>
          </div>
          <div class="wl-row">
            <span class="wl-row-lbl">${esc(T('wild.story'))}</span>
            <div class="wl-row-chips" id="wl-storyBar">
              <button type="button" class="wl-chip" data-w-story="all">${esc(T('trainers.all'))}</button>
              <button type="button" class="wl-chip" data-w-story="pre">${esc(T('wild.pre_league'))}</button>
              <button type="button" class="wl-chip" data-w-story="post">${esc(T('wild.post_league'))}</button>
            </div>
          </div>
          <div class="wl-row">
            <span class="wl-row-lbl">${esc(T('wild.season'))}</span>
            <div class="wl-row-chips" id="wl-seasonBar">
              <button type="button" class="wl-chip" data-w-season="all">${esc(T('trainers.all'))}</button>
              <button type="button" class="wl-chip" data-w-season="0" aria-label="${esc(T('wild.spring'))}" title="${esc(T('wild.spring'))}">${seasonIcon(0, T('wild.spring'))}</button>
              <button type="button" class="wl-chip" data-w-season="1" aria-label="${esc(T('wild.summer'))}" title="${esc(T('wild.summer'))}">${seasonIcon(1, T('wild.summer'))}</button>
              <button type="button" class="wl-chip" data-w-season="2" aria-label="${esc(T('wild.autumn'))}" title="${esc(T('wild.autumn'))}">${seasonIcon(2, T('wild.autumn'))}</button>
              <button type="button" class="wl-chip" data-w-season="3" aria-label="${esc(T('wild.winter'))}" title="${esc(T('wild.winter'))}">${seasonIcon(3, T('wild.winter'))}</button>
            </div>
          </div>
          <div class="wl-row">
            <span class="wl-row-lbl">${esc(T('wild.progress'))}</span>
            <div class="wl-row-chips">
              <button type="button" class="wl-chip" id="wl-hide-completed" aria-pressed="false">${esc(T('wild.hide_completed'))}</button>
            </div>
          </div>
        </div>
        <div class="wl-vdrawer" id="wl-vdrawer" hidden>
          <div class="wl-drawer-head">
            <span>${esc(T('ui.visualization'))}</span>
            <button type="button" class="wl-drawer-close" data-w-close="v">✕</button>
          </div>
          <div class="wl-row">
            <span class="wl-row-lbl">${esc(T('trainers.width'))}</span>
            <div class="wl-row-chips">
              <button type="button" class="wl-chip" data-w-width="default">${esc(T('trainers.normal'))}</button>
              <button type="button" class="wl-chip" data-w-width="wide">${esc(T('trainers.wide'))}</button>
              <button type="button" class="wl-chip" data-w-width="full">${esc(T('trainers.full'))}</button>
            </div>
          </div>
          <div class="wl-row">
            <span class="wl-row-lbl">${esc(T('trainers.grid'))}</span>
            <div class="wl-row-chips">
              <button type="button" class="wl-chip" data-w-layout="mosaic">${esc(T('trainers.mosaic'))}</button>
              <button type="button" class="wl-chip" data-w-layout="auto">${esc(T('trainers.adaptive'))}</button>
              <button type="button" class="wl-chip" data-w-layout="1">${esc(T('trainers.col_1'))}</button>
              <button type="button" class="wl-chip" data-w-layout="2">${esc(T('trainers.col_2'))}</button>
              <button type="button" class="wl-chip" data-w-layout="3">${esc(T('trainers.col_3'))}</button>
              <button type="button" class="wl-chip" data-w-layout="4">${esc(T('trainers.col_4'))}</button>
            </div>
          </div>
        </div>
      </div>
      <div class="wl-zones" id="wl-zones"></div>
    `;

    const zonesBox = mod.querySelector('#wl-zones');
    routeRecords = rawRoutes.map((routeEl, idx) => {
      const ph = (routeEl.dataset.phase || '').split(/\s+/).filter(Boolean);
      const region = ph.includes('johto') ? 'johto' : 'unova';
      const h2 = routeEl.querySelector('header h2');
      const methodsWrap = routeEl.querySelector(':scope > .methods');
      decorateSeasonLabels(routeEl);
      mergeSameMethods(methodsWrap);
      routeEl.setAttribute('data-wl-parked', '');
      zonesBox.appendChild(routeEl);
      return {
        el: routeEl,
        launcher: routeEl.querySelector('header .ex-launch'),
        idx,
        region,
        phases: ph,
        zoneText: norm(h2?.textContent || '').toLowerCase(),
        methodsWrap,
        methods: [...routeEl.querySelectorAll('.method')],
      };
    });

    const emptyMsg = document.createElement('p');
    emptyMsg.className = 'wl-empty';
    emptyMsg.textContent = T('wild.empty');
    emptyMsg.hidden = true;
    zonesBox.appendChild(emptyMsg);

    root.replaceChildren(mod);

    uiRefs = {
      mod,
      sticky: mod.querySelector('#wl-sticky'),
      ftog: mod.querySelector('#wl-ftog'),
      hideCompleted: mod.querySelector('#wl-hide-completed'),
      vtog: mod.querySelector('#wl-vtog'),
      fdrawer: mod.querySelector('#wl-fdrawer'),
      vdrawer: mod.querySelector('#wl-vdrawer'),
      q: mod.querySelector('#wl-q'),
      zones: zonesBox,
      emptyMsg,
    };

    uiRefs.q.value=st.q;
    setupTopbarOffset();

    // Observe only the completion badges. A sync can update many at once.
    const badges = new MutationObserver(() => {
      if (st.hideCompleted) syncRouteVisibility();
    });
    for (const {launcher} of routeRecords) {
      if (launcher) badges.observe(launcher, {attributeFilter: ['class']});
    }
    uiRefs.hideCompleted.addEventListener('click', () => {
      st.hideCompleted = !st.hideCompleted;
      revealedIndex = null;
      saveState();
      syncBars();
      syncRouteVisibility();
      scrollTo(0, 0);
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
      const cBtn = ev.target.closest('[data-w-close]');
      if (cBtn) {
        if (cBtn.dataset.wClose === 'f') { st.filtersOpen = false; saveState(); }
        if (cBtn.dataset.wClose === 'v') st.vizOpen = false;
        syncBars();
        return;
      }
      const wBtn = ev.target.closest('button[data-w-width]');
      if (wBtn) { st.width = wBtn.dataset.wWidth; saveState(); syncBars(); return; }
      const lBtn = ev.target.closest('button[data-w-layout]');
      if (lBtn) { st.wlayout = lBtn.dataset.wLayout; saveState(); syncBars(); return; }
      const rBtn = ev.target.closest('button[data-w-reg]');
      if (rBtn) { st.reg = rBtn.dataset.wReg; saveState(); syncBars(); applyFilters(); scrollTo(0, 0); return; }
      const stBtn = ev.target.closest('button[data-w-story]');
      if (stBtn) { st.story = stBtn.dataset.wStory; saveState(); syncBars(); applyFilters(); scrollTo(0, 0); return; }
      const sBtn = ev.target.closest('button[data-w-season]');
      if (sBtn) { st.season = sBtn.dataset.wSeason; saveState(); syncBars(); applyFilters(); }
    });

    uiRefs.zones.addEventListener('click', ev => {
      const button=ev.target.closest('button[data-season-pick]');
      if(!button)return;
      ev.stopPropagation();
      st.season=st.season===button.dataset.seasonPick?'all':button.dataset.seasonPick;
      saveState();syncBars();applyFilters();
    });

    let qTimer;
    uiRefs.q.addEventListener('input', () => {
      clearTimeout(qTimer);
      st.q=uiRefs.q.value;saveState();
      qTimer = setTimeout(() => {
        if(legacySearch){legacySearch.value='';delete legacySearch.dataset.obtainKey;delete legacySearch.dataset.obtainRoute;delete legacySearch.dataset.obtainQuery;}
        applyFilters();
      }, 120);
    });

    // Bridge Pokédex "Where to find" deep links that write into #search-q-wild
    const legacySearch = document.getElementById('search-q-wild');
    if (legacySearch) {
      legacySearch.addEventListener('input', () => {
        const val = legacySearch.value.trim();
        if (!val) return;
        st.reg = 'all';
        st.story = 'all';
        st.season = 'all';
        st.q = val;
        uiRefs.q.value = val;saveState();
        syncBars();
        const route = legacySearch.dataset.obtainRoute;
        const target = route && routeRecords[Number(route)];
        applyFilters(target ? Number(target.el.dataset.wlAlias ?? route) : null);
      });
    }

    syncBars();
    applyFilters();
    watchColumnWidth();
    // Prepare the first visible window before returning to the browser.
    syncRenderWindow();
    window.addEventListener('scroll', scheduleRenderWindow, {passive:true});
    window.addEventListener('resize', scheduleRenderWindow, {passive:true});
    window.addEventListener('bb2-zone-close', scheduleColumns);
    document.addEventListener('visibilitychange', scheduleRenderWindow);
    zonesBox.addEventListener('focusin', e => {
      const route = e.target.closest('.route[data-wl-parked]');
      if (route) { setRouteParked(route, false); scheduleRenderWindow(); }
    });
  }

  window.bb2Wild = Object.freeze({
    mount,
    enhanceExploreWild,
    renderStats,
    revealZone(index) {
      if (!uiRefs) return;
      st.reg = st.story = st.season = 'all';
      st.q = uiRefs.q.value = '';
      const legacy = document.getElementById('search-q-wild');
      if (legacy) {
        legacy.value = '';
        delete legacy.dataset.obtainKey;
        delete legacy.dataset.obtainRoute;
        delete legacy.dataset.obtainQuery;
      }
      const targetIndex = Number(routeRecords[index]?.el.dataset.wlAlias ?? index);
      saveState();
      syncBars();
      applyFilters(targetIndex);
      const target = routeRecords[targetIndex]?.el;
      if (target && !target.hidden) setRouteParked(target, false);
      scheduleRenderWindow();
      return target;
    },
  });

  // The raw encounter DOM remains available to maps, progression and the location index.
  // Build the visual module only when its tab is first shown.
  window.addEventListener('bb2:ready', () => {
    prepareHeadings();
    if (!document.getElementById('wild').hidden) mount();
    window.addEventListener('bb2:tab-active', e => { if(e.detail.id==='wild') { mount(); scheduleColumns(); } });
  });
})();
