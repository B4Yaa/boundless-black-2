// Offline regression gate for BB2 1.1.0 trainer and facility inputs.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const read = file => readFileSync(new URL('../docs/' + file, import.meta.url), 'utf8');
const data = file => JSON.parse(read('data/' + file + '.json'));
const verified = data('trainers-verified');
const ui = data('trainer-presentation');
const game = data('trainers-game');
const facilities = data('facilities-v110');
const groups = data('facility-groups-v110');
const source = read('calc/bb2-calc-adapter.js');
const app = read('calc/bb2-calc-app.js');
const assertDigest = (values, expected) => {
  const digest = createHash('sha256').update(JSON.stringify(values)).digest('hex');
  assert.equal(digest, expected);
};

assert.equal(ui.statSource.extractorVersion, '6.3.0');
assert.equal(ui.statSource.romSha256, 'de9de7d5d0bb6acd1e6fd7275b88ee84957cb1e9b2f87acb7f5b4c5813864949');
const slots = [];
for (const [section, {grids}] of Object.entries(verified.sections)) {
  const {statGrids, parties} = ui.sections[section];
  assert.equal(Object.keys(statGrids).length, grids.length);
  for (const [i, party] of parties.entries()) {
    const {fieldEffects, ...base} = party;
    assert.deepEqual(game.sections[section].parties[i], base);
    for (const [j, m] of party.members.entries()) {
      const row = statGrids[party.articleIndex + ':' + party.gridIndex][j];
      for (const k of ['natureId', 'ivs', 'evs', 'abilityId', 'itemId']) assert.deepEqual(m[k], row[k]);
    }
  }
  for (const {article, grid, members} of grids) {
    const stats = statGrids[article + ':' + grid];
    assert.equal(stats.length, members.length);
    for (const [j, member] of members.entries()) {
      const [ids, species, form] = member[9], base = stats[j];
      assert.equal(base.pokedexKey, species + '-' + form);
      for (const [pick, choice] of Object.entries(base.byVariant || {'': base})) {
        const m = {...base, ...choice, moveIds:member[7]};
        if (m.trainerId != null) {
          assert(ids.includes(m.trainerId));
          assert(Number.isInteger(m.natureId) && m.abilityId > 0);
        } else if (ids.length) {
          assert.equal(m.natureId, null);
          assert.deepEqual(m.candidates.map(c => c[0]), ids);
        } else {
          const set = facilities[m.bank].find(x => x.id === m.setId);
          assert.equal(set.key, base.pokedexKey);
          assert.equal(set.nature, m.natureId);
          assert.deepEqual(set.evs, m.evs);
          assert.deepEqual(set.moves, m.moveIds);
          assert.equal(set.item?.[1], m.nativeFacts.item?.[1]);
          assert.equal(m.ivs, null);
        }
        slots.push({section,article,grid,j,pick,m});
      }
    }
  }
}
const pools = [];
for (const [article, {bank, setIds, level, ivHint}] of Object.entries(groups)) {
  assert(level && ivHint.length === 2);
  for (const id of setIds) {
    const set = facilities[bank].find(x => x.id === id);
    pools.push([article, bank, id, set.key, set.moves, set.nature, set.evs, set.item?.[1]]);
  }
}
assert.equal(pools.length, 3542);
assert.equal(slots.filter(x => x.m.candidates).length, 28);
assert.equal(slots.filter(x => x.m.setId != null).length, 1240);
const iris = slots.filter(x => [776,781].includes(x.m.trainerId) && x.m.speciesId === 149);
assert.equal(iris.length, 2);
assert(iris.every(x => x.m.natureId === 15));
assert.deepEqual(slots.filter(x => x.m.trainerId === 156).map(x => x.m.natureId), [7,20,21,0]);
assert.deepEqual(slots.filter(x => x.m.trainerId === 764).map(x => x.m.natureId), [3,13,3,3]);

// Fingerprints of the 1.1.0 combat tuples, excluding all localized display strings.
const tuples = slots.map(({section,article,grid,j,pick,m}) => [
  section, article, grid, j, pick, m.trainerId, m.candidates, m.pokedexKey, m.ivs, m.evs,
  m.natureId, m.abilityId, m.itemId, m.nativeFacts.item?.[1], m.moveIds
]);
assertDigest(tuples, '9c1b1761f845cb40e63883970e73ce22102cd57a29edc53d2064ed9e202b5742');
assertDigest(pools, '53ac981d152ebca871d96696e03b7c3e973aa0412d98b3d6c4adaae662f55f1a');


const block = (code,start,end) => {
  const pos = code.indexOf(start), stop = code.indexOf(end,pos+1);
  assert(pos >= 0 && stop > pos, start);
  return code.slice(pos,stop);
};
const resolve = new Function(block(app,'function resolveVariantForDiff','function scaleTrainerMon') +
  'return resolveVariantForDiff')();
const pair = {variants:[{mode:'normal'},{mode:'challenge'}]};
for (const mode of ['easy','normal','challenge']) {
  for (const index of [0,1]) assert.equal(resolve(pair,index,mode), Number(mode==='challenge'));
  assert.equal(resolve({variants:[{}, {}, {}]},2,mode),2);
}

for (const lang of ['fr','en','it','es','ja']) {
  const ctx = {URL, URLSearchParams, Intl, console, location:{search:'?lang='+lang},
    localStorage:{getItem:()=>null}, navigator:{language:lang},
    fetch: async url => {
      const file = url.split('?')[0].replace(/^\.\.\//,'');
      assert(!file.includes(':') && !file.includes('..'));
      return {ok:true,json:async()=>JSON.parse(read(file)),text:async()=>read(file)};
    }};
  ctx.window=ctx;
  vm.createContext(ctx);
  vm.runInContext(read('calc/bb2-calc-engine.js'),ctx);
  // Expose the private parser in this test context only.
  vm.runInContext(source.replace('needsTrainerInput,','needsTrainerInput, trainerMember,'),ctx);
  vm.runInContext(read('js/dex-catalogue.js'),ctx);
  const a = await ctx.BB2CalcAdapter.createAdapter();
  assert.equal(a.canonicalItem('NeverMeltIce'),'Never-Melt Ice');
  const labels = l => JSON.parse(read('i18n/'+l+'/dex.json'));
  const fr = labels('fr');
  const dex = ctx.BB2DexCatalogue.create(data('dex-game'),lang==='fr'?fr:labels('en'),fr,
    ['it','es','ja'].includes(lang)?labels(lang):null);
  const messages = JSON.parse(read('i18n/'+lang+'/ui.json')).messages;
  const facts = new Function('T','NATURES','window','BB2_I18N',
    block(read('js/trainer-catalogue.js'),'function renderFacts','function buildStatTable') +
    'return renderFacts;')(k=>messages[k],a.NATURES.map(n=>({key:'trainers.nat_'+n.toLowerCase()})),
      {BB2_LANG:lang}, {domain:(_,key)=>a.localizeItemName(a.canonicalItem(key))});
  const byKey = new Map(dex.mons.map(m=>[m.k,m]));
  for (const {m} of slots) {
    const mon = a.trainerMember(m);
    const calc = a.buildCalcPokemon(mon);
    const unknown = !!(m.candidates || m.bank);
    assert.equal(calc===null,unknown);
    assert.equal(mon.key,m.pokedexKey);
    const expectedItem=m.nativeFacts.item?.[1]||'';
    assert.equal(mon.item,a.canonicalItem(expectedItem));
    assert.equal(mon.moves.length,m.moveIds.length);
    if (m.bank) {
      assert(mon.ivs.every(x=>x===null) && !mon.ability);
      const simulated = {...mon,ivs:[0,1,2,3,4,5],ability:'Pressure'};
      assert.equal(a.buildCalcPokemon(simulated).ivs.spe,5);
    }
    if (m.candidates) {
      assert(!mon.nature);
      for (const candidate of mon.candidates) {
        const sim = a.buildCalcPokemon({...mon,...candidate});
        assert.equal(sim.nature,candidate.nature);
      }
    }
    if (calc) {
      assert.equal(calc.nature,a.NATURES[m.natureId]);
      for (const stat of ['ivs','evs']) {
        assert.deepEqual(['hp','atk','def','spa','spd','spe'].map(k=>calc[stat][k]),m[stat]);
      }
      assert.equal(mon.ability,a.abilById.get(m.abilityId).enName);
    }
    const children = ['legacy'];
    const poke = {dataset:{},ownerDocument:{createElement:()=>({
      classList:{add(){}},appendChild(n){this.child=n;}
    })},querySelector:()=>({replaceChildren(){children.length=0;},append(el){children.push(el);}})};
    facts(poke,m,dex,byKey.get(m.pokedexKey)||byKey.get(m.speciesId+'-0'));
    if (mon.nature) assert.equal(children.find(n=>n.className.includes('tr-nat'))?.textContent,a.localizeNature(mon.nature));
    if (mon.ability) assert.equal(children[0].textContent,a.localizeAbilityName(mon.ability));
    if (mon.item) assert.equal(children.at(-1).child.textContent,a.localizeItemName(mon.item));
  }
  console.log('PASS',lang,slots.length,'trainer mappings and',pools.length,'facility entries');
}


