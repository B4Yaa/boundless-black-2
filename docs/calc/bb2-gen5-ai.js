/* Boundless Black 2 — Gen 5 (Black 2 / White 2) Switch-In AI Preview
 * Faithful port of Gen 5 post-KO switch-in scoring (effective BP = moveBP * typeEffectiveness)
 * enhanced with live @smogon/calc damage %, speed comparison (Trick Room / Tailwind / Weather),
 * and ability immunities.
 */
(function (global) {
  'use strict';

  const ABILITY_IMMUNITY = {
    'Levitate': 'Ground',
    'Earth Eater': 'Ground',
    'Water Absorb': 'Water',
    'Storm Drain': 'Water',
    'Dry Skin': 'Water',
    'Storm Master': 'Water',
    'Volt Absorb': 'Electric',
    'Motor Drive': 'Electric',
    'Lightning Rod': 'Electric',
    'Volt Fist': 'Electric',
    'Flash Fire': 'Fire',
    'Well-Baked Body': 'Fire',
    'Sap Sipper': 'Grass',
    'Wonder Guard': 'WONDER',
  };

  function typeEffectiveness(typeChart, moveType, defTypes, defAbility) {
    if (!moveType || !typeChart || !typeChart[moveType]) return 1;
    const imm = ABILITY_IMMUNITY[defAbility];
    if (imm && imm === moveType) return 0;
    let eff = 1;
    for (const dt of defTypes) {
      if (!dt) continue;
      const v = typeChart[moveType][dt];
      if (typeof v === 'number') eff *= v;
    }
    if (imm === 'WONDER' && eff <= 1) return 0;
    return eff;
  }

  /**
   * Compute Gen 5 B2W2 switch-in priority ranking for all non-fainted opposing team slots
   * against the currently active player Pokémon.
   *
   * @param {Object} ctx { engine, gen, playerState, enemyTeam, activeEnemyIdx, faintedSet, fieldState, adapter }
   * @returns {Array<{ slot, score, bestMove, bestMoveLocal, maxPct, minPct, faster, koChance, fainted, active }>}
   */
  function rankGen5SwitchIn(ctx) {
    const { engine, gen, playerState, enemyTeam, activeEnemyIdx, faintedSet, fieldState, adapter } = ctx;
    if (!Array.isArray(enemyTeam) || !enemyTeam.length || !playerState) return [];

    const typeChart = engine.TYPE_CHART[8];
    const pPoke = adapter.buildCalcPokemon(playerState);
    const pTypes = pPoke.types || ['Normal'];
    const pAbility = pPoke.ability || '';
    const fs = fieldState || {};
    const field = adapter.buildCalcField(fs);
    const revField = adapter.buildCalcField(fs, true);

    const pSpe = adapter.effectiveSpeed(pPoke, field, false);
    const isTR = !!fs.isTrickRoom;
    const singleTargetSpread = !!fs.singleTargetSpread;

    const rows = enemyTeam.map((monState, slot) => {
      const isFainted = faintedSet && faintedSet.has(slot);
      const isActive = slot === activeEnemyIdx;
      const ePoke = adapter.buildCalcPokemon(monState);
      const eSpe = adapter.effectiveSpeed(ePoke, field, true);
      const faster = isTR ? (eSpe < pSpe) : (eSpe > pSpe);
      const speedTie = eSpe === pSpe;

      // 1. Pure Gen 5 B2W2 switch-in score: max(moveBP * typeEffectiveness(moveType, playerTypes))
      let bestBp = 0;
      let bestMoves = [];
      let bestDamagePct = 0;
      let bestMinPct = 0;
      let bestDmgMove = null;
      let bestKoText = '';

      const moveList = (monState.moves || []).filter(Boolean);
      for (const mvIdOrName of moveList) {
        const mvName = adapter.resolveMoveEnName(mvIdOrName);
        if (!mvName) continue;
        let calcMv;
        try {
          calcMv = adapter.buildCalcMove(mvName, false, { singleTargetSpread });
        } catch {
          continue;
        }
        if (!calcMv || calcMv.category === 'Status') continue;

        let bp = calcMv.bp || 0;
        if (bp === 1) bp = 60; // Gen 5 AI treats variable-BP moves (Low Kick, Grass Knot, Gyro Ball) as 60 BP
        const eff = typeEffectiveness(typeChart, calcMv.type, pTypes, pAbility);
        const effBp = Math.round(bp * eff);

        if (effBp > bestBp) {
          bestBp = effBp;
          bestMoves = [mvName];
        } else if (effBp === bestBp && effBp > 0) {
          bestMoves.push(mvName);
        }

        // Also compute real damage % against the player's active Pokémon
        try {
          const res = adapter.calculate(ePoke, pPoke, calcMv, revField);
          const range = res.range();
          const maxHp = pPoke.maxHP() || 1;
          const minPct = (range[0] / maxHp) * 100;
          const maxPct = (range[1] / maxHp) * 100;
          if (maxPct > bestDamagePct) {
            bestDamagePct = maxPct;
            bestMinPct = minPct;
            bestDmgMove = mvName;
            try {
              const ko = res.kochance();
              bestKoText = ko && ko.text ? ko.text : '';
            } catch {}
          }
        } catch {}
      }

      const bestMoveEn = bestMoves[0] || bestDmgMove || '';
      return {
        slot,
        monState,
        score: bestBp,
        bestMoveEn,
        bestMoveLocal: bestMoves.map((m) => adapter.localizeMoveName(m)).join(', ') || '—',
        bestDmgMoveLocal: bestDmgMove ? adapter.localizeMoveName(bestDmgMove) : '—',
        minPct: bestMinPct,
        maxPct: bestDamagePct,
        koText: bestKoText,
        faster,
        speedTie,
        eSpe,
        pSpe,
        fainted: isFainted,
        active: isActive,
        orderRank: 0,
      };
    });

    // Sort eligible bench candidates by Gen 5 score desc (tie-break: original party slot order)
    const bench = rows
      .filter((r) => !r.fainted && !r.active)
      .sort((a, b) => (b.score !== a.score ? b.score - a.score : a.slot - b.slot));

    bench.forEach((r, idx) => {
      r.orderRank = idx + 1;
    });

    return rows;
  }

  const PIVOT_MOVES = new Set(['U-turn', 'Volt Switch', 'Flip Turn']);

  /**
   * Analyze opponent's 4 active moves for Gen 5 Expert AI hints:
   * - seesKo: move's max damage >= player's current HP (AI KO pool — AI picks randomly among KO moves)
   * - forcedUse: Effect 228 (U-turn / Volt Switch / Flip Turn) high-priority pivot condition
   *   when no move sees a KO, AI has alive bench, move is >= 1x effective, AI is faster,
   *   and AI has no other super-effective move.
   */
  function analyzeOpponentMoves(ctx) {
    const { engine, p1Calc, p2Calc, r2, p1Spe, p2Spe, isTrickRoom, hasBench, adapter } = ctx;
    const typeChart = engine?.TYPE_CHART?.[8];
    const p1CurHp = Math.max(1, p1Calc?.originalCurHP ?? p1Calc?.maxHP?.() ?? 1);
    const p1Types = p1Calc?.types || ['Normal'];
    const p1Abil = p1Calc?.ability || '';
    const aiFaster = isTrickRoom ? (p2Spe < p1Spe) : (p2Spe > p1Spe);

    let anySeesKo = false;
    let hasOtherSuperEffective = false;
    const effByIdx = new Map();

    for (const r of (r2 || [])) {
      if (r.empty || !r.normal) continue;
      if (r.normal.max >= p1CurHp) anySeesKo = true;
      let eff = 1;
      try {
        const mv = adapter.buildCalcMove(r.enName, false);
        if (mv && mv.category !== 'Status') {
          eff = typeEffectiveness(typeChart, mv.type, p1Types, p1Abil);
          if (eff > 1 && !PIVOT_MOVES.has(r.enName)) {
            hasOtherSuperEffective = true;
          }
        }
      } catch {}
      effByIdx.set(r.idx, eff);
    }

    const out = {};
    for (const r of (r2 || [])) {
      if (r.empty || !r.normal) {
        out[r.idx] = { seesKo: false, forcedUse: false };
        continue;
      }
      const seesKo = r.normal.max >= p1CurHp;
      const eff = effByIdx.get(r.idx) ?? 1;
      const forcedUse = !!(
        !anySeesKo &&
        hasBench &&
        PIVOT_MOVES.has(r.enName) &&
        eff >= 1 &&
        aiFaster &&
        !hasOtherSuperEffective
      );
      out[r.idx] = { seesKo, forcedUse };
    }
    return out;
  }

  global.BB2Gen5AI = Object.freeze({
    rankGen5SwitchIn,
    typeEffectiveness,
    analyzeOpponentMoves,
  });
})(typeof window !== 'undefined' ? window : globalThis);
