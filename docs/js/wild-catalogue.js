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
  const SEASON_COLORS = ['#3fa129', '#e62829', '#ff8000', '#3dcef3'];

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

  function oddsClass(txt) {
    const v = parseFloat(String(txt || '').replace(',', '.'));
    if (Number.isNaN(v)) return '';
    return v >= 20 ? 'wl-o-hi' : v >= 10 ? 'wl-o-md' : v >= 4 ? 'wl-o-lo' : 'wl-o-vl';
  }

  function enhanceMethodEl(methodEl, seasonFilter = 'all') {
    const ol = methodEl.querySelector('ol');
    if (!ol) return;
    const rows = [...ol.querySelectorAll(':scope > li')];
    const visRows = rows.filter((r) => !r.hidden);
    const sNames = seasonNames();

    for (const r of rows) {
      const oddsEl = r.querySelector('.odds');
      if (oddsEl) {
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
              return `<span class="wl-season-pill" style="--t:${SEASON_COLORS[j] || '#666'}">${esc(sNames[j] || idx)}</span>`;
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
    methodsContainer.querySelectorAll('.method').forEach((m) => {
      if (m.dataset.wlMerged === '1') { m.hidden = true; return; }
      enhanceMethodEl(m, 'all');
    });
  }

  const st = {
    reg: 'all',
    story: 'all',
    kind: 'all',
    season: 'all',
    leg: false,
    q: '',
    filtersOpen: true,
    width: 'default',
    wlayout: 'auto',
  };

  try {
    const sv = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (sv && typeof sv === 'object') {
      if (sv.reg) st.reg = sv.reg;
      if (sv.story) st.story = sv.story;
      if (sv.kind) st.kind = sv.kind;
      if (sv.season) st.season = sv.season;
      if (typeof sv.leg === 'boolean') st.leg = sv.leg;
      if (typeof sv.filtersOpen === 'boolean') st.filtersOpen = sv.filtersOpen;
      if (sv.width) st.width = sv.width;
      if (sv.wlayout) st.wlayout = sv.wlayout;
    }
  } catch {}

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        reg: st.reg,
        story: st.story,
        kind: st.kind,
        season: st.season,
        leg: st.leg,
        filtersOpen: st.filtersOpen,
        width: st.width,
        wlayout: st.wlayout,
      }));
    } catch {}
  }

  let uiRefs = null;
  let routeRecords = [];
  let mounted = false;

  function buildLegendCardFromOriginal(legendEl) {
    const card = document.createElement('div');
    card.className = 'wl-ecard';
    const img = legendEl.querySelector('.lpic img, img');
    const lname = legendEl.querySelector('.lname');
    const llv = legendEl.querySelector('.llv');
    const lneeds = legendEl.querySelector('.lneeds');
    const facts = [...legendEl.querySelectorAll('.lfacts dd')].map((x) => norm(x.textContent)).filter(Boolean);

    const icoHtml = img ? `<div class="wl-eico"><img loading="lazy" src="${esc(img.getAttribute('src') || '')}" alt=""></div>` : '';
    const link = lname?.querySelector('a.dexlink');
    const nameHtml = link
      ? `<a class="dexlink" href="${esc(link.getAttribute('href') || '#dex')}">${esc(norm(link.textContent))}</a>`
      : `<span>${esc(norm(lname?.textContent || ''))}</span>`;
    const lvHtml = llv ? `<span class="lv">${esc(norm(llv.textContent))}</span>` : '';
    const needHtml = lneeds && norm(lneeds.textContent) ? `<span class="wl-ebadge need">${esc(norm(lneeds.textContent))}</span>` : '';
    const descHtml = facts.length > 1 ? `<p class="wl-edesc">${esc(facts.slice(1).join(' · '))}</p>` : '';

    card.innerHTML =
      `${icoHtml}<div class="wl-ebody"><p class="wl-etitle"><span class="wl-ebadge leg">${esc(T('wild.legendary_badge'))}</span>${nameHtml} ${lvHtml}${needHtml}</p>${descHtml}</div>`;
    return card;
  }

  function syncBars() {
    if (!uiRefs) return;
    uiRefs.sticky.querySelectorAll('button[data-w-width]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.wWidth === st.width)));
    uiRefs.sticky.querySelectorAll('button[data-w-layout]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.wLayout === st.wlayout)));
    uiRefs.sticky.querySelectorAll('button[data-w-reg]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.wReg === st.reg)));
    uiRefs.sticky.querySelectorAll('button[data-w-story]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.wStory === st.story)));
    uiRefs.sticky.querySelectorAll('button[data-w-kind]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.wKind === st.kind)));
    uiRefs.sticky.querySelectorAll('button[data-w-season]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.wSeason === st.season)));
    uiRefs.legBtn.setAttribute('aria-pressed', String(st.leg));
    uiRefs.fdrawer.hidden = !st.filtersOpen;
    uiRefs.ftog.setAttribute('aria-pressed', String(st.filtersOpen));
    uiRefs.ftog.textContent = T('trainers.filters') + ' ' + (st.filtersOpen ? '▾' : '▸');

    const root = document.getElementById('wild');
    if (root) {
      root.classList.toggle('wl-w-wide', st.width === 'wide');
      root.classList.toggle('wl-w-full', st.width === 'full');
    }
    uiRefs.mod.setAttribute('data-wlayout', st.wlayout);
  }

  function applyFilters() {
    if (!uiRefs) return;
    const w = st.q.trim().toLowerCase();
    const showLegends = st.leg || st.kind === 'legends';
    const showRoutes = st.kind === 'all' || st.kind === 'routes';

    let visibleCount = 0;
    for (const rr of routeRecords) {
      // Region & Story filter
      const regOk = st.reg === 'all' || rr.region === st.reg;
      let storyOk = true;
      if (st.story !== 'all' && rr.region === 'unova') {
        storyOk = rr.phases.includes(st.story);
      } else if (st.story !== 'all' && rr.region === 'johto' && st.reg === 'all') {
        storyOk = st.story === 'post';
      }

      if (!regOk || !storyOk) {
        rr.el.hidden = true;
        continue;
      }

      const zoneHit = !w || rr.zoneText.includes(w);
      let anyMethodVis = false;

      // Filter methods & season rows
      if (rr.methodsWrap) {
        rr.methodsWrap.hidden = !showRoutes;
        if (showRoutes) {
          for (const m of rr.methods) {
            if (m.dataset.wlMerged === '1') {
              m.hidden = true;
              continue;
            }
            // Season visibility on method itself
            const mSeasons = m.dataset.seasons ? m.dataset.seasons.split(/\s+/).filter(Boolean) : null;
            if (mSeasons && st.season !== 'all' && !mSeasons.includes(st.season)) {
              m.hidden = true;
              continue;
            }
            const rows = [...m.querySelectorAll('ol > li')];
            const methodTitleHit = zoneHit || (m.querySelector('h3')?.textContent || '').toLowerCase().includes(w);
            let anyRowVis = false;
            for (const li of rows) {
              const rSeasons = li.dataset.seasons ? li.dataset.seasons.split(/\s+/).filter(Boolean) : null;
              const seasonOk = !rSeasons || st.season === 'all' || rSeasons.includes(st.season);
              const nameTxt = (li.querySelector('.name')?.textContent || '').toLowerCase();
              const searchOk = methodTitleHit || nameTxt.includes(w);
              li.hidden = !(seasonOk && searchOk);
              li.classList.toggle('wl-mhit', Boolean(w && !zoneHit && seasonOk && nameTxt.includes(w)));
              if (!li.hidden) anyRowVis = true;
            }
            // Handle ".same" reference methods (no ol > li)
            if (!rows.length) {
              m.hidden = !methodTitleHit;
              if (!m.hidden) anyMethodVis = true;
            } else {
              m.hidden = !anyRowVis;
              if (anyRowVis) {
                enhanceMethodEl(m, st.season);
                anyMethodVis = true;
              }
            }
          }
          // Season headers inside .methods
          rr.methodsWrap.querySelectorAll(':scope > .season').forEach((sh) => {
            const sArr = sh.dataset.seasons ? sh.dataset.seasons.split(/\s+/).filter(Boolean) : null;
            sh.hidden = Boolean(sArr && st.season !== 'all' && !sArr.includes(st.season));
          });
        }
      }

      // Filter inline legendaries
      let anyLegVis = false;
      if (rr.extrasWrap) {
        if (showLegends && rr.legCards.length) {
          for (const lc of rr.legCards) {
            const hit = zoneHit || (lc.textContent || '').toLowerCase().includes(w);
            lc.hidden = !hit;
            if (hit) anyLegVis = true;
          }
          rr.extrasWrap.hidden = !anyLegVis;
        } else {
          rr.extrasWrap.hidden = true;
        }
      }

      rr.el.hidden = !(anyMethodVis || anyLegVis);
      if (!rr.el.hidden) visibleCount++;
    }

    uiRefs.emptyMsg.hidden = visibleCount > 0;
    window.dispatchEvent(new Event('resize'));
  }

  function setupTopbarOffset() {
    const topEl = document.querySelector('.topbar');
    if (!topEl) return;
    const upd = () => document.documentElement.style.setProperty('--wl-top-h', topEl.offsetHeight + 'px');
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(upd).observe(topEl);
    window.addEventListener('resize', upd);
    upd();
  }

  function mount() {
    const root = document.getElementById('wild');
    if (!root || mounted) return;
    const rawRoutes = [...root.querySelectorAll(':scope > section.route')];
    if (!rawRoutes.length) return;
    mounted = true;

    const en = !!window.BB2_I18N?.usesEnglishData;
    const exploreData = (en && window.BB2_EN?.zones) ? window.BB2_EN.zones : (window.BB2_EXPLORE_ZONES || []);
    const allLegends = [...document.querySelectorAll('#legendaries .legend')];

    const mod = document.createElement('div');
    mod.className = 'wl-mod';
    mod.innerHTML = `
      <div class="wl-sticky" id="wl-sticky">
        <div class="wl-toolbar">
          <button type="button" class="wl-ftog" id="wl-ftog" aria-pressed="true">${esc(T('trainers.filters'))} ▾</button>
          <input type="search" class="wl-qbox" id="wl-q" placeholder="${esc(T('wild.search_placeholder'))}" autocomplete="off">
          <button type="button" class="wl-legbtn" id="wl-legBtn" aria-pressed="false">${esc(T('wild.show_legendaries'))}</button>
          <div class="wl-bar">
            <span>${esc(T('trainers.width'))}</span>
            <button type="button" class="wl-chip" data-w-width="default">${esc(T('trainers.normal'))}</button>
            <button type="button" class="wl-chip" data-w-width="wide">${esc(T('trainers.wide'))}</button>
            <button type="button" class="wl-chip" data-w-width="full">${esc(T('trainers.full'))}</button>
          </div>
          <div class="wl-bar">
            <span>${esc(T('trainers.grid'))}</span>
            <button type="button" class="wl-chip" data-w-layout="mosaic">${esc(T('trainers.mosaic'))}</button>
            <button type="button" class="wl-chip" data-w-layout="auto">${esc(T('trainers.adaptive'))}</button>
            <button type="button" class="wl-chip" data-w-layout="1">${esc(T('trainers.col_1'))}</button>
            <button type="button" class="wl-chip" data-w-layout="2">${esc(T('trainers.col_2'))}</button>
            <button type="button" class="wl-chip" data-w-layout="3">${esc(T('trainers.col_3'))}</button>
            <button type="button" class="wl-chip" data-w-layout="4">${esc(T('trainers.col_4'))}</button>
          </div>
        </div>
        <div class="wl-fdrawer" id="wl-fdrawer">
          <div class="wl-filters">
            <div class="wl-bar" id="wl-regBar">
              <span>${esc(T('trainers.region'))}</span>
              <button type="button" class="wl-chip" data-w-reg="all">${esc(T('trainers.all'))}</button>
              <button type="button" class="wl-chip" data-w-reg="unova">${esc(T('trainers.region_unova'))}</button>
              <button type="button" class="wl-chip" data-w-reg="johto">${esc(T('trainers.region_johto'))}</button>
            </div>
            <div class="wl-bar" id="wl-storyBar">
              <span>${esc(T('wild.story'))}</span>
              <button type="button" class="wl-chip" data-w-story="all">${esc(T('trainers.all'))}</button>
              <button type="button" class="wl-chip" data-w-story="pre">${esc(T('wild.pre_league'))}</button>
              <button type="button" class="wl-chip" data-w-story="post">${esc(T('wild.post_league'))}</button>
            </div>
            <div class="wl-bar" id="wl-kindBar">
              <span>${esc(T('wild.show'))}</span>
              <button type="button" class="wl-chip" data-w-kind="all">${esc(T('trainers.all'))}</button>
              <button type="button" class="wl-chip" data-w-kind="routes">${esc(T('wild.routes'))}</button>
              <button type="button" class="wl-chip" data-w-kind="legends">${esc(T('wild.legendaries'))}</button>
            </div>
            <div class="wl-bar" id="wl-seasonBar">
              <span>${esc(T('wild.season'))}</span>
              <button type="button" class="wl-chip" data-w-season="all">${esc(T('trainers.all'))}</button>
              <button type="button" class="wl-chip" data-w-season="0">${esc(T('wild.spring'))}</button>
              <button type="button" class="wl-chip" data-w-season="1">${esc(T('wild.summer'))}</button>
              <button type="button" class="wl-chip" data-w-season="2">${esc(T('wild.autumn'))}</button>
              <button type="button" class="wl-chip" data-w-season="3">${esc(T('wild.winter'))}</button>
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
      const ez = exploreData[idx];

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
        badge.textContent = `${ez.part}/${ez.parts}`;
        h2.appendChild(badge);
      }

      // Attach inline legendaries mapped to this route by explore-zones.json
      let extrasWrap = null;
      const legCards = [];
      if (ez && Array.isArray(ez.legends) && ez.legends.length) {
        extrasWrap = document.createElement('div');
        extrasWrap.className = 'wl-extras';
        extrasWrap.hidden = true;
        for (const lr of ez.legends) {
          const orig = allLegends[lr.ref];
          if (!orig) continue;
          const lc = buildLegendCardFromOriginal(orig);
          legCards.push(lc);
          extrasWrap.appendChild(lc);
        }
        if (legCards.length) routeEl.appendChild(extrasWrap);
      }

      const methodsWrap = routeEl.querySelector(':scope > .methods');
      mergeSameMethods(methodsWrap);
      zonesBox.appendChild(routeEl);
      return {
        el: routeEl,
        idx,
        region,
        phases: ph,
        zoneText: norm(h2?.textContent || '').toLowerCase(),
        methodsWrap,
        methods: [...routeEl.querySelectorAll('.method')],
        extrasWrap,
        legCards,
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
      fdrawer: mod.querySelector('#wl-fdrawer'),
      q: mod.querySelector('#wl-q'),
      legBtn: mod.querySelector('#wl-legBtn'),
      zones: zonesBox,
      emptyMsg,
    };

    setupTopbarOffset();

    uiRefs.ftog.addEventListener('click', () => {
      st.filtersOpen = !st.filtersOpen;
      saveState();
      syncBars();
    });

    uiRefs.legBtn.addEventListener('click', () => {
      st.leg = !st.leg;
      saveState();
      syncBars();
      applyFilters();
    });

    uiRefs.sticky.addEventListener('click', (ev) => {
      const wBtn = ev.target.closest('button[data-w-width]');
      if (wBtn) { st.width = wBtn.dataset.wWidth; saveState(); syncBars(); return; }
      const lBtn = ev.target.closest('button[data-w-layout]');
      if (lBtn) { st.wlayout = lBtn.dataset.wLayout; saveState(); syncBars(); return; }
      const rBtn = ev.target.closest('button[data-w-reg]');
      if (rBtn) { st.reg = rBtn.dataset.wReg; saveState(); syncBars(); applyFilters(); scrollTo(0, 0); return; }
      const stBtn = ev.target.closest('button[data-w-story]');
      if (stBtn) { st.story = stBtn.dataset.wStory; saveState(); syncBars(); applyFilters(); scrollTo(0, 0); return; }
      const kBtn = ev.target.closest('button[data-w-kind]');
      if (kBtn) { st.kind = kBtn.dataset.wKind; saveState(); syncBars(); applyFilters(); scrollTo(0, 0); return; }
      const sBtn = ev.target.closest('button[data-w-season]');
      if (sBtn) { st.season = sBtn.dataset.wSeason; saveState(); syncBars(); applyFilters(); }
    });

    let qTimer;
    uiRefs.q.addEventListener('input', () => {
      clearTimeout(qTimer);
      qTimer = setTimeout(() => {
        st.q = uiRefs.q.value;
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
        st.kind = 'all';
        st.season = 'all';
        st.q = val;
        uiRefs.q.value = val;
        syncBars();
        applyFilters();
      });
    }

    syncBars();
    applyFilters();
  }

  window.bb2Wild = Object.freeze({
    mount,
    enhanceExploreWild,
  });

  window.addEventListener('bb2:ready', mount);
})();
