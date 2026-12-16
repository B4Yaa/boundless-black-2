/* Boundless Black 2 — Damage Calculator & Gen 5 Switch-In AI UI */
(function () {
  'use strict';

  const STAT_KEYS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
  const STATUS_LIST = ['', 'brn', 'par', 'psn', 'tox', 'slp', 'frz'];
  const VIEW_KEY = 'bb2_calc_view_v1';

  // Same-origin embedded calculator; standalone and external links still work.
  function guideNavigation() {
    try {
      const nav = window.parent !== window && window.parent.BB2CalcNavigation;
      return nav && nav.owns(window) ? nav : null;
    } catch { return null; }
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('a[href]');
    if (!a || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.defaultPrevented) return;
    const href = a.getAttribute('href');
    if (href !== '../index.html' && href !== '../index.html#profile') return;
    if (guideNavigation()?.returnToGuide(window, href.endsWith('#profile'))) e.preventDefault();
  });


  function esc(s) {
    return String(s ?? '').replace(/[&<>"]/g, (c) => '&#' + c.charCodeAt(0) + ';');
  }

  function cloneMon(m) {
    return {
      ...m,
      ...(m.assumedStats?{assumedStats:{...m.assumedStats,ivs:m.assumedStats.ivs.slice(),evs:m.assumedStats.evs.slice()}}:{}),
      ivs: (m.ivs || [31, 31, 31, 31, 31, 31]).slice(0, 6),
      evs: (m.evs || [0, 0, 0, 0, 0, 0]).slice(0, 6),
      moves: (m.moves || []).slice(0, 4),
      boosts: { atk: 0, def: 0, spa: 0, spd: 0, spe: 0, ...(m.boosts || {}) },
      curHpPct: Number.isFinite(m.curHpPct) ? m.curHpPct : 100,
      curHpFlat: Number.isFinite(m.curHpFlat) ? m.curHpFlat : null,
      status: m.status || '',
    };
  }

  function defaultMon(adapter, key) {
    const rec = adapter.monByKey.get(key) || adapter.speciesList[0];
    const abil = rec.abilities[0] ? (adapter.abilById.get(rec.abilities[0])?.enName || '') : '';
    return {
      key: rec.k,
      level: 50,
      nature: 'Hardy',
      ability: abil,
      item: '',
      ivs: [31, 31, 31, 31, 31, 31],
      evs: [0, 0, 0, 0, 0, 0],
      moves: ['Tackle', '', '', ''],
      status: '',
      boosts: { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
      curHpPct: 100,
    };
  }

  function loadViewPrefs() {
    const def = { width: 'narrow', teamLayout: 'horizontal', hpDisplay: 'pct', dmgDisplay: 'pct', showCrit: false, showCritChance: false, showMultiHitAvg: false, bdPos: 'bottom', bdOpen: false, vizOpen: false };
    try {
      const raw = JSON.parse(localStorage.getItem(VIEW_KEY) || '{}');
      return {
        width: raw.width === 'wide' ? 'wide' : 'narrow',
        teamLayout: raw.teamLayout === 'vertical' ? 'vertical' : 'horizontal',
        hpDisplay: raw.hpDisplay === 'flat' ? 'flat' : 'pct',
        dmgDisplay: raw.dmgDisplay === 'flat' ? 'flat' : 'pct',
        showCrit: !!raw.showCrit,
        showCritChance: !!raw.showCritChance,
        showMultiHitAvg: !!raw.showMultiHitAvg,
        bdPos: raw.bdPos === 'side' ? 'side' : 'bottom',
        bdOpen: false,
        vizOpen: false, // always collapsed on page load
      };
    } catch {
      return def;
    }
  }

  function saveViewPrefs(v) {
    try {
      localStorage.setItem(VIEW_KEY, JSON.stringify({
        width: v.width,
        teamLayout: v.teamLayout,
        hpDisplay: v.hpDisplay,
        dmgDisplay: v.dmgDisplay,
        showCrit: !!v.showCrit,
        showCritChance: !!v.showCritChance,
        showMultiHitAvg: !!v.showMultiHitAvg,
        bdPos: v.bdPos,
      }));
    } catch {}
  }

  function applyFieldEffectsToState(fieldState, effects) {
    fieldState.weather = '';
    fieldState.terrain = '';
    fieldState.isTrickRoom = false;
    fieldState.isGravity = false;
    fieldState.isMagicRoom = false;
    fieldState.p2Tailwind = false;
    fieldState.activeRomEffects = (effects || []).slice();
    for (const fx of (effects || [])) {
      if (fx === 'sun') fieldState.weather = 'Sun';
      else if (fx === 'rain') fieldState.weather = 'Rain';
      else if (fx === 'sandstorm') fieldState.weather = 'Sand';
      else if (fx === 'hail') fieldState.weather = 'Hail';
      else if (fx === 'snow') fieldState.weather = 'Snow';
      else if (fx === 'harsh_sun') fieldState.weather = 'Harsh Sunshine';
      else if (fx === 'heavy_rain') fieldState.weather = 'Heavy Rain';
      else if (fx === 'strong_winds') fieldState.weather = 'Strong Winds';
      else if (fx === 'electric_terrain') fieldState.terrain = 'Electric';
      else if (fx === 'grassy_terrain') fieldState.terrain = 'Grassy';
      else if (fx === 'misty_terrain') fieldState.terrain = 'Misty';
      else if (fx === 'psychic_terrain') fieldState.terrain = 'Psychic';
      else if (fx === 'trick_room') fieldState.isTrickRoom = true;
      else if (fx === 'gravity') fieldState.isGravity = true;
      else if (fx === 'magic_room') fieldState.isMagicRoom = true;
      else if (fx === 'tailwind') fieldState.p2Tailwind = true;
    }
  }

  async function boot() {
    const root = document.getElementById('c-root');
    const langSel = document.getElementById('c-lang');
    const vizBtn = document.getElementById('c-viz-toggle');
    const vizDrawer = document.getElementById('c-viz-drawer');

    let adapter;
    try {
      adapter = await window.BB2CalcAdapter.createAdapter();
    } catch (err) {
      root.innerHTML = `<div class="c-status-msg">Error loading ROM data: ${esc(err.message)}</div>`;
      return;
    }

    const T = adapter.T;
    document.title = T('calc.page_title');
    langSel.value = adapter.lang;
    document.documentElement.lang=adapter.lang;
    if(adapter.lang==='ja'){const brand=document.querySelector('.c-brand span');if(brand)brand.textContent='· ダメージ計算';const foot=document.querySelector('.c-foot');if(foot){const strong=foot.querySelector('strong'),a=foot.querySelector('a');if(strong&&a)foot.replaceChildren('実装・Boundless Black 2 対応：',strong,'（',a,' をベースに使用）。');}}
    langSel.addEventListener('change', () => {
      const u = new URL(location.href);
      u.searchParams.set('lang', langSel.value);
      if (guideNavigation()?.changeLanguage(window, u.href)) {
        // Do not reload or change the language of the live guide behind Calc.
        location.replace(u.href);
      } else {
        try { localStorage.setItem('bb2-language-v1', langSel.value); } catch {}
        location.href = u.href;
      }
    });

    document.getElementById('c-go-profile').textContent = T('calc.import_profile');
    document.getElementById('c-back-wiki').textContent = '← ' + T('calc.back_wiki');
    document.getElementById('c-direct-sav-txt').textContent = T('calc.load_sav');
    const liveSyncBtn = document.getElementById('c-live-sync');
    const liveSyncDot = document.getElementById('c-live-dot');
    const liveSyncTxt = document.getElementById('c-live-sync-txt');
    if (liveSyncTxt) liveSyncTxt.textContent = T('calc.live_sync');
    vizBtn.textContent = '⚙ ' + T('calc.visualization');

    // Deep-link URL params (?src=trainers|venues&art=<idx>&var=<idx>&diff=easy|normal|challenge)
    const urlParams = new URLSearchParams(location.search);
    const urlSrc = urlParams.get('src') === 'venues' ? 'venues' : 'trainers';
    const hasArtParam = urlParams.has('art') && urlParams.get('art') !== '';
    const urlArt = hasArtParam ? Number(urlParams.get('art')) : null;
    const hasVarParam = urlParams.has('var') && urlParams.get('var') !== '';
    const urlVar = hasVarParam ? (Number(urlParams.get('var')) || 0) : 0;
    const urlDiff = urlParams.get('diff');
    const initRegion = urlSrc === 'venues' ? 'venues' : 'unova';

    root.innerHTML = `<div class="c-status-msg">${esc(T('calc.loading_region'))}</div>`;
    try {
      await adapter.ensureRegionLoaded(initRegion);
    } catch (err) {
      root.innerHTML = `<div class="c-status-msg">${esc(T('calc.error_loading'))} ${esc(err.message)}</div>`;
      return;
    }

    // Populate shared datalists (moves & species use custom searchable dropdowns)
    document.getElementById('dl-abilities').innerHTML = adapter.abilList.map((a) =>
      `<option value="${esc(a.locName)}">${esc(a.enName)}</option>`
    ).join('');
    document.getElementById('dl-items').innerHTML = adapter.itemList.map((it) => {
      const loc = adapter.localizeItemName(it);
      return `<option value="${esc(loc)}">${loc !== it ? esc(it) : ''}</option>`;
    }).join('');

    const findSpeciesByInput = (val) => {
      const q = val.trim().toLowerCase();
      return adapter.speciesList.find((m) => m.locName.toLowerCase() === q || m.enName.toLowerCase() === q || m.k === q) || null;
    };
    const findAbilByInput = (val) => {
      const q = val.trim().toLowerCase();
      return adapter.abilList.find((a) => a.locName.toLowerCase() === q || a.enName.toLowerCase() === q)?.enName || val.trim();
    };

    const view = loadViewPrefs();
    let saveData = adapter.loadSavedBoxAndTeam();

    function initMyTeamFromSave(sd) {
      if (sd && sd.party && sd.party.length) {
        return sd.party.slice(0, 6).map((m, i) => ({ ...cloneMon(m), _uid: 'party:' + i }));
      }
      return [defaultMon(adapter, '6-0')];
    }

    const initRegObj = adapter.regions.find((r) => r.id === initRegion) || adapter.regions[0];
    const state = {
      p1Mode: saveData && (saveData.party.length || saveData.boxes.length) ? 'save' : 'custom',
      myTeam: initMyTeamFromSave(saveData),
      myActiveIdx: 0,
      boxOpen: false, // collapsed by default -> shows only Your Team vs Opponent Team
      boxFilter: '',
      p1: null,

      oppMode: 'trainer', // 'custom' | 'trainer'
      oppRegion: initRegObj?.id || initRegion,
      oppRouteId: initRegObj?.routes?.[0]?.id || '',
      oppTrainerUid: initRegObj?.routes?.[0]?.trainers?.[0]?.uid || '',
      oppVariantIdx: 0,
      oppDiff: ['easy', 'normal', 'challenge'].includes(urlDiff) ? urlDiff : 'challenge',
      oppSearch: '',
      oppTeam: [],
      oppActiveIdx: 0,
      oppFainted: new Set(),
      oppPoolOpen: false,
      oppPoolFilter: '',
      oppLoading: false,
      p2: defaultMon(adapter, '150-0'),

      selectedCalc: { side: 'p1', moveIdx: 0 },
      multiHitOverride: {},

      breakdown: {
        groups: [],
        selectedTurnId: null,
        nextGroupId: 1,
        nextTurnId: 1,
        turnCounter: 0,
        fxPick: 'field.sun',
        fxTurns: '5',
      },

      field: {
        gameType: 'Singles', // 'Singles' | 'Doubles' | 'Triples'
        singleTargetSpread: false,
        weather: '',
        terrain: '',
        isTrickRoom: false,
        isGravity: false,
        isMagicRoom: false,
        p1Reflect: false, p1LightScreen: false, p1AuroraVeil: false, p1Tailwind: false, p1SR: false, p1Spikes: 0, p1HelpingHand: false,
        p1FriendGuard: false, p1Battery: false, p1PowerSpot: false, p1FlowerGift: false,
        p2Reflect: false, p2LightScreen: false, p2AuroraVeil: false, p2Tailwind: false, p2SR: false, p2Spikes: 0, p2HelpingHand: false,
        p2FriendGuard: false, p2Battery: false, p2PowerSpot: false, p2FlowerGift: false,
        activeRomEffects: [],
        turns: {
          weather: 5, terrain: 5, isTrickRoom: 5, isGravity: 5, isMagicRoom: 5,
          p1Reflect: 5, p1LightScreen: 5, p1AuroraVeil: 5, p1Tailwind: 4,
          p2Reflect: 5, p2LightScreen: 5, p2AuroraVeil: 5, p2Tailwind: 4,
        },
      },

      live: {
        enabled: false,
        status: 'off', // 'off' | 'connecting' | 'live' | 'demo' | 'offline'
        token: '',
        timer: null,
        buffsOpen: false,
        settingsOpen: true,
        autoHp: false,
        autoField: false,
        autoStats: false,
        data: null,
        party: null,
      },
    };
    state.p1 = cloneMon(state.myTeam[0]);

    function syncActiveMonToTeam(side) {
      if (side === 'p1' && state.p1Mode === 'save' && state.myTeam[state.myActiveIdx]) {
        state.myTeam[state.myActiveIdx] = cloneMon(state.p1);
      } else if (side === 'p2' && state.oppMode === 'trainer' && state.oppTeam[state.oppActiveIdx]) {
        state.oppTeam[state.oppActiveIdx] = cloneMon(state.p2);
      }
    }

    function isBreakdownSideMode() {
      return view.bdPos === 'side' && view.width !== 'wide';
    }

    function applyViewClasses() {
      document.body.classList.toggle('c-wide', view.width === 'wide');
      document.body.classList.toggle('c-bd-side', isBreakdownSideMode());
      vizBtn.setAttribute('aria-expanded', String(view.vizOpen));
      vizDrawer.hidden = !view.vizOpen;
    }

    function renderVizDrawer() {
      vizDrawer.innerHTML = `
        <div class="c-viz-inner">
          <div class="c-viz-group">
            <span class="c-viz-lbl">${esc(T('calc.width'))}</span>
            <div class="c-chips">
              <button type="button" class="c-chip" data-viz-width="narrow" aria-pressed="${view.width === 'narrow'}">${esc(T('calc.width_narrow'))}</button>
              <button type="button" class="c-chip" data-viz-width="wide" aria-pressed="${view.width === 'wide'}">${esc(T('calc.width_wide'))}</button>
            </div>
          </div>
          <div class="c-viz-group">
            <span class="c-viz-lbl">${esc(T('calc.team_layout'))}</span>
            <div class="c-chips">
              <button type="button" class="c-chip" data-viz-team="horizontal" aria-pressed="${view.teamLayout === 'horizontal'}">${esc(T('calc.layout_horizontal'))}</button>
              <button type="button" class="c-chip" data-viz-team="vertical" aria-pressed="${view.teamLayout === 'vertical'}">${esc(T('calc.layout_vertical'))}</button>
            </div>
          </div>
          <div class="c-viz-group">
            <span class="c-viz-lbl">${esc(T('calc.bd_title'))}</span>
            <div class="c-chips">
              <button type="button" class="c-chip" data-viz-bdpos="bottom" aria-pressed="${view.bdPos === 'bottom'}">${esc(T('calc.bd_pos_bottom'))}</button>
              <button type="button" class="c-chip" data-viz-bdpos="side" aria-pressed="${view.bdPos === 'side'}">${esc(T('calc.bd_pos_side'))}</button>
            </div>
          </div>
          <div class="c-viz-group">
            <span class="c-viz-lbl">${esc(T('calc.hp_show'))}</span>
            <select class="c-select c-viz-sel" data-viz-sel="hpDisplay" aria-label="${esc(T('calc.hp_show'))}">
              <option value="pct"${view.hpDisplay === 'pct' ? ' selected' : ''}>% (${esc(T('calc.mode_pct'))})</option>
              <option value="flat"${view.hpDisplay === 'flat' ? ' selected' : ''}>- (${esc(T('calc.mode_flat'))})</option>
            </select>
          </div>
          <div class="c-viz-group">
            <span class="c-viz-lbl">${esc(T('calc.damage_show'))}</span>
            <select class="c-select c-viz-sel" data-viz-sel="dmgDisplay" aria-label="${esc(T('calc.damage_show'))}">
              <option value="pct"${view.dmgDisplay === 'pct' ? ' selected' : ''}>% (${esc(T('calc.mode_pct'))})</option>
              <option value="flat"${view.dmgDisplay === 'flat' ? ' selected' : ''}>- (${esc(T('calc.mode_flat'))})</option>
            </select>
          </div>
          <div class="c-viz-group">
            <span class="c-viz-lbl">${esc(T('calc.crit_options'))}</span>
            <div class="c-chips">
              <button type="button" class="c-chip" data-viz-tog="showCrit" aria-pressed="${view.showCrit}">${esc(T('calc.show_crit'))}</button>
              <button type="button" class="c-chip" data-viz-tog="showCritChance" aria-pressed="${view.showCritChance}">${esc(T('calc.show_crit_chance'))}</button>
              <button type="button" class="c-chip" data-viz-tog="showMultiHitAvg" aria-pressed="${view.showMultiHitAvg}">${esc(T('calc.show_mh_avg'))}</button>
            </div>
          </div>
        </div>
      `;
    }

    vizBtn.addEventListener('click', () => {
      view.vizOpen = !view.vizOpen;
      applyViewClasses();
      renderVizDrawer();
    });

    vizDrawer.addEventListener('click', (ev) => {
      const wb = ev.target.closest('[data-viz-width]');
      if (wb) {
        view.width = wb.dataset.vizWidth;
        saveViewPrefs(view);
        applyViewClasses();
        renderVizDrawer();
        renderAll();
        return;
      }
      const tb = ev.target.closest('[data-viz-team]');
      if (tb) {
        view.teamLayout = tb.dataset.vizTeam;
        saveViewPrefs(view);
        renderVizDrawer();
        renderAll();
        return;
      }
      const bp = ev.target.closest('[data-viz-bdpos]');
      if (bp) {
        view.bdPos = bp.dataset.vizBdpos === 'side' ? 'side' : 'bottom';
        saveViewPrefs(view);
        applyViewClasses();
        renderVizDrawer();
        renderAll();
        return;
      }
      const tog = ev.target.closest('[data-viz-tog]');
      if (tog) {
        const key = tog.dataset.vizTog;
        view[key] = !view[key];
        saveViewPrefs(view);
        renderVizDrawer();
        renderAll();
      }
    });

    vizDrawer.addEventListener('change', (ev) => {
      const sel = ev.target.closest('[data-viz-sel]');
      if (sel) {
        view[sel.dataset.vizSel] = sel.value === 'flat' ? 'flat' : 'pct';
        saveViewPrefs(view);
        renderAll();
      }
    });

    applyViewClasses();
    renderVizDrawer();

    // Global Difficulty selector in the top bar (Challenge / Normal / Easy)
    const navEl = document.querySelector('.c-nav');
    const topDiffWrap = document.createElement('div');
    topDiffWrap.className = 'c-chips c-top-diff';
    topDiffWrap.id = 'c-top-diff';
    if (navEl) navEl.insertBefore(topDiffWrap, vizBtn);

    function renderTopDiff() {
      topDiffWrap.innerHTML =
        `<button type="button" class="c-chip" data-top-diff="easy" aria-pressed="${state.oppDiff === 'easy'}">${esc(T('trainers.easy'))}</button>` +
        `<button type="button" class="c-chip" data-top-diff="normal" aria-pressed="${state.oppDiff === 'normal'}">${esc(T('trainers.normal'))}</button>` +
        `<button type="button" class="c-chip" data-top-diff="challenge" aria-pressed="${state.oppDiff === 'challenge'}">${esc(T('trainers.challenge'))}</button>`;
    }

    topDiffWrap.addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-top-diff]');
      if (!btn) return;
      state.oppDiff = btn.dataset.topDiff;
      const curTr = getCurrentTrainer();
      const nextVar = resolveVariantForDiff(curTr, state.oppVariantIdx, state.oppDiff);
      loadTrainerIntoOpponent(curTr, nextVar);
      renderTopDiff();
      renderAll();
    });

    // Direct .sav / .dsv import fallback right from the calc topbar
    document.getElementById('c-direct-sav').addEventListener('change', async (ev) => {
      const file = ev.target.files && ev.target.files[0];
      if (!file || !window.BB2SaveReader) return;
      try {
        const nav = guideNavigation();
        if (nav) {
          if (await nav.importSave(window, file)) refreshSavedTeam(true);
          return;
        }
        const buf = await file.arrayBuffer();
        const known = new Set(adapter.speciesList.map((m) => Number(m.k.split('-')[0])));
        const decoded=window.BB2SaveReader.read(new Uint8Array(buf), known);
        if(!decoded.partyRead)throw Error('Invalid party data');
        localStorage.setItem('bb2_calc_save_v1',JSON.stringify({trainer:decoded.trainer,partyMons:decoded.partyMons,boxMons:decoded.boxMons,timestamp:Date.now()}));
        saveData = adapter.loadSavedBoxAndTeam();
        if (saveData && saveData.party.length) {
          state.p1Mode = 'save';
          state.myTeam = initMyTeamFromSave(saveData);
          state.myActiveIdx = 0;
          state.p1 = cloneMon(state.myTeam[0]);
        }
        renderAll();
      } catch (err) {
        alert(err.message);
      } finally { ev.target.value = ''; }
    });

    function refreshSavedTeam(force = false) {
      const next = adapter.loadSavedBoxAndTeam();
      const partyChanged = JSON.stringify(saveData?.party || []) !== JSON.stringify(next?.party || []);
      const boxChanged = JSON.stringify(saveData?.boxes || []) !== JSON.stringify(next?.boxes || []);
      const trainerChanged = saveData?.trainer !== next?.trainer;
      saveData = next;
      if (force || (state.p1Mode === 'save' && (partyChanged || trainerChanged))) {
        state.myTeam = initMyTeamFromSave(next);
        state.myActiveIdx = 0;
        state.p1 = cloneMon(state.myTeam[0]);
        if (force && next?.party.length) state.p1Mode = 'save';
      }
      if (force || partyChanged || boxChanged || trainerChanged) renderAll();
    }
    window.addEventListener('storage', e => {
      if (e.key === 'bb2_calc_save_v1' || e.key === null) refreshSavedTeam();
    });

    function getTrainerSource() {
      return state.oppRegion === 'venues' ? 'venues' : 'trainers';
    }

    function getCurrentTrainer() {
      const list = adapter.getAllTrainers(getTrainerSource());
      return list.find((t) => t.uid === state.oppTrainerUid)
        || adapter.regions.find((r) => r.id === state.oppRegion)?.routes?.[0]?.trainers?.[0]
        || list[0]
        || null;
    }

    function resolveVariantForDiff(tr, curVarIdx, diff) {
      const vars = tr?.variants || [];
      if (vars.length <= 1) return Math.max(0, Math.min(curVarIdx || 0, vars.length - 1));
      if (diff === 'challenge') {
        const cIdx = vars.findIndex((v) => v.mode === 'challenge');
        if (cIdx >= 0) return cIdx;
      } else if (vars[curVarIdx]?.mode === 'challenge') {
        const nIdx = vars.findIndex((v) => v.mode !== 'challenge');
        if (nIdx >= 0) return nIdx;
      }
      return Math.max(0, Math.min(curVarIdx || 0, vars.length - 1));
    }

    function scaleTrainerMon(m) {
      const c = cloneMon(m);
      const d = Number(m.dl || 0);
      if (d) {
        if (state.oppDiff === 'easy') c.level = Math.max(1, m.level - d);
        else if (state.oppDiff === 'challenge') c.level = m.level + d;
      }
      return c;
    }

    function loadTrainerIntoOpponent(tr, variantIdx) {
      if (!tr) return;
      if (state.oppTrainerUid !== tr.uid) {
        state.oppPoolOpen = false;
        state.oppPoolFilter = '';
      }
      state.oppTrainerUid = tr.uid;
      state.oppRegion = tr.region;
      const reg = adapter.regions.find((r) => r.id === tr.region);
      const rt = reg?.routes.find((r) => r.trainers.some((x) => x.uid === tr.uid));
      if (rt) state.oppRouteId = rt.id;

      const vIdx = Math.min(Math.max(0, variantIdx || 0), Math.max(0, tr.variants.length - 1));
      state.oppVariantIdx = vIdx;
      const v = tr.variants[vIdx];
      state.oppFainted = new Set();
      state.oppActiveIdx = 0;
      state.breakdown.groups = [];
      state.breakdown.selectedTurnId = null;
      state.breakdown.turnCounter = 0;

      if (v) {
        if (tr.isPool) {
          const pool = (v.pool && v.pool.length) ? v.pool : (v.party || []);
          state.oppTeam = pool.length ? [{ ...scaleTrainerMon(pool[0]), _poolIdx: 0 }] : [defaultMon(adapter, '150-0')];
        } else {
          state.oppTeam = (v.party || []).map(scaleTrainerMon);
        }
        applyFieldEffectsToState(state.field, v.fieldEffects || tr.fieldEffects || []);
        state.field.gameType = (v.battleFormat === 'Doubles' || v.battleFormat === 'Triples') ? v.battleFormat : 'Singles';
        if (state.oppTeam.length) state.p2 = cloneMon(state.oppTeam[0]);
      }
    }

    if (state.oppMode === 'trainer') {
      let initTr = (hasArtParam && Number.isFinite(urlArt)) ? adapter.findTrainerByArticle(urlSrc, urlArt) : null;
      if (!initTr) initTr = getCurrentTrainer();
      if (initTr) {
        // A difficulty pair is authoritative even for stale copied URLs.
        const initVar = resolveVariantForDiff(initTr, hasVarParam ? urlVar : 0, state.oppDiff);
        loadTrainerIntoOpponent(initTr, initVar);
      }
    }

    function toggleMegaForm(side, targetKey) {
      const mon = side === 'p1' ? state.p1 : state.p2;
      const info = adapter.getMegaInfo(mon.key);
      const oldAbility = mon.ability;

      if (mon.key === targetKey) {
        // Revert to base form
        const baseRec = adapter.monByKey.get(info.baseKey);
        if (!baseRec) return;
        mon.key = info.baseKey;
        if (mon._preMegaAbility) {
          mon.ability = mon._preMegaAbility;
          delete mon._preMegaAbility;
        } else if (baseRec.abilities[0]) {
          mon.ability = adapter.abilById.get(baseRec.abilities[0])?.enName || mon.ability;
        }
        // Clear primal weather if reverting from a Primal / Mega Rayquaza
        const oldPrimalW = adapter.PRIMAL_WEATHER_BY_ABILITY[oldAbility];
        if (oldPrimalW && state.field.weather === oldPrimalW) {
          state.field.weather = '';
        }
      } else {
        // Transform into Mega / Primal / Ultra form
        const targetRec = adapter.monByKey.get(targetKey);
        if (!targetRec) return;
        if (!info.isMega) mon._preMegaAbility = mon.ability;
        mon.key = targetKey;
        if (targetRec.abilities[0]) {
          mon.ability = adapter.abilById.get(targetRec.abilities[0])?.enName || mon.ability;
        }
        // Auto-activate Primal / Delta Stream weather!
        const newPrimalW = adapter.PRIMAL_WEATHER_BY_ABILITY[mon.ability];
        if (newPrimalW) {
          state.field.weather = newPrimalW;
        }
      }
      syncActiveMonToTeam(side);
      renderAll();
    }

    const pendingLabel = ({
      fr: 'Calcul en attente. Choisissez un dresseur ou renseignez les IV et le talent pour la simulation.',
      en: 'Calculation pending. Select a trainer or enter IVs and an ability for the simulation.',
      it: 'Calcolo in attesa. Seleziona un Allenatore o inserisci IV e abilità per la simulazione.',
      es: 'Cálculo pendiente. Elige un Entrenador o indica los IV y la habilidad para la simulación.',
      ja: '計算するにはトレーナーを選択するか、シミュレーション用の個体値と特性を入力してください。'
    })[adapter.lang];

    function unrankedTeam() {
      return state.oppTeam.map((monState, slot) => ({
        slot, monState, pending: true, active: slot === state.oppActiveIdx,
        fainted: state.oppFainted.has(slot),
      }));
    }

    function computeAllCalcs() {
      syncActiveMonToTeam('p1');
      syncActiveMonToTeam('p2');

      const p1Calc = adapter.buildCalcPokemon(state.p1);
      const p2Calc = adapter.buildCalcPokemon(state.p2);
      if (!p2Calc) {
        return { p1Calc, p2Calc, p1Spe: '—', p2Spe: '—', r1: [], r2: [],
          aiRows: unrankedTeam(), oppMoveHints: {} };
      }
      const f1 = adapter.buildCalcField(state.field, false);
      const f2 = adapter.buildCalcField(state.field, true);

      const p1Spe = adapter.effectiveSpeed(p1Calc, f1, false);
      const p2Spe = adapter.effectiveSpeed(p2Calc, f1, true);

      const calcSide = (sideKey, att, def, attState, defState, field) =>
        [0, 1, 2, 3].map((idx) => {
          const rawMv = (attState.moves && attState.moves[idx]) || '';
          const enMv = adapter.resolveMoveEnName(rawMv);
          if (!enMv) {
            return { idx, sideKey, empty: true, label: '—', normal: null, crit: null, headline: '' };
          }
          try {
            const ovHits = state.multiHitOverride[`${sideKey}:${idx}`];
            const mvOpts = {
              singleTargetSpread: state.field.gameType !== 'Singles' && !!state.field.singleTargetSpread,
              ...(ovHits ? { hits: ovHits } : {}),
            };
            const mvNorm = adapter.buildCalcMove(enMv, false, mvOpts);
            const mvCrit = adapter.buildCalcMove(enMv, true, mvOpts);
            const resNorm = adapter.calculate(att, def, mvNorm, field);
            const resCrit = adapter.calculate(att, def, mvCrit, field);
            const maxHp = def.maxHP() || 1;
            const normal = adapter.summarizeRolls(resNorm, maxHp);
            const crit = adapter.summarizeRolls(resCrit, maxHp);
            const critInfo = adapter.computeCritInfo(att, def, mvNorm, attState, defState, state.field);
            const mhInfo = adapter.computeMultiHitInfo ? adapter.computeMultiHitInfo(att, resNorm.move || mvNorm, attState, state.field) : null;
            const headline = adapter.formatLocalizedHeadline(resNorm, attState, defState, state.field);
            return {
              idx,
              sideKey,
              empty: false,
              enName: enMv,
              label: adapter.localizeMoveName(enMv),
              normal,
              crit,
              critInfo,
              mhInfo,
              headline,
            };
          } catch {
            return {
              idx,
              sideKey,
              empty: false,
              enName: enMv,
              label: adapter.localizeMoveName(enMv),
              normal: { min: 0, avg: 0, max: 0, minPct: 0, avgPct: 0, maxPct: 0, koText: '' },
              crit: { min: 0, avg: 0, max: 0, minPct: 0, avgPct: 0, maxPct: 0, koText: '' },
              headline: adapter.localizeMoveName(enMv),
            };
          }
        });

      const r1 = calcSide('p1', p1Calc, p2Calc, state.p1, state.p2, f1);
      const r2 = calcSide('p2', p2Calc, p1Calc, state.p2, state.p1, f2);

      let aiRows = [];
      let hasBench = false;
      if (state.oppMode === 'trainer' && state.oppTeam.length) {
        aiRows = state.oppTeam.some(adapter.needsTrainerInput) ? unrankedTeam() : window.BB2Gen5AI.rankGen5SwitchIn({
          engine: adapter.engine,
          gen: adapter.gen,
          playerState: state.p1,
          enemyTeam: state.oppTeam,
          activeEnemyIdx: state.oppActiveIdx,
          faintedSet: state.oppFainted,
          fieldState: state.field,
          adapter,
        });
        hasBench = aiRows.some((r) => !r.fainted && !r.active);
      }

      const oppMoveHints = window.BB2Gen5AI.analyzeOpponentMoves
        ? window.BB2Gen5AI.analyzeOpponentMoves({
            engine: adapter.engine,
            p1Calc,
            p2Calc,
            r2,
            p1Spe,
            p2Spe,
            isTrickRoom: !!state.field.isTrickRoom,
            hasBench,
            adapter,
          })
        : {};

      return { p1Calc, p2Calc, p1Spe, p2Spe, r1, r2, aiRows, oppMoveHints };
    }

    function renderMonEditor(side, monState, calcPoke) {
      const rec = adapter.monByKey.get(monState.key) || adapter.speciesList[0];
      const effTypesIdx = adapter.getEffectiveTypes ? adapter.getEffectiveTypes(monState).typesIdx : rec.typesIdx;
      const typesHtml = effTypesIdx.map((ti) =>
        `<span class="c-type" style="--t:${adapter.colours[ti] || '#666'}">${esc(adapter.typesLocal[ti] || adapter.TYPES_EN[ti])}</span>`
      ).join('');

      // Morpeko Full Belly <-> Hangry Mode toggle button
      let morpekoHtml = '';
      if (monState.key === '890-0' || monState.key === '890-1') {
        const isHangry = monState.key === '890-1';
        const targetKey = isHangry ? '890-0' : '890-1';
        const targetRec = adapter.monByKey.get(targetKey);
        const lbl = isHangry ? 'Hangry (Dark)' : 'Full Belly (Electric)';
        morpekoHtml = `<button type="button" class="c-mega-btn${isHangry ? ' active' : ''}" data-morpeko="${side}:${targetKey}" title="${esc(targetRec?.locName || lbl)}">⚡ ${esc(lbl)}</button>`;
      }
      // Mega / Primal / Ultra Evolution toggle buttons
      const megaInfo = adapter.getMegaInfo(monState.key);
      let megaHtml = '';
      if (megaInfo.options.length) {
        megaHtml = megaInfo.options.map((opt) => {
          const isAct = monState.key === opt.key;
          const baseLbl = opt.kind === 'primal' ? T('calc.primal_revert') : opt.kind === 'ultra' ? T('calc.ultra_burst') : T('calc.mega_evolve');
          const lbl = opt.variantTag ? `${baseLbl} ${opt.variantTag}` : baseLbl;
          const cls = `c-mega-btn${opt.kind === 'primal' ? ' primal' : ''}${isAct ? ' active' : ''}`;
          return `<button type="button" class="${cls}" data-mega="${side}:${opt.key}" title="${esc(opt.locName)}">✦ ${esc(lbl)}</button>`;
        }).join('');
      }

      const natOpts = (monState.nature ? '' : '<option value="" selected disabled>—</option>') + adapter.NATURES.map((n) =>
        `<option value="${n}"${monState.nature === n ? ' selected' : ''}>${esc(adapter.localizeNature(n))}</option>`
      ).join('');
      const statusLabels = {
        '': '—',
        brn: T('calc.status_brn'),
        par: T('calc.status_par'),
        psn: T('calc.status_psn'),
        tox: T('calc.status_tox'),
        slp: T('calc.status_slp'),
        frz: T('calc.status_frz'),
      };
      const statusOpts = STATUS_LIST.map((s) =>
        `<option value="${s}"${monState.status === s ? ' selected' : ''}>${esc(statusLabels[s])}</option>`
      ).join('');
      const statNames = [T('trainers.stat_hp'), T('trainers.stat_atk'), T('trainers.stat_def'), T('trainers.stat_spa'), T('trainers.stat_spd'), T('trainers.stat_spe')];

      const assumed=monState.assumedStats;
      const assumptions = assumed && (assumed.ability || assumed.nature || assumed.ivs.some(Boolean) || assumed.evs.some(Boolean));
      const assumptionNote = !calcPoke ? pendingLabel : ({
        fr: 'Simulation avec les valeurs choisies. Le tirage en jeu peut différer.',
        en: 'Simulation using your choices. The in-game roll may differ.',
        it: 'Simulazione con i valori scelti. Il risultato in gioco può variare.',
        es: 'Simulación con los valores elegidos. El resultado en el juego puede variar.',
        ja: '指定した値でのシミュレーションです。ゲーム内の結果とは異なる場合があります。'
      })[adapter.lang];
      const options = monState.candidates?.map(c =>
        '<option value="' + c.id + '"' + (c.id === monState.trainerId ? ' selected' : '') + '>#' +
        c.id + ' · ' + esc(adapter.localizeNature(c.nature)) + ' · ' +
        esc(adapter.localizeAbilityName(c.ability)) + '</option>').join('');
      const candidatePicker = options && state.oppMode === 'trainer'
        ? '<label>' + esc(T('calc.trainers_mode')) + '<select class="c-select" data-ed="p2" data-candidate="1"><option value="">—</option>' + options + '</select></label>' : '';
      const range = monState.ivHint ? ' (' + [...new Set(monState.ivHint)].join('–') + ')' : '';
      const uniform = assumed?.ivs?.some(Boolean)
        ? '<label>' + esc(T('trainers.ivs')) + ' × 6' + range + '<select data-ed="' + side +
          '" class="c-select" data-uniform="1"><option value="">—</option>' +
          Array.from({length:32}, (_,i) => '<option value="' + i + '"' +
            (monState.ivs.every(v => v === i) ? ' selected' : '') + '>' + i + '</option>').join('') + '</select></label>' : '';
      const statRows = STAT_KEYS.map((sk, i) => {
        const tot = calcPoke?.rawStats?.[sk] ?? calcPoke?.stats?.[sk] ?? '—';
        const boostHtml = i === 0
          ? '<td>—</td>'
          : `<td><select data-ed="${side}" data-boost="${sk}">${[-6,-5,-4,-3,-2,-1,0,1,2,3,4,5,6].map((b) =>
              `<option value="${b}"${(monState.boosts[sk] || 0) === b ? ' selected' : ''}>${b > 0 ? '+' + b : b}</option>`
            ).join('')}</select></td>`;
        return (
          `<tr>` +
            `<td>${esc(statNames[i])}</td>` +
            `<td>${rec.bs[i]}</td>` +
            `<td><input type="number" min="0" max="31" value="${monState.ivs[i] ?? ''}" data-ed="${side}" data-iv="${i}"></td>` +
            `<td><input type="number" min="0" max="252" step="4" value="${monState.evs[i]}" data-ed="${side}" data-ev="${i}"></td>` +
            boostHtml +
            `<td class="tot">${tot}</td>` +
          `</tr>`
        );
      }).join('');

      const isLockedMoves = side === 'p2' && state.oppMode === 'trainer';
      const romSpeciesId = Number(String(monState.key || '').split('-')[0]) || rec.dex;
      let liveMon = null;
      if (state.live.enabled && state.live.data) {
        const partyArr = side === 'p1' ? state.live.data.playerParty : state.live.data.opponentParty;
        if (Array.isArray(partyArr) && partyArr.length) {
          liveMon = partyArr.find((m) => m.species === romSpeciesId || m.species === rec.dex) || null;
        }
        if (!liveMon) {
          const fallback = side === 'p1' ? state.live.data.player : state.live.data.opponent;
          if (fallback && (fallback.species === romSpeciesId || fallback.species === rec.dex)) liveMon = fallback;
        }
      }
      const moveInputs = [0, 1, 2, 3].map((i) => {
        const rawMv = monState.moves[i] || '';
        const locMv = rawMv ? adapter.localizeMoveName(rawMv) : '';
        let ppBadge = '';
        if (locMv && liveMon && Array.isArray(liveMon.moves)) {
          const enMv = adapter.resolveMoveEnName(rawMv);
          const matched = liveMon.moves.find((lm) => {
            const mr = adapter.moveById.get(lm.id);
            return mr && mr.enName.toLowerCase() === enMv.toLowerCase();
          }) || liveMon.moves[i];
          if (matched && Number.isFinite(matched.pp)) {
            const ppVal = matched.pp;
            const ppCls = ppVal <= 0 ? ' zero' : ppVal <= 4 ? ' low' : '';
            ppBadge = `<span class="c-mv-pp${ppCls}" title="PP">${ppVal}</span>`;
          }
        }
        if (isLockedMoves) {
          return (
            `<div class="c-mv-slot${ppBadge ? ' has-pp' : ''}">` +
              ppBadge +
              `<input class="c-input c-mv-locked" readonly disabled value="${esc(locMv)}" placeholder="${esc(T('calc.move_n', { n: i + 1 }))}" title="${esc(T('calc.locked_moves'))}">` +
            `</div>`
          );
        }
        return (
          `<div class="c-mv-slot c-mv-combo${ppBadge ? ' has-pp' : ''}" data-mv-wrap="${side}:${i}">` +
            ppBadge +
            `<input class="c-input c-mv-input" value="${esc(locMv)}" placeholder="${esc(T('calc.move_n', { n: i + 1 }))}" data-ed="${side}" data-mv-combo="${i}" autocomplete="off">` +
            `<div class="c-mv-menu" hidden></div>` +
          `</div>`
        );
      }).join('');

      let liveRecapHtml = '';
      if (liveMon) {
        const parts = [];
        if (!state.live.autoHp && Number.isFinite(liveMon.hp) && Number.isFinite(liveMon.maxHp) && liveMon.maxHp > 0) {
          const hpTxt = view.hpDisplay === 'flat'
            ? `${liveMon.hp}/${liveMon.maxHp}`
            : `${Math.round((liveMon.hp / liveMon.maxHp) * 100)}%`;
          parts.push(`<span class="c-lr-chip"><b>${esc(T('trainers.stat_hp'))}</b> ${esc(hpTxt)}</span>`);
        }
        if (!state.live.autoStats && liveMon.status) {
          const stName = statusLabels[liveMon.status] || liveMon.status.toUpperCase();
          parts.push(`<span class="c-lr-chip boosted"><b>${esc(T('calc.status'))}</b> ${esc(stName)}</span>`);
        }
        if (!state.live.autoStats && Array.isArray(liveMon.stages)) {
          const stLbls = [T('trainers.stat_atk'), T('trainers.stat_def'), T('trainers.stat_spa'), T('trainers.stat_spd'), T('trainers.stat_spe')];
          const nonZero = [];
          for (let si = 0; si < 5; si++) {
            const v = liveMon.stages[si] || 0;
            if (v !== 0) nonZero.push(`${stLbls[si]} ${v > 0 ? '+' + v : v}`);
          }
          parts.push(`<span class="c-lr-chip${nonZero.length ? ' boosted' : ''}"><b>${esc(T('calc.live_stats'))}</b> ${esc(nonZero.length ? nonZero.join(' · ') : '±0')}</span>`);
        }
        if (parts.length) {
          liveRecapHtml = `<div class="c-live-recap"><span class="c-lr-tag">${esc(T('calc.live_recap'))}</span>${parts.join('')}</div>`;
        }
      }

      const reqMegaItem = adapter.getRequiredMegaItem(monState.key);
      const isWrongMegaItem = !!(reqMegaItem && String(monState.item || '').toLowerCase() !== reqMegaItem.enName.toLowerCase());
      const wrongItemTip = isWrongMegaItem ? T('calc.wrong_item_req', { item: reqMegaItem.locName }) : '';
      const abilIdEntry = [...adapter.abilById.values()].find((a) => a.enName.toLowerCase() === String(monState.ability || '').toLowerCase());
      const customAbilId = abilIdEntry && abilIdEntry.id >= 400 && abilIdEntry.id <= 413 ? abilIdEntry.id : null;
      const customAbilText = customAbilId ? T('calc.custom_abil_' + customAbilId) : '';
      const hasCustomAbilUi = !!(customAbilId && customAbilText && customAbilText !== 'calc.custom_abil_' + customAbilId);

      return `
        <div class="c-mon-head">
          <div class="c-mon-pic">${rec.sprite ? `<img src="${esc(rec.sprite)}" alt="">` : ''}</div>
          <div class="c-mon-meta">
            <div class="c-sp-combo" data-sp-wrap="${side}">
              <input class="c-input c-sp-input" value="${esc(rec.locName)}" data-ed="${side}" data-species="1" placeholder="${esc(T('calc.search_pokemon'))}" autocomplete="off">
              <div class="c-sp-menu" hidden></div>
            </div>
            <div class="c-types-row">${typesHtml}${megaHtml}${morpekoHtml}</div>
          </div>
        </div>
        <div class="c-form-row">
          <div class="c-field">
            <label>${esc(T('calc.level'))}</label>
            <input class="c-input" type="number" min="1" max="100" value="${monState.level}" data-ed="${side}" data-prop="level">
          </div>
          <div class="c-field">
            <label>${esc(T('calc.nature'))}</label>
            <select class="c-select" data-ed="${side}" data-prop="nature">${natOpts}</select>
          </div>
          <div class="c-field">
            <label>${esc(T('calc.ability'))}</label>
            <input class="c-input" list="dl-abilities" value="${esc(adapter.localizeAbilityName(monState.ability))}" data-ed="${side}" data-abil="1">
            ${hasCustomAbilUi ? `<details class="c-abil-details"><summary>${esc(T('calc.custom_abil_toggle'))}</summary><div class="c-abil-body">${esc(customAbilText)}</div></details>` : ''}
          </div>
          <div class="c-field">
            <label>${esc(T('calc.item'))}</label>
            <input class="c-input${isWrongMegaItem ? ' c-input-warn' : ''}" list="dl-items" value="${esc(adapter.localizeItemName(monState.item))}" data-ed="${side}" data-item="1"${wrongItemTip ? ` title="${esc(wrongItemTip)}"` : ''}>
            ${isWrongMegaItem ? `<span class="c-item-warn" title="${esc(wrongItemTip)}">⚠ ${esc(T('calc.wrong_item'))}</span>` : ''}
          </div>
          <div class="c-field">
            <label>${esc(T('calc.status'))}</label>
            <select class="c-select" data-ed="${side}" data-prop="status">${statusOpts}</select>
          </div>
          <div class="c-field">
            <label>${esc(view.hpDisplay === 'flat' ? T('calc.hp_flat') : T('calc.hp_pct'))} ${calcPoke ? '(' + calcPoke.originalCurHP + '/' + calcPoke.maxHP() + ')' : '—'}</label>
            ${view.hpDisplay === 'flat' && calcPoke
              ? `<input class="c-input" type="number" min="1" max="${calcPoke.maxHP()}" value="${calcPoke.originalCurHP}" data-ed="${side}" data-prop="curHpFlat">`
              : `<input class="c-input" type="number" min="1" max="100" value="${monState.curHpPct}" data-ed="${side}" data-prop="curHpPct">`}
          </div>
        </div>
        ${assumptions ? `<p class="c-stat-assumption" style="font-size:11px;color:var(--muted);margin:8px 0 2px">${esc(assumptionNote)}</p>` : ''}
        ${candidatePicker}${uniform}
        <table class="c-stats-tbl">
          <thead><tr><th>${esc(T('calc.stat_col'))}</th><th>${esc(T('calc.base_col'))}</th><th>IV</th><th>EV</th><th>±</th><th>${esc(T('calc.tot_col'))}</th></tr></thead>
          <tbody>${statRows}</tbody>
        </table>
        <div class="c-moves-grid">${moveInputs}</div>
        ${liveRecapHtml}
      `;
    }

    function renderDamageLine(tag, summary, isCrit) {
      if (!summary) return '';
      const isFlat = view.dmgDisplay === 'flat';
      if (summary.max === 0) {
        return `<div class="c-dmg-line"><span class="c-dmg-tag${isCrit ? ' crit' : ''}">${esc(tag)}</span><span class="c-dmg-nums">${esc(T('calc.no_damage'))} (${isFlat ? '0' : '0%'})</span></div>`;
      }
      const isOhko = summary.minPct >= 100 || /OHKO/i.test(summary.koText);
      const koHtml = summary.koText
        ? `<span class="c-dmg-ko${isOhko ? ' ohko' : ''}">— ${esc(summary.koText)}</span>`
        : '';
      const numsHtml = isFlat
        ? `${esc(T('calc.dmg_min'))} <b>${summary.min}</b> · ${esc(T('calc.dmg_avg'))} <b>${summary.avg}</b> · ${esc(T('calc.dmg_max'))} <b>${summary.max}</b>`
        : `${esc(T('calc.dmg_min'))} <b>${summary.min}</b> (${summary.minPct.toFixed(1)}%) · ${esc(T('calc.dmg_avg'))} <b>${summary.avg}</b> (${summary.avgPct.toFixed(1)}%) · ${esc(T('calc.dmg_max'))} <b>${summary.max}</b> (${summary.maxPct.toFixed(1)}%)`;
      return `
        <div class="c-dmg-line">
          <span class="c-dmg-tag${isCrit ? ' crit' : ''}">${esc(tag)}</span>
          <span class="c-dmg-nums">${numsHtml}</span>
          ${koHtml}
        </div>`;
    }

    function renderCritChanceLine(detail) {
      if (!view.showCritChance || !detail || detail.empty || !detail.normal || !detail.crit || !detail.critInfo) return '';
      if (detail.normal.max === 0 && detail.crit.max === 0) return '';
      const ci = detail.critInfo;
      const p = ci.chance;
      const pctStr = (p * 100).toFixed(p === 0 || p === 1 ? 0 : p === 1 / 16 ? 2 : 1) + '%';
      const statAvg = (1 - p) * detail.normal.avg + p * detail.crit.avg;
      const statAvgPct = (1 - p) * detail.normal.avgPct + p * detail.crit.avgPct;
      const isFlat = view.dmgDisplay === 'flat';
      const avgDisplay = isFlat
        ? `<b>${statAvg.toFixed(1)}</b>`
        : `<b>${statAvg.toFixed(1)}</b> (${statAvgPct.toFixed(1)}%)`;
      const srcTxt = ci.sources && ci.sources.length
        ? ci.sources.join(', ')
        : T('calc.crit_base');
      const explain = ci.blocked
        ? T('calc.crit_blocked_note', { src: srcTxt })
        : T('calc.crit_chance_note', { pct: pctStr, frac: ci.fraction, src: srcTxt });
      return `
        <div class="c-dmg-line c-dmg-crit-stat">
          <span class="c-dmg-tag crit-stat">${esc(T('calc.crit_stat_avg'))}</span>
          <span class="c-dmg-nums">${avgDisplay}</span>
          <span class="c-dmg-crit-note">— ${esc(explain)}</span>
        </div>`;
    }

    function renderMultiHitAvgLine(detail) {
      if (!detail || detail.empty || !detail.mhInfo || !detail.mhInfo.isVariable || !detail.normal || detail.normal.max === 0) return '';
      const mh = detail.mhInfo;
      const ovKey = `${detail.sideKey}:${detail.idx}`;
      const curOv = state.multiHitOverride[ovKey] || 0;
      const optsHtml = [`<option value="0"${curOv === 0 ? ' selected' : ''}>Auto (${mh.curHits})</option>`];
      for (let h = mh.minHits; h <= mh.maxHits; h++) {
        optsHtml.push(`<option value="${h}"${curOv === h ? ' selected' : ''}>${h}</option>`);
      }
      const selHtml = `<select class="c-select c-mh-sel" data-mh-hits="${ovKey}" aria-label="${esc(T('calc.mh_hits_lbl'))}">${optsHtml.join('')}</select>`;

      if (!view.showMultiHitAvg) {
        return `
          <div class="c-dmg-line c-dmg-mh-stat">
            <span class="c-dmg-tag mh-stat">${esc(T('calc.mh_hits_lbl'))}</span>
            ${selHtml}
          </div>`;
      }

      const usedHits = Math.max(1, mh.curHits || 1);
      const mhAvg = (detail.normal.avg / usedHits) * mh.avgHits;
      const mhAvgPct = (detail.normal.avgPct / usedHits) * mh.avgHits;
      const isFlat = view.dmgDisplay === 'flat';
      const avgDisplay = isFlat
        ? `<b>${mhAvg.toFixed(1)}</b>`
        : `<b>${mhAvg.toFixed(1)}</b> (${mhAvgPct.toFixed(1)}%)`;
      const explain = T('calc.mh_avg_note', { hits: mh.avgHits.toFixed(mh.avgHits % 1 === 0 ? 0 : 2).replace(/0$/, ''), src: mh.source });
      return `
        <div class="c-dmg-line c-dmg-mh-stat">
          <span class="c-dmg-tag mh-stat">${esc(T('calc.mh_stat_avg'))}</span>
          <span class="c-dmg-nums">${avgDisplay}</span>
          <span class="c-dmg-crit-note">— ${esc(explain)}</span>
          ${selHtml}
        </div>`;
    }

    function updateLiveSyncBtnUi() {
      if (!liveSyncBtn) return;
      liveSyncBtn.setAttribute('aria-pressed', String(state.live.enabled));
      liveSyncBtn.dataset.liveStatus = state.live.status;
    }

    function buildDemoLiveData() {
      const p1Calc = adapter.buildCalcPokemon(state.p1);
      const p2Calc = adapter.buildCalcPokemon(state.p2);
      const p1Max = p1Calc.maxHP() || 294;
      if (!p2Calc) return null;
      const p2Max = p2Calc.maxHP() || 180;
      const p1Demo = {
        species: romIdOfKey(state.p1.key),
        hp: Math.max(1, Math.round(p1Max * 0.86)),
        maxHp: p1Max,
        stages: [0, 0, 2, 0, 0, 0, 0],
        moves: [{ pp: 8, maxPp: 8 }, { pp: 31, maxPp: 32 }, { pp: 24, maxPp: 24 }, { pp: 8, maxPp: 8 }],
      };
      const p2Demo = {
        species: romIdOfKey(state.p2.key),
        hp: Math.max(1, Math.round(p2Max * 0.72)),
        maxHp: p2Max,
        stages: [0, 0, 0, 0, -1, 0, 0],
        moves: [{ pp: 15, maxPp: 15 }, { pp: 24, maxPp: 25 }, { pp: 34, maxPp: 35 }, { pp: 10, maxPp: 10 }],
      };
      return {
        active: true,
        field: { weatherName: 'Snow', weatherTurns: 4, terrainName: '', terrainTurns: 0, trickRoom: 3, gravity: 0, magicRoom: 0 },
        playerSide: { reflect: 0, lightScreen: 0, auroraVeil: 5, tailwind: 3, stealthRock: false, spikes: 0, toxicSpikes: 0 },
        opponentSide: { reflect: 0, lightScreen: 0, auroraVeil: 0, tailwind: 0, stealthRock: true, spikes: 1, toxicSpikes: 1 },
        player: p1Demo,
        opponent: p2Demo,
        playerParty: [p1Demo],
        opponentParty: [p2Demo],
      };
    }

    function romIdOfKey(key) {
      return Number(String(key || '').split('-')[0]) || 0;
    }

    function findLiveMonForState(side, monState) {
      const d = state.live.data;
      if (!d) return null;
      const romId = romIdOfKey(monState?.key);
      const rec = adapter.monByKey.get(monState?.key);
      const dex = rec?.dex;
      const arr = side === 'p1' ? d.playerParty : d.opponentParty;
      if ((romId || dex) && Array.isArray(arr)) {
        const hit = arr.find((m) => m.species === romId || (dex && m.species === dex));
        if (hit) return hit;
      }
      const fb = side === 'p1' ? d.player : d.opponent;
      return (!romId || (fb && (fb.species === romId || fb.species === dex))) ? fb : null;
    }

    function applyLiveSyncData() {
      const d = state.live.data;
      if (!state.live.enabled || !d) return;
      const p1Live = findLiveMonForState('p1', state.p1);
      const p2Live = findLiveMonForState('p2', state.p2);

      // Always auto-mark KO on opponent team & Battle Breakdown when live HP reaches 0
      if (Array.isArray(state.oppTeam) && Array.isArray(d.opponentParty)) {
        state.oppTeam.forEach((tm, idx) => {
          const rid = romIdOfKey(tm.key);
          const rec = adapter.monByKey.get(tm.key);
          const lm = d.opponentParty.find((m) => m.species === rid || (rec && m.species === rec.dex));
          if (lm && lm.maxHp > 0 && lm.hp <= 0 && !state.oppFainted.has(idx)) {
            state.oppFainted.add(idx);
            syncBreakdownKo(idx, true);
          }
        });
      }
      if (state.live.autoHp) {
        // Sync ALL 6 slots of your team and opponent's team when available in live party arrays
        const syncTeamHp = (teamArr, liveParty, faintSet) => {
          if (!Array.isArray(teamArr) || !Array.isArray(liveParty)) return;
          teamArr.forEach((tm, idx) => {
            const rid = romIdOfKey(tm.key);
            const rec = adapter.monByKey.get(tm.key);
            const lm = liveParty.find((m) => m.species === rid || (rec && m.species === rec.dex));
            if (lm && lm.maxHp > 0) {
              if (lm.hp <= 0) {
                tm.curHpFlat = 1;
                tm.curHpPct = 1;
                if (faintSet) faintSet.add(idx);
              } else {
                tm.curHpFlat = lm.hp;
                tm.curHpPct = Math.max(1, Math.min(100, Math.round((lm.hp / lm.maxHp) * 100)));
                if (faintSet) faintSet.delete(idx);
              }
            }
          });
        };
        syncTeamHp(state.myTeam, d.playerParty, null);
        syncTeamHp(state.oppTeam, d.opponentParty, state.oppFainted);

        if (p1Live && p1Live.maxHp > 0) {
          state.p1.curHpFlat = Math.max(1, p1Live.hp);
          state.p1.curHpPct = Math.max(1, Math.min(100, Math.round((p1Live.hp / p1Live.maxHp) * 100)));
        }
        if (p2Live && p2Live.maxHp > 0) {
          state.p2.curHpFlat = Math.max(1, p2Live.hp);
          state.p2.curHpPct = Math.max(1, Math.min(100, Math.round((p2Live.hp / p2Live.maxHp) * 100)));
        }
      }
      if (state.live.autoStats) {
        const keys = ['atk', 'def', 'spa', 'spd', 'spe'];
        if (p1Live && Array.isArray(p1Live.stages)) {
          keys.forEach((k, idx) => { state.p1.boosts[k] = p1Live.stages[idx] || 0; });
          if (typeof p1Live.status === 'string') state.p1.status = p1Live.status;
        }
        if (p2Live && Array.isArray(p2Live.stages)) {
          keys.forEach((k, idx) => { state.p2.boosts[k] = p2Live.stages[idx] || 0; });
          if (typeof p2Live.status === 'string') state.p2.status = p2Live.status;
        }
      }
      if (state.live.autoField && d.field) {
        state.field.weather = d.field.weatherName || '';
        state.field.terrain = d.field.terrainName || '';
        state.field.isTrickRoom = !!(d.field.trickRoom > 0);
        state.field.isGravity = !!(d.field.gravity > 0);
        state.field.isMagicRoom = !!(d.field.magicRoom > 0);
        if (d.field.weatherTurns) state.field.turns.weather = d.field.weatherTurns;
        if (d.field.terrainTurns) state.field.turns.terrain = d.field.terrainTurns;
        if (d.field.trickRoom) state.field.turns.isTrickRoom = d.field.trickRoom;
        if (d.field.gravity) state.field.turns.isGravity = d.field.gravity;
        if (d.field.magicRoom) state.field.turns.isMagicRoom = d.field.magicRoom;
        const ps = d.playerSide || {};
        const os = d.opponentSide || {};
        state.field.p1Reflect = !!(ps.reflect > 0);
        state.field.p1LightScreen = !!(ps.lightScreen > 0);
        state.field.p1AuroraVeil = !!(ps.auroraVeil > 0);
        state.field.p1Tailwind = !!(ps.tailwind > 0);
        state.field.p1SR = !!ps.stealthRock;
        state.field.p1Spikes = ps.spikes || 0;
        if (ps.reflect) state.field.turns.p1Reflect = ps.reflect;
        if (ps.lightScreen) state.field.turns.p1LightScreen = ps.lightScreen;
        if (ps.auroraVeil) state.field.turns.p1AuroraVeil = ps.auroraVeil;
        if (ps.tailwind) state.field.turns.p1Tailwind = ps.tailwind;
        state.field.p2Reflect = !!(os.reflect > 0);
        state.field.p2LightScreen = !!(os.lightScreen > 0);
        state.field.p2AuroraVeil = !!(os.auroraVeil > 0);
        state.field.p2Tailwind = !!(os.tailwind > 0);
        state.field.p2SR = !!os.stealthRock;
        state.field.p2Spikes = os.spikes || 0;
        if (os.reflect) state.field.turns.p2Reflect = os.reflect;
        if (os.lightScreen) state.field.turns.p2LightScreen = os.lightScreen;
        if (os.auroraVeil) state.field.turns.p2AuroraVeil = os.auroraVeil;
        if (os.tailwind) state.field.turns.p2Tailwind = os.tailwind;
      }
    }

    function recordLiveBattleDelta(prev, next) {
      if (!prev || !next || !next.active) return;
      const findUsedMove = (oldM, newM) => {
        if (!oldM || !newM || oldM.species !== newM.species) return '';
        const om = oldM.moves || [];
        const nm = newM.moves || [];
        for (let i = 0; i < Math.min(om.length, nm.length); i++) {
          if (nm[i].id && om[i].id === nm[i].id && nm[i].pp < om[i].pp) {
            const mvRec = adapter.moveById.get(nm[i].id);
            return mvRec ? mvRec.locName : ('#' + nm[i].id);
          }
        }
        return '';
      };

      const myUsed = findUsedMove(prev.player, next.player);
      const oppUsed = findUsedMove(prev.opponent, next.opponent);
      const oppHpChanged = prev.opponent && next.opponent && prev.opponent.species === next.opponent.species && prev.opponent.hp !== next.opponent.hp;
      const oppSwitched = prev.opponent && next.opponent && prev.opponent.species !== next.opponent.species;

      if (oppSwitched && prev.opponent.hp === 0) {
        const prevGrp = state.breakdown.groups.find((g) => !g.ko && g.oppSpecies === prev.opponent.species);
        if (prevGrp) { prevGrp.ko = true; prevGrp.collapsed = true; }
      }

      if (!myUsed && !oppUsed && !oppHpChanged) return;

      const bd = state.breakdown;
      const oppSp = next.opponent?.species || 0;
      const oppRec = adapter.monByKey.get(oppSp + '-0') || adapter.speciesList.find((s) => s.dex === oppSp) || adapter.monByKey.get(state.p2.key);
      let grp = bd.groups.find((g) => !g.ko && (g.oppSpecies === oppSp || (!g.oppSpecies && g.oppKey === state.p2.key)));
      if (!grp) {
        grp = {
          id: bd.nextGroupId++,
          oppSlot: state.oppMode === 'trainer' ? state.oppActiveIdx : null,
          oppSpecies: oppSp,
          oppKey: oppRec ? oppRec.k : state.p2.key,
          oppName: oppRec ? oppRec.locName : ('#' + oppSp),
          oppLevel: next.opponent?.level || state.p2.level,
          oppSprite: oppRec?.sprite || '',
          ko: false,
          collapsed: false,
          turns: [],
        };
        bd.groups.push(grp);
      }

      const p1Sp = next.player?.species || 0;
      const p1Rec = adapter.monByKey.get(p1Sp + '-0') || adapter.speciesList.find((s) => s.dex === p1Sp) || adapter.monByKey.get(state.p1.key);
      const hpStr = next.opponent && next.opponent.maxHp > 0
        ? (view.hpDisplay === 'flat'
            ? String(next.opponent.hp)
            : `${Math.round((next.opponent.hp / next.opponent.maxHp) * 100)}%`)
        : '';

      const lastTurn = grp.turns[grp.turns.length - 1];
      const now = Date.now();
      // Merge rapid events within the same turn window (3s) if one side's move arrives slightly after the other
      if (lastTurn && lastTurn._liveTs && (now - lastTurn._liveTs) < 3500 &&
          ((myUsed && !lastTurn.myMove) || (oppUsed && !lastTurn.oppMove) || (!myUsed && !oppUsed && oppHpChanged))) {
        if (myUsed && !lastTurn.myMove) lastTurn.myMove = myUsed;
        if (oppUsed && !lastTurn.oppMove) lastTurn.oppMove = oppUsed;
        if (hpStr) lastTurn.oppHp = hpStr;
        lastTurn._liveTs = now;
      } else {
        addBreakdownTurn(grp.id);
        const created = grp.turns[grp.turns.length - 1];
        if (created) {
          created.myMon = p1Rec ? p1Rec.locName : created.myMon;
          created.myMove = myUsed || '';
          created.oppMove = oppUsed || '';
          created.oppHp = hpStr || created.oppHp;
          created._liveTs = now;
        }
      }

      if (next.opponent && next.opponent.hp === 0) {
        grp.ko = true;
        grp.collapsed = true;
      }
    }

    function convertLiveMonToCalc(m, idx) {
      const kExact = `${m.id}-${m.form || 0}`;
      const rec = adapter.monByKey.get(kExact) || adapter.monByKey.get(`${m.id}-0`) || adapter.speciesList.find((s) => s.dex === m.id) || adapter.speciesList[0];
      const nat = adapter.NATURES[m.nature] || 'Hardy';
      const abil = adapter.abilById.get(m.ability)?.enName || (rec.abilities?.[0] ? (adapter.abilById.get(rec.abilities[0])?.enName || '') : '');
      const item = (m.heldItem && window.BB2CalcAdapter?.HELD_ITEMS?.[String(m.heldItem)]) || '';
      const mvs = [0, 1, 2, 3].map((mi) => {
        const id = m.moves && m.moves[mi];
        return id ? (adapter.moveById.get(id)?.enName || '') : '';
      });
      const ivs = Array.isArray(m.ivs) && m.ivs.length === 6 ? m.ivs.slice() : [31, 31, 31, 31, 31, 31];
      const evs = Array.isArray(m.evs) && m.evs.length === 6 ? m.evs.slice() : [0, 0, 0, 0, 0, 0];
      const hpPct = (m.maxHp > 0 && Number.isFinite(m.hp)) ? Math.max(1, Math.min(100, Math.round((m.hp / m.maxHp) * 100))) : 100;
      const hpFlat = (m.maxHp > 0 && Number.isFinite(m.hp) && m.hp > 0) ? m.hp : null;
      return {
        key: rec.k,
        level: Math.max(1, Math.min(100, Number(m.level) || 50)),
        nature: nat,
        ability: abil,
        item,
        ivs,
        evs,
        moves: mvs,
        status: m.status || '',
        boosts: { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
        curHpPct: hpPct,
        curHpFlat: hpFlat,
        _uid: 'live:' + idx,
      };
    }

    function syncTeamFromLive() {
      const lp = (Array.isArray(state.live.party) && state.live.party.length)
        ? state.live.party
        : (Array.isArray(state.live.data?.playerParty) && state.live.data.playerParty.length
            ? state.live.data.playerParty.map((bm, i) => ({
                id: bm.species,
                form: 0,
                level: bm.level,
                hp: bm.hp,
                maxHp: bm.maxHp,
                ability: bm.ability,
                moves: (bm.moves || []).map((mv) => mv.id),
                slot: i + 1,
              }))
            : null);
      if (!lp || !lp.length) return false;
      const team = lp.slice(0, 6).map((m, i) => convertLiveMonToCalc(m, i));
      state.myTeam = team;
      if (!saveData) saveData = { trainer: 'Live Sync', party: team.map(cloneMon), boxes: [] };
      else saveData.party = team.map(cloneMon);
      state.p1Mode = 'save';
      let actIdx = 0;
      if (state.live.data?.player?.species) {
        const pSp = state.live.data.player.species;
        const hit = team.findIndex((tm) => romIdOfKey(tm.key) === pSp || adapter.monByKey.get(tm.key)?.dex === pSp);
        if (hit >= 0) actIdx = hit;
      }
      state.myActiveIdx = actIdx;
      state.p1 = cloneMon(team[actIdx]);
      applyLiveSyncData();
      return true;
    }

    async function pollLiveSyncOnce() {
      if (!state.live.enabled) return;
      if (state.live.status === 'demo') return;
      try {
        const headers = state.live.token ? { Authorization: 'Bearer ' + state.live.token } : {};
        let j = null;
        const urls = state.live.activeUrl
          ? [state.live.activeUrl]
          : ['http://127.0.0.1:8765/api/v1/live', 'http://127.0.0.1:8766/api/v1/live'];
        for (const url of urls) {
          try {
            const r = await fetch(url, { headers, cache: 'no-store', signal: AbortSignal.timeout(1800) });
            if (r.ok) {
              const cand = await r.json();
              if (cand && cand.battle && cand.battle.active) { j = cand; state.live.activeUrl = url; break; }
              if (!j) { j = cand; state.live.activeUrl = url; }
            }
          } catch {}
        }
        if (!j) { state.live.activeUrl = ''; throw new Error('Offline'); }
        if (Array.isArray(j.party) && j.party.length) {
          state.live.party = j.party;
        }
        if (j && j.battle && j.battle.active) {
          const prevData = state.live.data;
          state.live.status = 'live';
          state.live.data = j.battle;
          recordLiveBattleDelta(prevData, j.battle);
          applyLiveSyncData();
        } else if (state.live.party && state.live.party.length) {
          state.live.status = 'live';
          state.live.data = null;
        } else {
          state.live.status = 'connecting';
          state.live.data = null;
        }
      } catch {
        state.live.status = 'offline';
      }
      updateLiveSyncBtnUi();
      renderAll();
    }

    function setLiveSyncEnabled(on) {
      state.live.enabled = !!on;
      if (state.live.timer) { clearInterval(state.live.timer); state.live.timer = null; }
      if (!state.live.enabled) {
        state.live.status = 'off';
        state.live.data = null;
      } else {
        state.live.status = 'connecting';
        state.live.buffsOpen = true;
        state.live.settingsOpen = true;
        pollLiveSyncOnce();
        state.live.timer = setInterval(pollLiveSyncOnce, 1500);
      }
      updateLiveSyncBtnUi();
      renderAll();
    }

    if (liveSyncBtn) {
      liveSyncBtn.addEventListener('click', () => setLiveSyncEnabled(!state.live.enabled));
    }

    function getActiveBuffEntries() {
      const f = state.field;
      const ft = f.turns || {};
      const entries = [];
      if (f.weather) entries.push({ id: 'weather', kind: 'global', label: adapter.localizeWeather(f.weather), turns: ft.weather ?? 5, hasTurns: true });
      if (f.terrain) entries.push({ id: 'terrain', kind: 'global', label: adapter.localizeTerrain(f.terrain), turns: ft.terrain ?? 5, hasTurns: true });
      if (f.isTrickRoom) entries.push({ id: 'isTrickRoom', kind: 'global', label: T('field.trick_room'), turns: ft.isTrickRoom ?? 5, hasTurns: true });
      if (f.isGravity) entries.push({ id: 'isGravity', kind: 'global', label: T('field.gravity'), turns: ft.isGravity ?? 5, hasTurns: true });
      if (f.isMagicRoom) entries.push({ id: 'isMagicRoom', kind: 'global', label: T('field.magic_room'), turns: ft.isMagicRoom ?? 5, hasTurns: true });
      const addSide = (pfx, tag) => {
        if (f[pfx + 'Reflect']) entries.push({ id: pfx + 'Reflect', kind: pfx, label: `${tag} · ${T('field.reflect')}`, turns: ft[pfx + 'Reflect'] ?? 5, hasTurns: true });
        if (f[pfx + 'LightScreen']) entries.push({ id: pfx + 'LightScreen', kind: pfx, label: `${tag} · ${T('field.light_screen')}`, turns: ft[pfx + 'LightScreen'] ?? 5, hasTurns: true });
        if (f[pfx + 'AuroraVeil']) entries.push({ id: pfx + 'AuroraVeil', kind: pfx, label: `${tag} · ${T('field.aurora_veil')}`, turns: ft[pfx + 'AuroraVeil'] ?? 5, hasTurns: true });
        if (f[pfx + 'Tailwind']) entries.push({ id: pfx + 'Tailwind', kind: pfx, label: `${tag} · ${T('field.tailwind')}`, turns: ft[pfx + 'Tailwind'] ?? 4, hasTurns: true });
        if (f[pfx + 'SR']) entries.push({ id: pfx + 'SR', kind: pfx, label: `${tag} · ${T('field.stealth_rock')}`, turns: null, hasTurns: false });
        if (f[pfx + 'Spikes'] > 0) entries.push({ id: pfx + 'Spikes', kind: pfx, label: `${tag} · ${T('field.spikes')} ×${f[pfx + 'Spikes']}`, turns: null, hasTurns: false });
      };
      addSide('p1', T('calc.your_side'));
      addSide('p2', T('calc.foe_side'));
      return entries;
    }

    function renderCenterExtrasHtml() {
      const buffs = getActiveBuffEntries();
      const buffsBody = state.live.buffsOpen
        ? `<div class="c-acc-body">
            ${buffs.length
              ? `<div class="c-buff-list">${buffs.map((b) => `
                  <div class="c-buff-row kind-${b.kind}">
                    <span class="c-buff-name">${esc(b.label)}</span>
                    ${b.hasTurns ? `<input class="c-input c-buff-t" type="number" min="1" max="9" value="${b.turns}" data-buff-turn="${b.id}" title="${esc(T('calc.bd_turns'))}">` : `<span class="c-buff-inf">∞</span>`}
                    <button type="button" class="c-buff-rm" data-buff-rm="${b.id}" aria-label="Remove">×</button>
                  </div>`).join('')}</div>`
              : `<div class="c-acc-empty">${esc(T('calc.no_active_buffs'))}</div>`}
          </div>`
        : '';

      const buffsAcc = `
        <div class="c-center-acc">
          <button type="button" class="c-acc-head" data-live-acc="buffsOpen" aria-expanded="${state.live.buffsOpen}">
            <span>${state.live.buffsOpen ? '▾' : '▸'} ${esc(T('calc.active_buffs'))}</span>
            <span class="c-bd-count">${buffs.length}</span>
          </button>
          ${buffsBody}
        </div>`;

      let liveSettingsAcc = '';
      if (state.live.enabled) {
        const stLbl = state.live.status === 'live' ? T('calc.live_st_live')
          : state.live.status === 'demo' ? T('calc.live_st_demo')
          : state.live.status === 'offline' ? T('calc.live_st_offline')
          : T('calc.live_st_connecting');
        const settingsBody = state.live.settingsOpen
          ? `<div class="c-acc-body">
              <div class="c-live-st-row">
                <span class="c-live-st-txt status-${state.live.status}">${esc(stLbl)}</span>
                <button type="button" class="c-chip" id="c-live-demo" aria-pressed="${state.live.status === 'demo'}">${esc(T('calc.live_demo'))}</button>
              </div>
              <div class="c-live-toggles">
                <button type="button" class="c-btn" id="c-live-sync-team"${(state.live.party?.length || state.live.data?.playerParty?.length) ? '' : ' disabled'}>${esc(T('calc.live_sync_team'))}</button>
                <button type="button" class="c-chip" data-live-opt="autoHp" aria-pressed="${state.live.autoHp}">${esc(T('calc.live_auto_hp'))}</button>
                <button type="button" class="c-chip" data-live-opt="autoField" aria-pressed="${state.live.autoField}">${esc(T('calc.live_auto_field'))}</button>
                <button type="button" class="c-chip" data-live-opt="autoStats" aria-pressed="${state.live.autoStats}">${esc(T('calc.live_auto_stats'))}</button>
              </div>
            </div>`
          : '';
        liveSettingsAcc = `
          <div class="c-center-acc c-live-acc">
            <button type="button" class="c-acc-head" data-live-acc="settingsOpen" aria-expanded="${state.live.settingsOpen}">
              <span>${state.live.settingsOpen ? '▾' : '▸'} ${esc(T('calc.live_settings'))}</span>
            </button>
            ${settingsBody}
          </div>`;
      }

      return buffsAcc + liveSettingsAcc;
    }

    const BD_FIELD_EFFECTS = [
      'field.sun', 'field.rain', 'field.sandstorm', 'field.hail', 'field.snow',
      'field.electric_terrain', 'field.grassy_terrain', 'field.misty_terrain', 'field.psychic_terrain',
      'field.reflect', 'field.light_screen', 'field.aurora_veil', 'field.tailwind',
      'field.trick_room', 'field.gravity', 'field.stealth_rock', 'field.spikes',
    ];

    function ensureActiveBreakdownGroup() {
      const bd = state.breakdown;
      const oppSlot = state.oppMode === 'trainer' ? state.oppActiveIdx : null;
      const rec = adapter.monByKey.get(state.p2.key) || adapter.speciesList[0];
      let grp = bd.groups.find((g) =>
        !g.ko && (oppSlot !== null ? g.oppSlot === oppSlot : g.oppKey === state.p2.key)
      );
      if (!grp) {
        grp = {
          id: bd.nextGroupId++,
          oppSlot,
          oppKey: state.p2.key,
          oppName: rec.locName,
          oppLevel: state.p2.level,
          oppSprite: rec.sprite || '',
          ko: oppSlot !== null && state.oppFainted.has(oppSlot),
          collapsed: false,
          turns: [],
        };
        bd.groups.push(grp);
      }
      return grp;
    }

    function syncBreakdownKo(slot, isKo) {
      const bd = state.breakdown;
      const grp = bd.groups.find((g) => g.oppSlot === slot);
      if (grp) {
        grp.ko = isKo;
        if (isKo) grp.collapsed = true;
      }
    }

    function getLastBreakdownTurn() {
      const groups = state.breakdown.groups;
      for (let i = groups.length - 1; i >= 0; i--) {
        const ts = groups[i].turns;
        if (ts.length) return ts[ts.length - 1];
      }
      return null;
    }

    function addBreakdownTurn(groupId) {
      if (adapter.needsTrainerInput(state.p2)) return;
      const bd = state.breakdown;
      const prevTurn = getLastBreakdownTurn();
      const carriedEffects = [];
      if (prevTurn && Array.isArray(prevTurn.effects)) {
        for (const fx of prevTurn.effects) {
          const raw = String(fx.turns || '').trim();
          if (!raw || raw === '∞') {
            carriedEffects.push({ key: fx.key, turns: raw });
          } else {
            const n = parseInt(raw, 10);
            if (Number.isFinite(n) && n > 1) {
              carriedEffects.push({ key: fx.key, turns: String(n - 1) });
            }
          }
        }
      }
      const grp = bd.groups.find((g) => g.id === groupId) || ensureActiveBreakdownGroup();
      const p1Rec = adapter.monByKey.get(state.p1.key) || adapter.speciesList[0];
      const p2Calc = adapter.buildCalcPokemon(state.p2);
      const hpVal = view.hpDisplay === 'flat'
        ? String(p2Calc.originalCurHP)
        : `${state.p2.curHpPct}%`;
      const turn = {
        id: bd.nextTurnId++,
        num: ++bd.turnCounter,
        myMon: p1Rec.locName,
        myMove: '',
        oppMove: '',
        oppHp: hpVal,
        effects: carriedEffects,
      };
      grp.turns.push(turn);
      grp.collapsed = false;
      bd.selectedTurnId = turn.id;
    }

    function findBreakdownTurn(turnId) {
      for (const g of state.breakdown.groups) {
        const t = g.turns.find((x) => x.id === turnId);
        if (t) return { grp: g, turn: t };
      }
      return null;
    }

    const TRASH_SVG = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>`;

    function renderBreakdownHtml() {
      const bd = state.breakdown;
      const sideMode = isBreakdownSideMode();
      const totalTurns = bd.groups.reduce((acc, g) => acc + g.turns.length, 0);
      const p1MoveOpts = (state.p1.moves || []).filter(Boolean).map((m) => adapter.localizeMoveName(m));
      const p2MoveOpts = (state.p2.moves || []).filter(Boolean).map((m) => adapter.localizeMoveName(m));
      const useTeamSelect = state.p1Mode === 'save' && state.myTeam.length > 0;
      const teamNames = useTeamSelect
        ? [...new Set(state.myTeam.map((m) => (adapter.monByKey.get(m.key) || adapter.speciesList[0]).locName))]
        : [];

      if (!view.bdOpen && sideMode) {
        return `
          <aside class="c-bd-rail">
            <button type="button" class="c-bd-rail-btn" id="c-bd-toggle" aria-expanded="false" title="${esc(T('calc.bd_title'))}">
              <span class="c-bd-rail-arrow">▸</span>
              <span class="c-bd-rail-lbl">${esc(T('calc.bd_title'))}</span>
              ${totalTurns ? `<span class="c-bd-count">${totalTurns}</span>` : ''}
            </button>
          </aside>`;
      }

      const headerHtml = `
        <div class="c-bd-head">
          <button type="button" class="c-bd-toggle" id="c-bd-toggle" aria-expanded="${view.bdOpen}">
            <span>${view.bdOpen ? (sideMode ? '◂' : '▾') : '▸'} ${esc(T('calc.bd_title'))}</span>
            <span class="c-bd-count">${totalTurns}</span>
          </button>
          <div class="c-chips">
            ${view.bdOpen ? `
              <button type="button" class="c-chip" id="c-bd-add-now">+ ${esc(T('calc.bd_add_turn'))}</button>
              <button type="button" class="c-chip" id="c-bd-reset">${esc(T('calc.bd_reset'))}</button>
            ` : ''}
          </div>
        </div>`;

      if (!view.bdOpen) {
        return `<section class="c-bd-panel collapsed">${headerHtml}</section>`;
      }

      const koSquares = bd.groups.filter((g) => g.ko && g.collapsed);
      const visibleGroups = bd.groups.filter((g) => !(g.ko && g.collapsed));

      const koStripHtml = koSquares.length
        ? `<div class="c-bd-ko-strip">${koSquares.map((g) => `
            <button type="button" class="c-bd-ko-sq" data-bd-tog-grp="${g.id}" title="${esc(g.oppName)} Lv${g.oppLevel} (${g.turns.length}t) — KO">
              ${g.oppSprite ? `<img src="${esc(g.oppSprite)}" alt="">` : `<span>${esc(g.oppName.slice(0, 3))}</span>`}
              <span class="c-bd-ko-sq-tag">KO</span>
            </button>`).join('')}</div>`
        : '';

      const renderMyMonField = (t) => {
        if (useTeamSelect) {
          const opts = teamNames.includes(t.myMon) ? teamNames : [t.myMon, ...teamNames].filter(Boolean);
          return `<select class="c-select c-bd-mon-sel" data-bd-t="${t.id}" data-bd-f="myMon" aria-label="${esc(T('calc.your_pokemon'))}">${opts.map((n) => `<option value="${esc(n)}"${n === t.myMon ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
        }
        return `<input class="c-input c-bd-mon-inp" value="${esc(t.myMon)}" data-bd-t="${t.id}" data-bd-f="myMon" placeholder="${esc(T('calc.your_pokemon'))}">`;
      };

      const groupsHtml = visibleGroups.length
        ? visibleGroups.map((g) => {
            const idxNum = bd.groups.indexOf(g) + 1;
            const turnsHtml = g.collapsed ? '' : `
              <div class="c-bd-turns">
                ${g.turns.map((t) => {
                  const isSel = bd.selectedTurnId === t.id;
                  const fxHtml = t.effects.map((fx, fi) =>
                    `<span class="c-bd-fx">${esc(T(fx.key))}${fx.turns ? ` (${esc(fx.turns)}t)` : ''}<button type="button" data-bd-rm-fx="${t.id}:${fi}" aria-label="Remove">×</button></span>`
                  ).join('');
                  return `
                    <div class="c-bd-turn${isSel ? ' selected' : ''}" data-bd-sel-turn="${t.id}">
                      <div class="c-bd-turn-top">
                        <button type="button" class="c-bd-tnum" data-bd-sel-turn="${t.id}" title="${esc(T('calc.bd_select_turn'))}">T${t.num}</button>
                        ${renderMyMonField(t)}
                        <input class="c-input c-bd-hp" value="${esc(t.oppHp)}" data-bd-t="${t.id}" data-bd-f="oppHp" placeholder="${esc(T('calc.bd_opp_hp'))}">
                        <button type="button" class="c-bd-del" data-bd-del-turn="${g.id}:${t.id}" title="${esc(T('calc.bd_del_turn'))}" aria-label="${esc(T('calc.bd_del_turn'))}">${TRASH_SVG}</button>
                      </div>
                      <div class="c-bd-turn-moves">
                        <input class="c-input c-bd-mv" list="dl-bd-p1mv" value="${esc(t.myMove)}" data-bd-t="${t.id}" data-bd-f="myMove" placeholder="${esc(T('calc.bd_my_move'))}">
                        <input class="c-input c-bd-mv" list="dl-bd-p2mv" value="${esc(t.oppMove)}" data-bd-t="${t.id}" data-bd-f="oppMove" placeholder="${esc(T('calc.bd_opp_move'))}">
                      </div>
                      ${fxHtml ? `<div class="c-bd-fx-row">${fxHtml}</div>` : ''}
                    </div>`;
                }).join('')}
                <button type="button" class="c-chip c-bd-add-btn" data-bd-add-turn="${g.id}">+ ${esc(T('calc.bd_add_turn'))}</button>
              </div>`;
            return `
              <div class="c-bd-group${g.ko ? ' is-ko' : ''}">
                <div class="c-bd-ghead" data-bd-tog-grp="${g.id}">
                  <span class="c-bd-caret">${g.collapsed ? '▸' : '▾'}</span>
                  ${g.oppSprite ? `<img src="${esc(g.oppSprite)}" alt="">` : ''}
                  <span class="c-bd-gname">#${idxNum} · ${esc(g.oppName)} <small>Lv${g.oppLevel}</small></span>
                  <span class="c-bd-gmeta">${g.turns.length}t</span>
                  ${g.ko ? `<span class="c-bd-ko-tag">KO</span>` : ''}
                </div>
                ${turnsHtml}
              </div>`;
          }).join('')
        : (!koSquares.length ? `<div class="c-bd-empty">${esc(T('calc.bd_empty'))}</div>` : '');

      const selInfo = findBreakdownTurn(bd.selectedTurnId);
      const fxOpts = BD_FIELD_EFFECTS.map((k) =>
        `<option value="${k}"${bd.fxPick === k ? ' selected' : ''}>${esc(T(k))}</option>`
      ).join('');
      const fxBoxHtml = `
        <div class="c-bd-fx-panel">
          <div class="c-sublbl">${selInfo ? esc(T('calc.bd_fx_for_turn', { n: selInfo.turn.num })) : esc(T('calc.bd_fx_pick_turn'))}</div>
          <div class="c-bd-fx-form">
            <select class="c-select" id="c-bd-fx-sel"${selInfo ? '' : ' disabled'}>${fxOpts}</select>
            <input class="c-input c-bd-fx-turns" id="c-bd-fx-turns" value="${esc(bd.fxTurns)}" placeholder="${esc(T('calc.bd_turns'))}"${selInfo ? '' : ' disabled'}>
            <button type="button" class="c-btn primary" id="c-bd-fx-add"${selInfo ? '' : ' disabled'}>+ ${esc(T('calc.bd_add_fx'))}</button>
          </div>
        </div>`;

      return `
        <section class="c-bd-panel open pos-${sideMode ? 'side' : 'bottom'}">
          ${headerHtml}
          <div class="c-bd-body">
            <div class="c-bd-list">${koStripHtml}${groupsHtml}</div>
            ${fxBoxHtml}
          </div>
          <datalist id="dl-bd-p1mv">${p1MoveOpts.map((m) => `<option value="${esc(m)}"></option>`).join('')}</datalist>
          <datalist id="dl-bd-p2mv">${p2MoveOpts.map((m) => `<option value="${esc(m)}"></option>`).join('')}</datalist>
        </section>`;
    }

    function renderAll() {
      const { p1Calc, p2Calc, p1Spe, p2Spe, r1, r2, aiRows, oppMoveHints } = computeAllCalcs();
      const p1Rec = adapter.monByKey.get(state.p1.key) || adapter.speciesList[0];
      const p2Rec = adapter.monByKey.get(state.p2.key) || adapter.speciesList[0];

      const isTR = state.field.isTrickRoom;
      const p1Faster = isTR ? (p1Spe < p2Spe) : (p1Spe > p2Spe);
      const p2Faster = isTR ? (p2Spe < p1Spe) : (p2Spe > p1Spe);
      const spdCls1 = p1Spe === p2Spe ? 'tie' : p1Faster ? 'fast' : 'slow';
      const spdCls2 = p1Spe === p2Spe ? 'tie' : p2Faster ? 'fast' : 'slow';

      const pctClass = (maxPct, seesKo) => (seesKo || maxPct >= 100) ? 'ohko' : maxPct >= 50 ? 'twohko' : 'low';
      const isFlatDmg = view.dmgDisplay === 'flat';
      const fmtRange = (sum) => isFlatDmg
        ? `${sum.min}–${sum.max}`
        : `${sum.minPct.toFixed(1)}–${sum.maxPct.toFixed(1)}%`;
      const mvRowHtml = (side, arr) => arr.map((r) => {
        const sel = state.selectedCalc.side === side && state.selectedCalc.moveIdx === r.idx;
        const maxP = r.normal ? r.normal.maxPct : 0;
        const defCurHp = side === 'p1' ? (p2Calc.originalCurHP || p2Calc.maxHP()) : (p1Calc.originalCurHP || p1Calc.maxHP());
        const hint = side === 'p2' ? (oppMoveHints[r.idx] || {}) : {};
        const seesKo = !!(r.normal && r.normal.max > 0 && (hint.seesKo || r.normal.max >= defCurHp));
        let dmgTxt = '—';
        if (!r.empty && r.normal) {
          dmgTxt = fmtRange(r.normal);
          if (view.showCrit && r.crit && r.crit.max > 0) {
            dmgTxt += ` / ${fmtRange(r.crit)}`;
          }
        }
        const forcedBadge = hint.forcedUse
          ? `<span class="c-forced-badge" title="${esc(T('calc.forced_use_tip'))}">#forced use</span>`
          : '';
        return `<button type="button" class="c-mv-btn${sel ? ' selected' : ''}" data-pick-calc="${side}:${r.idx}"><span class="c-mv-lbl">${esc(r.label)}${forcedBadge}</span><span class="pct ${pctClass(maxP, seesKo)}">${dmgTxt}</span></button>`;
      }).join('');

      const activeDetail = (state.selectedCalc.side === 'p1' ? r1 : r2)[state.selectedCalc.moveIdx] || r1[0];
      const teamCls = view.teamLayout === 'vertical' ? 'vert' : 'horiz';

      // LEFT: Editable 6-slot Team + Collapsible Icon Box
      let leftTeamBoxHtml = '';
      if (state.p1Mode === 'save') {
        if (!saveData || (!saveData.party.length && !saveData.boxes.length)) {
          leftTeamBoxHtml = `
            <div class="c-team-wrap">
              <div class="c-sublbl">${esc(T('calc.no_save_yet'))}</div>
              <div>
                <a class="c-btn primary" href="../index.html#profile">${esc(T('calc.import_profile'))}</a>
              </div>
            </div>`;
        } else {
          // Ensure up to 6 slots (at least as many as myTeam, up to 6)
          const slotsHtml = state.myTeam.map((m, idx) => {
            const rec = adapter.monByKey.get(m.key) || adapter.speciesList[0];
            const isAct = idx === state.myActiveIdx;
            if (teamCls === 'vert') {
              return `
                <button type="button" class="c-slot-card${isAct ? ' active' : ''}" data-my-slot="${idx}">
                  ${rec.sprite ? `<img src="${esc(rec.sprite)}" alt="">` : ''}
                  <div class="c-slot-info">
                    <span class="c-slot-name">${esc(rec.locName)}</span>
                    <span class="c-slot-sub">Lv${m.level} · ${esc(adapter.localizeAbilityName(m.ability))}</span>
                  </div>
                </button>`;
            }
            return `
              <button type="button" class="c-slot-card${isAct ? ' active' : ''}" data-my-slot="${idx}" title="${esc(rec.locName)} Lv${m.level}">
                ${rec.sprite ? `<img src="${esc(rec.sprite)}" alt="">` : ''}
                <span class="c-slot-name">${esc(rec.locName)}</span>
                <span class="c-slot-sub">Lv${m.level}</span>
              </button>`;
          }).join('');

          const inTeamUids = new Set(state.myTeam.map((m) => m._uid).filter(Boolean));
          let boxDrawerHtml = '';
          if (state.boxOpen) {
            const bf = state.boxFilter.trim().toLowerCase();
            const allBoxPool = [
              ...saveData.party.map((m, i) => ({ m, uid: 'party:' + i })),
              ...saveData.boxes.map((m, i) => ({ m, uid: 'box:' + i })),
            ];
            const iconsHtml = allBoxPool.map(({ m, uid }) => {
              const rec = adapter.monByKey.get(m.key) || adapter.speciesList[0];
              if (bf && !rec.locName.toLowerCase().includes(bf) && !rec.enName.toLowerCase().includes(bf)) return '';
              const tip = `${rec.locName} · Lv${m.level} · ${adapter.localizeNature(m.nature)} · ${adapter.localizeAbilityName(m.ability)}${m.item ? ' · ' + adapter.localizeItemName(m.item) : ''}`;
              return `<button type="button" class="c-box-icon${inTeamUids.has(uid) ? ' in-team' : ''}" data-box-swap="${uid}" title="${esc(tip)}">${rec.sprite ? `<img src="${esc(rec.sprite)}" alt="">` : ''}<span>Lv${m.level}</span></button>`;
            }).join('');

            boxDrawerHtml = `
              <div class="c-box-drawer">
                <div class="c-team-bar-head">
                  <span class="c-box-hint">${esc(T('calc.swap_slot_hint'))} (#${state.myActiveIdx + 1})</span>
                  <button type="button" class="c-chip" id="c-reset-team">${esc(T('calc.reset_team'))}</button>
                </div>
                <input class="c-input" id="c-box-q" type="search" value="${esc(state.boxFilter)}" placeholder="${esc(T('calc.search_box'))}">
                <div class="c-box-grid">${iconsHtml}</div>
              </div>`;
          }

          leftTeamBoxHtml = `
            <div class="c-team-wrap">
              <div class="c-team-bar-head">
                <span class="c-sublbl">${esc(saveData.trainer || T('calc.party'))} · ${esc(T('calc.party'))} (${state.myTeam.length})</span>
                <button type="button" class="c-chip" id="c-toggle-box" aria-pressed="${state.boxOpen}">
                  ${state.boxOpen ? '▾ ' + esc(T('calc.hide_box')) : '▸ ' + esc(T('calc.show_box'))} (${saveData.boxes.length})
                </button>
              </div>
              <div class="c-team-slots ${teamCls}">${slotsHtml}</div>
              ${boxDrawerHtml}
            </div>`;
        }
      }

      // RIGHT: Opponent selector + Opponent Team (Horizontal single row OR Vertical AI list)
      let oppTopHtml = '';
      if (state.oppMode === 'trainer') {
        const reg = adapter.regions.find((r) => r.id === state.oppRegion) || adapter.regions[0];
        const sourceTrainers = adapter.getAllTrainers(getTrainerSource());
        const q = state.oppSearch.trim().toLowerCase();
        const filteredTrainers = q
          ? sourceTrainers.filter((t) =>
              t.displayName.toLowerCase().includes(q) || t.routeName.toLowerCase().includes(q)
            ).slice(0, 80)
          : null;

        const route = reg?.routes.find((r) => r.id === state.oppRouteId) || reg?.routes[0];
        const trList = filteredTrainers || (route ? route.trainers : []);
        const curTr = getCurrentTrainer();

        const regOpts = adapter.regions.map((r) => {
          const lbl = r.id === 'venues' ? T('calc.region_venues') : r.label;
          return `<option value="${r.id}"${r.id === state.oppRegion ? ' selected' : ''}>${esc(lbl)}</option>`;
        }).join('');
        const routeOpts = (reg?.routes || []).map((rt) =>
          `<option value="${rt.id}"${rt.id === (route?.id) ? ' selected' : ''}>${esc(rt.name)}${rt.weatherEffects.length ? ' [' + rt.weatherEffects.map((f) => T('field.' + f)).join(', ') + ']' : ''}</option>`
        ).join('');
        const trOpts = trList.map((t) =>
          `<option value="${t.uid}"${t.uid === state.oppTrainerUid ? ' selected' : ''}>${esc(filteredTrainers ? t.routeName + ' — ' + t.displayName : t.displayName)}</option>`
        ).join('');

        const showVariantBar = curTr && curTr.variants.length > 1 && !curTr.variants.some((v) => v.mode === 'challenge');
        const variantBar = showVariantBar
          ? `<div class="c-chips">${curTr.variants.map((v, vi) =>
              `<button type="button" class="c-chip" data-opp-var="${vi}" aria-pressed="${vi === state.oppVariantIdx}">${esc(v.label || ('#' + (vi + 1)))}</button>`
            ).join('')}</div>`
          : '';

        const oppSlotsHtml = aiRows.map((row) => {
          const rec = adapter.monByKey.get(row.monState.key) || adapter.speciesList[0];
          if (row.pending) {
            return '<div class="c-slot-card' + (row.active ? ' active' : '') + (row.fainted ? ' fainted' : '') +
              '" data-opp-slot="' + row.slot + '">' +
              (rec.sprite ? '<img src="' + esc(rec.sprite) + '" alt="">' : '') +
              '<span class="c-slot-name">' + esc(rec.locName) + '</span><button type="button" class="c-ko-btn" data-toggle-ko="' + row.slot + '">KO</button></div>';
          }
          const rankTxt = row.fainted ? 'KO' : row.active ? 'ON' : ('#' + row.orderRank);
          const rankCls = row.orderRank === 1 ? 'next1' : row.orderRank === 2 ? 'next2' : '';
          if (teamCls === 'vert') {
            return `
              <div class="c-slot-card${row.active ? ' active' : ''}${row.fainted ? ' fainted' : ''}" data-opp-slot="${row.slot}">
                <span class="c-ai-rank ${rankCls}">${rankTxt}</span>
                ${rec.sprite ? `<img src="${esc(rec.sprite)}" alt="">` : ''}
                <div class="c-slot-info">
                  <span class="c-slot-name">${esc(rec.locName)} <small style="color:var(--muted)">Lv${row.monState.level}</small></span>
                  <span class="c-slot-sub">${esc(row.bestMoveLocal)} · ${row.minPct.toFixed(0)}–${row.maxPct.toFixed(0)}%</span>
                </div>
                <span class="c-ai-score">${row.score} BP</span>
                <button type="button" class="c-ko-btn${row.fainted ? ' is-ko' : ''}" data-toggle-ko="${row.slot}">KO</button>
              </div>`;
          }
          // Horizontal single-row card matching Your Team row!
          const tip = `${rec.locName} Lv${row.monState.level} · AI: ${row.score} BP (${row.bestMoveLocal}, ${row.minPct.toFixed(0)}-${row.maxPct.toFixed(0)}%)`;
          return `
            <div class="c-slot-card${row.active ? ' active' : ''}${row.fainted ? ' fainted' : ''}" data-opp-slot="${row.slot}" title="${esc(tip)}">
              <div class="c-slot-top-row">
                <span class="c-ai-rank ${rankCls}">${rankTxt}</span>
                <button type="button" class="c-ko-btn${row.fainted ? ' is-ko' : ''}" data-toggle-ko="${row.slot}">KO</button>
              </div>
              ${rec.sprite ? `<img src="${esc(rec.sprite)}" alt="">` : ''}
              <span class="c-slot-name">${esc(rec.locName)}</span>
              <span class="c-slot-sub">Lv${row.monState.level} · ${row.score}BP</span>
            </div>`;
        }).join('');

        let oppTeamSectionHtml = '';
        if (state.oppLoading) {
          oppTeamSectionHtml = `<div class="c-team-wrap"><div class="c-status-msg">${esc(T('calc.loading_region'))}</div></div>`;
        } else if (curTr && curTr.isPool) {
          const curVar = curTr.variants[state.oppVariantIdx] || curTr.variants[0];
          const poolList = (curVar && ((curVar.pool && curVar.pool.length) ? curVar.pool : curVar.party)) || [];
          const inOppPoolSet = new Set(state.oppTeam.map((m) => m._poolIdx).filter((x) => x !== undefined));
          let poolDrawerHtml = '';
          if (state.oppPoolOpen) {
            const pf = state.oppPoolFilter.trim().toLowerCase();
            const poolIconsHtml = poolList.map((m, pi) => {
              const rec = adapter.monByKey.get(m.key) || adapter.speciesList[0];
              const mvsLoc = (m.moves || []).map((mv) => adapter.localizeMoveName(mv)).join(', ');
              const abLoc = adapter.localizeAbilityName(m.ability);
              const hay = `${rec.locName} ${rec.enName} ${m.item || ''} ${abLoc} ${mvsLoc}`.toLowerCase();
              if (pf && !hay.includes(pf)) return '';
              const tip = `${rec.locName} · Lv${m.level} · ${adapter.localizeNature(m.nature)} · ${abLoc}${m.item ? ' · ' + adapter.localizeItemName(m.item) : ''}${mvsLoc ? ' · ' + mvsLoc : ''}`;
              return `<button type="button" class="c-box-icon${inOppPoolSet.has(pi) ? ' in-team' : ''}" data-pool-swap="${pi}" title="${esc(tip)}">${rec.sprite ? `<img src="${esc(rec.sprite)}" alt="">` : ''}<span>Lv${m.level}</span></button>`;
            }).join('');
            poolDrawerHtml = `
              <div class="c-box-drawer">
                <div class="c-box-hint">${esc(T('calc.pool_hint'))} (#${state.oppActiveIdx + 1})</div>
                <input class="c-input" id="c-opp-pool-q" type="search" value="${esc(state.oppPoolFilter)}" placeholder="${esc(T('calc.search_box'))}">
                <div class="c-box-grid">${poolIconsHtml}</div>
              </div>`;
          }
          oppTeamSectionHtml = `
            <div class="c-team-wrap">
              <div class="c-team-bar-head">
                <span class="c-sublbl">${esc(T('calc.gen5_switch_ai'))} (${state.oppTeam.length}/6)</span>
                <div class="c-chips">
                  ${state.oppTeam.length < 6 ? `<button type="button" class="c-chip" id="c-add-opp-slot">${esc(T('calc.add_pool_slot'))}</button>` : ''}
                  <button type="button" class="c-chip" id="c-toggle-pool" aria-pressed="${state.oppPoolOpen}">
                    ${state.oppPoolOpen ? '▾ ' + esc(T('calc.hide_pool')) : '▸ ' + esc(T('calc.show_pool'))} (${poolList.length})
                  </button>
                </div>
              </div>
              <div class="c-team-slots ${teamCls}">${oppSlotsHtml}</div>
              ${poolDrawerHtml}
            </div>`;
        } else {
          oppTeamSectionHtml = `
            <div class="c-team-wrap">
              <span class="c-sublbl">${esc(T('calc.gen5_switch_ai'))}</span>
              <div class="c-team-slots ${teamCls}">${oppSlotsHtml}</div>
            </div>`;
        }

        oppTopHtml = `
          <div class="c-opp-selects">
            <input class="c-input full" id="c-opp-q" type="search" value="${esc(state.oppSearch)}" placeholder="${esc(T('calc.search_trainer'))}">
            <select class="c-select" id="c-opp-reg"${state.oppLoading ? ' disabled' : ''}>${regOpts}</select>
            <select class="c-select" id="c-opp-route"${filteredTrainers || state.oppLoading ? ' disabled' : ''}>${routeOpts}</select>
            <select class="c-select full" id="c-opp-tr"${state.oppLoading ? ' disabled' : ''}>${trOpts}</select>
          </div>
          ${variantBar}
          ${oppTeamSectionHtml}`;
      }

      // CENTER: Field Panel (Singles / Doubles / Triples + Standard & Primal Weathers + Terrains + Trick Room / Gravity / Magic Room)
      const romBadges = state.field.activeRomEffects.length
        ? `<div class="c-field-badges">${state.field.activeRomEffects.map((fx) => `<span class="c-fbadge">${esc(T('field.' + fx))}</span>`).join('')}</div>`
        : '';

      const weatherBtns = [
        ['', '—', false],
        ['Sun', T('field.sun'), false],
        ['Rain', T('field.rain'), false],
        ['Sand', T('field.sandstorm'), false],
        ['Hail', T('field.hail'), false],
        ['Snow', T('field.snow'), false],
        ['Harsh Sunshine', T('field.harsh_sun'), true],
        ['Heavy Rain', T('field.heavy_rain'), true],
        ['Strong Winds', T('field.strong_winds'), true],
      ].map(([v, l, isPrimal]) =>
        `<button type="button" class="c-chip${isPrimal ? ' primal-w' : ''}" data-f-weather="${v}" aria-pressed="${state.field.weather === v}">${esc(l)}</button>`
      ).join('');

      const terrainBtns = [
        ['', '—'],
        ['Electric', T('field.electric_terrain')],
        ['Grassy', T('field.grassy_terrain')],
        ['Misty', T('field.misty_terrain')],
        ['Psychic', T('field.psychic_terrain')],
      ].map(([v, l]) =>
        `<button type="button" class="c-chip" data-f-terrain="${v}" aria-pressed="${state.field.terrain === v}">${esc(l)}</button>`
      ).join('');

      const spikesBtns = (sideKey) => [0, 1, 2, 3].map((n) =>
        `<button type="button" class="c-chip" data-f-spikes="${sideKey}:${n}" aria-pressed="${state.field[sideKey] === n}">${n}</button>`
      ).join('');

      const isDoublesOrTriples = state.field.gameType !== 'Singles';
      const fmtBannerHtml = isDoublesOrTriples
        ? `<div class="c-fmt-banner">${esc(T('calc.spread_badge', {
            fmt: state.field.gameType === 'Doubles' ? T('calc.doubles') : T('calc.triples'),
            mult: state.field.singleTargetSpread ? '1.0×' : '0.75×',
          }))}</div>`
        : '';

      const doublesOptsHtml = isDoublesOrTriples
        ? `<div class="c-fgroup">
            <span class="c-sublbl">${esc(T('calc.doubles_triples_opts'))}</span>
            <div class="c-chips">
              <button type="button" class="c-chip" data-f-tog="singleTargetSpread" aria-pressed="${state.field.singleTargetSpread}">${esc(T('calc.single_target'))}</button>
            </div>
          </div>`
        : '';

      const sideExtrasHtml = (pfx) => isDoublesOrTriples
        ? `<label><input type="checkbox"${state.field[pfx + 'FriendGuard'] ? ' checked' : ''} data-f-chk="${pfx}FriendGuard"> ${esc(T('calc.friend_guard'))}</label>` +
          `<label><input type="checkbox"${state.field[pfx + 'Battery'] ? ' checked' : ''} data-f-chk="${pfx}Battery"> ${esc(T('calc.battery'))}</label>` +
          `<label><input type="checkbox"${state.field[pfx + 'PowerSpot'] ? ' checked' : ''} data-f-chk="${pfx}PowerSpot"> ${esc(T('calc.power_spot'))}</label>` +
          `<label><input type="checkbox"${state.field[pfx + 'FlowerGift'] ? ' checked' : ''} data-f-chk="${pfx}FlowerGift"> ${esc(T('calc.flower_gift'))}</label>`
        : '';

      const bdHtml = renderBreakdownHtml();
      const calcMainHtml = `
        ${fmtBannerHtml}
        <section class="c-results">
          <div class="c-res-card">
            <div class="c-res-head">
              <span><b>${esc(p1Rec.locName)}</b> → ${esc(p2Rec.locName)}</span>
              <span class="c-spd-badge ${spdCls1}">${esc(T('trainers.stat_spe'))}: ${p1Spe}</span>
            </div>
            <div class="c-mv-rows">${mvRowHtml('p1', r1)}</div>
          </div>
          <div class="c-res-card">
            <div class="c-res-head">
              <span><b>${esc(p2Rec.locName)}</b> → ${esc(p1Rec.locName)}</span>
              <span class="c-spd-badge ${spdCls2}">${esc(T('trainers.stat_spe'))}: ${p2Spe}</span>
            </div>
            <div class="c-mv-rows">${mvRowHtml('p2', r2)}</div>
          </div>
        </section>

        <section class="c-detail-bar">
          <div class="c-detail-main">${esc(p2Calc ? activeDetail?.headline || '—' : pendingLabel)}</div>
          <div class="c-detail-grid">
            ${activeDetail && !activeDetail.empty ? renderDamageLine(T('calc.normal_hit'), activeDetail.normal, false) : ''}
            ${activeDetail && !activeDetail.empty ? renderDamageLine(T('calc.crit_hit'), activeDetail.crit, true) : ''}
            ${renderCritChanceLine(activeDetail)}
            ${renderMultiHitAvgLine(activeDetail)}
          </div>
        </section>

        <section class="c-grid">
          <!-- LEFT: YOUR TEAM + COLLAPSIBLE ICON BOX + EDITOR -->
          <div class="c-panel">
            <div class="c-panel-head">
              <h2>${esc(T('calc.your_pokemon'))}</h2>
              <div class="c-chips">
                <button type="button" class="c-btn${state.p1Mode === 'save' ? ' active' : ''}" data-p1-mode="save">${esc(T('calc.team_box'))}</button>
                <button type="button" class="c-btn${state.p1Mode === 'custom' ? ' purple' : ''}" data-p1-mode="custom">${esc(T('calc.custom'))}</button>
              </div>
            </div>
            ${leftTeamBoxHtml}
            ${renderMonEditor('p1', state.p1, p1Calc)}
          </div>

          <!-- CENTER: FIXED-WIDTH FIELD PANEL -->
          <div class="c-panel">
            <div class="c-panel-head">
              <h2>${esc(T('calc.field'))}</h2>
              <div class="c-chips">
                <button type="button" class="c-chip" data-f-type="Singles" aria-pressed="${state.field.gameType === 'Singles'}">${esc(T('calc.singles'))}</button>
                <button type="button" class="c-chip" data-f-type="Doubles" aria-pressed="${state.field.gameType === 'Doubles'}">${esc(T('calc.doubles'))}</button>
                <button type="button" class="c-chip" data-f-type="Triples" aria-pressed="${state.field.gameType === 'Triples'}">${esc(T('calc.triples'))}</button>
              </div>
            </div>
            ${romBadges}
            ${doublesOptsHtml}
            <div class="c-fgroup">
              <span class="c-sublbl">${esc(T('calc.weather'))}</span>
              <div class="c-chips">${weatherBtns}</div>
            </div>
            <div class="c-fgroup">
              <span class="c-sublbl">${esc(T('calc.terrain'))}</span>
              <div class="c-chips">${terrainBtns}</div>
            </div>
            <div class="c-fgroup">
              <span class="c-sublbl">${esc(T('calc.global_effects'))}</span>
              <div class="c-chips">
                <button type="button" class="c-chip" data-f-tog="isTrickRoom" aria-pressed="${state.field.isTrickRoom}">${esc(T('field.trick_room'))}</button>
                <button type="button" class="c-chip" data-f-tog="isGravity" aria-pressed="${state.field.isGravity}">${esc(T('field.gravity'))}</button>
                <button type="button" class="c-chip" data-f-tog="isMagicRoom" aria-pressed="${state.field.isMagicRoom}">${esc(T('field.magic_room'))}</button>
              </div>
            </div>
            <div class="c-fgroup">
              <div class="c-sides">
                <div class="c-side-box">
                  <span class="c-sublbl">${esc(T('calc.your_side'))}</span>
                  <label><input type="checkbox"${state.field.p1Reflect ? ' checked' : ''} data-f-chk="p1Reflect"> ${esc(T('field.reflect'))}</label>
                  <label><input type="checkbox"${state.field.p1LightScreen ? ' checked' : ''} data-f-chk="p1LightScreen"> ${esc(T('field.light_screen'))}</label>
                  <label><input type="checkbox"${state.field.p1AuroraVeil ? ' checked' : ''} data-f-chk="p1AuroraVeil"> ${esc(T('field.aurora_veil'))}</label>
                  <label><input type="checkbox"${state.field.p1Tailwind ? ' checked' : ''} data-f-chk="p1Tailwind"> ${esc(T('field.tailwind'))}</label>
                  <label><input type="checkbox"${state.field.p1SR ? ' checked' : ''} data-f-chk="p1SR"> ${esc(T('field.stealth_rock'))}</label>
                  <label><input type="checkbox"${state.field.p1HelpingHand ? ' checked' : ''} data-f-chk="p1HelpingHand"> ${esc(T('field.helping_hand'))}</label>
                  ${sideExtrasHtml('p1')}
                  <div class="c-spikes-row"><span>${esc(T('field.spikes'))}</span><div class="c-chips">${spikesBtns('p1Spikes')}</div></div>
                </div>
                <div class="c-side-box">
                  <span class="c-sublbl">${esc(T('calc.foe_side'))}</span>
                  <label><input type="checkbox"${state.field.p2Reflect ? ' checked' : ''} data-f-chk="p2Reflect"> ${esc(T('field.reflect'))}</label>
                  <label><input type="checkbox"${state.field.p2LightScreen ? ' checked' : ''} data-f-chk="p2LightScreen"> ${esc(T('field.light_screen'))}</label>
                  <label><input type="checkbox"${state.field.p2AuroraVeil ? ' checked' : ''} data-f-chk="p2AuroraVeil"> ${esc(T('field.aurora_veil'))}</label>
                  <label><input type="checkbox"${state.field.p2Tailwind ? ' checked' : ''} data-f-chk="p2Tailwind"> ${esc(T('field.tailwind'))}</label>
                  <label><input type="checkbox"${state.field.p2SR ? ' checked' : ''} data-f-chk="p2SR"> ${esc(T('field.stealth_rock'))}</label>
                  <label><input type="checkbox"${state.field.p2HelpingHand ? ' checked' : ''} data-f-chk="p2HelpingHand"> ${esc(T('field.helping_hand'))}</label>
                  ${sideExtrasHtml('p2')}
                  <div class="c-spikes-row"><span>${esc(T('field.spikes'))}</span><div class="c-chips">${spikesBtns('p2Spikes')}</div></div>
                </div>
              </div>
            </div>
            ${renderCenterExtrasHtml()}
          </div>

          <!-- RIGHT: OPPONENT (TRAINER + GEN 5 AI OR CUSTOM) -->
          <div class="c-panel">
            <div class="c-panel-head">
              <h2>${esc(T('calc.opponent'))}</h2>
              <div class="c-chips">
                <button type="button" class="c-btn${state.oppMode === 'trainer' ? ' active' : ''}" data-opp-mode="trainer">${esc(T('calc.trainers_mode'))}</button>
                <button type="button" class="c-btn${state.oppMode === 'custom' ? ' purple' : ''}" data-opp-mode="custom">${esc(T('calc.custom'))}</button>
              </div>
            </div>
            ${oppTopHtml}
            ${renderMonEditor('p2', state.p2, p2Calc)}
          </div>
        </section>
      `;

      if (isBreakdownSideMode()) {
        if (view.bdOpen) {
          root.innerHTML = `<div class="c-bd-layout-side"><aside class="c-bd-col">${bdHtml}</aside><div class="c-calc-col">${calcMainHtml}</div></div>`;
        } else {
          root.innerHTML = `<div class="c-bd-layout-rail">${bdHtml}<div class="c-calc-col">${calcMainHtml}</div></div>`;
        }
      } else {
        root.innerHTML = `${calcMainHtml}${bdHtml}`;
      }
    }

    function buildMoveMenuHtml(monKey, query) {
      const choices = adapter.getMoveChoicesForMon
        ? adapter.getMoveChoicesForMon(monKey)
        : { learned: [], others: adapter.moveList || [] };
      const q = String(query || '').trim().toLowerCase();
      const matchFn = (m) => !q || m.locName.toLowerCase().includes(q) || m.enName.toLowerCase().includes(q);
      const learned = (choices.learned || []).filter(matchFn);
      const others = (choices.others || []).filter(matchFn);
      const renderOpt = (m) => {
        const bpTxt = m.bp ? `${m.bp} BP` : '—';
        const col = m.color || adapter.colours?.[m.typeIdx] || '#666';
        return (
          `<button type="button" class="c-mv-opt" data-mv-pick="${esc(m.enName)}">` +
            `<span class="c-mv-dot" style="background:${esc(col)}"></span>` +
            `<span class="c-mv-name">${esc(m.locName)}</span>` +
            `<span class="c-mv-bp">${esc(bpTxt)}</span>` +
          `</button>`
        );
      };
      let html = '';
      if (learned.length) {
        html += `<div class="c-mv-hdr">${esc(T('calc.pokedex_moves'))}</div>` + learned.map(renderOpt).join('');
      }
      if (others.length) {
        if (learned.length) html += `<div class="c-mv-div"></div>`;
        html += `<div class="c-mv-hdr">${esc(T('calc.other_moves'))}</div>` + others.map(renderOpt).join('');
      }
      return html || `<div class="c-mv-empty">—</div>`;
    }

    function buildSpeciesMenuHtml(query) {
      const q = String(query || '').trim().toLowerCase();
      const matches = q
        ? adapter.speciesList.filter((m) =>
            m.locName.toLowerCase().includes(q) ||
            m.enName.toLowerCase().includes(q) ||
            String(m.dex) === q
          )
        : adapter.speciesList;
      if (!matches.length) return `<div class="c-mv-empty">—</div>`;
      return matches.slice(0, 200).map((m) =>
        `<button type="button" class="c-sp-opt" data-sp-pick="${esc(m.k)}">` +
          (m.sprite ? `<img src="${esc(m.sprite)}" alt="" loading="lazy">` : '') +
          `<span class="c-sp-dex">#${m.dex}</span>` +
          `<span class="c-mv-name">${esc(m.locName)}</span>` +
        `</button>`
      ).join('');
    }

    function closeAllMoveMenus() {
      root.querySelectorAll('.c-mv-menu, .c-sp-menu').forEach((m) => { m.hidden = true; });
    }

    function openMoveMenu(inputEl, filterQuery) {
      closeAllMoveMenus();
      const wrap = inputEl.closest('.c-mv-combo');
      const menu = wrap?.querySelector('.c-mv-menu');
      if (!menu) return;
      const side = inputEl.dataset.ed;
      const mon = side === 'p1' ? state.p1 : state.p2;
      menu.innerHTML = buildMoveMenuHtml(mon.key, filterQuery);
      menu.hidden = false;
    }

    function openSpeciesMenu(inputEl, filterQuery) {
      closeAllMoveMenus();
      const wrap = inputEl.closest('.c-sp-combo');
      const menu = wrap?.querySelector('.c-sp-menu');
      if (!menu) return;
      menu.innerHTML = buildSpeciesMenuHtml(filterQuery);
      menu.hidden = false;
    }

    document.addEventListener('click', (ev) => {
      if (!ev.target.closest('.c-mv-combo') && !ev.target.closest('.c-sp-combo')) closeAllMoveMenus();
    });

    root.addEventListener('mousedown', (ev) => {
      if (ev.target.closest('.c-mv-opt') || ev.target.closest('.c-sp-opt')) ev.preventDefault();
    });

    root.addEventListener('focusin', (ev) => {
      const inp = ev.target.closest('.c-mv-input');
      if (inp) { openMoveMenu(inp, ''); return; }
      const spInp = ev.target.closest('.c-sp-input');
      if (spInp) { spInp.select(); openSpeciesMenu(spInp, ''); }
    });

    root.addEventListener('keydown', (ev) => {
      const spInp = ev.target.closest('.c-sp-input');
      if (spInp) {
        const side = spInp.dataset.ed;
        const mon = side === 'p1' ? state.p1 : state.p2;
        if (ev.key === 'Escape') {
          closeAllMoveMenus();
          const curRec = adapter.monByKey.get(mon.key);
          spInp.value = curRec ? curRec.locName : '';
          spInp.blur();
        } else if (ev.key === 'Enter') {
          ev.preventDefault();
          const wrap = spInp.closest('.c-sp-combo');
          const firstOpt = wrap?.querySelector('.c-sp-menu:not([hidden]) .c-sp-opt');
          const found = firstOpt
            ? adapter.monByKey.get(firstOpt.dataset.spPick)
            : findSpeciesByInput(spInp.value);
          if (found) {
            mon.key = found.k;
            delete mon._preMegaAbility;
            if (found.abilities[0]) mon.ability = adapter.abilById.get(found.abilities[0])?.enName || mon.ability;
            const primalW = adapter.PRIMAL_WEATHER_BY_ABILITY[mon.ability];
            if (primalW) state.field.weather = primalW;
            syncActiveMonToTeam(side);
          }
          closeAllMoveMenus();
          renderAll();
        }
        return;
      }
      const inp = ev.target.closest('.c-mv-input');
      if (!inp) return;
      const side = inp.dataset.ed;
      const idx = Number(inp.dataset.mvCombo);
      const mon = side === 'p1' ? state.p1 : state.p2;
      if (ev.key === 'Escape') {
        closeAllMoveMenus();
        inp.value = mon.moves[idx] ? adapter.localizeMoveName(mon.moves[idx]) : '';
        inp.blur();
      } else if (ev.key === 'Enter') {
        ev.preventDefault();
        if (side === 'p2' && state.oppMode === 'trainer') return;
        const wrap = inp.closest('.c-mv-combo');
        const firstOpt = wrap?.querySelector('.c-mv-menu:not([hidden]) .c-mv-opt');
        if (!inp.value.trim()) {
          mon.moves[idx] = '';
        } else if (firstOpt) {
          mon.moves[idx] = firstOpt.dataset.mvPick;
        } else {
          mon.moves[idx] = adapter.resolveMoveEnName(inp.value);
        }
        syncActiveMonToTeam(side);
        closeAllMoveMenus();
        renderAll();
      }
    });

    // Delegated click events
    root.addEventListener('click', (ev) => {
      const t = ev.target;

      const spOpt = t.closest('.c-sp-opt');
      if (spOpt) {
        const wrap = spOpt.closest('.c-sp-combo');
        const inp = wrap?.querySelector('.c-sp-input');
        const found = adapter.monByKey.get(spOpt.dataset.spPick);
        if (inp && found) {
          const side = inp.dataset.ed;
          const mon = side === 'p1' ? state.p1 : state.p2;
          mon.key = found.k;
          delete mon._preMegaAbility;
          if (found.abilities[0]) mon.ability = adapter.abilById.get(found.abilities[0])?.enName || mon.ability;
          const primalW = adapter.PRIMAL_WEATHER_BY_ABILITY[mon.ability];
          if (primalW) state.field.weather = primalW;
          syncActiveMonToTeam(side);
          closeAllMoveMenus();
          renderAll();
        }
        return;
      }

      const spInpClick = t.closest('.c-sp-input');
      if (spInpClick) {
        const menu = spInpClick.closest('.c-sp-combo')?.querySelector('.c-sp-menu');
        if (menu && menu.hidden) openSpeciesMenu(spInpClick, '');
        return;
      }

      const mvOpt = t.closest('.c-mv-opt');
      if (mvOpt) {
        const wrap = mvOpt.closest('.c-mv-combo');
        const inp = wrap?.querySelector('.c-mv-input');
        if (inp) {
          const side = inp.dataset.ed;
          if (side === 'p2' && state.oppMode === 'trainer') return;
          const idx = Number(inp.dataset.mvCombo);
          const mon = side === 'p1' ? state.p1 : state.p2;
          mon.moves[idx] = mvOpt.dataset.mvPick;
          syncActiveMonToTeam(side);
          closeAllMoveMenus();
          renderAll();
        }
        return;
      }

      const mvInp = t.closest('.c-mv-input');
      if (mvInp) {
        const menu = mvInp.closest('.c-mv-combo')?.querySelector('.c-mv-menu');
        if (menu && menu.hidden) openMoveMenu(mvInp, '');
        return;
      }

      const pc = t.closest('[data-pick-calc]');
      if (pc) {
        const [side, idx] = pc.dataset.pickCalc.split(':');
        state.selectedCalc = { side, moveIdx: Number(idx) };
        renderAll();
        return;
      }

      const morpBtn = t.closest('[data-morpeko]');
      if (morpBtn) {
        const [side, targetKey] = morpBtn.dataset.morpeko.split(':');
        const mon = side === 'p1' ? state.p1 : state.p2;
        if (adapter.monByKey.has(targetKey)) {
          mon.key = targetKey;
          syncActiveMonToTeam(side);
          renderAll();
        }
        return;
      }

      const megaBtn = t.closest('[data-mega]');
      if (megaBtn) {
        const [side, targetKey] = megaBtn.dataset.mega.split(':');
        toggleMegaForm(side, targetKey);
        return;
      }

      const p1m = t.closest('[data-p1-mode]');
      if (p1m) { state.p1Mode = p1m.dataset.p1Mode; renderAll(); return; }

      const opm = t.closest('[data-opp-mode]');
      if (opm) {
        state.oppMode = opm.dataset.oppMode;
        if (state.oppMode === 'trainer') loadTrainerIntoOpponent(getCurrentTrainer(), state.oppVariantIdx);
        renderAll();
        return;
      }

      if (t.closest('#c-toggle-box')) {
        state.boxOpen = !state.boxOpen;
        renderAll();
        return;
      }

      if (t.closest('#c-reset-team') && saveData) {
        state.myTeam = initMyTeamFromSave(saveData);
        state.myActiveIdx = 0;
        state.p1 = cloneMon(state.myTeam[0]);
        renderAll();
        return;
      }

      const mySlot = t.closest('[data-my-slot]');
      if (mySlot) {
        const idx = Number(mySlot.dataset.mySlot);
        if (state.myTeam[idx]) {
          syncActiveMonToTeam('p1');
          state.myActiveIdx = idx;
          state.p1 = cloneMon(state.myTeam[idx]);
          renderAll();
        }
        return;
      }

      const boxSwap = t.closest('[data-box-swap]');
      if (boxSwap && saveData) {
        const uid = boxSwap.dataset.boxSwap;
        const [kind, idxStr] = uid.split(':');
        const arr = kind === 'party' ? saveData.party : saveData.boxes;
        const picked = arr[Number(idxStr)];
        if (picked) {
          const fresh = { ...cloneMon(picked), _uid: uid };
          state.myTeam[state.myActiveIdx] = fresh;
          state.p1 = cloneMon(fresh);
          renderAll();
        }
        return;
      }

      if (t.closest('#c-toggle-pool')) {
        state.oppPoolOpen = !state.oppPoolOpen;
        renderAll();
        return;
      }

      if (t.closest('#c-add-opp-slot')) {
        if (state.oppTeam.length < 6) {
          syncActiveMonToTeam('p2');
          const base = cloneMon(state.oppTeam[state.oppActiveIdx] || state.p2);
          state.oppTeam.push(base);
          state.oppActiveIdx = state.oppTeam.length - 1;
          state.p2 = cloneMon(base);
          renderAll();
        }
        return;
      }

      const poolSwap = t.closest('[data-pool-swap]');
      if (poolSwap) {
        const pi = Number(poolSwap.dataset.poolSwap);
        const curTr = getCurrentTrainer();
        const curVar = curTr?.variants?.[state.oppVariantIdx] || curTr?.variants?.[0];
        const poolList = (curVar && ((curVar.pool && curVar.pool.length) ? curVar.pool : curVar.party)) || [];
        const picked = poolList[pi];
        if (picked) {
          const fresh = { ...scaleTrainerMon(picked), _poolIdx: pi };
          state.oppTeam[state.oppActiveIdx] = fresh;
          state.p2 = cloneMon(fresh);
          renderAll();
        }
        return;
      }

      const koBtn = t.closest('[data-toggle-ko]');
      if (koBtn) {
        ev.stopPropagation();
        const slot = Number(koBtn.dataset.toggleKo);
        let isNowKo = false;
        if (state.oppFainted.has(slot)) {
          state.oppFainted.delete(slot);
        } else {
          state.oppFainted.add(slot);
          isNowKo = true;
        }
        syncBreakdownKo(slot, isNowKo);
        renderAll();
        return;
      }

      const oppSlot = t.closest('[data-opp-slot]');
      if (oppSlot) {
        const slot = Number(oppSlot.dataset.oppSlot);
        if (state.oppTeam[slot]) {
          syncActiveMonToTeam('p2');
          state.oppActiveIdx = slot;
          state.p2 = cloneMon(state.oppTeam[slot]);
          if (view.bdOpen) ensureActiveBreakdownGroup();
          renderAll();
        }
        return;
      }

      if (t.closest('#c-bd-toggle')) {
        view.bdOpen = !view.bdOpen;
        if (view.bdOpen && !state.breakdown.groups.length) ensureActiveBreakdownGroup();
        applyViewClasses();
        renderAll();
        return;
      }
      const bdPosBtn = t.closest('[data-bd-pos]');
      if (bdPosBtn) {
        view.bdPos = bdPosBtn.dataset.bdPos === 'side' ? 'side' : 'bottom';
        saveViewPrefs(view);
        applyViewClasses();
        renderAll();
        return;
      }
      if (t.closest('#c-bd-add-now')) {
        const grp = ensureActiveBreakdownGroup();
        addBreakdownTurn(grp.id);
        renderAll();
        return;
      }
      if (t.closest('#c-bd-reset')) {
        state.breakdown.groups = [];
        state.breakdown.selectedTurnId = null;
        state.breakdown.turnCounter = 0;
        ensureActiveBreakdownGroup();
        renderAll();
        return;
      }
      const bdTogGrp = t.closest('[data-bd-tog-grp]');
      if (bdTogGrp) {
        const gid = Number(bdTogGrp.dataset.bdTogGrp);
        const grp = state.breakdown.groups.find((g) => g.id === gid);
        if (grp) { grp.collapsed = !grp.collapsed; renderAll(); }
        return;
      }
      const bdAddTurn = t.closest('[data-bd-add-turn]');
      if (bdAddTurn) {
        addBreakdownTurn(Number(bdAddTurn.dataset.bdAddTurn));
        renderAll();
        return;
      }
      const bdDelTurn = t.closest('[data-bd-del-turn]');
      if (bdDelTurn) {
        ev.stopPropagation();
        const [gid, tid] = bdDelTurn.dataset.bdDelTurn.split(':').map(Number);
        const grp = state.breakdown.groups.find((g) => g.id === gid);
        if (grp) {
          grp.turns = grp.turns.filter((x) => x.id !== tid);
          if (state.breakdown.selectedTurnId === tid) state.breakdown.selectedTurnId = null;
          renderAll();
        }
        return;
      }
      const bdRmFx = t.closest('[data-bd-rm-fx]');
      if (bdRmFx) {
        ev.stopPropagation();
        const [tid, fi] = bdRmFx.dataset.bdRmFx.split(':').map(Number);
        const found = findBreakdownTurn(tid);
        if (found) { found.turn.effects.splice(fi, 1); renderAll(); }
        return;
      }
      if (t.closest('#c-bd-fx-add')) {
        const found = findBreakdownTurn(state.breakdown.selectedTurnId);
        if (found) {
          const newFx = {
            key: state.breakdown.fxPick,
            turns: String(state.breakdown.fxTurns || '').trim(),
          };
          const existingIdx = found.turn.effects.findIndex((fx) => fx.key === newFx.key);
          if (existingIdx >= 0) found.turn.effects[existingIdx] = newFx;
          else found.turn.effects.push(newFx);
          renderAll();
        }
        return;
      }
      const bdSelTurn = t.closest('[data-bd-sel-turn]');
      if (bdSelTurn && !t.closest('input') && !t.closest('.c-bd-del') && !t.closest('[data-bd-rm-fx]')) {
        const tid = Number(bdSelTurn.dataset.bdSelTurn);
        if (state.breakdown.selectedTurnId !== tid) {
          state.breakdown.selectedTurnId = tid;
          renderAll();
        }
        return;
      }

      const oppVar = t.closest('[data-opp-var]');
      if (oppVar) {
        loadTrainerIntoOpponent(getCurrentTrainer(), Number(oppVar.dataset.oppVar));
        renderAll();
        return;
      }

      const oppDiff = t.closest('[data-opp-diff]');
      if (oppDiff) {
        state.oppDiff = oppDiff.dataset.oppDiff;
        const curTr = getCurrentTrainer();
        const nextVar = resolveVariantForDiff(curTr, state.oppVariantIdx, state.oppDiff);
        loadTrainerIntoOpponent(curTr, nextVar);
        renderAll();
        return;
      }

      const fw = t.closest('[data-f-weather]');
      if (fw) { state.field.weather = fw.dataset.fWeather; renderAll(); return; }
      const ft = t.closest('[data-f-terrain]');
      if (ft) { state.field.terrain = ft.dataset.fTerrain; renderAll(); return; }
      const ftype = t.closest('[data-f-type]');
      if (ftype) { state.field.gameType = ftype.dataset.fType; renderAll(); return; }
      const ftog = t.closest('[data-f-tog]');
      if (ftog) { state.field[ftog.dataset.fTog] = !state.field[ftog.dataset.fTog]; renderAll(); return; }
      const fsp = t.closest('[data-f-spikes]');
      if (fsp) {
        const [k, n] = fsp.dataset.fSpikes.split(':');
        state.field[k] = Number(n);
        renderAll();
        return;
      }

      const lAcc = t.closest('[data-live-acc]');
      if (lAcc) {
        const k = lAcc.dataset.liveAcc;
        state.live[k] = !state.live[k];
        renderAll();
        return;
      }
      const lOpt = t.closest('[data-live-opt]');
      if (lOpt) {
        const k = lOpt.dataset.liveOpt;
        state.live[k] = !state.live[k];
        applyLiveSyncData();
        renderAll();
        return;
      }
      if (t.closest('#c-live-sync-team')) {
        if (syncTeamFromLive()) renderAll();
        return;
      }
      if (t.closest('#c-live-demo')) {
        if (state.live.status === 'demo') {
          state.live.status = 'connecting';
          state.live.data = null;
          // Clear demo-applied field conditions when leaving Preview
          state.field.weather = '';
          state.field.terrain = '';
          state.field.isTrickRoom = false;
          state.field.p1AuroraVeil = false;
          state.field.p1Tailwind = false;
          state.field.p2SR = false;
          state.field.p2Spikes = 0;
          updateLiveSyncBtnUi();
          renderAll();
          pollLiveSyncOnce();
        } else {
          state.live.status = 'demo';
          state.live.data = buildDemoLiveData();
          applyLiveSyncData();
          updateLiveSyncBtnUi();
          renderAll();
        }
        return;
      }
      const bRm = t.closest('[data-buff-rm]');
      if (bRm) {
        const id = bRm.dataset.buffRm;
        if (id === 'weather') state.field.weather = '';
        else if (id === 'terrain') state.field.terrain = '';
        else if (id.endsWith('Spikes')) state.field[id] = 0;
        else state.field[id] = false;
        renderAll();
        return;
      }
    });

    root.addEventListener('change', async (ev) => {
      const el = ev.target;

      if (el.id === 'c-bd-fx-sel') { state.breakdown.fxPick = el.value; return; }
      if (el.id === 'c-bd-fx-turns') { state.breakdown.fxTurns = el.value; return; }
      if (el.dataset.buffTurn) {
        state.field.turns[el.dataset.buffTurn] = Math.max(1, Math.min(9, Number(el.value) || 1));
        return;
      }
      if (el.dataset.mhHits) {
        const v = Number(el.value) || 0;
        if (v > 0) state.multiHitOverride[el.dataset.mhHits] = v;
        else delete state.multiHitOverride[el.dataset.mhHits];
        renderAll();
        return;
      }
      if (el.dataset.bdT && el.dataset.bdF) {
        const found = findBreakdownTurn(Number(el.dataset.bdT));
        if (found) found.turn[el.dataset.bdF] = el.value;
        return;
      }

      if (el.id === 'c-opp-reg') {
        const newRegId = el.value;
        state.oppRegion = newRegId;
        state.oppSearch = '';
        const reg = adapter.regions.find((r) => r.id === newRegId);
        if (reg && !reg.loaded) {
          state.oppLoading = true;
          renderAll();
          try {
            await adapter.ensureRegionLoaded(newRegId);
          } finally {
            state.oppLoading = false;
          }
        }
        const loadedReg = adapter.regions.find((r) => r.id === state.oppRegion);
        const firstRt = loadedReg?.routes?.[0];
        if (firstRt) {
          state.oppRouteId = firstRt.id;
          if (firstRt.trainers[0]) loadTrainerIntoOpponent(firstRt.trainers[0], resolveVariantForDiff(firstRt.trainers[0], 0, state.oppDiff));
        }
        renderAll();
        return;
      }
      if (el.id === 'c-opp-route') {
        state.oppRouteId = el.value;
        state.oppSearch = '';
        const reg = adapter.regions.find((r) => r.id === state.oppRegion);
        const rt = reg?.routes.find((r) => r.id === state.oppRouteId);
        if (rt && rt.trainers[0]) {
          loadTrainerIntoOpponent(rt.trainers[0], resolveVariantForDiff(rt.trainers[0], 0, state.oppDiff));
        }
        renderAll();
        return;
      }
      if (el.id === 'c-opp-tr') {
        const tr = adapter.getAllTrainers(getTrainerSource()).find((x) => x.uid === el.value);
        if (tr) {
          loadTrainerIntoOpponent(tr, resolveVariantForDiff(tr, 0, state.oppDiff));
        }
        renderAll();
        return;
      }

      if (el.dataset.fChk) {
        state.field[el.dataset.fChk] = el.checked;
        renderAll();
        return;
      }

      const side = el.dataset.ed;
      if (!side) return;
      const mon = side === 'p1' ? state.p1 : state.p2;
      if (el.dataset.candidate && side === 'p2') {
        const id = Number(el.value);
        for (const member of state.oppTeam) {
          if (!member.candidates) continue;
          const selected = member.candidates.find(c => c.id === id);
          member.trainerId = selected?.id ?? null;
          member.nature = selected?.nature || '';
          member.ability = selected?.ability ||
            (member.assumedStats.ability ? '' : member.candidates[0].ability);
        }
        state.p2 = cloneMon(state.oppTeam[state.oppActiveIdx]);
        renderAll();
        return;
      }
      if (el.dataset.uniform) {
        mon.ivs.fill(el.value === '' ? null : Number(el.value));
        syncActiveMonToTeam(side);
        renderAll();
        return;
      }
      if (el.dataset.species) {
        const found = findSpeciesByInput(el.value);
        if (found) {
          mon.key = found.k;
          delete mon._preMegaAbility;
          if (found.abilities[0]) mon.ability = adapter.abilById.get(found.abilities[0])?.enName || mon.ability;
          const primalW = adapter.PRIMAL_WEATHER_BY_ABILITY[mon.ability];
          if (primalW) state.field.weather = primalW;
          syncActiveMonToTeam(side);
          renderAll();
        }
        return;
      }
      if (el.dataset.abil) {
        mon.ability = findAbilByInput(el.value);
        const primalW = adapter.PRIMAL_WEATHER_BY_ABILITY[mon.ability];
        if (primalW) state.field.weather = primalW;
        syncActiveMonToTeam(side);
        renderAll();
        return;
      }
      if (el.dataset.item) {
        mon.item = adapter.resolveItemEnName(el.value);
        if (adapter.syncFormForItem) adapter.syncFormForItem(mon);
        syncActiveMonToTeam(side);
        renderAll();
        return;
      }
      if (el.dataset.prop) {
        const p = el.dataset.prop;
        if (p === 'curHpFlat') {
          const calcPoke = adapter.buildCalcPokemon(mon);
          if (!calcPoke) return;
          const maxHp = Math.max(1, calcPoke.maxHP());
          const val = Math.max(1, Math.min(maxHp, Math.round(Number(el.value) || 1)));
          mon.curHpFlat = val;
          mon.curHpPct = Math.max(1, Math.min(100, Math.round((val / maxHp) * 100)));
        } else if (p === 'curHpPct') {
          const val = Math.max(1, Math.min(100, Number(el.value) || 1));
          mon.curHpPct = val;
          mon.curHpFlat = null;
        } else {
          mon[p] = p === 'level' ? Number(el.value) : el.value;
        }
        syncActiveMonToTeam(side);
        renderAll();
        return;
      }
      if (el.dataset.iv !== undefined) {
        mon.ivs[Number(el.dataset.iv)] = el.value === '' && mon.assumedStats?.ivs?.[Number(el.dataset.iv)] ? null : Math.max(0, Math.min(31, Number(el.value) || 0));
        syncActiveMonToTeam(side);
        renderAll();
        return;
      }
      if (el.dataset.ev !== undefined) {
        mon.evs[Number(el.dataset.ev)] = Math.max(0, Math.min(252, Number(el.value) || 0));
        syncActiveMonToTeam(side);
        renderAll();
        return;
      }
      if (el.dataset.boost) {
        mon.boosts[el.dataset.boost] = Number(el.value) || 0;
        syncActiveMonToTeam(side);
        renderAll();
        return;
      }
      if (el.dataset.mvCombo !== undefined) {
        if (side === 'p2' && state.oppMode === 'trainer') return;
        const idx = Number(el.dataset.mvCombo);
        if (!el.value.trim()) {
          mon.moves[idx] = '';
          syncActiveMonToTeam(side);
          renderAll();
        }
      }
    });

    // Live search inputs (preserve focus cleanly)
    let searchTimer = null;
    root.addEventListener('input', (ev) => {
      const el = ev.target;
      if (el.classList?.contains('c-sp-input')) {
        openSpeciesMenu(el, el.value);
        return;
      }
      if (el.classList?.contains('c-mv-input')) {
        openMoveMenu(el, el.value);
        return;
      }
      if (el.id === 'c-box-q' || el.id === 'c-opp-q' || el.id === 'c-opp-pool-q') {
        const id = el.id;
        const pos = el.selectionStart;
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => {
          if (id === 'c-box-q') state.boxFilter = el.value;
          if (id === 'c-opp-q') {
            state.oppSearch = el.value;
            const q = state.oppSearch.trim().toLowerCase();
            if (q) {
              const sourceTrainers = adapter.getAllTrainers(getTrainerSource());
              const hits = sourceTrainers.filter((t) =>
                t.displayName.toLowerCase().includes(q) || t.routeName.toLowerCase().includes(q)
              ).slice(0, 80);
              if (hits.length && !hits.some((t) => t.uid === state.oppTrainerUid)) {
                loadTrainerIntoOpponent(hits[0], resolveVariantForDiff(hits[0], 0, state.oppDiff));
              }
            }
          }
          if (id === 'c-opp-pool-q') state.oppPoolFilter = el.value;
          renderAll();
          const next = document.getElementById(id);
          if (next) { next.focus(); try { next.setSelectionRange(pos, pos); } catch {} }
        }, 120);
      }
    });

    renderTopDiff();
    renderAll();
  }

  boot();
})();
