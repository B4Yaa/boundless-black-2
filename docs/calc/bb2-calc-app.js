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
    const locale=['fr','en','it','es','ja'].indexOf(adapter.lang);
    const L={
      manual: ["Simulation", "Simulation", "Simulazione", "Simulación", "シミュレーション"][locale],
      connected: ["Live Sync connecté", "Live Sync connected", "Live Sync connesso", "Live Sync conectado", "Live Sync 接続中"][locale],
      waiting: ["En attente", "Waiting", "In attesa", "En espera", "待機中"][locale],
      off: ["Déconnecté", "Disconnected", "Disconnesso", "Desconectado", "未接続"][locale],
      error: ["Erreur", "Error", "Errore", "Error", "エラー"][locale],
      cancel: ["Annuler", "Cancel", "Annulla", "Cancelar", "キャンセル"][locale],
      disconnect: ["Déconnecter", "Disconnect", "Disconnetti", "Desconectar", "切断"][locale],
      manualNote: ["Suivi suspendu pour tester vos modifications.", "Updates paused while you try changes.", "Aggiornamenti sospesi durante la simulazione.", "Seguimiento en pausa para probar cambios.", "変更を試す間は同期を一時停止します。"][locale],
      experimental: ["Combat expérimental. ≈ Effet ou durée estimés à partir des PP. Vérifiez les échecs et les changements de tour.", "Experimental. ≈ Effects and durations estimated from PP. Check failed moves and turn changes.", "Sperimentale. ≈ Effetti e durata stimati dai PP. Controlla mosse fallite e cambi di turno.", "Experimental. ≈ Efectos y duración estimados a partir de PP. Comprueba fallos y cambios de turno.", "試験運用中。≈ はPPから推定した効果や残りターンです。技の失敗やターン経過を確認してください。"][locale],
      party: ["Équipe synchronisée · adversaire et terrain manuels.", "Team synced · manual opponent and field.", "Squadra sincronizzata · avversario e campo manuali.", "Equipo sincronizado · rival y campo manuales.", "手持ちを同期中。相手と場は手動設定です。"][locale],
      invite: ["Activez Live Sync pour suivre en temps réel votre équipe et, en combat compatible, les PV, les variations de stats et les changements de Pokémon. Lancez le compagnon Windows puis confirmez la connexion.", "Enable Live Sync to follow your team and, in supported battles, HP, stat changes and switches in real time. Run the Windows companion and confirm the connection.", "Attiva Live Sync per seguire in tempo reale la squadra e, nelle lotte compatibili, i PS, le variazioni delle statistiche e le sostituzioni. Avvia il programma per Windows e conferma la connessione.", "Activa Live Sync para seguir en tiempo real a tu equipo y, en combates compatibles, los PS, los cambios de estadísticas y las sustituciones. Inicia la aplicación de Windows y confirma la conexión.", "Live Sync を有効にすると、手持ちや対応バトルでの HP・能力ランク・交代をリアルタイムで確認できます。Windows 版アプリを起動し、接続を許可してください。"][locale],
      install: ["Télécharger pour Windows", "Download for Windows", "Scarica per Windows", "Descargar para Windows", "Windows 版をダウンロード"][locale],
      resume: ["Reprendre le suivi", "Resume sync", "Riprendi", "Reanudar", "同期を再開"][locale],
      partial: ["Données incomplètes · simulation manuelle", "Incomplete data · manual simulation", "Dati incompleti · simulazione manuale", "Datos incompletos · simulación manual", "データ不足・手動シミュレーション"][locale],
      accuracy:['Précision','Accuracy','Precisione','Precisión','命中率'][locale],
      evasion:['Esquive','Evasion','Elusione','Evasión','回避率'][locale],
      title: ["Conseils estimés", "Estimated outlook", "Consigli indicativi", "Consejos orientativos", "戦術の目安"][locale],
      note: ["PV hors critique si la capacité touche.", "HP on a non-critical hit.", "PS se la mossa va a segno senza brutto colpo.", "PS si el movimiento acierta sin crítico.", "命中時のダメージ（急所を除く）。"][locale],
      attack: ["Attaque", "Attack", "Attacco", "Ataque", "攻撃"][locale],
      risk: ["Risque de K.O. en restant", "Risk of fainting if you stay", "Rischio di KO se resti", "Riesgo de caer si te quedas", "居座ると倒される危険"][locale],
      threat: ["Menace principale", "Main threat", "Minaccia principale", "Amenaza principal", "要注意の技"][locale],
      first: ["Vous agissez en premier", "You move first", "Agisci per primo", "Actúas primero", "先手"][locale],
      last: ["L’adversaire agit en premier", "Opponent moves first", "L’avversario agisce per primo", "El rival actúa primero", "後手"][locale],
      tie: ["Égalité de vitesse", "Speed tie", "Parità di Velocità", "Empate de Velocidad", "同速"][locale],
      switch: ["Relais possible", "Switch option", "Cambio possibile", "Posible cambio", "交代候補"][locale],
      hazard: ["Entrée", "Entry", "Ingresso", "Entrada", "登場時"][locale],
      worst: ["Pire attaque", "Worst hit", "Colpo peggiore", "Peor golpe", "最大被ダメージ"][locale],
      immune: ["Immunité", "Immune", "Immune", "Inmune", "無効"][locale],
      resist: ["Résistance", "Resists", "Resiste", "Resiste", "半減以下"][locale],
      setup: ["Placement possible", "Setup option", "Potenziamento", "Potenciación", "積み技候補"][locale],
      heal: ["Soin possible", "Recovery option", "Cura possibile", "Curación posible", "回復候補"][locale],
      revenge: ["Riposte possible après K.O.", "Possible revenge KO", "Possibile risposta dopo il KO", "Posible respuesta tras el KO", "交代後の反撃に注意"][locale],
      flags: ["Masque IA du dresseur", "Trainer AI flags", "Flag IA Allenatore", "Máscara de IA del Entrenador", "トレーナーの AI フラグ"][locale],
      pivot: ["Pivot possible", "Possible pivot", "Cambio possibile", "Cambio posible", "交代の可能性"][locale],
      double: ["Duo · choisissez un actif par camp. Seul ce duel est évalué.", "Doubles · pick one active per side. Only that matchup is evaluated.", "Doppio · scegli un attivo per lato. Si valuta solo quel confronto.", "Doble · elige un activo por bando. Solo se evalúa ese duelo.", "ダブルでは両側から場の1匹ずつを選んでください。その対面のみを計算します。"][locale],
      out: ["K.O. · en attente du remplacement", "Fainted · waiting for replacement", "KO · in attesa del cambio", "Fuera de combate · esperando relevo", "ひんし・交代待ち"][locale],
      priority: ["Priorité", "Priority", "Priorità", "Prioridad", "優先度"][locale],
      other: ["Autres possibilités", "Other options", "Altre opzioni", "Otras opciones", "その他の候補"][locale],
      uncertain: ["Dégâts indéterminés", "Damage unknown", "Danno incerto", "Daño desconocido", "ダメージ不明"][locale],
      watch: ["Choix adverse estimé", "Estimated opposing move", "Mossa avversaria stimata", "Movimiento rival estimado", "相手の技の予想"][locale],
      danger: ["K.O. possible avant votre action ou en riposte", "Possible KO before your move or in response", "Possibile KO prima della mossa o in risposta", "Posible KO antes de actuar o en respuesta", "先制か反撃で倒される可能性"][locale],
      unknown: ["Les valeurs manquantes sont simulées. Vérifiez la nature, les IV, les EV, la forme, le talent et l’objet.", "Missing data simulated. Check nature, IVs, EVs, form, ability and item.", "Dati mancanti simulati. Verifica natura, IV, EV, forma, abilità e strumento.", "Datos ausentes simulados. Revisa naturaleza, IV, EV, forma, habilidad y objeto.", "不明な値は仮定しています。性格・個体値・努力値・姿・特性・持ち物を確認してください。"][locale],
    };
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
    document.getElementById('dl-items').innerHTML = adapter.itemList.filter(n=>adapter.canonicalItem(n)===n).map((it) => {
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
        onField: [],
        buffsOpen: false,
        settingsOpen: true,
        autoHp: true,
        autoField: true,
        autoStats: true,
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
      if(opponent&&!paused)return;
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
      if (state.live.party)pauseLive();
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
      if(state.live.party)return;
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
        else if (state.oppDiff === 'challenge') c.level = adapter.normalizeLevel(m.level + d);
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
      for(const k of Object.keys(state.multiHitOverride))if(k.startsWith('p2:'))delete state.multiHitOverride[k];
      for(const k of ['Seeded','Protected','PowerTrick','Switching','StickyWeb','ToxicSpikes','Order'])delete state.field['p2'+k];
      delete state.field.p1Order;
      delete state.field.isWonderRoom;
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
        if (state.oppTeam.length) {
          state.p2 = cloneMon(state.oppTeam[0]);
          if(!state.field.weather&&!state.field.terrain)setEntryField(state.p2);
        }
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
      resetAbility(mon);
      setEntryField(mon);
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

    const matchupCache=new Map();
    // Build an ephemeral simulation. Never persist derived boosts in a party or save.
    function battleContext() {
      const field={...state.field}, combat={...state,field};
      const doubles=field.gameType!=='Singles';
      const gas=[state.p1,state.p2,...(doubles ? state.live.onField.flatMap(i=>[state.myTeam[i],state.oppTeam[i]]) : [])]
        .some(m=>m?.ability==='Neutralizing Gas'&&!m.liveKO);
      const partnerGas = doubles && [[state.myTeam,state.myActiveIdx],[state.oppTeam,state.oppActiveIdx]]
        .some(([team,idx])=>state.live.onField.some(i=>i!==idx && team[i]?.ability==='Neutralizing Gas'&&!team[i].liveKO));
      const auras={'Friend Guard':'FriendGuard','Power Spot':'PowerSpot',Battery:'Battery','Flower Gift':'FlowerGift'};
      const ruins={'Beads of Ruin':'isBeadsOfRuin','Sword of Ruin':'isSwordOfRuin',
        'Tablets of Ruin':'isTabletsOfRuin','Vessel of Ruin':'isVesselOfRuin'};
      for(const side of ['p1','p2']){
        const own=side==='p1', active=own?state.myActiveIdx:state.oppActiveIdx;
        const fromTeam=own?state.p1Mode==='save':state.oppMode==='trainer';
        const team=fromTeam?(own?state.myTeam:state.oppTeam):[state[side]];
        const idx=fromTeam?active:0;
        const out=(m,i)=>m.liveKO||m.partyKO||m.curHpFlat===0||(!own&&fromTeam&&state.oppFainted.has(i));
        const teamFainted=team.filter((m,i)=>i!==idx&&out(m,i)).length;
        const partners=doubles&&!gas&&fromTeam?team.filter((m,i)=>i!==idx&&state.live.onField.includes(i)&&!out(m,i)):[];
        for(const m of partners){
          const tag=auras[m.ability];
          if(tag && field[side+tag+'Override']!==false)field[side+tag]=true;
          if(ruins[m.ability])field[ruins[m.ability]]=true;
        }
        if(!doubles||gas)for(const tag of Object.values(auras))field[side+tag]=false;
        const party=team.filter((m,i)=>!out(m,i)&&!m.status).map(m=>{
          const rec=adapter.monByKey.get(m.key);
          return rec&&{name:rec.calcName,level:m.level,baseAttack:rec.bs[1]};
        }).filter(Boolean);
        const decorate=(m,index)=>{
          const member={...m,teamFainted};
          if(m.partyKO || (!own && fromTeam && state.oppFainted.has(index)))member.liveKO=true;
          if(partnerGas && m.ability!=='Neutralizing Gas')member.ability='No Ability';
          if(m.moves.includes('Beat Up'))member.beatUp=party;
          if(index===idx&&partners.some(v=>['Plus','Minus'].includes(v.ability)))member.plusMinus=true;
          if(m.ability==='Stakeout'&&field[(own?'p2':'p1')+'Switching'])member.abilityOn=true;
          return member;
        };
        combat[side]=decorate(state[side],idx);
        if(fromTeam)combat[own?'myTeam':'oppTeam']=team.map(decorate);
        const current=combat[side];
        if(current.conditions?.leechSeed)field[side+'Seeded']=true;
        if(current.liveSlot && state.live.data)field[side+'AlreadyIn']=true;
      }
      return combat;
    }

    function setEntryField(m,live=false) {
      if(!live&&[state.p1,state.p2].some(p=>p?.ability==='Neutralizing Gas'&&!p.liveKO))return;
      const f=state.field;
      const climates={'Drizzle':'Rain','Drought':'Sun','Sand Stream':'Sand','Snow Warning':'Hail',
        'Orichalcum Pulse':'Sun','Quicksand':'Sand',...adapter.PRIMAL_WEATHER_BY_ABILITY};
      const terrains={'Grassy Surge':'Grassy','Electric Surge':'Electric','Misty Surge':'Misty',
        'Psychic Surge':'Psychic','Hadron Engine':'Electric','Canopy':'Grassy'};
      for(const [key,value] of [['weather',climates[m.ability]],['terrain',terrains[m.ability]]]){
        if(!value)continue;
        if(key==='weather'&&Object.values(adapter.PRIMAL_WEATHER_BY_ABILITY).includes(f.weather)
            && !adapter.PRIMAL_WEATHER_BY_ABILITY[m.ability])continue;
        f[key]=value;
        const rock={Rain:'Damp Rock',Sun:'Heat Rock',Sand:'Smooth Rock',Hail:'Icy Rock'}[value];
        f.turns[key]=m.item&&(m.item===rock||key==='terrain'&&m.item==='Terrain Extender')?8:5;
        f[key+'Inferred']=true;
      }
    }
    function syncVolatile(team,old,party,previous,format,gas) {
      const n=format==='Doubles'?2:1;
      for(const [i,m] of team.entries()){
        if(i>=n||m.liveKO)continue;
        const before=previous?.slice(0,n).find(v=>v.slot===m.liveSlot && v.species===party[i].species && v.hp>0);
        const prior=before&&old.find(v=>v.liveSlot===m.liveSlot&&v.key===m.key&&v.ability===m.ability);
        const now=party[i];
        if(!prior&&!gas&&state.live.autoField)setEntryField(m,true);
        if(!state.live.autoStats)continue;
        if(now.conditions?.abilityOn!=null)m.abilityOn=!!now.conditions.abilityOn;
        if(Number.isInteger(now.conditions?.timesHit))m.timesHit=now.conditions.timesHit;
        if(m.ability==='Unburden'&&prior&&!m.item&&(prior.item||prior.abilityOn)){
          m.abilityOn=true;m.estimated=true;
        }
        if(['Protosynthesis','Quark Drive'].includes(m.ability)&&!m.item&&
            (prior?.item==='Booster Energy'||prior?.consumedBooster)){
          m.boostedStat=prior.boostedStat||adapter.engine.bb2BestStat(adapter.buildCalcPokemon(m));
          m.consumedBooster=true;m.estimated=true;
        }
        if(before&&prior&&m.item==='Metronome'){
          const spent=usedLiveMove(before,now);
          m.lastMove=spent?.enName||prior.lastMove;
          m.metronome=spent?Math.min(5,prior.lastMove===spent.enName?(prior.metronome||0)+1:1):prior.metronome;
          m.estimated=!!m.metronome;
        }
      }
    }

    function missingDamage(name){
      if(['Fissure','Sheer Cold','Horn Drill','Guillotine'].includes(name))
        return tr('K.O. en un coup · réussite non simulée','One-hit KO · success not simulated','KO in un colpo · esito non simulato','KO de un golpe · éxito sin simular','一撃必殺・成否は計算外');
      if(['Fling','Natural Gift'].includes(name))return tr('Objet requis ou incompatible','Item missing or incompatible','Strumento mancante o incompatibile','Objeto ausente o incompatible','持ち物を確認');
      if(['Psywave','Me First'].includes(name))return tr('Effet variable non simulé','Variable effect not simulated','Effetto variabile non simulato','Efecto variable sin simular','変動効果は計算外');
      if(name==='Beat Up')return tr('Vérifier les alliés disponibles','Check eligible allies','Controlla gli alleati disponibili','Comprueba los aliados aptos','参加可能な味方を確認');
      return tr('Vérifier les effets de combat et les immunités','Check battle effects and immunities','Verifica effetti e immunità','Comprueba efectos e inmunidades','バトルの効果と無効化を確認');
    }
    function computeAllCalcs(state=battleContext()) {
      const p1Calc = adapter.buildCalcPokemon(state.p1);
      const p2Calc = adapter.buildCalcPokemon(state.p2);
      if (!p1Calc || !p2Calc || state.p1.liveKO || state.p2.liveKO) {
        return { p1Calc, p2Calc, p1Spe: '—', p2Spe: '—', r1: [], r2: [],
          aiRows: unrankedTeam(), oppMoveHints: {} };
      }
      const f1 = adapter.buildCalcField(state.field, false);
      const f2 = adapter.buildCalcField(state.field, true);

      const p1Spe = adapter.effectiveSpeed(p1Calc, f1, false, p2Calc);
      const p2Spe = adapter.effectiveSpeed(p2Calc, f1, true, p1Calc);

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
            const mhInfo = adapter.computeMultiHitInfo ? adapter.computeMultiHitInfo(att, resNorm.move || mvNorm, attState, state.field, def) : null;
            const uncertain=normal.max===0 && ['Beat Up','Bide','Counter','Fissure','Fling','Guillotine',
              'Horn Drill','Magnitude','Me First','Metal Burst','Mirror Coat','Natural Gift','Present','Psywave',
              'Sheer Cold','Spit Up','Trump Card'].includes(enMv);
            const headline = adapter.formatLocalizedHeadline(resNorm, attState, defState, state.field);
            return {
              idx,
              sideKey,
              empty: false,
              enName: enMv,
              label: adapter.localizeMoveName(enMv),
              failed:uncertain,
              priority: resNorm.move?.priority??mvNorm.priority??0,
              category: mvNorm.category,
              pp: attState.livePP?.[idx],
              ko: adapter.koOnHit(resNorm,def.originalCurHP),
              attackType:resNorm.move.type,
              effectiveBP:resNorm.rawDesc?.moveBP||resNorm.move.bp,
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
              failed:true,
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
          activeSlots:state.live.onField,
          matchupCache, activeDamage:r2, difficulty:state.oppDiff,
          faintedSet: state.oppFainted,
          fieldState: state.field,
          adapter,
        });
        hasBench = aiRows.some((r) => !r.fainted && !r.active && !state.live.onField.includes(r.slot));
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

    function resetAbility(m){
      for(const k of ['abilityOn','boostedStat','estimated','consumedBooster'])delete m[k];
    }
    function editMove(mon,idx,name){
      if(mon.moves[idx]===name)return;
      if(mon.livePP)mon.livePP=mon.livePP.map((pp,i)=>i===idx?undefined:pp);
      mon.moves[idx]=name;
    }
    function resetSimulation(m){
      resetAbility(m);
      for(const k of ['timesHit','alliesFainted','friendship','metronome','lastMove','critStage','stockpile','taken','bide','presentBP','magnitude','trumpPP','resolvedStages','skipWind','partyKO','livePP'])delete m[k];
    }
    function tr(...texts){return texts[locale]||texts[1];}
    // Apply only an event the player explicitly observed. Act on the editable copy.
    function observedEvent(side){
      const other=side==='p1'?'p2':'p1', m=state[side], foe=state[other];
      if([m,foe].some(v=>!v?.key||v.ability==='Neutralizing Gas'))return null;
      if(['Spicy Spray','Stun Shock'].includes(m.ability)){
        if(foe.status)return null;
        const burn=m.ability==='Spicy Spray', status=burn?'brn':'psn';
        const p=adapter.buildCalcPokemon(foe);
        if(!p||p.hasAbility('Comatose','Purifying Salt')||
          (burn?(p.hasType('Fire')||p.hasAbility('Water Veil','Water Bubble')):(p.hasType('Steel','Poison')||p.hasAbility('Immunity'))))return null;
        return {side:other,status,name:T('calc.status_'+status)+' → '+T(other==='p1'?'calc.your_side':'calc.foe_side')};
      }
      if(!['Soul Engine','Boiler','Eelevate'].includes(m.ability))return null;
      const p=adapter.buildCalcPokemon(m);
      if(!p)return null;
      const stat=m.ability==='Soul Engine'?'spa':m.ability==='Boiler'?'spe':adapter.engine.bb2BestStat(p);
      const n=Math.min(6-(m.boosts[stat]||0),m.ability==='Boiler'?2:1);
      return n>0?{side,stat,n,name:T('trainers.stat_'+stat)+' +'+n}:null;
    }
    root.addEventListener('click',ev=>{
      const btn=ev.target.closest('[data-observed]');
      if(!btn)return;
      const e=observedEvent(btn.dataset.observed);
      if(!e)return;
      pauseLive();
      const m=state[e.side];
      if(e.status)m.status=e.status;
      else m.boosts[e.stat]=(m.boosts[e.stat]||0)+e.n;
      syncActiveMonToTeam(e.side);renderAll();
    });
    function simulationPanel(side,m,p){
      if(!p)return '';
      const ab=m.ability,has=name=>m.moves.includes(name);
      const opts=(choices,val)=>choices.map(([v,t])=>'<option value="'+esc(String(v))+'"'+(String(val)===String(v)?' selected':'')+'>'+esc(t)+'</option>').join('');
      const label=(title,html)=>'<label><span>'+esc(title)+'</span>'+html+'</label>';
      const attr=k=>' data-ed="'+side+'" data-sim="'+k+'"';
      const select=(title,k,choices)=>label(title,'<select class="c-select"'+attr(k)+'>'+opts(choices,m[k]??'auto')+'</select>');
      const num=(title,k,max,fallback=0)=>label(title,'<input class="c-input" type="number" min="0" max="'+max+'" value="'+(m[k]??fallback)+'"'+attr(k)+'>');
      const toggle=(title,k,checked)=>label(title,'<input type="checkbox"'+attr(k)+(checked?' checked':'')+'>');
      const rows=[],summary=[];
      const activation=['Intimidate','Download','Dauntless Shield','Intrepid Sword','Flash Fire','Stakeout','Electromorphosis',
        'Slow Start','Unburden','Plus','Minus','Molten Core','Teraform Zero'];
      if(activation.includes(ab)){
        const active=!!p.abilityOn;
        rows.push(toggle(adapter.localizeAbilityName(ab)+' · '+tr('effet actif','active effect','effetto attivo','efecto activo','発動中'),'abilityOn',active));
        summary.push(adapter.localizeAbilityName(ab)+(active?' ✓':' —'));
      }
      if(ab==='Supreme Overlord'||has('Last Respects')){
        rows.push(select(tr('Alliés K.O.','Fainted allies','Alleati KO','Aliados debilitados','ひんしの味方'),'alliesFainted',
          [['auto','Auto'],...[0,1,2,3,4,5].map(i=>[i,String(i)])]));
        summary.push('K.O. × '+p.alliesFainted);
      }
      if(['Protosynthesis','Quark Drive'].includes(ab)){
        rows.push(select(adapter.localizeAbilityName(ab),'boostedStat',[['auto','Auto'],['off','—'],
          ...['atk','def','spa','spd','spe'].map(k=>[k,T('trainers.stat_'+k)])]));
        summary.push(adapter.localizeAbilityName(ab)+' · '+(m.boostedStat==='off'?'—':m.boostedStat?T('trainers.stat_'+m.boostedStat):'Auto'));
      }
      if(has('Rage Fist'))rows.push(num(tr('Coups reçus','Hits taken','Colpi subiti','Golpes recibidos','被弾回数'),'timesHit',6));
      if(has('Return')||has('Frustration'))rows.push(num(tr('Bonheur','Friendship','Amicizia','Amistad','なつき度'),'friendship',255,''));
      if(m.item==='Metronome')rows.push(num(tr('Usages consécutifs précédents','Previous consecutive uses','Usi consecutivi precedenti','Usos consecutivos anteriores','連続使用回数'),'metronome',5));
      if(['Counter','Mirror Coat','Metal Burst'].some(has))rows.push(num(tr('PV perdus sur le coup valable','HP lost to eligible hit','PS persi col colpo valido','PS perdidos por el golpe válido','対象攻撃のダメージ'),'taken',65535));
      if(has('Spit Up'))rows.push(num(adapter.localizeMoveName('Stockpile'),'stockpile',3));
      if(has('Trump Card'))rows.push(num(tr('PP avant utilisation','PP before use','PP prima dell’uso','PP antes del uso','使用前のPP'),'trumpPP',8,''));
      if(has('Magnitude'))rows.push(select(adapter.localizeMoveName('Magnitude'),'magnitude',[['auto','—'],...[4,5,6,7,8,9,10].map(i=>[i,String(i)])]));
      if(has('Present'))rows.push(select(adapter.localizeMoveName('Present')+' · BP','presentBP',[['auto','—'],[40,'40'],[80,'80'],[120,'120']]));
      if(has('Bide'))rows.push(num(adapter.localizeMoveName('Bide')+' · HP','bide',65535));
      if(has('Hidden Power')){
        const iv=m.ivs,bits=[0,1,2,5,3,4].reduce((v,k,i)=>v+((iv[k]&1)<<i),0);
        const id=[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16][Math.floor(bits*15/63)];
        summary.push(adapter.localizeMoveName('Hidden Power')+' · '+adapter.typesLocal[id]);
      }
      if(['Stored Power','Power Trip'].some(has)||[...state.p1.moves,...state.p2.moves].includes('Punishment')){
        for(const [k,i] of [['accuracy',0],['evasion',1]]){
          rows.push(label(L[k],'<input class="c-input" type="number" min="-6" max="6" data-ed="'+side+'" data-stage="'+k+'" value="'+(m.liveExtraStages?.[i]??m.boosts[k]??0)+'">'));
        }
      }
      if(ab==='Wind Rider'&&!m.liveStats&&!m.resolvedStages){
        rows.push(toggle(adapter.localizeMoveName('Tailwind')+' · '+tr('bonus déjà inclus','boost already included','bonus già incluso','aumento ya incluido','上昇分を含む'),'skipWind',m.skipWind??m.boosts.atk>0));
      }
      const event=observedEvent(side);
      if(event)rows.push('<button type="button" class="c-chip" data-observed="'+side+'">'+esc(tr('Appliquer l’effet observé','Apply observed effect','Applica effetto osservato','Aplicar efecto observado','確認した効果を反映')+' · '+event.name)+'</button>');
      if(['Spicy Spray','Soul Engine','Boiler','Stun Shock','Eelevate','Quicksand','Endless Nightmare'].includes(ab)){
        const help=tr('Après déclenchement, vérifiez le statut et les rangs de stats.','After activation, check status and stat stages.','Dopo l’attivazione controlla stato e modifiche alle statistiche.','Tras la activación, comprueba los estados y niveles.','発動後に状態と能力ランクを確認してください。');
        rows.push('<small>'+esc(help)+'</small>');
      }
      const note=rows.length&&m.liveSlot?'<small>'+esc(L.manualNote)+'</small>':'';
      rows.push(num(tr('Rangs critiques supplémentaires','Extra critical stages','Livelli critici extra','Niveles críticos extra','追加急所ランク'),'critStage',4));
      if(m.estimated)summary.push('≈');
      const name=tr('Effets de combat','Battle effects','Effetti di lotta','Efectos de combate','バトルの効果');
      return '<details class="c-effects" data-panel="'+side+'"><summary>'+esc(name)+(summary.length?' <em>'+esc(summary.join(' · '))+'</em>':'')+'</summary><div>'+rows.join('')+'</div>'+note+'</details>';
    }

    function advancedField(){
      const f=state.field,ctx=battleContext();
      const parts=[],tag=(k,title)=>'<label><input type="checkbox" data-f-chk="'+k+'"'+(ctx.field[k]?' checked':'')+'> '+esc(title)+'</label>';
      const names={Seeded:'Leech Seed',PowerTrick:'Power Trick',Protected:'Protect',StickyWeb:'Sticky Web'};
      const order=[['','Auto'],['first',L.first],['last',L.last]].map(([v,t])=>'<option value="'+v+'"'+((f.p1Order||'')===v?' selected':'')+'>'+esc(t)+'</option>').join('');
      parts.push('<label>'+esc(tr('Ordre des actions','Action order','Ordine delle azioni','Orden de acción','行動順'))+'<select class="c-select" data-order="1">'+order+'</select></label>');
      parts.push(tag('isWonderRoom',adapter.localizeMoveName('Wonder Room')));
      for(const side of ['p1','p2']){
        parts.push('<b>'+esc(T(side==='p1'?'calc.your_side':'calc.foe_side'))+'</b>');
        parts.push(tag(side+'Switching',tr('Changement sortant','Switching out','Sostituzione','Retirada','交代する')));
        for(const [k,name] of Object.entries(names))parts.push(tag(side+k,adapter.localizeMoveName(name)));
        parts.push('<label>'+esc(adapter.localizeMoveName('Toxic Spikes'))+'<select class="c-select" data-toxic="'+side+'">'+[0,1,2].map(n=>'<option'+(n===(f[side+'ToxicSpikes']||0)?' selected':'')+'>'+n+'</option>').join('')+'</select></label>');
      }
      if(f.gameType!=='Singles')for(const [k,name] of Object.entries({isBeadsOfRuin:'Beads of Ruin',isSwordOfRuin:'Sword of Ruin',isTabletsOfRuin:'Tablets of Ruin',isVesselOfRuin:'Vessel of Ruin'}))parts.push(tag(k,adapter.localizeAbilityName(name)));
      return '<details class="c-effects" data-panel="arena"><summary>'+esc(tr('Situations particulières','Battle conditions','Situazioni particolari','Situaciones especiales','場の詳細'))+'</summary><div>'+parts.join('')+'</div></details>';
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

      const extraStages=monState.liveExtraStages?.map((v,i)=>v?(i?L.evasion:L.accuracy)+' '+(v>0?'+':'')+v:'').filter(Boolean).join(' · ');
      const isLockedMoves = side === 'p2' && state.oppMode === 'trainer' && !(opponent&&paused);
      const liveMon=findLiveMonForState(side,monState);
      const moveInputs = [0, 1, 2, 3].map((i) => {
        const rawMv = monState.moves[i] || '';
        const locMv = rawMv ? adapter.localizeMoveName(rawMv) : '';
        let ppBadge = Number.isFinite(monState.livePP?.[i]) && locMv
          ? '<span class="c-mv-pp">'+monState.livePP[i]+'</span>' : '';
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
            <input class="c-input" type="number" min="1" max="${adapter.MAX_LEVEL}" value="${monState.level}" data-ed="${side}" data-prop="level">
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
              ? `<input class="c-input" type="number" min="${monState.liveKO||monState.partyKO?0:1}" max="${calcPoke.maxHP()}" value="${calcPoke.originalCurHP}" data-ed="${side}" data-prop="curHpFlat">`
              : `<input class="c-input" type="number" min="${monState.liveKO||monState.partyKO?0:1}" max="100" value="${calcPoke?Math.round(100*calcPoke.originalCurHP/calcPoke.maxHP()):monState.curHpPct}" data-ed="${side}" data-prop="curHpPct">`}
          </div>
        </div>
        ${assumptions ? `<p class="c-stat-assumption" style="font-size:11px;color:var(--muted);margin:8px 0 2px">${esc(assumptionNote)}</p>` : ''}
        ${candidatePicker}${uniform}
        <table class="c-stats-tbl">
          <thead><tr><th>${esc(T('calc.stat_col'))}</th><th>${esc(T('calc.base_col'))}</th><th>IV</th><th>EV</th><th>±</th><th>${esc(T('calc.tot_col'))}</th></tr></thead>
          <tbody>${statRows}</tbody>
        </table>
        <div class="c-moves-grid">${moveInputs}</div>
        ${simulationPanel(side,monState,calcPoke)}
        ${monState.liveSlot?'<div class="c-from-live">Live Sync · #'+Number(monState.liveSlot)+(monState.conditions?.taunt?' · '+(monState.conditions.inferred?'≈ ':'')+esc(adapter.localizeMoveName('Taunt')):'')+(extraStages?' · '+esc(extraStages):'')+(monState.liveIncomplete?' <small>'+esc(L.unknown)+'</small>':'')+'</div>':''}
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

    function findLiveMonForState(side, mon) {
      const d=state.live.data;
      if (!d) return null;
      const list=side==='p1'?d.playerParty:d.opponentParty;
      if(d.source==='overlay167')return list.find(m=>m.slot===mon.liveSlot);
      if(state.live.status==='demo')return list[0];
      return null;
    }

    function applyLiveSyncData() {
      const d=state.live.data;
      if (!d || !state.live.enabled) return;
      if(state.live.status==='demo'){
        for(const [mon,m] of [[state.p1,d.player],[state.p2,d.opponent]]){
          if(state.live.autoHp){mon.curHpFlat=m.hp;mon.curHpPct=Math.round(100*m.hp/m.maxHp);}
          if(state.live.autoStats)STAT_KEYS.slice(1).forEach((key,i)=>{mon.boosts[key]=m.stages[i];});
        }
      }
      if(!state.live.autoField)return;
      // Missing means unknown. Only an explicit zero clears a timed effect.
      const f=state.field, arena=d.field||{};
      function timed(key,value){
        if(!Number.isInteger(value)||value<0)return;
        delete f[key+'Inferred'];
        f[key]=value>0;
        f.turns[key]=value;
      }
      for(const k of ['weather','terrain']){
        if(typeof arena[k+'Name']==='string'){
          f[k]=arena[k+'Name'];delete f[k+'Inferred'];
        }
        if(Number.isInteger(arena[k+'Turns'])){
          f.turns[k]=arena[k+'Turns'];
          if(!f.turns[k])f[k]='';
          delete f[k+'Inferred'];
        }
      }
      for(const k of ['TrickRoom','Gravity','MagicRoom'])timed('is'+k,arena[k[0].toLowerCase()+k.slice(1)]);
      for(const [side,data] of [['p1',d.playerSide],['p2',d.opponentSide]]){
        if(!data)continue;
        for(const k of ['Reflect','LightScreen','AuroraVeil','Tailwind'])timed(side+k,data[k[0].toLowerCase()+k.slice(1)]);
        if(typeof data.stealthRock==='boolean'){
          f[side+'SR']=data.stealthRock;
          delete f[side+'SRInferred'];
        }
        for(const [prop,key,max] of [['spikes','Spikes',3],['toxicSpikes','ToxicSpikes',2]]){
          if(!Number.isInteger(data[prop]))continue;
          f[side+key]=Math.max(0,Math.min(max,data[prop]));
          delete f[side+key+'Inferred'];
        }
        if(typeof data.stickyWeb==='boolean'){
          f[side+'StickyWeb']=data.stickyWeb;delete f[side+'StickyWebInferred'];
        }
      }
    }


    // No reliable turn counter in overlay 167. Only age inferred effects
    // when an active battler spends PP again. Never age manual or native data.
    const actors=new Set();
    const weatherMoves={'Sunny Day':'Sun','Rain Dance':'Rain',Sandstorm:'Sand',Hail:'Hail'};
    const terrainMoves={'Elec. Terrain':'Electric','Electric Terrain':'Electric','Grassy Terrain':'Grassy',
      'Misty Terrain':'Misty','Psychic Terrain':'Psychic'};
    const screens={Reflect:'Reflect','Light Screen':'LightScreen','Aurora Veil':'AuroraVeil',Tailwind:'Tailwind'};
    const rooms={'Trick Room':'isTrickRoom','Magic Room':'isMagicRoom',Gravity:'isGravity'};
    function inferField(name,own,user,target){
      const f=state.field,foe=own==='p1'?'p2':'p1';
      const ability=id=>adapter.abilById.get(id)?.enName;
      const item=window.BB2CalcAdapter.HELD_ITEMS?.[String(user.heldItem)];
      const bounce=ability(target?.ability)==='Magic Bounce'&&!['Mold Breaker','Teravolt','Turboblaze'].includes(ability(user.ability));
      const place=bounce?own:foe;
      function put(key,value,turns){
        if(f[key]===value&&!turns)return;
        f[key]=value;
        f[key+'Inferred']=true;
        if(turns)f.turns[key]=turns;
      }
      function clearHazards(side){
        for(const k of ['SR','Spikes','ToxicSpikes','StickyWeb'])if(f[side+k])put(side+k,k.endsWith('Spikes')?0:false);
      }
      function clearScreens(side){
        for(const k of ['Reflect','LightScreen','AuroraVeil'])if(f[side+k])put(side+k,false);
      }
      // Legacy companions have no volatile conditions. In singles only,
      // infer once per PP spend. An explicit native false always wins.
      if(name==='Taunt'&&target){
        const recipient=bounce?user:target;
        if(!recipient.conditions&&recipient.hp>0&&!['Oblivious','Aroma Veil'].includes(ability(recipient.ability))&&
          window.BB2CalcAdapter.HELD_ITEMS?.[String(recipient.heldItem)]!=='Mental Herb'&&!f[place+'Taunt']){
          put(place+'Taunt',true,3);
        }
      }
      if(name==='Stealth Rock'||name==='Stone Axe')put((name==='Stone Axe'?foe:place)+'SR',true);
      if(name==='Sticky Web')put(place+'StickyWeb',true);
      if(['Spikes','Toxic Spikes','Ceaseless Edge'].includes(name)){
        const toxic=name==='Toxic Spikes',key=(name==='Ceaseless Edge'?foe:place)+(toxic?'ToxicSpikes':'Spikes');
        put(key,Math.min(toxic?2:3,(f[key]||0)+1));
      }
      if(name==='Rapid Spin'||name==='Mortal Spin')clearHazards(own);
      if(name==='Defog'||name==='Tidy Up'){clearHazards(own);clearHazards(foe);}
      if(name==='Defog'||name==='Brick Break'||name==='Psychic Fangs')clearScreens(name==='Defog'?place:foe);
      if((name==='Defog'||name==='Ice Spinner')&&f.terrain)put('terrain','');
      if(weatherMoves[name]&&!['Harsh Sunshine','Heavy Rain','Strong Winds'].includes(f.weather)){
        const w=weatherMoves[name],rock={Sun:'Heat Rock',Rain:'Damp Rock',Sand:'Smooth Rock',Hail:'Icy Rock'}[w];
        if(f.weather!==w)put('weather',w,item===rock?8:5);
      }
      if(terrainMoves[name]&&f.terrain!==terrainMoves[name])put('terrain',terrainMoves[name],item==='Terrain Extender'?8:5);
      if(rooms[name]&&(name!=='Gravity'||!f.isGravity))put(rooms[name],!f[rooms[name]],5);
      if(screens[name]&&!f[own+screens[name]]){
        if(name==='Aurora Veil'&&!['Hail','Snow'].includes(f.weather))return;
        put(own+screens[name],true,name==='Tailwind'?4:item==='Light Clay'?8:5);
      }
    }
    function usedLiveMove(oldM,newM){
      if(!oldM||!newM||oldM.slot!==newM.slot||oldM.species!==newM.species||oldM.form!==newM.form)return null;
      const spent=(newM.moves||[]).filter((m,i)=>{
        const old=oldM.moves?.[i];
        return m.id&&old?.id===m.id&&Number.isInteger(m.pp)&&m.pp>=0&&old.pp>m.pp&&old.pp-m.pp<=3;
      });
      return spent.length===1?adapter.moveById.get(spent[0].id):null;
    }
    function observeField(prev,next){
      for(const [side,key] of [['p1','player'],['p2','opponent']]){
        const before=prev?.[key],now=next[key],flag=side+'Taunt',f=state.field;
        if(f[flag+'Inferred']&&(!state.live.autoField||next.format!=='Singles'||now?.conditions||!now?.hp||
          before?.slot!==now.slot||before?.species!==now.species)){
          delete f[flag];delete f[flag+'Inferred'];delete f.turns[flag];
        }
      }
      if(!prev||prev.format!==next.format||prev.source!==next.source||!state.live.autoField){actors.clear();return;}
      const used=[];
      for(const [own,list,target] of [['p1','playerParty',next.opponent],['p2','opponentParty',next.player]]){
        const count=next.format==='Doubles'?2:1;
        for(const user of next[list].slice(0,count)){
          const before=prev[list].slice(0,count).find(m=>m.slot===user.slot);
          const move=usedLiveMove(before,user);
          if(move)used.push({move,own,user,target:count===1?target:null});
        }
      }
      if(!used.length)return;
      if(used.some(e=>actors.has(e.own+e.user.slot))){
        actors.clear();
        const f=state.field;
        for(const key of Object.keys(f.turns)){
          if(!f[key+'Inferred']||!f[key])continue;
          if(--f.turns[key]<=0){f[key]=['weather','terrain'].includes(key)?'':false;delete f[key+'Inferred'];}
        }
      }
      for(const {move,own,user,target} of used){
        actors.add(own+user.slot);
        inferField(move.enName,own,user,target);
      }
    }

    function recordLiveBattleDelta(prev, next) {
      observeField(prev,next);
      for(const side of ['p1','p2']){
        const m=state[side];
        if(!m.conditions&&state.field[side+'TauntInferred']&&state.field[side+'Taunt']){
          m.conditions={taunt:true,inferred:true};
        }
      }
      if(!prev||prev.format!==next.format||next.format!=='Singles'||prev.source!==next.source)return;
      const myUsed=usedLiveMove(prev.player,next.player)?.locName||'';
      const oppUsed=usedLiveMove(prev.opponent,next.opponent)?.locName||'';
      const oppHpChanged = prev.opponent && next.opponent && prev.opponent.slot===next.opponent.slot && prev.opponent.species === next.opponent.species && prev.opponent.hp !== next.opponent.hp;
      const oppSwitched = prev.opponent && next.opponent && (prev.opponent.slot!==next.opponent.slot || prev.opponent.species !== next.opponent.species);

      if (oppSwitched && prev.opponent.hp === 0) {
        const prevGrp = state.breakdown.groups.find((g) => !g.ko && g.liveSlot===prev.opponent.slot && g.oppSpecies === prev.opponent.species);
        if (prevGrp) { prevGrp.ko = true; prevGrp.collapsed = true; }
      }

      if (!myUsed && !oppUsed && !oppHpChanged) return;

      const bd = state.breakdown;
      const oppSp = next.opponent?.species || 0;
      const oppRec = adapter.monByKey.get(state.p2.key);
      let grp = bd.groups.find((g) => !g.ko && (g.liveSlot===next.opponent.slot && g.oppSpecies === oppSp || (!g.oppSpecies && g.oppKey === state.p2.key)));
      if (!grp) {
        grp = {
          id: bd.nextGroupId++,
          oppSlot: state.oppMode === 'trainer' ? state.oppActiveIdx : null,
          liveSlot:next.opponent.slot, oppSpecies: oppSp,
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

      const p1Rec = adapter.monByKey.get(state.p1.key);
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
      const rec = adapter.monByKey.get(kExact) || adapter.monByKey.get(`${m.id}-0`);
      if(!rec)return null;
      const nat = adapter.NATURES[m.nature] || 'Hardy';
      const abil = adapter.abilById.get(m.ability)?.enName || '';
      const item = (m.heldItem && window.BB2CalcAdapter?.HELD_ITEMS?.[String(m.heldItem)]) || '';
      const mvs = [0, 1, 2, 3].map((mi) => {
        const id = m.moves && m.moves[mi];
        return id ? (adapter.moveById.get(id)?.enName || '') : '';
      });
      const ivs = Array.isArray(m.ivs) && m.ivs.length === 6 ? m.ivs.slice() : [31, 31, 31, 31, 31, 31];
      const evs = Array.isArray(m.evs) && m.evs.length === 6 ? m.evs.slice() : [0, 0, 0, 0, 0, 0];
      const hpFlat=m.maxHp>0 ? (m.hp??0) : null;
      const hpPct=hpFlat===null?100:hpFlat===0?0:Math.max(1,Math.round(hpFlat*100/m.maxHp));
      return {
        key: rec.k,
        level: adapter.normalizeLevel(m.level),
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
        _uid: 'p1:' + (m.slot??idx+1),
        friendship:m.friendship,liveSlot:m.slot??idx+1, liveKO:hpFlat===0, livePP:m.pp,
        liveStats:state.live.autoStats&&m.stats?.length===6?m.stats:null,
        liveIncomplete:rec.k!==kExact||!abil||!!(m.heldItem&&!item)||!adapter.NATURES[m.nature]||
          !m.ivs||!m.evs||m.moves?.some((id,i)=>id&&!mvs[i]),
      };
    }

    const connection = guideNavigation() ? window.parent.BB2LiveSession : window.BB2LiveSession;
    const notice = document.getElementById('c-live-notice');
    const follow = document.getElementById('c-follow');
    const install = document.getElementById('c-install');
    const livePrefs = 'bb2_calc_follow_v1';
    const preferences = ['autoHp','autoStats','autoField'];
    try {
      const prefs = JSON.parse(localStorage.getItem(livePrefs) || '{}');
      for (const k of preferences) if (typeof prefs[k]==='boolean') state.live[k]=prefs[k];
    } catch {}
    let liveKey='', paused=false, manual=null, opponent=null, unsubscribe=null, paint=0;
    let lastPhase='',demo=null,lastSnapshot=null;
    function endDemo(){
      if(demo){Object.assign(state,demo);demo=null;state.live.data=null;state.live.status='connecting';}
    }
    function updateNotice(info) {
      const busy=info.busy||info.paired;
      const connected=!!info.snapshot;
      const error=info.phase==='paused'||(!busy&&info.detail&&info.detail!==connection.offText);
      const mode=error?L.error:connected ? (paused?L.manual:L.connected) : busy ? L.waiting : L.off;
      notice.hidden=false;
      notice.dataset.phase=error?'error':connected&&!paused?'active':info.phase;
      liveSyncTxt.textContent='Live Sync'+(info.busy?' · '+L.cancel:info.paired?' · '+L.disconnect:'');
      liveSyncBtn.setAttribute('aria-pressed',String(busy));
      liveSyncBtn.dataset.liveStatus=error?'error':connected?'live':busy?'connecting':'off';
      document.getElementById('c-live-phase').textContent=mode;
      const note=connected ? (paused ? L.manualNote : info.snapshot.battle?.source==='overlay167' ? L.experimental : L.party)
        : !busy&&info.phase==='off'&&(!info.detail||info.detail===connection.offText) ? L.invite : info.detail;
      document.getElementById('c-live-note').textContent=note;
      install.href=info.download;
      install.textContent=L.install;
      install.hidden=busy;
      follow.hidden=!connected;
      follow.textContent=paused?L.resume:L.manual;
    }
    function restoreOpponent() {
      if(!opponent)return;
      Object.assign(state,opponent);
      opponent=null;
    }
    function restoreManual(){
      restoreOpponent();
      if(manual){Object.assign(state,manual);manual=null;}
      state.live.data=null;state.live.party=null;state.live.onField=[];
      state.live.session=null;state.live.lastFoes=null;
    }
    function realMember(bm,base,side) {
      const id=bm.species;
      const mon=convertLiveMonToCalc({...bm,id,form:bm.form??base?.form,
        nature:bm.nature??base?.nature,ivs:bm.ivs??base?.ivs,evs:bm.evs??base?.evs,
        heldItem:bm.heldItem??base?.heldItem,moves:(bm.moves||[]).map(m=>m.id)},bm.slot-1);
      if(!mon)return null;
      mon.liveSlot=bm.slot;mon.friendship=bm.friendship??base?.friendship;
      mon._uid=side+':'+bm.slot;
      mon.livePP=bm.moves.map(m=>m.pp);
      if(bm.conditions)mon.conditions={...bm.conditions};
      mon.liveIncomplete ||= !bm.types?.length || bm.status==null;
      if(state.live.autoStats) {
        mon.liveExtraStages=bm.stages.slice(5);
        mon.liveStats=[bm.maxHp,...bm.stats];
        mon.liveTypes=bm.types;
        mon.boosts=Object.fromEntries(STAT_KEYS.slice(1).map((k,i)=>[k,bm.stages[i]]));
      }
      return mon;
    }
    function validBattle(d){
      const inRange=(v,lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi;
      return ['Singles','Doubles'].includes(d.format) && [d.playerParty,d.opponentParty].every(list=>
        Array.isArray(list)&&list.length>=(d.format==='Doubles'?2:1)&&list.length<=6&&
        list.every(m=>m&&inRange(m.slot,1,6)&&inRange(m.level,1,adapter.MAX_LEVEL)&&
          inRange(m.maxHp,1,2048)&&inRange(m.hp,0,m.maxHp)&&
          Array.isArray(m.stats)&&m.stats.length===5&&m.stats.every(x=>inRange(x,0,2048))&&
          Array.isArray(m.stages)&&m.stages.length===7&&m.stages.every(x=>inRange(x,-6,6))&&
          Array.isArray(m.moves)&&m.moves.length<=4&&m.moves.every(v=>v&&inRange(v.id,0,65535)))&&
        new Set(list.map(m=>m.slot)).size===list.length);
    }
    function applySnapshot(x) {
      const d=x.battle?.active && x.battle.source==='overlay167' ? x.battle : null;
      if(d&&!validBattle(d))return false;
      if(x.session!==state.live.session){restoreManual();state.live.session=x.session;}
      const prev=state.live.data;
      if(!manual)manual={myTeam:state.myTeam,myActiveIdx:state.myActiveIdx,p1:state.p1,p1Mode:state.p1Mode};
      const party=(x.party||[]).filter(m=>!m.egg&&m.battleValid===true&&m.maxHp>0);
      if(!d){restoreOpponent();state.live.lastFoes=null;}
      let team=d?[]:party.map(convertLiveMonToCalc).filter(Boolean);
      state.live.onField=[];
      if(d) {
        const allies=d.playerParty.map(m=>realMember(m,party.find(p=>p.slot===m.slot&&p.id===m.species),'p1'));
        const foes=d.opponentParty.map(m=>realMember(m,null,'p2'));
        if(!allies.length||!foes.length||allies.includes(null)||foes.includes(null))return false;
        const trainer=adapter.matchLiveTrainer(d.opponentParty);
        // Full PP is only an opening-turn estimate, and only for the lead.
        const fresh=[...d.playerParty,...d.opponentParty].every(m=>m.moves.every(move=>!move.id||move.pp===move.maxPp));
        for(const [i,foe] of foes.entries()){
          if(trainer){foe.trainerId=trainer.id;foe.trainerDifficulty=trainer.difficulty;}
          foe.openingTurn=i===0&&d.format==='Singles'&&fresh;
        }
        if(!opponent)opponent={oppTeam:state.oppTeam,oppActiveIdx:state.oppActiveIdx,oppFainted:state.oppFainted,
          oppMode:state.oppMode,p2:state.p2,field:state.field,breakdown:state.breakdown,multiHitOverride:state.multiHitOverride};
        if(!prev){
          state.field={...state.field,turns:{...state.field.turns}};
          if(state.live.autoField){
            for(const k of Object.keys(state.field)){
              if(k.endsWith('Inferred')||k.endsWith('Override'))delete state.field[k];
              else if(k==='weather'||k==='terrain')state.field[k]='';
              else if(/^p[12]/.test(k)||k.startsWith('is')||k==='singleTargetSpread')
                state.field[k]=typeof state.field[k]==='number'?0:false;
            }
            state.field.activeRomEffects=[];
          }
          state.breakdown={...state.breakdown,groups:[],selectedTurnId:null};
          state.multiHitOverride={};
        }
        // The native team order changes on switch. Keep a doubles target
        // only while that same slot is still on the field.
        const count=d.format==='Doubles'?2:1;
        state.live.onField=count===2?[0,1]:[0];
        team=allies;
        const pick=(list,old)=>count===2&&!list[1].liveKO&&(list[0].liveKO||list[1].liveSlot===old?.liveSlot)?1:0;
        state.myActiveIdx=pick(allies,prev&&state.p1);
        state.oppActiveIdx=pick(foes,prev&&state.p2);
        state.oppMode='trainer';
        state.oppTeam=foes;
        state.oppFainted=new Set(foes.flatMap((m,i)=>m.liveKO?[i]:[]));
        state.p2=cloneMon(foes[state.oppActiveIdx]);
        if(state.live.autoField)state.field.gameType=d.format;
      } else {
        state.myActiveIdx=Math.max(0,team.findIndex(m=>m.liveSlot===state.p1.liveSlot));
      }
      if(!team.length)return false;
      const pairs=[[team,state.myTeam]];
      if(d)pairs.push([state.oppTeam,state.live.lastFoes||[]]);
      for(const [members,old] of pairs){
        for(const m of members){
          const prior=old.find(o=>o._uid===m._uid&&o.key===m.key);
          if(!state.live.autoHp&&prior&&!m.liveKO&&!prior.liveKO){
            m.curHpFlat=prior.curHpFlat;m.curHpPct=prior.curHpPct;
          }
          if(!state.live.autoStats){
            m.status=prior?.status||'';
            if(prior){m.boosts={...prior.boosts};m.liveExtraStages=prior.liveExtraStages?.slice();}
          }
        }
      }
      if(d){
        const gas=[team,state.oppTeam].some(list=>state.live.onField.some(i=>list[i]?.ability==='Neutralizing Gas'&&!list[i].liveKO));
        syncVolatile(team,state.myTeam,d.playerParty,prev?.playerParty,d.format,gas);
        syncVolatile(state.oppTeam,state.live.lastFoes||[],d.opponentParty,prev?.opponentParty,d.format,gas);
      }
      state.myTeam=team;state.p1Mode='save';state.p1=cloneMon(team[state.myActiveIdx]);
      state.live.lastFoes=d?state.oppTeam:null;
      if(opponent)state.p2=cloneMon(state.oppTeam[state.oppActiveIdx]);
      state.live.party=party;state.live.data=d;
      if(d){
        recordLiveBattleDelta(prev,d);
        applyLiveSyncData();
      }
      return true;
    }
    function syncConnection(info) {
      if(state.live.status==='demo'&&info.paired)return;
      endDemo();
      const x=info.snapshot;
      if(x&&liveKey&&lastSnapshot?.party===x.party&&lastSnapshot.battle===x.battle&&lastSnapshot.session===x.session)return;
      lastSnapshot=x;
      const next=x?JSON.stringify([x.session,x.battle?.source==='overlay167'
        ? x.party?.map(m=>[m.slot,m.id,m.nature,m.ivs,m.evs]) : x.party?.map(({raw,exp,pid,...m})=>m),x.battle]):info.phase+info.detail+info.paired;
      if(next===liveKey&&lastPhase===info.phase)return;
      lastPhase=info.phase;
      updateNotice(info);
      if(paused&&x&&x.session===state.live.session){liveKey=next;return;}
      if(paused){paused=false;updateNotice(info);}
      liveKey=next;
      const wasEnabled=state.live.enabled;
      state.live.enabled=info.paired;
      state.live.status=info.paired?'connecting':'off';
      if(!x){
        matchupCache.clear();
        const changed=!!manual||state.live.enabled!==wasEnabled;
        restoreManual();paused=false;
        if(!changed)return;
      }
      else if(applySnapshot(x)){
        state.live.status='live';
        if(!state.live.data && x.partyComplete===false)document.getElementById('c-live-note').textContent=L.partial;
      }
      else{
        restoreManual();
        document.getElementById('c-live-note').textContent=L.partial;
      }
      if(!paint)paint=requestAnimationFrame(()=>{paint=0;renderAll(true);});
    }
    function resumeLive(){
      paused=false;liveKey='';lastPhase='';
      if(connection)syncConnection(connection.current());
    }
    function pauseLive(){
      if(!state.live.party||!state.live.enabled||paused||!connection||state.live.status==='demo')return;
      paused=true;
      for(const m of [state.p1,state.p2,...state.myTeam,...state.oppTeam]){
        if(m.liveStats)m.resolvedStages=true;
        if(m.liveExtraStages){m.boosts.accuracy=m.liveExtraStages[0];m.boosts.evasion=m.liveExtraStages[1];}
        if(m.conditions?.leechSeed&&m===state.p1)state.field.p1Seeded=true;
        if(m.conditions?.leechSeed&&m===state.p2)state.field.p2Seeded=true;
        if(m.liveKO){m.curHpFlat=0;m.partyKO=true;}
        delete m.liveStats;delete m.liveTypes;delete m.livePP;delete m.liveSlot;delete m.liveKO;delete m.liveIncomplete;delete m.liveExtraStages;
        delete m.conditions;delete m.openingTurn;
      }
      state.live.data=null;state.live.onField=[];
      updateNotice(connection.current());
    }
    // Editing a combatant pauses prediction inputs until explicitly resumed.
    root.addEventListener('change',ev=>{if(ev.target.dataset.ed)pauseLive();},true);
    root.addEventListener('input',ev=>{if(ev.target.closest('[data-mv-wrap],[data-sp-wrap],[data-ed]'))pauseLive();},true);
    root.addEventListener('click',ev=>{
      if(ev.target.closest('[data-mega],[data-mv-pick],[data-sp-pick],[data-p1-mode],[data-opp-mode],[data-toggle-ko],[data-box-swap]'))pauseLive();
    },true);
    function subscribe(){
      if(!connection){liveSyncBtn.disabled=true;notice.hidden=false;document.getElementById('c-live-note').textContent=L.partial;return;}
      if(unsubscribe)return;
      unsubscribe=connection.subscribe(syncConnection);
      resumeLive();
    }
    liveSyncBtn.addEventListener('click',()=>{
      if(!connection)return;
      const info=connection.current();
      if(info.busy||info.paired)connection.disconnect();
      else connection.connect();
    });
    follow.addEventListener('click',()=>{if(paused)resumeLive();else{pauseLive();renderAll();}});
    window.addEventListener('pagehide',()=>{
      unsubscribe?.();unsubscribe=null;
      if(paint)cancelAnimationFrame(paint);paint=0;
    });
    window.addEventListener('pageshow',subscribe);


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
        for(const [key,name] of [['ToxicSpikes','Toxic Spikes'],['StickyWeb','Sticky Web']]){
          const value=f[pfx+key];
          if(value)entries.push({id:pfx+key,kind:pfx,label:tag+' · '+adapter.localizeMoveName(name)+(value===true?'':' ×'+value),hasTurns:false});
        }
        if (f[pfx + 'Spikes'] > 0) entries.push({ id: pfx + 'Spikes', kind: pfx, label: `${tag} · ${T('field.spikes')} ×${f[pfx + 'Spikes']}`, turns: null, hasTurns: false });
      };
      addSide('p1', T('calc.your_side'));
      addSide('p2', T('calc.foe_side'));
      for(const e of entries)if(f[e.id+'Inferred'])e.label+=' ≈';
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
        const stLbl = paused ? L.manual : state.live.status === 'live' ? T('calc.live_st_live')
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

    function adviceHtml(a,rows,r2) {
      if(!a)return state.p1.liveKO||state.p2.liveKO||state.p1.partyKO||state.p2.partyKO||(state.oppMode==='trainer'&&state.oppFainted.has(state.oppActiveIdx))?'<div class="c-advice">'+esc(L.out)+'</div>':'';
      const {best,threat,danger,switches,setup,heal,faster}=a;
      const lines=[];
      function line(name,text,warning=false){
        lines.push(`<div class="${warning?'c-risk':''}"><b>${esc(name)}</b> ${esc(text)}</div>`);
      }
      function describe(r){
        const ko=r.ko>0?' · KO '+Number((100*r.ko).toFixed(2))+'%':r.lethal?' · KO ?':'';
        return r.label+' · '+r.normal.min+'–'+r.normal.max+ko;
      }
      if(best)line(L.attack,describe(best));
      if(a.likely)line(L.watch,a.likely===threat?describe(threat):a.likely.label);
      else if(a.leaders.length)line(L.watch,a.leaders.map(r=>r.label).join(' / '));
      if(threat&&a.likely!==threat)line(L.threat,describe(threat));
      if(danger)line(L.risk,L.danger,true);
      if(faster!=null && a.likely===threat)line(faster===1?L.first:faster===-1?L.last:L.tie,
        L.priority+' '+best.priority+' / '+threat.priority+' · '+best.speed+' / '+threat.speed);
      if(setup)line(L.setup,setup.label);
      if(heal)line(L.heal,heal.label);
      const others=a.others;
      if(others.length)line(L.other,others.map(r=>r.label).join(' · '));
      for(const s of switches.filter(s=>s.hp>s.hazard+s.hit[1]).slice(0,2)){
        const name=adapter.monByKey.get(s.key)?.locName;
        const hit=s.hit[1]===0?L.immune:(s.resists?L.resist+' ':'')+s.hit.join('–');
        line(L.switch+' · '+name, L.hazard+' '+s.hazard+' + '+threat.label+' '+hit+' · '+L.worst+' '+s.worst+(s.web?' · '+T('trainers.stat_spe')+' '+(s.web>0?'+':'')+s.web:'')+(s.entryStatus?' · '+s.entryStatus.toUpperCase():''),s.margin<=0);
      }
      const revenge=rows.find(r=>!r.active&&!r.fainted&&r.faster&&
        r.maxPct>=state.p1.curHpPct&&!state.live.onField?.includes(r.slot));
      if(best?.lethal&&revenge)line(L.revenge,adapter.monByKey.get(revenge.monState.key)?.locName+' · '+revenge.bestDmgMoveLocal,true);
      const mask=window.BB2Gen5AI.trainerMask(state.p2.trainerId,state.p2.trainerDifficulty||state.oppDiff);
      if(mask!==null)line(L.flags,'0x'+mask.toString(16).toUpperCase());
      if(!lines.length)return '';
      return `<aside class="c-advice"><header><strong>${esc(L.title)}</strong> ${esc(L.note)} ${state.field.gameType==='Doubles'?esc(L.double):''}</header><div>${lines.join('')}</div></aside>`;
    }

    let calcKey='',cached;
    let previousHits={};
    function currentCalcs(){
      for(const side of ['p1','p2'])for(let i=0;i<4;i++){
        const key=side+':'+i,m=state[side];
        const stamp=[m.key,m._uid,m.moves[i],m.ability,m.item,side==='p1'?state.myActiveIdx:state.oppActiveIdx].join('|');
        if(previousHits[key]!==stamp)delete state.multiHitOverride[key];
        previousHits[key]=stamp;
      }
      syncActiveMonToTeam('p1');
      syncActiveMonToTeam('p2');
      const key=JSON.stringify([state.p1,state.p2,state.p1Mode,state.oppMode,state.myTeam,state.myActiveIdx,
        state.oppTeam,state.oppActiveIdx,[...state.oppFainted],state.field,state.multiHitOverride,state.live.onField,state.oppDiff]);
      if(calcKey!==key){
        const context=battleContext();
        const result=computeAllCalcs(context);
        result.advice=window.BB2Gen5AI.advise({adapter,state:context,matchupCache,...result});
        cached=result;
        calcKey=key;
      }
      return cached;
    }


    // Do not rebuild either editor or replace a focused field while HP
    // ticks down. Fall back to the full layout on a switch, KO or new effect.
    let previousLayout='';
    function renderAll(fromLive=false) {
      const openPanels=[...root.querySelectorAll('details[data-panel][open]')].map(e=>e.dataset.panel);
      const { p1Calc, p2Calc, p1Spe, p2Spe, r1, r2, aiRows, oppMoveHints, advice } = currentCalcs();
      topDiffWrap.hidden=!!opponent&&!paused;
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
        const seesKo = !!(r.pp!==0&&r.normal && r.normal.max > 0 && (hint.seesKo || r.normal.max >= defCurHp));
        let dmgTxt = '—';
        if (!r.empty && !r.failed && r.normal) {
          dmgTxt = fmtRange(r.normal);
          if (view.showCrit && r.crit && r.crit.max > 0) {
            dmgTxt += ` / ${fmtRange(r.crit)}`;
          }
        }
        const forcedBadge = hint.forcedUse&&r.pp!==0
          ? `<span class="c-forced-badge">${esc(L.pivot)}</span>`
          : '';
        return `<button type="button" class="c-mv-btn${sel ? ' selected' : ''}" data-pick-calc="${side}:${r.idx}"><span class="c-mv-lbl">${esc(r.label)}${r.failed?' · ?':''}${r.pp===0?' · 0 PP':''}${forcedBadge}</span><span class="pct ${pctClass(maxP, seesKo)}">${dmgTxt}</span></button>`;
      }).join('');

      const activeDetail = (state.selectedCalc.side === 'p1' ? r1 : r2)[state.selectedCalc.moveIdx] || r1[0];
      const teamCls = view.teamLayout === 'vertical' ? 'vert' : 'horiz';

      const layout=state.live.data&&state.live.autoHp&&state.live.status==='live'
        ? JSON.stringify([state.myTeam,state.oppTeam,state.myActiveIdx,state.oppActiveIdx,state.field,view,
          state.live.onField,state.live.autoStats,state.live.autoField],(key,v)=>key==='curHpFlat'||key==='curHpPct'?undefined:v) : '';
      const predictionFor=row=>row.fainted?'':row.slot===state.oppActiveIdx?advice?.leaders.map(r=>r.label).join(' / '):row.predictedLocal;
      const hpOnly=fromLive===true&&layout&&layout===previousLayout;
      previousLayout=layout;

      // LEFT: Editable 6-slot Team + Collapsible Icon Box
      let leftTeamBoxHtml = '';
      if (state.p1Mode === 'save') {
        const boxData=state.live.party&&!paused?{trainer:'Live Sync',party:state.myTeam,boxes:[]}:saveData;
        if (!boxData || (!boxData.party.length && !boxData.boxes.length)) {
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
                <button type="button" class="c-slot-card${state.live.onField.includes(idx)?' c-on-field':''}${isAct ? ' active' : ''}" data-my-slot="${idx}">
                  ${rec.sprite ? `<img src="${esc(rec.sprite)}" alt="">` : ''}
                  <div class="c-slot-info">
                    <span class="c-slot-name">${esc(rec.locName)}${m.liveKO||m.partyKO?' · KO':''}</span>
                    <span class="c-slot-sub">Lv${m.level} · ${esc(adapter.localizeAbilityName(m.ability))}</span>
                  </div>
                </button>`;
            }
            return `
              <button type="button" class="c-slot-card${state.live.onField.includes(idx)?' c-on-field':''}${isAct ? ' active' : ''}" data-my-slot="${idx}" title="${esc(rec.locName)} Lv${m.level}">
                ${rec.sprite ? `<img src="${esc(rec.sprite)}" alt="">` : ''}
                <span class="c-slot-name">${esc(rec.locName)}${m.liveKO||m.partyKO?' · KO':''}</span>
                <span class="c-slot-sub">Lv${m.level}</span>
              </button>`;
          }).join('');

          const inTeamUids = new Set(state.myTeam.map((m) => m._uid).filter(Boolean));
          let boxDrawerHtml = '';
          if (state.boxOpen&&boxData===saveData) {
            const bf = state.boxFilter.trim().toLowerCase();
            const allBoxPool = [
              ...boxData.party.map((m, i) => ({ m, uid: 'party:' + i })),
              ...boxData.boxes.map((m, i) => ({ m, uid: 'box:' + i })),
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
                <span class="c-sublbl">${esc(boxData.trainer || T('calc.party'))} · ${esc(T('calc.party'))} (${state.myTeam.length})</span>
                <button type="button" class="c-chip" id="c-toggle-box" ${boxData!==saveData?'hidden':''} aria-pressed="${state.boxOpen}">
                  ${state.boxOpen ? '▾ ' + esc(T('calc.hide_box')) : '▸ ' + esc(T('calc.show_box'))} (${boxData.boxes.length})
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
          const predicted=predictionFor(row);
          const prediction=predicted?`<span class="c-slot-sub" data-prediction="${row.slot}" title="${esc(L.watch+' · '+predicted)}">≈ ${esc(predicted)}</span>`:'';
          const rankTxt = row.fainted ? 'KO' : row.active ? 'ON' : ('#' + row.orderRank);
          const rankCls = row.orderRank === 1 ? 'next1' : row.orderRank === 2 ? 'next2' : '';
          if (teamCls === 'vert') {
            return `
              <div class="c-slot-card${state.live.onField.includes(row.slot)?' c-on-field':''}${row.slot===state.oppActiveIdx ? ' active' : ''}${row.fainted ? ' fainted' : ''}" data-opp-slot="${row.slot}">
                <span class="c-ai-rank ${rankCls}">${rankTxt}</span>
                ${rec.sprite ? `<img src="${esc(rec.sprite)}" alt="">` : ''}
                <div class="c-slot-info">
                  <span class="c-slot-name">${esc(rec.locName)} <small style="color:var(--muted)">Lv${row.monState.level}</small></span>
                  ${prediction}
                  <span class="c-slot-sub">${esc(row.bestMoveLocal)} · ${row.minPct.toFixed(0)}–${row.maxPct.toFixed(0)}%</span>
                </div>
                <span class="c-ai-score">${row.score} BP</span>
                <button type="button" class="c-ko-btn${row.fainted ? ' is-ko' : ''}" data-toggle-ko="${row.slot}">KO</button>
              </div>`;
          }
          // Horizontal single-row card matching Your Team row!
          const tip = `${rec.locName} Lv${row.monState.level} · AI: ${row.score} BP (${row.bestMoveLocal}, ${row.minPct.toFixed(0)}-${row.maxPct.toFixed(0)}%)`;
          return `
            <div class="c-slot-card${state.live.onField.includes(row.slot)?' c-on-field':''}${row.slot===state.oppActiveIdx ? ' active' : ''}${row.fainted ? ' fainted' : ''}" data-opp-slot="${row.slot}" title="${esc(tip)}">
              <div class="c-slot-top-row">
                <span class="c-ai-rank ${rankCls}">${rankTxt}</span>
                <button type="button" class="c-ko-btn${row.fainted ? ' is-ko' : ''}" data-toggle-ko="${row.slot}">KO</button>
              </div>
              ${rec.sprite ? `<img src="${esc(rec.sprite)}" alt="">` : ''}
              <span class="c-slot-name">${esc(rec.locName)}</span>
              <span class="c-slot-sub">Lv${row.monState.level} · ${row.score}BP</span>
              ${prediction}
            </div>`;
        }).join('');

        let oppTeamSectionHtml = '';
        if (state.oppLoading) {
          oppTeamSectionHtml = `<div class="c-team-wrap"><div class="c-status-msg">${esc(T('calc.loading_region'))}</div></div>`;
        } else if (!opponent && curTr && curTr.isPool) {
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
        if(opponent)oppTopHtml=oppTeamSectionHtml;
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

      const shownField=battleContext().field;
      const sideExtrasHtml = (pfx) => isDoublesOrTriples
        ? `<label><input type="checkbox"${shownField[pfx + 'FriendGuard'] ? ' checked' : ''} data-f-chk="${pfx}FriendGuard"> ${esc(T('calc.friend_guard'))}</label>` +
          `<label><input type="checkbox"${shownField[pfx + 'Battery'] ? ' checked' : ''} data-f-chk="${pfx}Battery"> ${esc(T('calc.battery'))}</label>` +
          `<label><input type="checkbox"${shownField[pfx + 'PowerSpot'] ? ' checked' : ''} data-f-chk="${pfx}PowerSpot"> ${esc(T('calc.power_spot'))}</label>` +
          `<label><input type="checkbox"${shownField[pfx + 'FlowerGift'] ? ' checked' : ''} data-f-chk="${pfx}FlowerGift"> ${esc(T('calc.flower_gift'))}</label>`
        : '';

      const bdHtml = renderBreakdownHtml();
      const summary = `
        ${adviceHtml(advice,aiRows,r2)}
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
          <div class="c-detail-main">${esc(activeDetail?.failed ? (activeDetail.enName?missingDamage(activeDetail.enName):L.uncertain) : p2Calc ? activeDetail?.headline || '—' : pendingLabel)}</div>
          <div class="c-detail-grid">
            ${activeDetail && !activeDetail.failed && !activeDetail.empty ? renderDamageLine(T('calc.normal_hit'), activeDetail.normal, false) : ''}
            ${activeDetail && !activeDetail.failed && !activeDetail.empty ? renderDamageLine(T('calc.crit_hit'), activeDetail.crit, true) : ''}
            ${renderCritChanceLine(activeDetail)}
            ${renderMultiHitAvgLine(activeDetail)}
          </div>
        </section>

      `;
      const previous=hpOnly&&root.querySelector('.c-summary');
      if(previous){
        previous.innerHTML=summary;
        for(const row of aiRows){
          const label=predictionFor(row),node=root.querySelector('[data-prediction="'+row.slot+'"]');
          if(node&&!label){node.textContent=node.title='';}
          else if(node&&label&&node.textContent!=='≈ '+label){
            node.textContent='≈ '+label;
            node.title=L.watch+' · '+label;
          }
        }
        for(const [side,poke,member] of [['p1',p1Calc,state.p1],['p2',p2Calc,state.p2]]){
          const input=root.querySelector(`[data-ed="${side}"][data-prop^="curHp"]`);
          if(!input||!poke)continue;
          input.value=view.hpDisplay==='flat'?poke.originalCurHP:member.curHpPct;
          input.closest('.c-field').querySelector('label').textContent=
            T(view.hpDisplay==='flat'?'calc.hp_flat':'calc.hp_pct')+' ('+poke.originalCurHP+'/'+poke.maxHP()+')';
        }
        const historyPanel=root.querySelector('.c-bd-panel');
        if(historyPanel&&view.bdOpen&&!historyPanel.contains(document.activeElement))historyPanel.outerHTML=bdHtml;
        return;
      }
      const calcMainHtml=`
        ${fmtBannerHtml}
        <div class="c-summary">${summary}</div>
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
            ${advancedField()}
            <div class="c-fgroup">
              <span class="c-sublbl">${esc(T('calc.weather'))}${state.field.weatherInferred?' ≈':''}</span>
              <div class="c-chips">${weatherBtns}</div>
            </div>
            <div class="c-fgroup">
              <span class="c-sublbl">${esc(T('calc.terrain'))}${state.field.terrainInferred?' ≈':''}</span>
              <div class="c-chips">${terrainBtns}</div>
            </div>
            <div class="c-fgroup">
              <span class="c-sublbl">${esc(T('calc.global_effects'))}</span>
              <div class="c-chips">
                <button type="button" class="c-chip" data-f-tog="isTrickRoom" aria-pressed="${state.field.isTrickRoom}">${esc(T('field.trick_room'))}${state.field.isTrickRoomInferred?' ≈':''}</button>
                <button type="button" class="c-chip" data-f-tog="isGravity" aria-pressed="${state.field.isGravity}">${esc(T('field.gravity'))}${state.field.isGravityInferred?' ≈':''}</button>
                <button type="button" class="c-chip" data-f-tog="isMagicRoom" aria-pressed="${state.field.isMagicRoom}">${esc(T('field.magic_room'))}${state.field.isMagicRoomInferred?' ≈':''}</button>
              </div>
            </div>
            <div class="c-fgroup">
              <div class="c-sides">
                <div class="c-side-box">
                  <span class="c-sublbl">${esc(T('calc.your_side'))}</span>
                  <label><input type="checkbox"${state.field.p1Reflect ? ' checked' : ''} data-f-chk="p1Reflect"> ${esc(T('field.reflect'))}${state.field.p1ReflectInferred?' ≈':''}</label>
                  <label><input type="checkbox"${state.field.p1LightScreen ? ' checked' : ''} data-f-chk="p1LightScreen"> ${esc(T('field.light_screen'))}${state.field.p1LightScreenInferred?' ≈':''}</label>
                  <label><input type="checkbox"${state.field.p1AuroraVeil ? ' checked' : ''} data-f-chk="p1AuroraVeil"> ${esc(T('field.aurora_veil'))}${state.field.p1AuroraVeilInferred?' ≈':''}</label>
                  <label><input type="checkbox"${state.field.p1Tailwind ? ' checked' : ''} data-f-chk="p1Tailwind"> ${esc(T('field.tailwind'))}${state.field.p1TailwindInferred?' ≈':''}</label>
                  <label><input type="checkbox"${state.field.p1SR ? ' checked' : ''} data-f-chk="p1SR"> ${esc(T('field.stealth_rock'))}${state.field.p1SRInferred?' ≈':''}</label>
                  <label><input type="checkbox"${state.field.p1HelpingHand ? ' checked' : ''} data-f-chk="p1HelpingHand"> ${esc(T('field.helping_hand'))}</label>
                  ${sideExtrasHtml('p1')}
                  <div class="c-spikes-row"><span>${esc(T('field.spikes'))}${state.field.p1SpikesInferred?' ≈':''}</span><div class="c-chips">${spikesBtns('p1Spikes')}</div></div>
                </div>
                <div class="c-side-box">
                  <span class="c-sublbl">${esc(T('calc.foe_side'))}</span>
                  <label><input type="checkbox"${state.field.p2Reflect ? ' checked' : ''} data-f-chk="p2Reflect"> ${esc(T('field.reflect'))}${state.field.p2ReflectInferred?' ≈':''}</label>
                  <label><input type="checkbox"${state.field.p2LightScreen ? ' checked' : ''} data-f-chk="p2LightScreen"> ${esc(T('field.light_screen'))}${state.field.p2LightScreenInferred?' ≈':''}</label>
                  <label><input type="checkbox"${state.field.p2AuroraVeil ? ' checked' : ''} data-f-chk="p2AuroraVeil"> ${esc(T('field.aurora_veil'))}${state.field.p2AuroraVeilInferred?' ≈':''}</label>
                  <label><input type="checkbox"${state.field.p2Tailwind ? ' checked' : ''} data-f-chk="p2Tailwind"> ${esc(T('field.tailwind'))}${state.field.p2TailwindInferred?' ≈':''}</label>
                  <label><input type="checkbox"${state.field.p2SR ? ' checked' : ''} data-f-chk="p2SR"> ${esc(T('field.stealth_rock'))}${state.field.p2SRInferred?' ≈':''}</label>
                  <label><input type="checkbox"${state.field.p2HelpingHand ? ' checked' : ''} data-f-chk="p2HelpingHand"> ${esc(T('field.helping_hand'))}</label>
                  ${sideExtrasHtml('p2')}
                  <div class="c-spikes-row"><span>${esc(T('field.spikes'))}${state.field.p2SpikesInferred?' ≈':''}</span><div class="c-chips">${spikesBtns('p2Spikes')}</div></div>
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
      for(const el of root.querySelectorAll('details[data-panel]'))if(openPanels.includes(el.dataset.panel))el.open=true;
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
            mon.key = found.k; resetSimulation(mon);
            delete mon._preMegaAbility;
            if (found.abilities[0]) mon.ability = adapter.abilById.get(found.abilities[0])?.enName || mon.ability;
          setEntryField(mon);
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
          editMove(mon,idx,'');
        } else if (firstOpt) {
          editMove(mon,idx,firstOpt.dataset.mvPick);
        } else {
          editMove(mon,idx,adapter.resolveMoveEnName(inp.value,true));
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
          mon.key = found.k; resetSimulation(mon);
          delete mon._preMegaAbility;
          if (found.abilities[0]) mon.ability = adapter.abilById.get(found.abilities[0])?.enName || mon.ability;
          setEntryField(mon);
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
          editMove(mon,idx,mvOpt.dataset.mvPick);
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
          if(opponent&&!state.live.onField.includes(idx))pauseLive();
          syncActiveMonToTeam('p1');
          state.myActiveIdx = idx;
          state.p1 = cloneMon(state.myTeam[idx]);
          if(!state.live.data)setEntryField(state.p1);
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
          state.oppFainted.delete(state.oppActiveIdx);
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
          for(const revived of [state.oppTeam[slot],slot===state.oppActiveIdx?state.p2:null]){
            if(revived?.partyKO){delete revived.partyKO;revived.curHpFlat=null;revived.curHpPct=100;}
          }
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
          if(opponent&&!state.live.onField.includes(slot))pauseLive();
          syncActiveMonToTeam('p2');
          state.oppActiveIdx = slot;
          state.p2 = cloneMon(state.oppTeam[slot]);
          if(!state.live.data)setEntryField(state.p2);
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
      if (fw) { delete state.field.weatherInferred; state.field.weather = fw.dataset.fWeather; renderAll(); return; }
      const ft = t.closest('[data-f-terrain]');
      if (ft) { delete state.field.terrainInferred; state.field.terrain = ft.dataset.fTerrain; renderAll(); return; }
      const ftype = t.closest('[data-f-type]');
      if (ftype) { state.field.gameType = ftype.dataset.fType; renderAll(); return; }
      const ftog = t.closest('[data-f-tog]');
      if (ftog) { delete state.field[ftog.dataset.fTog+'Inferred']; state.field[ftog.dataset.fTog] = !state.field[ftog.dataset.fTog]; renderAll(); return; }
      const fsp = t.closest('[data-f-spikes]');
      if (fsp) {
        const [k, n] = fsp.dataset.fSpikes.split(':');
        delete state.field[k+'Inferred'];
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
        if(!preferences.includes(k))return;
        state.live[k]=!state.live[k];
        try{localStorage.setItem(livePrefs,JSON.stringify(Object.fromEntries(preferences.map(k=>[k,state.live[k]]))));}catch{}
        if(state.live.status==='demo'){applyLiveSyncData();renderAll();}
        else resumeLive();
        return;
      }
      if(t.closest('#c-live-sync-team')){endDemo();resumeLive();return;}
      if(t.closest('#c-live-demo')){
        if(demo){endDemo();resumeLive();renderAll();return;}
        const data=buildDemoLiveData();
        if(!data)return;
        demo={field:state.field,p1:state.p1,p2:state.p2,myTeam:state.myTeam,oppTeam:state.oppTeam};
        state.field={...state.field,turns:{...state.field.turns}};
        state.p1=cloneMon(state.p1);state.p2=cloneMon(state.p2);
        state.myTeam=state.myTeam.map(cloneMon);state.oppTeam=state.oppTeam.map(cloneMon);
        state.live.status='demo';state.live.data=data;
        document.getElementById('c-live-note').textContent=T('calc.live_st_demo');
        follow.hidden=true;
        applyLiveSyncData();renderAll();return;
      }
      const bRm = t.closest('[data-buff-rm]');
      if (bRm) {
        const id = bRm.dataset.buffRm;
        delete state.field[id+'Inferred'];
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
        delete state.field[el.dataset.buffTurn+'Inferred'];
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

      if(el.dataset.toxic){
        const k=el.dataset.toxic+'ToxicSpikes';
        state.field[k]=Number(el.value);
        delete state.field[k+'Inferred'];renderAll();return;
      }
      if(el.dataset.order){
        state.field.p1Order=el.value;
        state.field.p2Order=el.value==='first'?'last':el.value==='last'?'first':'';
        renderAll();return;
      }
      if (el.dataset.fChk) {
        state.field[el.dataset.fChk] = el.checked;
        if(/FriendGuard|PowerSpot|Battery|FlowerGift/.test(el.dataset.fChk))state.field[el.dataset.fChk+'Override']=el.checked;
        delete state.field[el.dataset.fChk+'Inferred'];
        renderAll();
        return;
      }

      const side = el.dataset.ed;
      if (!side) return;
      const mon = side === 'p1' ? state.p1 : state.p2;
      if(el.dataset.stage){
        if(mon.liveExtraStages){
          mon.boosts.accuracy=mon.liveExtraStages[0];mon.boosts.evasion=mon.liveExtraStages[1];
          delete mon.liveExtraStages;
        }
        mon.boosts[el.dataset.stage]=Math.max(-6,Math.min(6,Math.trunc(+el.value||0)));
        syncActiveMonToTeam(side);renderAll();return;
      }
      if(el.dataset.sim){
        const k=el.dataset.sim;
        if(el.value==='auto')delete mon[k];
        else if(el.type==='checkbox')mon[k]=el.checked;
        else if(el.type==='number'){
          if(el.value==='')delete mon[k];
          else mon[k]=Math.max(+el.min,Math.min(+el.max,Math.trunc(+el.value)));
        }else mon[k]=k==='alliesFainted'?Number(el.value):el.value;
        if(k==='metronome')delete mon.lastMove;
        syncActiveMonToTeam(side);
        renderAll();
        return;
      }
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
          mon.key = found.k; resetSimulation(mon);
          delete mon._preMegaAbility;
          if (found.abilities[0]) mon.ability = adapter.abilById.get(found.abilities[0])?.enName || mon.ability;
          setEntryField(mon);
          const primalW = adapter.PRIMAL_WEATHER_BY_ABILITY[mon.ability];
          if (primalW) state.field.weather = primalW;
          syncActiveMonToTeam(side);
          renderAll();
        }
        return;
      }
      if (el.dataset.abil) {
        mon.ability = findAbilByInput(el.value);
        resetAbility(mon);
        setEntryField(mon);
        const primalW = adapter.PRIMAL_WEATHER_BY_ABILITY[mon.ability];
        if (primalW) state.field.weather = primalW;
        syncActiveMonToTeam(side);
        renderAll();
        return;
      }
      if (el.dataset.item) {
        mon.item = adapter.canonicalItem(adapter.resolveItemEnName(el.value));
        if (adapter.syncFormForItem) adapter.syncFormForItem(mon);
        syncActiveMonToTeam(side);
        renderAll();
        return;
      }
      if (el.dataset.prop) {
        const p = el.dataset.prop;
        if (p==='curHpFlat'||p==='curHpPct') {
          if(mon.partyKO && !(Number(el.value)>0)){renderAll();return;}
          if(Number(el.value)>0)delete mon.partyKO;
        }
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
          if(p==='level'&&!mon.partyKO&&mon.curHpFlat!=null){
            const before=adapter.buildCalcPokemon(mon);
            if(before&&before.originalCurHP===before.maxHP()){mon.curHpFlat=null;mon.curHpPct=100;}
          }
          mon[p] = p === 'level' ? adapter.normalizeLevel(el.value === '' ? mon.level : el.value) : el.value;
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
          editMove(mon,idx,'');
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
    subscribe();
    if(!paint)renderAll();
  }

  boot();
})();
