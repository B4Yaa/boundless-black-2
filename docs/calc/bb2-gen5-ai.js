/* Boundless Black 2 — Gen 5 (Black 2 / White 2) Switch-In AI Preview
 * Heuristic model of Gen 5 post-KO switch-in scoring (effective BP = moveBP * typeEffectiveness)
 * enhanced with live @smogon/calc damage %, speed comparison (Trick Room / Tailwind / Weather),
 * and ability immunities.
 */
(function (global) {
  'use strict';

  const ABILITY_IMMUNITY = {
    'Levitate': 'Ground',
    'Eelevate': 'Ground',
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
    'Boiler': 'Fire',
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
  // Share the same support-move rules between the active opponent and bench.
  const recovery=new Set(['Recover','Roost','Softboiled','Soft-Boiled','Slack Off','Milk Drink','Shore Up',
    'Synthesis','Moonlight','Morning Sun','Heal Order','Life Dew','Strength Sap','Rest']);
  const setupMoves=new Set(['Calm Mind','Swords Dance','Nasty Plot','Dragon Dance','Quiver Dance','Bulk Up',
    'Shell Smash','Coil','Shift Gear','Tail Glow','Victory Dance','No Retreat','Clangorous Soul']);
  // BB2 1.1.0, a/0/2/1 (move effect at +16) and a/1/6/9 scripts 3/8.
  // Group by native effect, including newer moves sharing an older effect.
  const effects=new Map();
  for(const [effect,ids] of Object.entries({
    1:[47,79,95,142,147,320,464,718],
    7:[120,153],
    8:[138],
    10:[96,159,336],
    11:[106,110],
    16:[104],
    18:[45,589,608,668],
    19:[39,43],
    20:[81,490,527],
    21:[590],
    23:[28,108,134,148],
    24:[230],
    26:[117],
    28:[18,46],
    30:[160,594],
    31:[27,29,44,125,127,157,158,302,310,326,399,403,407,428,442,531,556,716,742,822,836],
    32:[105,135,208,303,456,659,791,816],
    33:[92],
    35:[113],
    37:[156],
    38:[12,32,90,329],
    40:[162,717,877],
    46:[54],
    47:[116],
    49:[48,109,186],
    50:[14],
    51:[112,151,334,842],
    52:[97,397],
    53:[417],
    54:[133],
    58:[204,297],
    59:[103],
    60:[178,184],
    62:[313,319],
    65:[115,694],
    66:[77,139],
    67:[78,86,137],
    79:[164],
    81:[99],
    84:[73],
    91:[220],
    93:[176],
    94:[170,199],
    98:[194],
    99:[175,179],
    100:[180],
    103:[98,183,245,410,418,420,425,453,709,857],
    107:[171],
    108:[107],
    109:[174],
    111:[182,197,588,596,661,792],
    114:[195],
    116:[203],
    118:[207],
    119:[210],
    120:[213],
    124:[219],
    127:[226],
    132:[234,235,236],
    142:[187,748,775,868],
    143:[244],
    144:[243],
    148:[248,353],
    150:[23,537],
    156:[111],
    165:[259],
    166:[260],
    167:[261],
    168:[262,575],
    170:[264],
    179:[273],
    181:[275],
    187:[281],
    190:[284,323,820],
    192:[286],
    194:[288],
    195:[289],
    199:[298],
    201:[300],
    205:[321,568,715,858],
    206:[322,455],
    208:[339],
    210:[346],
    211:[347],
    212:[349,837,882],
    213:[293],
    214:[355],
    220:[361],
    225:[366],
    226:[367],
    227:[368],
    237:[378,462,912],
    240:[381],
    243:[384],
    244:[385],
    248:[389,909],
    252:[393],
    258:[432],
    261:[250],
    265:[445,598],
    266:[446,564],
    270:[461],
    290:[483,601],
    308:[504],
    316:[74],
    322:[489],
  }))for(const id of ids)effects.set(id,Number(effect));
  const opening=new Set([10,11,12,13,14,15,16,18,19,20,21,22,23,24,30,35,47,49,50,51,52,53,54,55,56,58,59,60,61,62,63,64,65,66,67,79,84,108,109,118,156,165,166,167,181,187,192,199,205,206,208,211,213,225,226,240,252,258,261]);
  const hpPenalties=[
    new Set([7,32,37,98,99,116,132,168,194,214,220,270]),
    new Set([7,10,11,12,13,14,15,16,18,19,20,21,22,23,24,26,30,35,46,47,50,51,52,53,54,55,56,58,59,60,61,62,63,64,93,124,142,205,206,208,211,212,240,243,244,265]),
    new Set([10,11,12,13,14,15,16,18,19,20,21,22,23,24,26,30,35,46,47,50,51,52,53,54,55,56,58,59,60,61,62,63,64,81,93,94,124,142,143,144,190,201,205,206,208,210,211,212,226,227,265]),
    new Set([]),
    new Set([10,11,12,13,14,15,16,18,19,20,21,22,23,24,46,47,50,51,52,53,54,55,56,58,59,60,61,62,63,64,66,91,114,124,205,206,208,211,212,226,237,265]),
    new Set([1,7,10,11,12,13,14,15,16,18,19,20,21,22,23,24,26,30,33,35,38,40,46,47,49,50,51,52,53,54,55,56,58,59,60,61,62,63,64,66,67,91,93,94,100,114,118,119,120,124,143,144,167,205,206,208,211,212,226,237,265]),
  ];
  const moveEffects=new WeakMap();
  function effectsFor(adapter){
    if(!moveEffects.has(adapter)){
      moveEffects.set(adapter,new Map(adapter.moveList.map(m=>[m.enName,effects.get(m.id)])));
    }
    return moveEffects.get(adapter);
  }
  function maskFor(mon,difficulty){
    const mode=mon.trainerDifficulty||difficulty;
    // Unidentified opponents use a projection. Never display this as a read flag.
    return trainerMask(mon.trainerId,mode)??(mode==='challenge'?0x107:7);
  }
  function usable(row,mon,user,field) {
    if(row.empty||row.failed||row.pp===0)return false;
    const c=mon.conditions||{};
    if(c.recharge||c.disabledMove===row.enName)return false;
    if(c.encoreMove&&c.encoreMove!==row.enName)return false;
    const itemActive=!field.isMagicRoom&&user.ability!=='Klutz';
    if(itemActive&&c.choiceMove&&user.item?.startsWith('Choice ')&&c.choiceMove!==row.enName)return false;
    if(c.healBlock&&(recovery.has(row.enName)||row.enName==='Wish'))return false;
    if(row.category==='Status'&&(c.taunt||itemActive&&user.item==='Assault Vest'))return false;
    return true;
  }
  function viableStatus(name,e,mon,target,user,def,field){
    const c=mon.conditions||{},d=target.conditions||{};
    if(c.taunt||user.item==='Assault Vest'&&!field.isMagicRoom&&user.ability!=='Klutz')return false;
    if(c.healBlock&&(recovery.has(name)||name==='Wish'))return false;
    if(recovery.has(name)&&user.originalCurHP>=user.maxHP()&&name!=='Life Dew')return false;
    if(name==='Stealth Rock')return !field.p1SR;
    if(name==='Spikes')return !(field.p1Spikes>=3);
    if(name==='Toxic Spikes')return !(field.p1ToxicSpikes>=2);
    if(name==='Sticky Web')return !field.p1StickyWeb;
    if(name==='Reflect')return !field.p2Reflect;
    if(name==='Light Screen')return !field.p2LightScreen;
    if(name==='Tailwind')return !field.p2Tailwind;
    if(name==='Aurora Veil')return !field.p2AuroraVeil&&['Snow','Hail'].includes(field.weather);
    const types=def.types||[],ability=['Mold Breaker','Teravolt','Turboblaze'].includes(user.ability)?'':def.ability;
    const sleep=e===1||e===187,par=e===67,burn=e===167,poison=e===33||name==='Poison Gas'||name==='Poison Powder';
    if(sleep||par||burn||poison||e===84||name==='Taunt'){
      if(ability==='Magic Bounce')return false;
      if(name==='Taunt')return !d.taunt&&!['Aroma Veil','Oblivious'].includes(ability);
      if(e===84)return !d.leechSeed&&!types.includes('Grass');
      if(def.status||['Comatose','Purifying Salt'].includes(ability))return false;
      if(sleep&&(d.yawn||['Insomnia','Vital Spirit','Sweet Veil'].includes(ability)))return false;
      if(par&&(types.includes('Electric')||ability==='Limber'))return false;
      if(name==='Thunder Wave'&&(types.includes('Ground')||ABILITY_IMMUNITY[ability]==='Electric'))return false;
      if(burn&&(types.includes('Fire')||['Water Veil','Water Bubble'].includes(ability)))return false;
      if(poison&&(ability==='Immunity'||user.ability!=='Corrosion'&&types.some(t=>t==='Poison'||t==='Steel')))return false;
      if(['Spore','Sleep Powder','Stun Spore','Poison Powder'].includes(name)&&
        (types.includes('Grass')||ability==='Overcoat'||def.item==='Safety Goggles'))return false;
      const grounded=field.isGravity||(!types.includes('Flying')&&!['Levitate','Eelevate'].includes(def.ability)&&def.item!=='Air Balloon');
      if(grounded&&(field.terrain==='Misty'||sleep&&field.terrain==='Electric'))return false;
    }
    const stat={10:'atk',50:'atk',11:'def',51:'def',12:'spe',52:'spe',13:'spa',53:'spa',14:'spd',54:'spd'}[e];
    return !stat||!(mon.boosts?.[stat]>=6);
  }

  // Partial script model. Average each known random branch instead of
  // sampling a new move on every snapshot. Scores are not probabilities.
  function forecast(adapter,rows,mon,target,user,def,field,slower,difficulty,openingTurn){
    const byName=effectsFor(adapter),mask=maskFor(mon,difficulty);
    const candidates=rows.filter(r=>usable(r,mon,user,field)&&(r.category==='Status'
      ?viableStatus(r.enName,byName.get(r.enName),mon,target,user,def,field):r.normal?.max>0));
    const maxMin=Math.max(0,...candidates.map(r=>r.normal?.min||0));
    const hp=p=>Math.floor(100*p.originalCurHP/p.maxHP());
    const own=hp(user),foe=hp(def);
    const band=n=>n>70?0:n>30?1:2;
    const has=(m,...ids)=>m.moves?.some(n=>ids.includes(byName.get(n)));
    const chance=n=>(256-n)/256;
    function score(r){
      const e=byName.get(r.enName);
      let value=0;
      if((mask&2)&&r.category!=='Status'){
        if(r.normal.min>=def.originalCurHP){
          if(e!==7&&e!==148)value+=[170,248].includes(e)?4*chance(170):e===103?6:4;
        }else if(r.normal.min<maxMin)value--;
      }
      if(mask&4){
        if(e===67)value+=slower?3*chance(20):own<=70?-1:0;
        if(e===1&&has(mon,8,107))value+=chance(128);
        if([10,50,13,53,11,51,208,322,14,54,206,211].includes(e)){
          const stat=[10,50].includes(e)?'atk':[13,53].includes(e)?'spa':[11,51,208,322].includes(e)?'def':'spd';
          if(mon.boosts?.[stat]>=3)value-=chance(100);
          else if(own===100)value+=has(mon,127)?2:2*chance(128);
          if(own<40)value-=2;
          else if(own<=70&&(stat==='atk'||stat==='spa'))value-=2*chance(stat==='atk'?40:70);
        }
        if(e===12||e===52)value+=slower?2*chance(70)*(has(mon,31,32,37,132,214,79,91,150,98,127)?2:1):-3;
        if(e===212||e===290)value+=slower?chance(50):own<=50?-chance(50):0;
        if(e===225)value+=chance(64)*(!slower||own<31?-1:own>75?1:chance(64));
        if(e===316&&own<=70)value-=chance(50);
        if(e===308&&(mon.boosts?.def<0||mon.boosts?.spd<0))value--;
        if(e===266)value+=chance(128)*(1+(has(mon,28)?chance(64):0));
        if(e===33||e===84){
          if(maxMin)value-=3*chance(50)*(Number(own<=50)+Number(foe<=50));
          if(has(mon,14,111))value+=2*chance(60);
        }
        if(e===32||e===214){
          const bonus=2*chance(20)*(has(target,195)?chance(100):1);
          value+=!slower?-8:own<70?bonus:-3*chance(30)+bonus*(1-chance(30));
        }
      }
      if((mask&8)&&openingTurn&&opening.has(e))value+=2*chance(80);
      if(mask&256){
        if(hpPenalties[band(own)].has(e))value-=2*chance(50);
        if(hpPenalties[3+band(foe)].has(e))value-=2*chance(50);
      }
      return value;
    }
    const scores=candidates.map(score),top=Math.max(...scores);
    return {candidates,leaders:candidates.filter((r,i)=>scores[i]===top)};
  }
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

    const opposingKO = faintedSet?.size || 0;
    const isTR = !!fs.isTrickRoom;
    const singleTargetSpread = !!fs.singleTargetSpread;

    const rows = enemyTeam.map((monState, slot) => {
      const isFainted = faintedSet && faintedSet.has(slot);
      const isActive = slot === activeEnemyIdx || !!ctx.activeSlots?.includes(slot);
      // A single previous result per slot. The selected matchup has
      // already been calculated, including its hit-count overrides.
      const cacheKey='bench:'+slot;
      const signature=JSON.stringify([monState,playerState,fs,isFainted,isActive,opposingKO,ctx.difficulty]);
      const prior=ctx.matchupCache?.get(cacheKey);
      if(!isActive&&prior?.signature===signature)return {...prior.row,monState};
      const ePoke = adapter.buildCalcPokemon({...monState,teamFainted:monState.teamFainted??opposingKO});
      const pSpe = adapter.effectiveSpeed(pPoke, field, false, ePoke);
      const eSpe = adapter.effectiveSpeed(ePoke, field, true, pPoke);
      const faster = isActive&&fs.p2Order ? fs.p2Order==='first' : isTR ? (eSpe < pSpe) : (eSpe > pSpe);
      const speedTie = !(isActive&&fs.p2Order) && eSpe === pSpe;

      // 1. Pure Gen 5 B2W2 switch-in score: max(moveBP * typeEffectiveness(moveType, playerTypes))
      let bestBp = 0;
      let bestMoves = [];
      let bestDamagePct = 0;
      let bestMinPct = 0;
      let bestDmgMove = null;
      const choices=[];
      let bestKoText = '';

      const moveList = (monState.moves || []).filter((move,i)=>move&&monState.livePP?.[i]!==0);
      for (const mvIdOrName of moveList) {
        const mvName = adapter.resolveMoveEnName(mvIdOrName);
        if (!mvName) continue;
        let calcMv;
        try {
          calcMv = adapter.buildCalcMove(mvName, false, { singleTargetSpread });
        } catch {
          continue;
        }
        if (!calcMv||!usable({enName:mvName,category:calcMv.category},monState,ePoke,fs)) continue;
        if (calcMv.category === 'Status') {choices.push({enName:mvName,category:'Status'});continue;}

        let bp = calcMv.bp || 0;
        // Use a neutral placeholder for script-defined power in the
        // heuristic only. The damage engine still uses the move script.
        if (!bp) bp=60;
        let effectiveType=calcMv.type;

        let range;
        try {
          const active=slot===activeEnemyIdx&&ctx.activeDamage?.find(r=>r.enName===mvName&&!r.failed&&r.pp!==0);
          if(active){
            range=[active.normal.min,active.normal.max];effectiveType=active.attackType||effectiveType;
            bp=active.effectiveBP||bp;
          }else{
            const projection=adapter.calculate(ePoke,pPoke,calcMv,revField);
            range=projection.range();effectiveType=projection.move.type;
            bp=projection.rawDesc?.moveBP||projection.move.bp||bp;
          }
        }catch{continue;}
        if(!range[1])continue;
        const effBp=Math.round(bp*typeEffectiveness(typeChart,effectiveType,pTypes,pAbility));
        choices.push({enName:mvName,category:calcMv.category,normal:{min:range[0],max:range[1]}});
        if (effBp > bestBp) {
          bestBp = effBp;
          bestMoves = [mvName];
        } else if (effBp === bestBp && effBp > 0) {
          bestMoves.push(mvName);
        }

        const maxHp=pPoke.maxHP()||1;
        if (range[1]*100/maxHp > bestDamagePct) {
          bestDamagePct=range[1]*100/maxHp;
          bestMinPct=range[0]*100/maxHp;
          bestDmgMove=mvName;
        }
      }

      const bestMoveEn = bestMoves[0] || bestDmgMove || '';
      const {leaders}=forecast(adapter,choices,monState,playerState,ePoke,pPoke,fs,
        !faster&&!speedTie,ctx.difficulty,isActive&&monState.openingTurn);
      const row={
        slot,
        monState,
        score: bestBp,
        bestMoveEn,
        predictedLocal: leaders.map(r=>adapter.localizeMoveName(r.enName)).join(' / '),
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
      if(!isActive)ctx.matchupCache?.set(cacheKey,{signature,row:{...row}});
      return row;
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
   * - seesKo: move's max damage >= player's current HP (damage potential, not a selection probability)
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
      if (r.empty || r.failed || r.pp===0 || !r.normal) continue;
      if (r.normal.max >= p1CurHp) anySeesKo = true;
      let eff = 1;
      try {
        const mv = adapter.buildCalcMove(r.enName, false);
        if (mv && mv.category !== 'Status') {
          eff = typeEffectiveness(typeChart, r.attackType||mv.type, p1Types, p1Abil);
          if (eff > 1 && !PIVOT_MOVES.has(r.enName)) {
            hasOtherSuperEffective = true;
          }
        }
      } catch {}
      effByIdx.set(r.idx, eff);
    }

    const out = {};
    for (const r of (r2 || [])) {
      if (r.empty || r.failed || r.pp===0 || !r.normal) {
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

  // Trainer flags exported by BB2 ROM Extractor 6.3.0 (EN 1.1.0).
  // Index = trainer ID - 1. These are configuration bits, not move weights.
  const masks = [
    7,7,7,135,7,7,1,7,7,1,1,1,7,7,1,1,1,1,1,5,129,129,129,129,129,7,7,7,7,7,7,7,0,1,1,1,1,7,7,7,
    7,7,7,7,7,1,1,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,129,135,129,135,129,135,135,135,
    129,135,129,135,135,135,135,0,5,5,7,7,7,7,5,5,7,1,5,5,1,1,1,1,3,3,1,1,1,1,1,1,1,1,1,1,1,7,7,5,
    5,1,1,1,1,1,7,1,1,1,0,0,7,7,7,1,0,1,1,7,1,7,7,7,7,7,1,1,1,1,1,1,7,7,7,7,7,7,7,7,
    16,16,16,1,1,16,16,16,5,5,3,3,0,0,128,1,7,1,1,1,1,1,271,271,271,271,271,271,271,271,271,271,271,271,271,271,271,271,271,271,
    7,271,1,1,1,1,1,1,1,1,1,7,1,7,7,1,1,1,1,129,1,1,1,1,1,128,7,7,7,7,7,7,7,7,7,7,7,7,7,7,
    7,7,7,7,7,7,7,7,7,7,7,129,1,1,1,1,129,1,1,1,1,1,5,5,5,5,1,1,129,1,1,0,0,128,1,1,1,1,7,135,
    7,3,1,1,1,1,1,1,1,1,129,7,7,7,135,5,7,7,5,3,3,5,5,7,7,1,1,1,1,1,1,1,7,1,1,1,1,1,1,1,
    1,1,1,1,1,3,7,129,1,1,1,1,5,1,1,1,1,1,7,135,7,129,1,7,7,7,135,7,1,7,7,7,7,7,7,129,7,7,1,135,
    135,135,135,135,135,135,7,135,135,135,135,1,1,129,129,129,129,7,7,7,7,7,7,135,7,7,7,7,7,1,5,1,133,5,1,0,0,0,1,1,
    1,1,7,7,1,1,1,1,7,7,7,7,1,1,1,1,1,1,1,7,7,7,135,3,3,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,
    1,1,1,1,1,1,1,1,1,1,1,1,1,1,5,7,7,7,7,7,1,1,5,5,1,1,1,1,3,3,3,3,7,7,1,1,3,3,7,7,
    3,3,7,7,7,7,7,7,7,7,7,1,7,135,135,135,7,7,7,1,1,1,5,271,7,7,7,7,7,5,5,5,129,129,7,7,7,7,135,135,
    129,129,3,131,1,1,1,1,1,1,1,7,7,135,7,7,1,3,3,3,5,7,7,7,7,135,7,7,1,1,1,1,5,5,5,5,1,1,1,128,
    1,1,1,1,1,1,5,5,5,5,1,1,1,129,1,1,1,7,7,7,7,7,7,7,1,1,1,135,135,135,7,7,1,7,5,7,5,7,7,7,
    7,135,135,7,7,7,3,7,3,7,7,7,1,135,135,1,1,1,1,1,1,1,1,7,7,1,1,1,1,1,1,135,5,5,7,7,3,3,7,7,
    7,7,135,135,1,1,1,0,0,0,128,1,1,5,1,1,7,7,7,1,1,1,1,1,1,7,7,5,5,7,7,7,7,1,3,3,3,3,7,3,
    3,7,7,7,7,7,7,135,135,1,1,5,7,7,7,7,7,7,1,1,135,135,135,135,129,7,7,7,7,7,7,3,3,3,3,3,3,7,7,7,
    7,7,7,1,7,135,135,135,135,3,3,135,135,1,1,1,1,1,5,5,5,5,5,5,1,1,5,5,5,5,1,5,129,1,1,1,7,7,7,7,
    7,7,1,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,135,135,129,129,129,128,129,129,135,135,135,129,129,129,1,
    1,1,1,1,1,1,129,1,129,1,7,1,7,0,0,0,3,3,3,3,3,7,7,7,7,7,7,7,7,7,7,7,7,271,135,135,271,7,7,7,
    7,7,7,399,399,135,135,271,271,7,7,7,7,7,7,7,7,7,7,3,3,1,7,7,7,7,7,7,7,7,0,0,0,0,0,0,0,0,0,0,
    0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,
    0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,
    0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,
    1,1,1,1,1,1,5,1,5,7,7,7,1,1,1,1,7,1,1,1,1,7,7,7,1,7,7,1,1,1,1,1,1,1,1,1,1,1,1,5,
    1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,7,7,7,5,1,5,1,5,5,5,5,7,1,1,1,129,1,1,1,1,1,1,
    5,7,7,7,7,7,1,1,7,1,1,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,129,7,7,7,7,7,135,131,131,131,131,1,1,1,
    135,135,7,1,1,1,1,1,1,1,1,7,1,1,1,1,5,5,1,1,7,5,5,5,5,3,7,1,1,1,1,1,7,1,1,1,1,1,1,1,
    1,7,1,7,1,1,1,7,7,7,7,7,7,7,7,7,7,7,7,135,135,131,1,1,1,1,7,7,1,7,7,7,1,7,7,7,7,7,7,7,
    129,5,7,7,5,5,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,7,
    1,7,7,135,135,135,135,135,135,135,135,7,7,271,271,7,5,5,7,7,271,271,1,1,129,129,263,263,263,263,271,
  ];
  function trainerMask(id,difficulty) {
    if (!Number.isInteger(id) || id<1 || id>masks.length) return null;
    return masks[id-1] | (difficulty==='challenge' ? 0x107 : 0);
  }

  // Estimate threats using normal damage conditional on hitting. Never
  // substitute the damage roll distribution for move-selection odds.
  function advise({adapter,state,r1,r2,p1Calc,p2Calc,p1Spe,p2Spe,matchupCache}) {
    if (!p1Calc || !p2Calc || state.p1.liveKO || state.p2.liveKO) return null;
    const field=state.field;
    const order=(a,b)=>field.p1Order==='first'?1:field.p1Order==='last'?-1:
      a.priority-b.priority || (field.isTrickRoom?-1:1)*(a.speed-b.speed);
    function options(rows,def,speed) {
      const hp=def.originalCurHP;
      return rows.filter(r=>!r.empty && !r.failed && r.pp!==0 && r.normal?.max>0).map(r=>{
        const ko=r.normal.min>=hp?1:r.normal.max<hp?0:r.ko;
        return {...r,ko,speed,priority:r.priority??0,lethal:r.normal.max>=hp};
      });
    }
    r1=r1.filter(r=>usable(r,state.p1,p1Calc,field));
    r2=r2.filter(r=>usable(r,state.p2,p2Calc,field));
    const player=options(r1,p2Calc,p1Spe),enemy=options(r2,p1Calc,p2Spe);
    function compare(a,b) {
      return Number(b.ko===1)-Number(a.ko===1) || Number(b.lethal)-Number(a.lethal)
        || (a.lethal && b.lethal ? b.priority-a.priority || (b.ko||0)-(a.ko||0) : 0)
        || b.normal.avg-a.normal.avg || b.priority-a.priority;
    }
    player.sort(compare);enemy.sort(compare);
    const threat=enemy[0];
    const {leaders,candidates}=forecast(adapter,[...enemy,...r2.filter(r=>r.category==='Status')],
      state.p2,state.p1,p2Calc,p1Calc,field,field.p2Order?field.p2Order==='last':field.isTrickRoom?p2Spe>p1Spe:p2Spe<p1Spe,
      state.oppDiff,state.p2.openingTurn??!state.live?.data);
    const likely=leaders.length===1?leaders[0]:null;
    const others=candidates.filter(r=>!leaders.includes(r));
    const urgent=enemy.filter(e=>e.lethal);
    // Prefer a guaranteed faster finish when the opposing side can KO.
    const best=player.find(a=>a.ko===1 && urgent.length && urgent.every(e=>order(a,e)>0)) || player[0];
    const danger=urgent.some(e=>!best || best.ko!==1 || order(best,e)<=0);
    const faster=best&&threat?Math.sign(order(best,threat)):null;
    const support=state.p1.conditions?.taunt?[]:r1.filter(r=>!r.empty&&!r.failed&&r.pp!==0&&r.category==='Status');
    const setup=support.find(r=>setupMoves.has(r.enName));
    const heal=support.find(r=>recovery.has(r.enName));
    const switches=[];
    const itemOn=!field.isMagicRoom && !p1Calc.hasAbility('Klutz');
    const onGround=field.isGravity || (itemOn&&p1Calc.hasItem('Iron Ball')) ||
      (!p1Calc.hasType('Flying')&&!p1Calc.hasAbility('Levitate','Eelevate')&&!(itemOn&&p1Calc.hasItem('Air Balloon')));
    const trapped=!p1Calc.hasType('Ghost')&&!p1Calc.hasAbility('Neutralizing Gas')&&!(itemOn&&p1Calc.hasItem('Shed Shell'))&&(
      (onGround && p2Calc.hasAbility('Quicksand','Arena Trap')) ||
      (p2Calc.hasAbility('Shadow Tag')&&!p1Calc.hasAbility('Shadow Tag')) ||
      (p2Calc.hasAbility('Magnet Pull')&&p1Calc.hasType('Steel')));
    if (threat && !trapped && state.p1Mode==='save') state.myTeam.forEach((m,index)=>{
      if (index===state.myActiveIdx || m.partyKO || m.liveKO || m.curHpFlat===0 || state.live?.onField?.includes(index)) return;
      const cacheKey='switch:'+index;
      const signature=JSON.stringify([m,state.p2,field,state.multiHitOverride,threat.idx,
        r2.map(r=>[r.idx,r.enName,r.failed,r.pp,r.category])]);
      const prior=matchupCache?.get(cacheKey);
      if(prior?.signature===signature){switches.push(prior.row);return;}
      const wall=adapter.buildCalcPokemon({...m,boosts:{},liveExtraStages:null,resolvedStages:false,
        abilityOn:m.abilityOn??['Intimidate','Dauntless Shield','Intrepid Sword','Download','Slow Start'].includes(m.ability)});
      if(!wall)return;
      const hp=wall.originalCurHP,max=wall.maxHP();
      const ability=p2Calc.hasAbility('Neutralizing Gas')?'':m.ability;
      const item=field.isMagicRoom||ability==='Klutz'?'':m.item;
      const boots=item==='Heavy-Duty Boots';
      const grounded=field.isGravity || item==='Iron Ball' ||
        (!wall.types.includes('Flying') && !['Levitate','Eelevate'].includes(ability) && item!=='Air Balloon');
      let hazard=0;
      if (!boots&&ability!=='Magic Guard') {
        if(field.p1SR)hazard+=Math.max(1,Math.floor(max*typeEffectiveness(adapter.engine.TYPE_CHART[8],'Rock',wall.types,'')/8));
        if(grounded&&field.p1Spikes)hazard+=Math.max(1,Math.floor(max/[1,8,6,4][field.p1Spikes]));
      }
      if(hazard>=hp)return;
      if(grounded&&!boots){
        if(field.p1StickyWeb&&item!=='Clear Amulet'&&!['Clear Body','White Smoke','Full Metal Body','Mirror Armor'].includes(ability)){
          wall.boosts.spe=ability==='Contrary'?1:ability==='Simple'?-2:-1;
          if(ability==='Defiant')wall.boosts.atk=2;
          if(ability==='Competitive')wall.boosts.spa=2;
        }
        if(field.p1ToxicSpikes&&!wall.status&&!wall.types.some(t=>t==='Steel'||t==='Poison')&&
           field.terrain!=='Misty'&&!['Immunity','Purifying Salt','Comatose','Pastel Veil'].includes(ability))
          wall.status=field.p1ToxicSpikes===2?'tox':'psn';
      }
      let worst=0,hit=null;
      // The incoming slot has not acted. Only the outgoing target is hit by Pursuit.
      const reverse=adapter.buildCalcField({...field,p1Seeded:false,p1Protected:false,
        p1PowerTrick:false,p1Switching:false,p1Order:'last',p2Order:'first',p1SR:false,p1Spikes:0},true);
      // Hazards have already been applied on entry (Multiscale, etc.).
      wall.originalCurHP=hp-hazard;
      let resists=false;
      for(const row of r2.filter(r=>!r.failed&&!r.empty&&r.pp!==0&&r.category!=='Status')) {
        try {
          if(row.enName==='Pursuit')continue;
          const move=adapter.buildCalcMove(row.enName,false,{singleTargetSpread:field.singleTargetSpread,hits:state.multiHitOverride['p2:'+row.idx]});
          const result=adapter.calculate(p2Calc,wall,move,reverse);
          const range=result.range();
          if (!Number.isFinite(range[1]))return;
          worst=Math.max(worst,range[1]);
          if (row.idx===threat.idx) {
            hit=range;
            resists=typeEffectiveness(adapter.engine.TYPE_CHART[8],result.move.type,wall.types,'')<1;
          }
        }catch{return;}
      }
      if(hit){
        const row={index,key:m.key,hazard,hit,worst,hp,resists,entryStatus:wall.status,web:wall.boosts.spe,margin:(hp-hazard-worst)/max};
        matchupCache?.set(cacheKey,{signature,row});
        switches.push(row);
      }
    });
    switches.sort((a,b)=>b.margin-a.margin || a.index-b.index);
    return {best,likely,leaders,others,threat,danger,faster,enemy,switches,trapped,
      setup:threat&&!urgent.length&&!best?.lethal&&threat.normal.max*2<p1Calc.originalCurHP?setup:null,
      heal:threat&&p1Calc.originalCurHP*2<=p1Calc.maxHP()&&threat.normal.max<p1Calc.originalCurHP?heal:null};
  }

  global.BB2Gen5AI = Object.freeze({
    advise, trainerMask,
    rankGen5SwitchIn,
    typeEffectiveness,
    analyzeOpponentMoves,
  });
})(typeof window !== 'undefined' ? window : globalThis);
