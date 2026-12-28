/* Boundless Black 2 — Dynamic ROM-driven Calculator Adapter
 * Reads ONLY native wiki data files (dex-game.json, i18n/<lang>/dex.json, items-game.json,
 * special-tutors.json, trainers-game.json, fragments/dex.html, and lazy-loaded fragments/trainers.html
 * & fragments/venues.html) plus the Profile save from localStorage.
 * Automatically patches BB2CalcEngine species base stats, types, and move BP/type/category/priority
 * from dex-game.json so ROM buffs/edits are always reflected automatically.
 */
(function (global) {
  'use strict';

  const GROWTH_RATES = "033333333300000033300000000003333334400440033300000000000055333333333333553330000000000000553330000000550000000554000000550000055555000000000055555555533333333330000444405504444003333440333343300000304000000304400353000055400455550000540000054555555553333333333000000000333333330055500225551113332240443455500550012322552200044433333111244002200111111034444543000333111545555555555555555333333333333003333333111100033000000042200434440000004305555335555005115553005000400035050400555555555555355333333333003330000000044333003330000433333300333333000003333300000000000000334433333300555000000000400003335550033355500000033000000555500555555555555555555555555555555555555555555555555555455500350000000003555555533333330000000000000000033300000000055000000003334400113333000004400004000033300000000000333330044003333330004000000330033555333000555000040333330005335500000003300055545500100040000333000033300055400533300000000000033330100555555453555500040011035505555005555555505303333333333333333333333355555555550055555550055405555550531515555555555550555555555555555550555555555555555555";
  const HELD_ITEMS = {"30":"Fresh Water","34":"EnergyPowder","36":"Heal Powder","37":"Revival Herb","42":"Lava Cookie","43":"Berry Juice","65":"Blue Flute","66":"Yellow Flute","67":"Red Flute","68":"Black Flute","69":"White Flute","80":"Sun Stone","81":"Moon Stone","82":"Fire Stone","83":"Thunderstone","84":"Water Stone","85":"Leaf Stone","89":"Big Pearl","90":"Stardust","93":"Heart Scale","99":"Root Fossil","100":"Claw Fossil","101":"Helix Fossil","102":"Dome Fossil","103":"Old Amber","104":"Armor Fossil","105":"Skull Fossil","106":"Rare Bone","107":"Shiny Stone","108":"Dusk Stone","109":"Dawn Stone","110":"Oval Stone","111":"Odd Keystone","112":"Griseous Orb","116":"Douse Drive","117":"Shock Drive","118":"Burn Drive","119":"Chill Drive","135":"Adamant Orb","136":"Lustrous Orb","149":"Cheri Berry","150":"Chesto Berry","151":"Pecha Berry","152":"Rawst Berry","153":"Aspear Berry","154":"Leppa Berry","155":"Oran Berry","156":"Persim Berry","157":"Lum Berry","158":"Sitrus Berry","159":"Figy Berry","160":"Wiki Berry","161":"Mago Berry","162":"Aguav Berry","163":"Iapapa Berry","164":"Razz Berry","165":"Bluk Berry","166":"Nanab Berry","167":"Wepear Berry","168":"Pinap Berry","169":"Pomeg Berry","170":"Kelpsy Berry","171":"Qualot Berry","172":"Hondew Berry","173":"Grepa Berry","174":"Tamato Berry","175":"Cornn Berry","176":"Magost Berry","177":"Rabuta Berry","178":"Nomel Berry","179":"Spelon Berry","180":"Pamtre Berry","181":"Watmel Berry","182":"Durin Berry","183":"Belue Berry","184":"Occa Berry","185":"Passho Berry","186":"Wacan Berry","187":"Rindo Berry","188":"Yache Berry","189":"Chople Berry","190":"Kebia Berry","191":"Shuca Berry","192":"Coba Berry","193":"Payapa Berry","194":"Tanga Berry","195":"Charti Berry","196":"Kasib Berry","197":"Haban Berry","198":"Colbur Berry","199":"Babiri Berry","200":"Chilan Berry","201":"Liechi Berry","202":"Ganlon Berry","203":"Salac Berry","204":"Petaya Berry","205":"Apicot Berry","206":"Lansat Berry","207":"Starf Berry","208":"Enigma Berry","209":"Micle Berry","210":"Custap Berry","211":"Jaboca Berry","212":"Rowap Berry","213":"BrightPowder","214":"White Herb","215":"Macho Brace","216":"Exp. Share","217":"Quick Claw","218":"Soothe Bell","219":"Mental Herb","220":"Choice Band","221":"King's Rock","222":"SilverPowder","225":"Soul Dew","226":"DeepSeaTooth","227":"DeepSeaScale","229":"Everstone","230":"Focus Band","232":"Scope Lens","233":"Metal Coat","234":"Leftovers","235":"Dragon Scale","237":"Soft Sand","238":"Hard Stone","239":"Miracle Seed","240":"BlackGlasses","241":"Black Belt","242":"Magnet","243":"Mystic Water","244":"Sharp Beak","245":"Poison Barb","247":"Spell Tag","248":"TwistedSpoon","249":"Charcoal","250":"Dragon Fang","251":"Silk Scarf","252":"Up-Grade","253":"Shell Bell","254":"Sea Incense","255":"Lax Incense","256":"Lucky Punch","257":"Metal Powder","258":"Thick Club","259":"Stick","260":"Red Scarf","261":"Blue Scarf","262":"Pink Scarf","263":"Green Scarf","264":"Yellow Scarf","265":"Wide Lens","266":"Muscle Band","267":"Wise Glasses","268":"Expert Belt","269":"Light Clay","270":"Life Orb","271":"Power Herb","272":"Toxic Orb","273":"Flame Orb","274":"Quick Powder","275":"Focus Sash","276":"Zoom Lens","277":"Metronome","279":"Lagging Tail","280":"Destiny Knot","281":"Black Sludge","282":"Icy Rock","283":"Smooth Rock","284":"Heat Rock","285":"Damp Rock","286":"Grip Claw","287":"Choice Scarf","288":"Sticky Barb","289":"Power Bracer","290":"Power Belt","291":"Power Lens","292":"Power Band","293":"Power Anklet","294":"Power Weight","295":"Shed Shell","296":"Big Root","297":"Choice Specs","298":"Flame Plate","299":"Splash Plate","300":"Zap Plate","301":"Meadow Plate","302":"Icicle Plate","303":"Fist Plate","304":"Toxic Plate","305":"Earth Plate","306":"Sky Plate","307":"Mind Plate","308":"Insect Plate","309":"Stone Plate","310":"Spooky Plate","311":"Draco Plate","312":"Dread Plate","313":"Iron Plate","314":"Odd Incense","315":"Rock Incense","316":"Full Incense","317":"Wave Incense","318":"Rose Incense","319":"Luck Incense","320":"Pure Incense","321":"Protector","322":"Electirizer","323":"Magmarizer","324":"Dubious Disc","325":"Reaper Cloth","326":"Razor Claw","327":"Razor Fang","442":"Town Map","450":"Bicycle","458":"Magma Stone","474":"Clear Bell","478":"Red Scale","503":"Tidal Bell","532":"Jade Orb","534":"Red Orb","535":"Blue Orb","536":"Enigma Stone","537":"Prism Scale","538":"Eviolite","539":"Float Stone","540":"Rocky Helmet","541":"Air Balloon","542":"Red Card","543":"Ring Target","544":"Binding Band","545":"Absorb Bulb","546":"Cell Battery","547":"Eject Button","548":"Fire Gem","549":"Water Gem","550":"Electric Gem","551":"Grass Gem","552":"Ice Gem","553":"Fighting Gem","554":"Poison Gem","555":"Ground Gem","556":"Flying Gem","557":"Psychic Gem","558":"Bug Gem","559":"Rock Gem","560":"Ghost Gem","561":"Dragon Gem","562":"Dark Gem","563":"Steel Gem","564":"Normal Gem","572":"Cover Fossil","573":"Plume Fossil","575":"Pass Orb","581":"Big Nugget","582":"Pearl String","588":"Relic Band","616":"Light Stone","617":"Dark Stone","639":"Gengarite","640":"Gardevoirite","641":"Ampharosite","642":"Venusaurite","643":"Charizardite X","644":"Blastoisinite","645":"Mewtwonite X","646":"Mewtwonite Y","647":"Blazikenite","648":"Medichamite","649":"Houndoominite","650":"Aggronite","651":"Banettite","652":"Tyranitarite","653":"Scizorite","654":"Pinsirite","655":"Aerodactylite","656":"Lucarionite","657":"Abomasite","658":"Kangaskhanite","659":"Gyaradosite","660":"Absolite","661":"Charizardite Y","662":"Alakazite","663":"Heracronite","664":"Mawilite","665":"Manectite","666":"Garchompite","667":"Latiasite","668":"Latiosite","669":"Swampertite","670":"Sceptilite","671":"Sablenite","672":"Altarianite","673":"Galladite","674":"Audinite","675":"Metagrossite","676":"Sharpedonite","677":"Slowbronite","678":"Steelixite","679":"Pidgeotite","680":"Glalitite","681":"Diancite","682":"Cameruptite","683":"Lopunnite","684":"Salamencite","685":"Beedrillite","686":"Clefablite","687":"Victreebelite","688":"Starminite","689":"Dragoninite","690":"Meganiumite","691":"Feraligite","692":"Skarmorite","693":"Froslassite","694":"Heatranite","695":"Darkranite","696":"Emboarite","697":"Excadrite","698":"Scolipite","699":"Scraftinite","700":"Eelektrossite","701":"Chandelurite","702":"Chesnaughtite","703":"Delphoxite","704":"Greninjite","705":"Pyroarite","706":"Floettite","707":"Malamarite","708":"Barbaracite","709":"Dragalgite","710":"Hawluchanite","711":"Zygardite","712":"Drampanite","713":"Zeraorite","714":"Falinksite","715":"Raichunite X","716":"Raichunite Y","717":"Chimechite","718":"Absolite Z","719":"Staraptite","720":"Garchompite Z","721":"Lucarionite Z","722":"Golurkite","723":"Meowsticite","724":"Crabominite","725":"Golisopite","726":"Magearnite","727":"Scovillainite","728":"Baxcalibrite","729":"Tatsugirinite","730":"Glimmoranite","732":"Sachet","733":"Whipped Dream","734":"Tart Apple","735":"Sweet Apple","736":"Syrupy Apple","737":"Metal Alloy","738":"Auspicious Armor","739":"Malicious Armor","740":"Ice Stone","742":"Booster Energy","743":"Black Augurite","744":"Cracked Pot","746":"Strawberry Sweet","772":"Adamant Crystal","773":"Lustrous Globe","774":"Rusted Sword","775":"Rusted Shield","776":"Wellspring Mask","777":"Hearthflame Mask","778":"Cornerstone Mask","779":"Teal Mask","781":"Fighting Memory","782":"Flying Memory","783":"Poison Memory","784":"Ground Memory","785":"Rock Memory","786":"Bug Memory","787":"Ghost Memory","788":"Steel Memory","789":"Fire Memory","790":"Water Memory","791":"Grass Memory","792":"Electric Memory","793":"Psychic Memory","794":"Ice Memory","795":"Dragon Memory","796":"Dark Memory","797":"Fairy Memory","798":"Pixie Plate","803":"Terrain Extender","810":"Scroll of Waters","811":"Bottle Cap","812":"Gold Bottle Cap","813":"Assault Vest","814":"Heavy-Duty Boots","815":"Weakness Policy","816":"Safety Goggles","817":"Galarica Cuff","818":"Galarica Wreath","819":"Electric Seed","820":"Psychic Seed","821":"Misty Seed","822":"Grassy Seed","850":"Pikachunite G","851":"Machampite G","852":"Snorlaxite G","853":"Eeveeite G","854":"Charizardite G","855":"Butterfreeite G","856":"Venusaurite G","857":"Blastoisinite G","858":"Meowthite G","859":"Gengarite G","860":"Kinglerite G","861":"Laprasite G","862":"Garbodorite G","863":"Melmetalite G","864":"Rillaboomite G","865":"Cinderacite G","866":"Inteleonite G","867":"Corviknightite G","868":"Orbeetlite G","869":"Drednawite G","870":"Coalossalite G","871":"Sandacondite G","872":"Hatterenite G","873":"Duraludonite G","874":"Centiskorchite G","875":"Grimmsnarlite G","876":"Copperajite G","877":"Toxtricite G","878":"Urshifite G","879":"Alcremite G","880":"Terapagosite","886":"Ultranecrozium Z","1001":"Key Stone"};

  // The reader, trainer labels and the engine use different item spellings.
  const itemAliases = {
    NeverMeltIce:'Never-Melt Ice', SilverPowder:'Silver Powder', DeepSeaTooth:'Deep Sea Tooth',
    DeepSeaScale:'Deep Sea Scale', BlackGlasses:'Black Glasses', TwistedSpoon:'Twisted Spoon',
    BrightPowder:'Bright Powder', Thunderstone:'Thunder Stone',
  };
  const canonicalItem = name => Object.hasOwn(itemAliases,name) ? itemAliases[name] : name;
  const rawItemNames = Object.values(HELD_ITEMS);
  Object.assign(HELD_ITEMS, {236:'Light Ball',246:'Never-Melt Ice'});
  for (const id of Object.keys(HELD_ITEMS)) HELD_ITEMS[id]=canonicalItem(HELD_ITEMS[id]);

  const NATURES_INFO = [
    { en: 'Hardy',   fr: 'Hardi',   it: 'Ardita' },
    { en: 'Lonely',  fr: 'Solo',    it: 'Schiva' },
    { en: 'Brave',   fr: 'Brave',   it: 'Audace' },
    { en: 'Adamant', fr: 'Rigide',  it: 'Decisa' },
    { en: 'Naughty', fr: 'Mauvais', it: 'Birbona' },
    { en: 'Bold',    fr: 'Assuré',  it: 'Sicura' },
    { en: 'Docile',  fr: 'Docile',  it: 'Docile' },
    { en: 'Relaxed', fr: 'Relax',   it: 'Placida' },
    { en: 'Impish',  fr: 'Malin',   it: 'Scaltra' },
    { en: 'Lax',     fr: 'Lâche',   it: 'Fiacca' },
    { en: 'Timid',   fr: 'Timide',  it: 'Timida' },
    { en: 'Hasty',   fr: 'Pressé',  it: 'Lesta' },
    { en: 'Serious', fr: 'Sérieux', it: 'Seria' },
    { en: 'Jolly',   fr: 'Jovial',  it: 'Allegra' },
    { en: 'Naive',   fr: 'Naïf',    it: 'Ingenua' },
    { en: 'Modest',  fr: 'Modeste', it: 'Modesta' },
    { en: 'Mild',    fr: 'Doux',    it: 'Mite' },
    { en: 'Quiet',   fr: 'Discret', it: 'Quieta' },
    { en: 'Bashful', fr: 'Pudique', it: 'Ritrosa' },
    { en: 'Rash',    fr: 'Foufou',  it: 'Ardente' },
    { en: 'Calm',    fr: 'Calme',   it: 'Calma' },
    { en: 'Gentle',  fr: 'Gentil',  it: 'Gentile' },
    { en: 'Sassy',   fr: 'Malpoli', it: 'Vivace' },
    { en: 'Careful', fr: 'Prudent', it: 'Cauta' },
    { en: 'Quirky',  fr: 'Bizarre', it: 'Furba' },
  ];

  const NATURES = NATURES_INFO.map((n) => n.en);
  const NATURE_I18N_KEYS = NATURES.map((n) => 'trainers.nat_' + n.toLowerCase());

  const TYPES_EN = [
    'Normal', 'Fighting', 'Flying', 'Poison', 'Ground', 'Rock',
    'Bug', 'Ghost', 'Steel', 'Fire', 'Water', 'Grass',
    'Electric', 'Psychic', 'Ice', 'Dragon', 'Dark', 'Fairy',
  ];

  const CATS_EN = ['Status', 'Physical', 'Special'];

  const MOVE_NAME_ALIASES = {
    ViceGrip: 'Vise Grip',
    'Elec. Terrain': 'Electric Terrain',
    'Hi Jump Kick': 'High Jump Kick',
    'Faint Attack': 'Feint Attack',
    SmellingSalt: 'Smelling Salts',
  };

  // Zone weather fallback verified from ROM a/0/1/2[0] byte 28 & 0x3F
  const ZONE_WEATHER_BY_EN = [
    [/^Desert Resort/i, ['sandstorm']],
    [/^Route 4\b/i, ['sandstorm']],
    [/^Giant Chasm/i, ['hail']],
    [/^Route 33\b/i, ['rain']],
    [/^Lake of Rage/i, ['rain']],
    [/^Mt\. Silver/i, ['hail']],
    [/^Sinjoh Ruins/i, ['snow']],
  ];

  const norm = (s) => String(s ?? '').replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();

  // BB2 stores the current level in one byte. Its extended EXP threshold
  // grows by the same increment as the last step from 99 to 100.
  const MAX_LEVEL = 255;
  function normalizeLevel(value) {
    const n = Number(value);
    return value == null || value === '' || !Number.isFinite(n) ? 50 :
      Math.max(1, Math.min(MAX_LEVEL, Math.trunc(n)));
  }
  function expForLevel(rate, n) {
    if (n > 100) {
      const last = expForLevel(rate,100);
      return last + (n-100)*(last-expForLevel(rate,99));
    }
    if (n <= 1) return 0;
    const n3 = n * n * n;
    switch (rate) {
      case 1: // Erratic
        if (n < 50) return Math.floor((n3 * (100 - n)) / 50);
        if (n < 68) return Math.floor((n3 * (150 - n)) / 100);
        if (n < 98) return Math.floor((n3 * Math.floor((1911 - 10 * n) / 3)) / 500);
        return Math.floor((n3 * (160 - n)) / 100);
      case 2: // Fluctuating
        if (n < 15) return Math.floor((n3 * (Math.floor((n + 1) / 3) + 24)) / 50);
        if (n < 36) return Math.floor((n3 * (n + 14)) / 50);
        return Math.floor((n3 * (Math.floor(n / 2) + 32)) / 50);
      case 3: // Medium Slow
        return Math.max(0, Math.floor((6 / 5) * n3 - 15 * n * n + 100 * n - 140));
      case 4: // Fast
        return Math.floor((4 * n3) / 5);
      case 5: // Slow
        return Math.floor((5 * n3) / 4);
      default: // 0: Medium Fast
        return n3;
    }
  }

  function levelFromExp(speciesId, exp) {
    if (!Number.isFinite(exp) || exp <= 0) return 1;
    const rate = speciesId >= 0 && speciesId < GROWTH_RATES.length ? Number(GROWTH_RATES[speciesId]) : 0;
    let lo = 1, hi = MAX_LEVEL;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (expForLevel(rate, mid) <= exp) lo = mid;
      else hi = mid - 1;
    }
    return lo;
  }

  /**
   * Convert BB2 English species name (e.g. "Alolan Ninetales", "Mega Charizard X", "Hisuian Growlithe")
   * to Smogon / @smogon/calc canonical name ("Ninetales-Alola", "Charizard-Mega-X", "Growlithe-Hisui").
   */
  function toSmogonSpeciesName(bb2EnName) {
    let s = norm(bb2EnName).replace(/’/g, "'");
    if (!s) return 'Bulbasaur';
    if (/^Alolan (.+)$/i.test(s)) return s.replace(/^Alolan (.+)$/i, '$1-Alola');
    if (/^Galarian (.+)$/i.test(s)) return s.replace(/^Galarian (.+)$/i, '$1-Galar');
    if (/^Hisuian (.+)$/i.test(s)) return s.replace(/^Hisuian (.+)$/i, '$1-Hisui');
    if (/^Paldean Tauros \(Combat Breed\)$/i.test(s)) return 'Tauros-Paldea-Combat';
    if (/^Paldean Tauros \(Blaze Breed\)$/i.test(s)) return 'Tauros-Paldea-Blaze';
    if (/^Paldean Tauros \(Aqua Breed\)$/i.test(s)) return 'Tauros-Paldea-Aqua';
    if (/^Paldean (.+)$/i.test(s)) return s.replace(/^Paldean (.+)$/i, '$1-Paldea');
    if (/^Mega (.+) ([XYZ])$/i.test(s)) return s.replace(/^Mega (.+) ([XYZ])$/i, '$1-Mega-$2');
    if (/^Mega (.+)$/i.test(s)) return s.replace(/^Mega (.+)$/i, '$1-Mega');
    if (/^Primal (.+)$/i.test(s)) return s.replace(/^Primal (.+)$/i, '$1-Primal');
    if (/^Ultra Necrozma$/i.test(s)) return 'Necrozma-Ultra';
    if (/^Gigantamax Single Strike Urshifu$/i.test(s)) return 'Urshifu-Gmax';
    if (/^Gigantamax Rapid Strike Urshifu$/i.test(s)) return 'Urshifu-Rapid-Strike-Gmax';
    if (/^Gigantamax Amped Toxtricity$/i.test(s)) return 'Toxtricity-Gmax';
    if (/^Gigantamax (.+)$/i.test(s)) return s.replace(/^Gigantamax (.+)$/i, '$1-Gmax');
    if (/^Standard Galarian Darmanitan$/i.test(s)) return 'Darmanitan-Galar';
    if (/^Zen Galarian Darmanitan$/i.test(s)) return 'Darmanitan-Galar-Zen';
    if (/^Nidoran♀$/i.test(s)) return 'Nidoran-F';
    if (/^Nidoran♂$/i.test(s)) return 'Nidoran-M';
    if (/^Flabébé$/i.test(s)) return 'Flabebe';
    return s;
  }

  function detectLang() {
    const qp = new URLSearchParams(location.search).get('lang');
    if (qp && ['fr', 'en', 'it', 'es', 'ja'].includes(qp.toLowerCase())) return qp.toLowerCase();
    try {
      const saved = localStorage.getItem('bb2-language-v1') || localStorage.getItem('bb2_lang') || localStorage.getItem('bb2-lang');
      if (saved && ['fr', 'en', 'it', 'es', 'ja'].includes(saved.toLowerCase())) return saved.toLowerCase();
    } catch {}
    const browser=(navigator.language||'en').split('-')[0].toLowerCase();
    return ['fr','en','it','es','ja'].includes(browser)?browser:'en';
  }

  // Match the wiki's manifest-versioned requests. Unversioned URLs may
  // retain an older presentation without statGrids, even after a script update.
  function datasetUrl(entry) {
    if (!entry || typeof entry.path !== 'string' || !entry.sha256) throw Error('Invalid calculator manifest entry');
    return '../' + entry.path + '?v=' + encodeURIComponent(entry.sha256);
  }

  async function fetchJson(rel) {
    const res = await fetch(rel, { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status + ' loading ' + rel);
    return res.json();
  }

  async function fetchText(rel) {
    const res = await fetch(rel, { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status + ' loading ' + rel);
    return res.text();
  }

  async function createAdapter() {
    const engine = global.BB2CalcEngine;
    if (!engine) throw new Error('BB2CalcEngine not loaded');
    const gen = engine.Generations.get(8);
    const toID = engine.toID;

    const lang = detectLang();
    const manifest = await fetchJson('../data/manifest.json');
    const verified = await fetchJson(datasetUrl(manifest.data.trainersVerified));

    const [
      dexGame,
      dexEn,
      dexLocal,
      uiJson,
      itemsGame,
      specialTutors,
      dexHtml,
    ] = await Promise.all([
      fetchJson(datasetUrl(manifest.data.dexGame)),
      fetchJson(datasetUrl(manifest.data.dexEn)),
      lang === 'en'
        ? Promise.resolve(null)
        : fetchJson(lang === 'fr' ? datasetUrl(manifest.data.dexFr) : '../i18n/'+lang+'/dex.json'),
      fetchJson('../i18n/' + lang + '/ui.json'),
      fetchJson(datasetUrl(manifest.data.itemsGame)),
      fetchJson(datasetUrl(manifest.data.specialTutors)),
      fetchText(datasetUrl(manifest.sections.dex)),
    ]);

    const localDex = dexLocal || dexEn;
    const baseUi = ['it','es','ja'].includes(lang) ? await fetchJson('../i18n/en/ui.json') : uiJson;
    const uiMsgs = {...(baseUi.messages||{}), ...(uiJson.messages||{})};
    const uiDomains = uiJson.domains || {};

    function T(key, params) {
      let s = Object.prototype.hasOwnProperty.call(uiMsgs, key) ? uiMsgs[key] : key;
      if (params) {
        for (const [k, v] of Object.entries(params)) s = s.replaceAll('{' + k + '}', String(v));
      }
      return s;
    }

    // 1. Parse sprite map from fragments/dex.html (<tr data-k="1-0"...><td class="dic"><img src="img/...">)
    const spriteByKey = new Map();
    const sprRe = /<tr data-k="([^"]+)"[\s\S]*?<img[^>]+src="([^"]+)"/g;
    let sm;
    while ((sm = sprRe.exec(dexHtml)) !== null) {
      spriteByKey.set(sm[1], '../' + sm[2]);
    }

    // BB2 form keys, in kg. Applied as overrides so clone() preserves the form.
    const weightByKey = {"3-2":100,"6-3":90.5,"9-2":85.5,"12-1":32,"25-1":6,"25-7":6,"25-8":6,"25-9":6,"25-10":6,"25-11":6,"25-12":6,"25-13":6,"25-14":6,"25-15":6,"52-3":4.2,"58-1":22.7,"59-1":168,"68-1":130,"83-1":42,"94-2":40.5,"99-1":60,"100-1":13,"101-1":71,"131-1":220,"133-1":6.5,"143-1":460,"157-1":69.8,"215-1":27,"351-1":0.8,"351-2":0.8,"351-3":0.8,"386-1":60.8,"386-2":60.8,"386-3":60.8,"413-1":6.5,"413-2":6.5,"479-1":0.3,"479-2":0.3,"479-3":0.3,"479-4":0.3,"479-5":0.3,"483-1":848.7,"484-1":659,"487-1":650,"492-1":5.2,"493-17":320,"503-1":58.2,"549-1":19.2,"550-1":18,"550-2":18,"555-1":92.9,"569-1":107.3,"571-1":73,"628-1":43.4,"641-1":63,"642-1":61,"645-1":68,"646-1":325,"646-2":325,"648-1":6.5,"712-2":40,"712-3":40,"716-0":0.1,"717-5":0.9,"868-1":8.5,"868-2":10.1,"868-3":10.1,"903-0":53,"903-1":53,"875-1":68.5,"876-1":334.1,"951-1":262.4,"1008-1":33.5,"1008-2":305,"1008-3":33.5,"1008-4":610,"1008-5":610,"975-1":37,"929-1":3.4,"929-2":3.4,"929-3":3.4,"723-1":9.2,"724-1":25,"724-2":25,"939-1":78.6,"970-1":100.5,"970-2":100.5,"970-3":100.5,"970-4":100.5,"970-5":100.5,"970-6":100.5,"970-7":100.5,"970-8":100.5,"970-9":100.5,"970-10":100.5,"970-11":100.5,"970-12":100.5,"970-13":100.5,"970-14":100.5,"970-15":100.5,"970-16":100.5,"970-17":100.5,"928-0":40,"873-1":0.7,"1054-1":460,"1054-2":350,"1046-0":800,"1046-1":800,"987-1":90,"912-1":33,"990-1":45.2,"757-1":75,"889-1":40.8,"744-1":115.5,"786-1":310.5,"795-1":65.5,"865-1":18,"865-2":18,"830-1":40,"830-2":40,"846-1":120,"842-1":5.1,"856-1":61,"914-1":0.5,"945-1":89,"877-1":28,"890-1":3,"828-1":650,"932-1":40,"1003-1":355,"1004-1":785,"962-1":105,"962-2":105,"962-3":105,"1048-1":809.1,"1048-2":53.6,"1011-1":290,"958-1":110,"1030-1":48,"761-1":120,"806-0":2.8,"930-1":2.4,"930-2":2.4,"930-3":2.4,"938-1":97.4,"941-1":8,"941-2":8,"941-3":24,"941-4":24,"941-5":24,"1034-0":9.7,"1081-0":92.2,"1051-1":39.8,"1051-2":39.8,"1051-3":39.8,"1084-1":16,"1084-2":77};

    // 2. Build species lookup & dynamically patch BB2CalcEngine species (base stats + types from ROM!)
    const monByKey = new Map();
    const keyBySmogonName = new Map();
    const speciesList = [];

    for (const m of dexGame.mons) {
      const enName = dexEn.pokemon[m.k] || m.k;
      let locName = (localDex.pokemon && localDex.pokemon[m.k]) || enName;
      if(lang==='es' && m.k==='555-3' && locName===localDex.pokemon['555-1'])locName+=' · Galar';
      const calcName = toSmogonSpeciesName(enName);
      const calcId = toID(calcName);
      const typesEn = m.t.map((ti) => TYPES_EN[ti] || 'Normal');
      const bsObj = { hp: m.s[0], atk: m.s[1], def: m.s[2], spa: m.s[3], spd: m.s[4], spe: m.s[5] };

      // Dynamic sync into @smogon/calc engine!
      let existing = null;
      try { existing = gen.species.get(calcId); } catch {}
      if (existing) {
        existing.bs = bsObj;
        existing.baseStats = bsObj;
        existing.types = typesEn;
      } else {
        // Register BB2 custom / extra form directly into engine.SPECIES[8]
        const baseFallbackKey = m.k.split('-')[0] + '-0';
        const baseEn = dexEn.pokemon[baseFallbackKey] || enName;
        const baseSmog = toSmogonSpeciesName(baseEn);
        const baseRec = engine.SPECIES[8][baseSmog] || {};
        engine.SPECIES[8][calcName] = {
          ...baseRec,
          types: typesEn,
          bs: bsObj,
          baseStats: bsObj,
          weightkg: baseRec.weightkg || 50,
          nfe: false,
        };
      }

      const rec = {
        k: m.k,
        dex: m.d,
        enName,
        locName,
        calcName,
        typesIdx: m.t,
        typesEn,
        bs: m.s,
        abilities: [...new Set([...(m.a || []), ...(m.h ? [m.h] : [])])],
        hiddenAbility: m.h || null,
        sprite: spriteByKey.get(m.k) || '',
      };
      monByKey.set(m.k, rec);
      keyBySmogonName.set(calcName.toLowerCase(), m.k);
      speciesList.push(rec);
    }

    // These two cosmetic forms share personal data. Retain the encounter key
    // without duplicating entries in the searchable species list.
    for (const key of ['586-2', '423-1']) {
      const base = monByKey.get(key.split('-')[0] + '-0');
      if (base && !monByKey.has(key)) monByKey.set(key, { ...base, k: key });
    }
    // 2b. Build Mega / Primal / Ultra / Gigantamax Evolution mappings (all Mega-like forms in BB2!)
    const megasByBase = new Map();
    const baseKeyByMega = new Map();
    const PRIMAL_WEATHER_BY_ABILITY = {
      'Desolate Land': 'Harsh Sunshine',
      'Primordial Sea': 'Heavy Rain',
      'Delta Stream': 'Strong Winds',
    };
    for (const rec of speciesList) {
      if (/\b(Mega|Primal|Ultra|Gigantamax)\b/i.test(rec.enName)) {
        const spNum = rec.k.split('-')[0];
        let baseKey = spNum + '-0';
        // Form-specific Mega/Gmax evolutions
        if (/Gigantamax Rapid Strike Urshifu/i.test(rec.enName) && monByKey.has(spNum + '-1')) {
          baseKey = spNum + '-1';
        } else if (/Mega Meowstic \(Female\)/i.test(rec.enName) && monByKey.has(spNum + '-1')) {
          baseKey = spNum + '-1';
        } else if (/Mega Droopy Tatsugiri/i.test(rec.enName) && monByKey.has(spNum + '-1')) {
          baseKey = spNum + '-1';
        } else if (/Mega Stretchy Tatsugiri/i.test(rec.enName) && monByKey.has(spNum + '-2')) {
          baseKey = spNum + '-2';
        } else if (/Mega Floette/i.test(rec.enName) && monByKey.has(spNum + '-5')) {
          baseKey = spNum + '-5';
        }
        if (monByKey.has(baseKey)) {
          if (!megasByBase.has(baseKey)) megasByBase.set(baseKey, []);
          const kind = /\bPrimal\b/i.test(rec.enName)
            ? 'primal'
            : /\bUltra\b/i.test(rec.enName)
              ? 'ultra'
              : /\bGigantamax\b/i.test(rec.enName)
                ? 'gmax'
                : 'mega';
          const suffixMatch = rec.enName.match(/\s([XYZ])$/);
          megasByBase.get(baseKey).push({
            key: rec.k,
            enName: rec.enName,
            locName: rec.locName,
            kind,
            variantTag: suffixMatch ? suffixMatch[1] : (kind === 'gmax' ? 'Gmax' : ''),
          });
          baseKeyByMega.set(rec.k, baseKey);
        }
      }
    }

    function getMegaInfo(monKey) {
      const baseKey = baseKeyByMega.get(monKey) || monKey;
      const list = megasByBase.get(baseKey) || [];
      return {
        baseKey,
        isMega: baseKeyByMega.has(monKey),
        options: list,
      };
    }

    function resolveMegaItemName(enName) {
      if (!enName || !/\b(Mega|Primal|Ultra|Gigantamax)\b/i.test(enName)) return '';
      if (/^Mega Rayquaza$/i.test(enName)) return '';
      if (enName === 'Primal Groudon') return 'Red Orb';
      if (enName === 'Primal Kyogre') return 'Blue Orb';
      if (enName === 'Ultra Necrozma') return 'Ultranecrozium Z';
      if (/^Mega Meowstic/i.test(enName)) return 'Meowsticite';
      if (/^Mega Floette$/i.test(enName)) return 'Floettite';
      if (/^Mega .*Tatsugiri$/i.test(enName)) return 'Tatsugirinite';
      if (/^Gigantamax .*Urshifu$/i.test(enName)) return 'Urshifite G';
      if (/^Gigantamax .*Toxtricity$/i.test(enName)) return 'Toxtricite G';
      if (/^Gigantamax /i.test(enName)) {
        const base = enName.replace(/^Gigantamax /i, '').trim();
        for (const it of itemList) {
          if (/ite G$/i.test(it) && it.toLowerCase().startsWith(base.slice(0, 5).toLowerCase())) return it;
        }
        return '';
      }
      const mm = enName.match(/^Mega (.+?)(?: ([XYZ]))?$/i);
      if (mm) {
        const base = mm[1].trim();
        const suf = mm[2] ? ' ' + mm[2].toUpperCase() : '';
        const exact = (base + 'ite' + suf).toLowerCase();
        for (const it of itemList) {
          if (it.toLowerCase() === exact) return it;
        }
        for (const it of itemList) {
          if (/ite( [XYZ])?$/i.test(it) && it.toLowerCase().startsWith(base.slice(0, 5).toLowerCase()) && (suf ? it.endsWith(suf) : !/ [XYZ]$/.test(it))) {
            return it;
          }
        }
      }
      return '';
    }

    function getRequiredMegaItem(monKey) {
      const rec = monByKey.get(monKey);
      if (!rec) return null;
      const enItem = resolveMegaItemName(rec.enName);
      if (!enItem) return null;
      return { enName: enItem, locName: localizeItemName(enItem) };
    }

    // 2c. Precompute ROM learnset move IDs for all 1,317 forms (lv + tm + egg + tutors + specialTutors + same/Mega inheritance)
    const rawMonByKey = new Map();
    const learnsetIdsByKey = new Map();
    const monTutors = (itemsGame && itemsGame.monTutors) || {};
    for (const m of dexGame.mons) {
      rawMonByKey.set(m.k, m);
      const set = new Set();
      if (Array.isArray(m.lv)) {
        for (const pair of m.lv) {
          if (Array.isArray(pair) && pair[1] != null) set.add(Number(pair[1]));
        }
      }
      if (Array.isArray(m.tm)) {
        for (const pair of m.tm) {
          if (Array.isArray(pair) && pair[1] != null) set.add(Number(pair[1]));
        }
      }
      if (Array.isArray(m.egg)) {
        for (const id of m.egg) set.add(Number(id));
      }
      const tutList = monTutors[m.k];
      if (Array.isArray(tutList)) {
        for (const id of tutList) set.add(Number(id));
      }
      learnsetIdsByKey.set(m.k, set);
    }
    if (specialTutors && Array.isArray(specialTutors.moves)) {
      for (const entry of specialTutors.moves) {
        const mvId = Number(entry.moveId);
        if (!Number.isFinite(mvId)) continue;
        for (const k of (entry.compatibleKeys || [])) {
          const set = learnsetIdsByKey.get(k);
          if (set) set.add(mvId);
        }
      }
    }
    for (const m of dexGame.mons) {
      const targetSet = learnsetIdsByKey.get(m.k);
      if (!targetSet) continue;
      let curSame = m.same;
      const visited = new Set([m.k]);
      while (curSame && !visited.has(curSame)) {
        visited.add(curSame);
        const srcSet = learnsetIdsByKey.get(curSame);
        if (srcSet) {
          for (const id of srcSet) targetSet.add(id);
        }
        curSame = rawMonByKey.get(curSame)?.same || null;
      }
      const baseMegaKey = baseKeyByMega.get(m.k);
      if (baseMegaKey) {
        const baseSet = learnsetIdsByKey.get(baseMegaKey);
        if (baseSet) {
          for (const id of baseSet) targetSet.add(id);
        }
      }
    }

    // 3. Dynamically patch ALL 919 ROM moves (BP, type, category, priority) into BB2CalcEngine!
    const moveById = new Map();
    const moveIdByLower = new Map(), localMoveIds=new Map();
    const moveIdByToId = new Map();
    const moveList = [];
    for (const [idStr, arr] of Object.entries(dexGame.moves)) {
      const id = Number(idStr);
      const enName = dexEn.moves[idStr] || verified.extraMoves?.[idStr]?.en;
      if (!enName) continue;
      const locName = (localDex.moves && localDex.moves[idStr]) || (lang==='fr'?verified.extraMoves?.[idStr]?.fr:null) || uiDomains.moves?.[enName] || enName;
      const typeEn = TYPES_EN[arr[0]] || 'Normal';
      const catEn = CATS_EN[arr[1]] || 'Status';
      const bp = arr[2] || 0;
      const acc = arr[3] || 0;
      const pp = arr[4] || 0;
      const priority = arr[5] || 0;

      // Sync ROM stats directly into @smogon/calc move database (buffs/nerfs/retypes live!)
      const mId = toID(MOVE_NAME_ALIASES[enName] || enName);
      let existingMv = null;
      try { existingMv = gen.moves.get(mId); } catch {}
      if (existingMv) {
        if (bp > 1) existingMv.basePower = bp;
        existingMv.bp = bp;
        existingMv.type = typeEn;
        existingMv.category = catEn;
        existingMv.priority = priority;
        if (MOVE_NAME_ALIASES[enName]) {
          engine.MOVES[8][enName] = { ...existingMv };
        }
      } else {
        engine.MOVES[8][enName] = {
          bp,
          type: typeEn,
          category: catEn,
          priority,
        };
      }

      const mRec = { id, enName, locName, typeIdx: arr[0], typeEn, catEn, bp, acc, pp, priority };
      moveById.set(id, mRec);
      moveIdByLower.set(norm(enName).toLowerCase(), id);
      localMoveIds.set(norm(locName).toLowerCase(), id);
      if (mId && !moveIdByToId.has(mId)) moveIdByToId.set(mId, id);
      const locTid = toID(locName);
      if (locTid && !moveIdByToId.has(locTid)) moveIdByToId.set(locTid, id);
      moveList.push(mRec);
    }
    moveList.sort((a, b) => a.locName.localeCompare(b.locName));

    const cleanMoveChoices = moveList.map((m) => ({
      id: m.id,
      enName: m.enName,
      locName: m.locName,
      typeIdx: m.typeIdx,
      typeEn: m.typeEn,
      catEn: m.catEn,
      bp: m.bp,
      priority: m.priority,
      color: dexGame.colours[m.typeIdx] || '#888',
    }));

    function getMoveChoicesForMon(monKey) {
      const learnSet = learnsetIdsByKey.get(monKey);
      if (!learnSet || !learnSet.size) {
        return { learned: [], others: cleanMoveChoices.slice() };
      }
      const learned = [];
      const others = [];
      for (const mv of cleanMoveChoices) {
        if (learnSet.has(mv.id)) learned.push(mv);
        else others.push(mv);
      }
      return { learned, others };
    }

    // Abilities lookup
    const abilById = new Map();
    const abilList = [];
    for (const [idStr, pair] of Object.entries(dexEn.abilities || {})) {
      const id = Number(idStr);
      const enName = Array.isArray(pair) ? pair[0] : String(pair);
      const locPair = localDex.abilities && localDex.abilities[idStr];
      const locName = locPair ? (Array.isArray(locPair) ? locPair[0] : typeof locPair==='object' ? (locPair.name||enName) : String(locPair)) : enName;
      abilById.set(id, { id, enName, locName });
      abilList.push({ id, enName, locName });
    }
    abilList.sort((a, b) => a.locName.localeCompare(b.locName));

    // Items list (all calc items + ROM held items)
    const itemNameSet = new Set([...(engine.ITEMS[8] || []), ...rawItemNames, ...Object.values(HELD_ITEMS)]);
    const itemList = [...itemNameSet].sort((a, b) => a.localeCompare(b));


    // 4. Lazy-loaded Trainers (Unova + Johto) & Venues datasets
    const venuesLabel = (uiMsgs['calc.region_venues'] && uiMsgs['calc.region_venues'] !== 'calc.region_venues')
      ? uiMsgs['calc.region_venues']
      : (lang === 'fr' ? 'Lieux' : lang === 'it' ? 'Luoghi' : lang === 'es' ? 'Lugares' : lang === 'ja' ? '施設' : 'Venues');
    const regionsMap = {
      unova: { id: 'unova', label: T('trainers.region_unova'), loaded: false, routes: [] },
      johto: { id: 'johto', label: T('trainers.region_johto'), loaded: false, routes: [] },
      venues: { id: 'venues', label: venuesLabel, loaded: false, routes: [] },
    };
    const allTrainers = [];
    const unovaJohtoTrainers = [];
    const venuesTrainers = [];

    function translateSlot(el, fallbackFr, enDict, itDict) {
      const slot = el?.getAttribute('data-bb2-i18n');
      if (!slot) return fallbackFr;
      if (['it','es','ja'].includes(lang) && itDict && itDict[slot]?.text) return norm(itDict[slot].text);
      if (lang !== 'fr' && enDict && enDict[slot]?.text) return norm(enDict[slot].text);
      return fallbackFr;
    }

    function translateHeading(el, enDict, itDict) {
      if (!el) return { display: '', enTitle: '' };
      const clone = el.cloneNode(true);
      clone.querySelectorAll('small').forEach((n) => n.remove());
      const frText = norm(clone.textContent);
      const slot = el.getAttribute('data-bb2-i18n');
      let txt = frText;
      if (slot) {
        if (['it','es','ja'].includes(lang) && itDict && itDict[slot]?.text) txt = norm(itDict[slot].text);
        else if (lang !== 'fr' && enDict && enDict[slot]?.text) txt = norm(enDict[slot].text);
      } else if (uiDomains.locations && uiDomains.locations[frText]) {
        txt = uiDomains.locations[frText];
      } else if (uiDomains.locationsFr && uiDomains.locationsFr[frText]) {
        txt = uiDomains.locationsFr[frText];
      }
      const enTitle = (slot && enDict && enDict[slot]?.text) ? norm(enDict[slot].text) : frText;
      return { display: txt, enTitle };
    }

    function inferBattleFormat(romParty, ...textHints) {
      const bf = romParty && romParty.battleFormat ? String(romParty.battleFormat).toLowerCase() : '';
      if (bf.includes('triple')) return 'Triples';
      if (bf.includes('double')) return 'Doubles';
      if (bf.includes('single')) return 'Singles';
      const joined = textHints.filter(Boolean).join(' ');
      if (/\b(Triples?|Trio|Rotation|Rotatif)\b/i.test(joined)) return 'Triples';
      if (/\b(Doubles?|Duo|Twins|Jumelles|Jumeaux|Gemelle|Gemelli|Multi)\b/i.test(joined)) return 'Doubles';
      return 'Singles';
    }

    function collectWhoFormatHints(who, enDict) {
      if (!who) return [];
      const hints = [];
      for (const el of who.querySelectorAll('.tclass, .tname, .cap, .tag')) {
        const slot = el.getAttribute('data-bb2-i18n');
        if (slot && enDict && enDict[slot]?.text) hints.push(norm(enDict[slot].text));
        const raw = norm(el.textContent || '');
        if (raw) hints.push(raw);
      }
      return hints;
    }

    // Never use the trainer previously selected in the editor for a live
    // battle. Match a complete, unambiguous team, independent of send order.
    // BB2 v1.1.0 uses the original levels for partners. Records 494–496
    // are also opponents, so their regular opponent adjustment is retained.
    const partnerOnly = new Set([360,361,362,363,364,365,368,369,370,371,
      588,589,590,701,702,703,794,795,796,1113,1180,1244,1251]);
    function difficultyDelta(id,delta) {
      if (partnerOnly.has(id)) return 0;
      if (id===870) return 2; // Iono, zone 64
      return Number(delta)||0;
    }
    let liveTeams;
    function matchLiveTrainer(party) {
      const signature=team=>team.sort().join('|');
      const key=(id,form,level,moves)=>[id,form||0,level,...moves.filter(Boolean)].join(',');
      if(!liveTeams){
        liveTeams=new Map();
        for(const {members} of verified.sections.trainers.grids){
          // Starter and difficulty variants can share some slots.
          const ids=new Set(members.flatMap(m=>m[9][0]));
          for(const id of ids){
            const team=members.filter(m=>m[9][0].includes(id));
            if(!id||team.length>6||new Set(team.map(m=>m[9][3])).size!==team.length)continue;
            for(const [difficulty,factor] of [['normal',0],['easy',-1],['challenge',1]]){
              const k=signature(team.map(m=>key(m[9][1],m[9][2],Math.max(1,m[2]+factor*difficultyDelta(id,m[3])),m[7])));
              const old=liveTeams.get(k);
              if(!liveTeams.has(k))liveTeams.set(k,{id,difficulty});
              else if(old&&(old.id!==id||old.difficulty!==difficulty))liveTeams.set(k,null);
            }
          }
        }
      }
      return liveTeams.get(signature(party.map(m=>key(m.species,m.form,m.level,m.moves.map(move=>move.id)))))||null;
    }

    function trainerMember(rm, dl = 0) {
      const key = rm.pokedexKey;
      if (!monByKey.has(key)) throw Error('Missing trainer species ' + key);
      const ability = id => abilById.get(id)?.enName || '';
      const moves = rm.moveIds.map(id => {
        const name = moveById.get(id)?.enName;
        if (!name) throw Error('Unknown trainer move ' + id);
        return name;
      });
      const candidates = rm.candidates?.map(([id, n, a]) => ({
        id, nature: NATURES[n], ability: ability(a)
      }));
      const ivs = rm.ivs?.slice() ?? Array(6).fill(null);
      const evs = rm.evs.slice();
      const nature = NATURES[rm.natureId] || '';
      const abilityName = ability(rm.abilityId);
      const item = rm.nativeFacts?.item;
      if (item) registerItemLabel(item);
      return {
        key, level: rm.rawLevel, dl:difficultyDelta(rm.trainerId,dl), trainerId: rm.trainerId ?? null,
        nature, ability: abilityName, item: canonicalItem(item?.[1]) || '', moves,
        ivs, evs, candidates, ivHint: rm.ivHint, setId: rm.setId, bank: rm.bank,
        assumedStats: { ivs: ivs.map(x => x == null), evs: evs.map(x => x == null),
          nature: !nature, ability: !abilityName },
        status: '', boosts: { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 }, curHpPct: 100,
      };
    }

    // Unknown rolls remain unset until the player supplies simulation inputs.
    function needsTrainerInput(m) {
      return !!m?.assumedStats && (!m.nature || !m.ability ||
        m.ivs.some(x => !Number.isInteger(x)) || m.evs.some(x => !Number.isInteger(x)));
    }

    function collectGridVariantPokes(grid, vAttr) {
      const list = [];
      for (const ch of grid.children) {
        if (ch.classList.contains('poke')) {
          list.push(ch);
        } else if (ch.classList.contains('vcard') && ch.getAttribute('data-v') === vAttr) {
          list.push(...ch.querySelectorAll('.poke'));
        }
      }
      return list;
    }

    function buildStandardVariants(art, artIdx, partyByArtGrid, enDict, itDict, zoneWeather, formatHints, section = 'venues', statGrids={}) {
      const who = art.querySelector(':scope > .who');
      const byStarter = art.hasAttribute('data-by-starter');
      const grids = [...art.querySelectorAll(':scope > .party-grid')];
      const verifiedGrids=new Map(verified.sections[section].grids.filter(g=>g.article===artIdx).map(g=>[g.grid,g]));
      const variants = [];

      grids.forEach((grid, gIdx) => {
        const verifiedGrid=verifiedGrids.get(gIdx);
        const allPokes=[...grid.querySelectorAll('.poke')];
        const resolvedMember=(pe,meta,variant)=>{
          const index=allPokes.indexOf(pe);
          const row=verifiedGrid?.members[index];
          if(!row)throw Error('Missing verified trainer member '+section+':'+artIdx+':'+gIdx);
          const [, ,level,,,,,moveIds,,identity]=row;
          const stats=statGrids[artIdx+':'+gIdx]?.[index];
          if(!stats||stats.speciesId!==identity[1]||stats.form!==identity[2])throw Error('Missing audited stats '+section+':'+artIdx+':'+gIdx+':'+index);
          return trainerMember({...meta,...stats,...stats.byVariant?.[variant],pokedexKey:identity[1]+'-'+identity[2],rawLevel:level,moveIds}, Number(pe.querySelector('.plv')?.dataset.dl || 0));
        };
        const vcards = [...grid.querySelectorAll(':scope > .vcard[data-v]')];
        if (vcards.length > 0) {
          // Each unique data-v inside a grid containing .vcard blocks is a separate <=6 Pokémon variant!
          const vKeys = [];
          for (const vc of vcards) {
            const vk = vc.getAttribute('data-v');
            if (vk != null && !vKeys.includes(vk)) vKeys.push(vk);
          }
          for (const vAttr of vKeys) {
            const chipBtn = who?.querySelector('.vchip[data-pick="' + vAttr + '"]');
            const modeAttr = chipBtn?.getAttribute('data-mode') || 'normal';
            const starterKey = ['495-0', '498-0', '501-0'][Number(vAttr)];
            const starterFallback = byStarter && starterKey
              ? (monByKey.get(starterKey)?.locName || ['Snivy', 'Tepig', 'Oshawott'][Number(vAttr)] || '')
              : '';
            const vLabel = chipBtn ? translateSlot(chipBtn, norm(chipBtn.textContent), enDict, itDict) : starterFallback;
            const chipEn = chipBtn ? norm((chipBtn.getAttribute('data-bb2-i18n') && enDict[chipBtn.getAttribute('data-bb2-i18n')]?.text) || chipBtn.textContent) : '';
            const pokeEls = collectGridVariantPokes(grid, vAttr);
            const party = pokeEls.map(pe => resolvedMember(pe, null, vAttr));
            variants.push({
              gridIndex: gIdx,
              trainerId: party[0]?.trainerId ?? null,
              mode: modeAttr,
              label: vLabel,
              fieldEffects: zoneWeather.slice(),
              battleFormat: inferBattleFormat(null, ...formatHints, chipEn, vLabel),
              party,
            });
          }
        } else {
          const romParty = partyByArtGrid.get(artIdx + ':' + gIdx) || null;
          const vAttr = grid.getAttribute('data-v') || String(gIdx);
          const chipBtn = who?.querySelector('.vchip[data-pick="' + vAttr + '"]');
          const modeAttr = chipBtn?.getAttribute('data-mode') || 'normal';
          const starterKey = ['495-0', '498-0', '501-0'][Number(vAttr)];
          const starterFallback = byStarter && starterKey
            ? (monByKey.get(starterKey)?.locName || ['Snivy', 'Tepig', 'Oshawott'][Number(vAttr)] || '')
            : '';
          const vLabel = chipBtn ? translateSlot(chipBtn, norm(chipBtn.textContent), enDict, itDict) : starterFallback;
          const chipEn = chipBtn ? norm((chipBtn.getAttribute('data-bb2-i18n') && enDict[chipBtn.getAttribute('data-bb2-i18n')]?.text) || chipBtn.textContent) : '';
          const pokeEls = [...grid.querySelectorAll('.poke')];
          const party = pokeEls.map((pe, slotIdx) => {
            const rm = romParty && romParty.members ? romParty.members[slotIdx] : null;
            return resolvedMember(pe, rm, vAttr);
          });
          const fieldEffects = (romParty && Array.isArray(romParty.fieldEffects) && romParty.fieldEffects.length)
            ? romParty.fieldEffects.slice()
            : zoneWeather.slice();

          variants.push({
            gridIndex: gIdx,
            trainerId: party[0]?.trainerId ?? null,
            mode: modeAttr,
            label: vLabel,
            fieldEffects,
            battleFormat: inferBattleFormat(romParty, ...formatHints, chipEn, vLabel),
            party,
          });
        }
      });

      return variants;
    }


    let trainersGamePromise = null;
    const getTrainersGame = () => (trainersGamePromise ||= fetchJson(datasetUrl(manifest.data.trainerPresentation)).then(data => {
      for (const section of ['trainers', 'venues']) {
        if (!data.sections?.[section]?.statGrids) {
          throw Error('Outdated trainer statistics data (' + section + '): update trainer-presentation.json and reload.');
        }
      }
      return data;
    }).catch(err => { trainersGamePromise = null; throw err; }));
    let trainersLoadPromise = null;
    let venuesLoadPromise = null;

    async function loadTrainersDataset() {
      if (regionsMap.unova.loaded && regionsMap.johto.loaded) return;
      const [trainersGame, trainersHtml, enTrainers, itTrainers] = await Promise.all([
        getTrainersGame(),
        fetchText(datasetUrl(manifest.sections.trainers)),
        fetchJson(datasetUrl(manifest.englishSections.trainers)),
        ['it','es','ja'].includes(lang) ? fetchJson('../i18n/'+lang+(lang==='ja'?'/sections':'')+'/trainers.json') : Promise.resolve(null),
      ]);

      const partyByArtGrid = new Map();
      for (const p of (trainersGame.sections?.trainers?.parties || [])) {
        partyByArtGrid.set(p.articleIndex + ':' + p.gridIndex, p);
      }

      const parser = new DOMParser();
      const trDoc = parser.parseFromString('<div id="root">' + trainersHtml + '</div>', 'text/html');
      const places = [...trDoc.querySelectorAll('#root > section.place')];
      let globalArtIdx = 0;

      for (const place of places) {
        const ph = (place.getAttribute('data-phase') || '').split(/\s+/).filter(Boolean);
        const regId = ph.includes('johto') ? 'johto' : 'unova';
        const h2 = place.querySelector(':scope > h2');
        const { display: routeName, enTitle: routeEn } = translateHeading(h2, enTrainers, itTrainers);
        const zoneWeather = ZONE_WEATHER_BY_EN.find(([re]) => re.test(routeEn))?.[1] || [];

        const routeEntry = {
          id: regId + '_' + regionsMap[regId].routes.length,
          region: regId,
          name: routeName,
          enName: routeEn,
          weatherEffects: zoneWeather,
          trainers: [],
        };

        const articles = [...place.querySelectorAll('article.trainer')];
        for (const art of articles) {
          const artIdx = globalArtIdx++;
          const who = art.querySelector(':scope > .who');
          const tclassEl = who?.querySelector('.tclass');
          const tnameEl = who?.querySelector('.tname');
          const clsName = translateSlot(tclassEl, norm(tclassEl?.textContent || ''), enTrainers, itTrainers);
          let trName = translateSlot(tnameEl, norm(tnameEl?.textContent || ''), enTrainers, itTrainers);
          if (uiDomains.characters && uiDomains.characters[trName]) trName = uiDomains.characters[trName];
          const byStarter = art.hasAttribute('data-by-starter');

          const variants = buildStandardVariants(
            art, artIdx, partyByArtGrid, enTrainers, itTrainers, zoneWeather,
            [...collectWhoFormatHints(who, enTrainers), routeEn], 'trainers', trainersGame.sections.trainers.statGrids
          );

          const trainerRec = {
            uid: 'tr_' + artIdx,
            articleIndex: artIdx,
            region: regId,
            routeName,
            className: clsName,
            name: trName,
            displayName: clsName ? (clsName + ' ' + trName) : trName,
            byStarter,
            isPool: false,
            variants,
            fieldEffects: variants[0]?.fieldEffects || zoneWeather.slice(),
          };
          routeEntry.trainers.push(trainerRec);
          unovaJohtoTrainers.push(trainerRec);
          allTrainers.push(trainerRec);
        }

        if (routeEntry.trainers.length) regionsMap[regId].routes.push(routeEntry);
      }

      regionsMap.unova.loaded = true;
      regionsMap.johto.loaded = true;
    }

    async function loadVenuesDataset() {
      if (regionsMap.venues.loaded) return;
      const [trainersGame, venuesHtml, enVenues, itVenues, facilities, groups] = await Promise.all([
        getTrainersGame(),
        fetchText(datasetUrl(manifest.sections.venues)),
        fetchJson(datasetUrl(manifest.englishSections.venues)),
        ['it','es','ja'].includes(lang) ? fetchJson('../i18n/'+lang+(lang==='ja'?'/sections':'')+'/venues.json') : Promise.resolve(null),
        fetchJson(datasetUrl(manifest.data.facilitiesV110)),
        fetchJson(datasetUrl(manifest.data.facilityGroupsV110)),
      ]);
      const setsByBank = new Map();
      function readPool(article) {
        const group = groups[article];
        if (!group) throw Error('Missing facility group ' + article);
        const { bank, setIds, ivHint, level } = group;
        if (!setsByBank.has(bank)) {
          setsByBank.set(bank, new Map(facilities[bank].map(set => [set.id, set])));
        }
        return setIds.map(setId => {
          const set = setsByBank.get(bank).get(setId);
          if (!set) throw Error('Missing facility set ' + bank + '/' + setId);
          return trainerMember({
            bank, setId, pokedexKey: set.key, moveIds: set.moves, rawLevel: level,
            natureId: set.nature, evs: set.evs, ivHint, nativeFacts: { item: set.item }
          });
        });
      }

      const partyByArtGrid = new Map();
      for (const p of (trainersGame.sections?.venues?.parties || [])) {
        partyByArtGrid.set(p.articleIndex + ':' + p.gridIndex, p);
      }

      const parser = new DOMParser();
      const vnDoc = parser.parseFromString('<div id="root">' + venuesHtml + '</div>', 'text/html');
      const venueSecs = [...vnDoc.querySelectorAll('#root > section.place.venue')];
      let venueArtIdx = 0;

      venueSecs.forEach((sec, venueIdx) => {
        const h2 = sec.querySelector(':scope > h2');
        const { display: venueTitle, enTitle: venueEn } = translateHeading(h2, enVenues, itVenues);

        const tierNameByKey = new Map();
        sec.querySelectorAll(':scope > .tierbar button[data-tier-pick]').forEach((btn) => {
          const pick = btn.getAttribute('data-tier-pick');
          if (pick == null) return;
          const slot = btn.getAttribute('data-bb2-i18n');
          const display = translateSlot(btn, norm(btn.textContent), enVenues, itVenues);
          const enName = norm((slot && enVenues[slot]?.text) || btn.textContent || '');
          tierNameByKey.set(pick, { display, enName });
        });

        const hasTierWrappers = !!sec.querySelector('div[data-tier-only] article.trainer');
        const hasSports = !hasTierWrappers && !!sec.querySelector('h3.sport');
        const routeByKey = new Map();

        const getOrCreateRoute = (routeKey, routeDisplay, routeEn) => {
          if (routeByKey.has(routeKey)) return routeByKey.get(routeKey);
          const rt = {
            id: routeKey,
            region: 'venues',
            name: routeDisplay,
            enName: routeEn,
            weatherEffects: [],
            trainers: [],
          };
          routeByKey.set(routeKey, rt);
          regionsMap.venues.routes.push(rt);
          return rt;
        };

        const processVenueArticle = (art, routeKey, routeDisplay, routeEn, subEn) => {
          const artIdx = venueArtIdx++;
          const who = art.querySelector(':scope > .who');
          const tclassEl = who?.querySelector('.tclass');
          const tnameEl = who?.querySelector('.tname');
          const clsName = translateSlot(tclassEl, norm(tclassEl?.textContent || ''), enVenues, itVenues);
          let trName = translateSlot(tnameEl, norm(tnameEl?.textContent || ''), enVenues, itVenues);
          if (uiDomains.characters && uiDomains.characters[trName]) trName = uiDomains.characters[trName];
          const byStarter = art.hasAttribute('data-by-starter');
          const ssetsBox = art.querySelector(':scope > .ssets');
          const formatHints = [...collectWhoFormatHints(who, enVenues), subEn, routeEn];

          let isPool = false;
          let variants;

          if (ssetsBox) {
            isPool = true;
            const parsedSets = readPool(artIdx);
            variants = [{
              gridIndex: 0,
              trainerId: null,
              mode: 'normal',
              label: '',
              fieldEffects: [],
              battleFormat: inferBattleFormat(null, ...formatHints),
              isPool: true,
              pool: parsedSets,
              party: parsedSets.slice(0, 1),
            }];
          } else {
            variants = buildStandardVariants(
              art, artIdx, partyByArtGrid, enVenues, itVenues, [],
              formatHints, 'venues', trainersGame.sections.venues.statGrids
            );
          }

          const trainerRec = {
            uid: 'vn_' + artIdx,
            articleIndex: artIdx,
            region: 'venues',
            routeName: routeDisplay,
            className: clsName,
            name: trName,
            displayName: clsName ? (clsName + ' ' + trName) : trName,
            byStarter,
            isPool,
            variants,
            fieldEffects: variants[0]?.fieldEffects || [],
          };
          const rt = getOrCreateRoute(routeKey, routeDisplay, routeEn);
          rt.trainers.push(trainerRec);
          venuesTrainers.push(trainerRec);
          allTrainers.push(trainerRec);
        };

        if (hasTierWrappers) {
          for (const art of sec.querySelectorAll('article.trainer')) {
            const wrap = art.closest('[data-tier-only]');
            const tierKey = wrap ? wrap.getAttribute('data-tier-only') : '';
            const tierInfo = tierKey ? tierNameByKey.get(tierKey) : null;
            const routeKey = tierKey ? ('venues_' + venueIdx + '_' + tierKey) : ('venues_' + venueIdx);
            const routeDisplay = tierInfo ? (venueTitle + ' — ' + tierInfo.display) : venueTitle;
            const routeEn = tierInfo ? (venueEn + ' — ' + tierInfo.enName) : venueEn;
            processVenueArticle(art, routeKey, routeDisplay, routeEn, tierInfo?.enName || '');
          }
        } else if (hasSports) {
          let curSport = null;
          let sportIdx = 0;
          for (const el of sec.querySelectorAll('h3.sport, article.trainer')) {
            if (el.matches('h3.sport')) {
              curSport = translateHeading(el, enVenues, itVenues);
              sportIdx++;
            } else {
              const routeKey = curSport ? ('venues_' + venueIdx + '_s' + sportIdx) : ('venues_' + venueIdx);
              const routeDisplay = curSport ? (venueTitle + ' — ' + curSport.display) : venueTitle;
              const routeEn = curSport ? (venueEn + ' — ' + curSport.enTitle) : venueEn;
              processVenueArticle(el, routeKey, routeDisplay, routeEn, curSport?.enTitle || '');
            }
          }
        } else {
          for (const art of sec.querySelectorAll('article.trainer')) {
            processVenueArticle(art, 'venues_' + venueIdx, venueTitle, venueEn, '');
          }
        }
      });

      regionsMap.venues.loaded = true;
    }

    async function ensureRegionLoaded(regionId) {
      if (regionId === 'venues') {
        if (regionsMap.venues.loaded) return;
        if (!venuesLoadPromise) {
          venuesLoadPromise = loadVenuesDataset().catch((err) => {
            venuesLoadPromise = null;
            throw err;
          });
        }
        return venuesLoadPromise;
      }
      if (regionsMap.unova.loaded && regionsMap.johto.loaded) return;
      if (!trainersLoadPromise) {
        trainersLoadPromise = loadTrainersDataset().catch((err) => {
          trainersLoadPromise = null;
          throw err;
        });
      }
      return trainersLoadPromise;
    }

    function getRegion(regionId) {
      return regionsMap[regionId] || null;
    }

    function getAllTrainers(source) {
      if (source === 'venues') return venuesTrainers;
      if (source === 'trainers') return unovaJohtoTrainers;
      return allTrainers;
    }

    function findTrainerByArticle(src, artIdx) {
      const idxNum = Number(artIdx);
      const list = src === 'venues' ? venuesTrainers : unovaJohtoTrainers;
      return list.find((t) => t.articleIndex === idxNum) || null;
    }

    // 5. Read imported save from localStorage (populated by Profile -> profile-save-reader.js)
    function loadSavedBoxAndTeam() {
      try {
        const raw = localStorage.getItem('bb2_calc_save_v1');
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || (!Array.isArray(parsed.partyMons) && !Array.isArray(parsed.boxMons))) return null;
        const mapMon = (m, source) => {
          const monRec = monByKey.get(m.key) || monByKey.get(m.id+'-'+(m.form||0)) || monByKey.get(m.id+'-0');
          if (!monRec) return null;
          const lv = Number.isInteger(m.level) && m.level > 0 ? m.level : levelFromExp(m.id, m.exp);
          const abilEn = abilById.get(m.ability)?.enName || (monRec.abilities[0] ? abilById.get(monRec.abilities[0])?.enName : '') || '';
          const itemEn = (m.heldItem && HELD_ITEMS[m.heldItem]) ? HELD_ITEMS[m.heldItem] : '';
          const movesEn = (m.moves || []).slice(0,4).map(id => moveById.get(id)?.enName || '');
          const maxHp = source==='party' ? m.stats?.[0] : null;
          const hp = source==='party' && Number.isInteger(m.hp) && m.hp>=0 ? m.hp : null;
          const savedPP = source==='party' && Array.isArray(m.pp) ? m.pp.slice(0,4) : undefined;
          return {
            source,
            box: m.box,
            slot: m.slot,
            key: monRec.k,
            level: normalizeLevel(lv),
            nature: NATURES[m.nature] || 'Hardy',
            ability: abilEn,
            item: itemEn,
            friendship: m.friendship,
            partyKO: hp===0, livePP:savedPP,
            ivs: Array.isArray(m.ivs) && m.ivs.length >= 6 ? m.ivs.slice(0, 6) : [31, 31, 31, 31, 31, 31],
            evs: Array.isArray(m.evs) && m.evs.length >= 6 ? m.evs.slice(0, 6) : [0, 0, 0, 0, 0, 0],
            moves: movesEn,
            shiny: !!m.shiny,
            status: '',
            boosts: { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
            curHpFlat: hp===maxHp ? null : hp,
            curHpPct: hp===0?0:hp!=null&&maxHp>0?Math.max(1,Math.min(100,Math.round(hp*100/maxHp))):100,
          };
        };
        return {
          trainer: parsed.trainer || '',
          timestamp: parsed.timestamp || 0,
          party: (parsed.partyMons || []).map((m) => mapMon(m, 'party')).filter(Boolean),
          boxes: (parsed.boxMons || []).map((m) => mapMon(m, 'box')).filter(Boolean),
        };
      } catch {
        return null;
      }
    }

    // 6. Builders for BB2CalcEngine
    const ABILITY_ENGINE_ALIASES = {
      Compoundeyes: 'Compound Eyes',
      Lightningrod: 'Lightning Rod',
    };

    function toEngineAbilityName(abilityEn, monRec) {
      if (!abilityEn) return undefined;
      if (ABILITY_ENGINE_ALIASES[abilityEn]) return ABILITY_ENGINE_ALIASES[abilityEn];
      if (abilityEn === 'As One') {
        if (monRec && /Shadow/i.test(monRec.enName)) return 'As One (Spectrier)';
        return 'As One (Glastrier)';
      }
      return abilityEn;
    }

    const OGERPON_MASK_TO_FORM = {
      'Wellspring Mask': { key: '1051-1', type: 'Water', ability: 'Water Absorb' },
      'Hearthflame Mask': { key: '1051-2', type: 'Fire', ability: 'Mold Breaker' },
      'Cornerstone Mask': { key: '1051-3', type: 'Rock', ability: 'Sturdy' },
    };
    const OGERPON_BASE_FORM = { key: '1051-0', type: 'Grass', ability: 'Defiant' };
    const ARCEUS_PLATE_TO_TYPE = {
      'Flame Plate': 'Fire',
      'Splash Plate': 'Water',
      'Zap Plate': 'Electric',
      'Meadow Plate': 'Grass',
      'Icicle Plate': 'Ice',
      'Fist Plate': 'Fighting',
      'Toxic Plate': 'Poison',
      'Earth Plate': 'Ground',
      'Sky Plate': 'Flying',
      'Mind Plate': 'Psychic',
      'Insect Plate': 'Bug',
      'Stone Plate': 'Rock',
      'Spooky Plate': 'Ghost',
      'Draco Plate': 'Dragon',
      'Dread Plate': 'Dark',
      'Iron Plate': 'Steel',
      'Pixie Plate': 'Fairy',
    };

    const SILVALLY_MEMORY_TO_FORM = {
      'Fighting Memory': { key: '970-1', type: 'Fighting' },
      'Flying Memory': { key: '970-2', type: 'Flying' },
      'Poison Memory': { key: '970-3', type: 'Poison' },
      'Ground Memory': { key: '970-4', type: 'Ground' },
      'Rock Memory': { key: '970-5', type: 'Rock' },
      'Bug Memory': { key: '970-6', type: 'Bug' },
      'Ghost Memory': { key: '970-7', type: 'Ghost' },
      'Steel Memory': { key: '970-8', type: 'Steel' },
      'Fire Memory': { key: '970-9', type: 'Fire' },
      'Water Memory': { key: '970-10', type: 'Water' },
      'Grass Memory': { key: '970-11', type: 'Grass' },
      'Electric Memory': { key: '970-12', type: 'Electric' },
      'Psychic Memory': { key: '970-13', type: 'Psychic' },
      'Ice Memory': { key: '970-14', type: 'Ice' },
      'Dragon Memory': { key: '970-15', type: 'Dragon' },
      'Dark Memory': { key: '970-16', type: 'Dark' },
      'Fairy Memory': { key: '970-17', type: 'Fairy' },
    };
    const GENESECT_DRIVE_TO_TYPE = {
      'Douse Drive': 'Water',
      'Shock Drive': 'Electric',
      'Burn Drive': 'Fire',
      'Chill Drive': 'Ice',
    };

    function syncFormForItem(monState) {
      if (!monState || !monState.key) return false;
      const k = String(monState.key);
      if (k.startsWith('1051-')) {
        const target = OGERPON_MASK_TO_FORM[monState.item] || OGERPON_BASE_FORM;
        if (monState.key !== target.key) {
          monState.key = target.key;
          monState.ability = target.ability;
          return true;
        }
        return false;
      }
      if (k.startsWith('970-')) {
        const targetKey = SILVALLY_MEMORY_TO_FORM[monState.item]?.key || '970-0';
        if (monState.key !== targetKey && monByKey.has(targetKey)) {
          monState.key = targetKey;
          return true;
        }
        return false;
      }
      if (k.startsWith('493-')) {
        const targetKey = monState.item === 'Pixie Plate' && monByKey.has('493-17') ? '493-17' : '493-0';
        if (monState.key !== targetKey) {
          monState.key = targetKey;
          return true;
        }
      }
      return false;
    }

    function getEffectiveTypes(monState) {
      const types = monState?.liveTypes;
      if (Array.isArray(types) && types.length && types.every(i => Number.isInteger(i) && TYPES_EN[i])) {
        return { typesEn: types.map(i => TYPES_EN[i]), typesIdx: types };
      }
      const monRec = monByKey.get(monState?.key) || speciesList[0];
      const k = String(monState?.key || '');
      if (k.startsWith('493-')) {
        const plateType = ARCEUS_PLATE_TO_TYPE[monState?.item];
        if (plateType) {
          const idx = TYPES_EN.indexOf(plateType);
          return { typesEn: [plateType], typesIdx: idx >= 0 ? [idx] : monRec.typesIdx };
        }
      }
      return { typesEn: monRec.typesEn, typesIdx: monRec.typesIdx };
    }

    function bounded(value,min,max) {
      return Math.max(min, Math.min(max, Math.trunc(Number(value)||0)));
    }
    function buildCalcPokemon(state) {
      if (needsTrainerInput(state)) return null;
      const monRec = monByKey.get(state.key) || speciesList[0];
      const effTypes = getEffectiveTypes(state);
      const ivs = state.ivs || [31, 31, 31, 31, 31, 31];
      const evs = state.evs || [0, 0, 0, 0, 0, 0];
      const boosts = state.boosts || {};
      const ability = toEngineAbilityName(state.ability, monRec);
      const paradox = ability==='Protosynthesis'||ability==='Quark Drive';
      const locked = ['atk','def','spa','spd','spe'].includes(state.boostedStat);
      const opts = {
        level: normalizeLevel(state.level),
        nature: NATURES.includes(state.nature) ? state.nature : 'Hardy',
        ability,
        abilityOn: state.abilityOn ?? (ability==='Slow Start'||(state.plusMinus && ['Plus','Minus'].includes(ability))),
        alliesFainted: bounded(state.alliesFainted ?? state.teamFainted,0,5),
        boostedStat: paradox && state.boostedStat!=='off' ? (locked?state.boostedStat:'auto') : undefined,
        item: canonicalItem(state.item) || undefined,
        status: state.status || undefined,
        ivs: { hp: ivs[0], atk: ivs[1], def: ivs[2], spa: ivs[3], spd: ivs[4], spe: ivs[5] },
        evs: { hp: evs[0], atk: evs[1], def: evs[2], spa: evs[3], spd: evs[4], spe: evs[5] },
        boosts: {
          accuracy: bounded(state.liveExtraStages?.[0] ?? boosts.accuracy,-6,6),
          evasion: bounded(state.liveExtraStages?.[1] ?? boosts.evasion,-6,6),
          atk: Number(boosts.atk) || 0,
          def: Number(boosts.def) || 0,
          spa: Number(boosts.spa) || 0,
          spd: Number(boosts.spd) || 0,
          spe: Number(boosts.spe) || 0,
        },
        overrides: {
          types: effTypes.typesEn,
          weightkg: weightByKey[monRec.k] || gen.species.get(toID(monRec.calcName))?.weightkg,
          // These nine alternate records also have actual evolution entries in BB2.
          nfe: !!gen.species.get(toID(monRec.calcName))?.nfe ||
            ['25-15','52-3','133-1','550-2','716-0','717-6','723-1','1045-0','932-1'].includes(monRec.k),
          bb2Taken: bounded(state.taken,0,65535),
          bb2Bide: bounded(state.bide,0,65535),
          bb2SkipWind: state.skipWind ?? boosts.atk>0,
          bb2ResolvedStages: !!state.liveStats || !!state.resolvedStages,
          baseStats: {
            hp: monRec.bs[0], atk: monRec.bs[1], def: monRec.bs[2],
            spa: monRec.bs[3], spd: monRec.bs[4], spe: monRec.bs[5],
          },
        },
      };
      const poke = new engine.Pokemon(gen, monRec.calcName, opts);
      poke._bb2Key = String(state.key || '');
      poke.bb2 = {
        timesHit: bounded(state.timesHit,0,6),
        lastMove:state.lastMove, magnitude:bounded(state.magnitude,0,10),
        presentBP:bounded(state.presentBP,0,120), trumpPP:state.trumpPP??state.livePP?.[state.moves?.indexOf('Trump Card')],
        friendship: state.friendship==null?null:bounded(state.friendship,0,255),
        metronome: bounded(state.metronome,0,5),
        stockpile:bounded(state.stockpile,0,3), beatUp:state.beatUp,
        critStage:bounded(state.critStage,0,4)
      };
      if (state.liveStats?.length===6 && state.liveStats.every(v=>Number.isInteger(v)&&v>0&&v<=2048)) {
        const keys=['hp','atk','def','spa','spd','spe'];
        keys.forEach((key,i)=>{poke.stats[key]=poke.rawStats[key]=state.liveStats[i];});
        poke.preserveTransformedStatsOnClone=true;
      }
      if (Number.isFinite(state.curHpFlat) && state.curHpFlat > 0) {
        poke.originalCurHP = Math.max(1, Math.min(poke.maxHP(), Math.round(state.curHpFlat)));
      } else if (Number.isFinite(state.curHpPct) && state.curHpPct < 100 && state.curHpPct > 0) {
        poke.originalCurHP = Math.max(1, Math.round((poke.maxHP() * state.curHpPct) / 100));
      }
      if (state.liveKO || state.partyKO) poke.originalCurHP=0;
      return poke;
    }

    function buildCalcMove(enName, isCrit, opts) {
      const mvOpts = { isCrit: !!isCrit };
      if (opts && Number.isFinite(opts.hits) && opts.hits > 0) mvOpts.hits = opts.hits;
      const name = MOVE_NAME_ALIASES[enName] || enName;
      const rec = moveById.get(moveIdByLower.get(norm(enName).toLowerCase()));
      if (rec) {
        mvOpts.overrides = {type:rec.typeEn,category:rec.catEn,priority:rec.priority};
        // Power 1 is a script sentinel (weight, speed, etc.).
        if (rec.bp > 1) mvOpts.overrides.basePower = rec.bp;
      }
      const mv = new engine.Move(gen, name, mvOpts);
      if (mvOpts.hits) {
        mv._userHits = true;
        if(mv.named('Triple Axel','Triple Kick')) {
          mv.overrides={...mv.overrides,multihit:bounded(mvOpts.hits,1,3)};
          mv.hits=mv.overrides.multihit;
        }
      }
      if (opts && opts.singleTargetSpread && (mv.target === 'allAdjacent' || mv.target === 'allAdjacentFoes')) {
        const spreadMv = new engine.Move(gen, name, { ...mvOpts, overrides: { ...mvOpts.overrides, target: 'normal' } });
        if (mvOpts.hits) spreadMv._userHits = true;
        return spreadMv;
      }
      return mv;
    }

    function buildCalcField(fs, reverseSides) {
      const f = fs || {};
      const aSide = {
        isSeeded: !!f.p1Seeded,
        isPowerTrick: !!f.p1PowerTrick,
        isSwitching: f.p1Switching?'out':undefined,
        pokeweb: {order:f.p1Order},
        isReflect: !!f.p1Reflect,
        isLightScreen: !!f.p1LightScreen,
        isAuroraVeil: !!f.p1AuroraVeil,
        isTailwind: !!f.p1Tailwind,
        isSR: !!f.p1SR && !f.p1AlreadyIn,
        spikes: f.p1AlreadyIn ? 0 : Number(f.p1Spikes) || 0,
        isHelpingHand: !!f.p1HelpingHand,
        isFriendGuard: !!f.p1FriendGuard,
        isBattery: !!f.p1Battery,
        isPowerSpot: !!f.p1PowerSpot,
        isFlowerGift: !!f.p1FlowerGift,
        isProtected: !!f.p1Protected,
      };
      const dSide = {
        isSeeded: !!f.p2Seeded,
        isPowerTrick: !!f.p2PowerTrick,
        isSwitching: f.p2Switching?'out':undefined,
        pokeweb: {order:f.p2Order},
        isReflect: !!f.p2Reflect,
        isLightScreen: !!f.p2LightScreen,
        isAuroraVeil: !!f.p2AuroraVeil,
        isTailwind: !!f.p2Tailwind,
        isSR: !!f.p2SR && !f.p2AlreadyIn,
        spikes: f.p2AlreadyIn ? 0 : Number(f.p2Spikes) || 0,
        isHelpingHand: !!f.p2HelpingHand,
        isFriendGuard: !!f.p2FriendGuard,
        isBattery: !!f.p2Battery,
        isPowerSpot: !!f.p2PowerSpot,
        isFlowerGift: !!f.p2FlowerGift,
        isProtected: !!f.p2Protected,
      };
      return new engine.Field({
        gameType: f.gameType || 'Singles',
        weather: f.weather || undefined,
        terrain: f.terrain || undefined,
        isGravity: !!f.isGravity,
        isMagicRoom: !!f.isMagicRoom,
        pokeweb: {trickroom: !!f.isTrickRoom},
        isWonderRoom: !!f.isWonderRoom,
        isBeadsOfRuin: !!f.isBeadsOfRuin, isSwordOfRuin: !!f.isSwordOfRuin,
        isTabletsOfRuin: !!f.isTabletsOfRuin, isVesselOfRuin: !!f.isVesselOfRuin,
        isAuraBreak: false,
        attackerSide: reverseSides ? dSide : aSide,
        defenderSide: reverseSides ? aSide : dSide,
      });
    }

    function resolveDynamicMove(attPoke, defPoke, calcMove, field) {
      if (!calcMove || !attPoke) return calcMove;
      const mvName = calcMove.name || '';
      let overrideType = null;
      let overrideBp = null;
      let overrideCat = null;
      let overrideHits = null;
      let overrideCrit = null;
      let overrideTarget = null;

      const isStellarTerapagos = attPoke._bb2Key === '1084-2' || String(attPoke.name || '').toLowerCase().includes('terapagos-stellar');

      if (mvName === 'Ivy Cudgel') {
        const maskInfo = OGERPON_MASK_TO_FORM[attPoke.item];
        if (maskInfo) {
          overrideType = maskInfo.type;
        } else if (attPoke.types && attPoke.types.includes('Fire')) {
          overrideType = 'Fire';
        } else if (attPoke.types && attPoke.types.includes('Water')) {
          overrideType = 'Water';
        } else if (attPoke.types && attPoke.types.includes('Rock')) {
          overrideType = 'Rock';
        } else {
          overrideType = 'Grass';
        }
      } else if (mvName === 'Judgment') {
        if (!field?.isMagicRoom && attPoke.item && ARCEUS_PLATE_TO_TYPE[attPoke.item]) {
          overrideType = ARCEUS_PLATE_TO_TYPE[attPoke.item];
        } else if (attPoke.types && attPoke.types[0] === 'Fairy') {
          overrideType = 'Fairy';
        }
      } else if (mvName === 'Revelation Dance') {
        overrideType = (attPoke.types && attPoke.types[0]) || 'Normal';
      } else if (mvName === 'Multi-Attack') {
        if (!field?.isMagicRoom && attPoke.item && SILVALLY_MEMORY_TO_FORM[attPoke.item]) {
          overrideType = SILVALLY_MEMORY_TO_FORM[attPoke.item].type;
        } else if (attPoke._bb2Key && attPoke._bb2Key.startsWith('970-')) {
          overrideType = (attPoke.types && attPoke.types[0]) || 'Normal';
        }
      } else if (mvName === 'Techno Blast') {
        if (!field?.isMagicRoom && attPoke.item && GENESECT_DRIVE_TO_TYPE[attPoke.item]) {
          overrideType = GENESECT_DRIVE_TO_TYPE[attPoke.item];
        } else {
          overrideType = 'Normal';
        }
      } else if (mvName === 'Aura Wheel') {
        overrideType = (attPoke._bb2Key === '890-1' || String(attPoke.name || '').toLowerCase().includes('hangry'))
          ? 'Dark'
          : 'Electric';
      } else if (mvName === 'Raging Bull') {
        if (attPoke.types && attPoke.types.includes('Fire')) overrideType = 'Fire';
        else if (attPoke.types && attPoke.types.includes('Water')) overrideType = 'Water';
        else if (attPoke.types && attPoke.types.includes('Fighting')) overrideType = 'Fighting';
        else overrideType = 'Normal';
      } else if (mvName === 'Tera Starstorm' && isStellarTerapagos) {
        overrideType = '???'; // Neutral Stellar effectiveness (hits Ghost/Rock/Steel 1x)
        overrideBp = 144; // 120 BP * 1.2x Stellar STAB
        const rawAtk = (attPoke.rawStats?.atk || attPoke.stats?.atk || 0) * ((attPoke.boosts?.atk || 0) >= 0 ? (2 + (attPoke.boosts?.atk || 0)) / 2 : 2 / (2 - (attPoke.boosts?.atk || 0)));
        const rawSpa = (attPoke.rawStats?.spa || attPoke.stats?.spa || 0) * ((attPoke.boosts?.spa || 0) >= 0 ? (2 + (attPoke.boosts?.spa || 0)) / 2 : 2 / (2 - (attPoke.boosts?.spa || 0)));
        overrideCat = rawAtk > rawSpa ? 'Physical' : 'Special';
        if (calcMove.target !== 'normal') overrideTarget = 'allAdjacentFoes';
      } else if (mvName === 'Tera Blast') {
        const rawAtk = (attPoke.rawStats?.atk || attPoke.stats?.atk || 0) * ((attPoke.boosts?.atk || 0) >= 0 ? (2 + (attPoke.boosts?.atk || 0)) / 2 : 2 / (2 - (attPoke.boosts?.atk || 0)));
        const rawSpa = (attPoke.rawStats?.spa || attPoke.stats?.spa || 0) * ((attPoke.boosts?.spa || 0) >= 0 ? (2 + (attPoke.boosts?.spa || 0)) / 2 : 2 / (2 - (attPoke.boosts?.spa || 0)));
        if (rawAtk > rawSpa) overrideCat = 'Physical';
        if (isStellarTerapagos) {
          overrideType = '???';
          overrideBp = 120; // 100 BP * 1.2x Stellar STAB
        }
      } else if (mvName === 'Hidden Power') {
        const bits=['hp','atk','def','spe','spa','spd'].reduce((v,k,i)=>v+((attPoke.ivs[k]&1)<<i),0);
        overrideType=['Fighting','Flying','Poison','Ground','Rock','Bug','Ghost','Steel',
          'Fire','Water','Grass','Electric','Psychic','Ice','Dragon','Dark'][Math.floor(bits*15/63)];
      } else if(mvName==='Trump Card' && attPoke.bb2?.trumpPP>0){
        overrideBp=[0,200,80,60,50][attPoke.bb2.trumpPP]??40;
      } else if(mvName==='Magnitude' && attPoke.bb2?.magnitude>=4){
        overrideBp=[10,30,50,70,90,110,150][attPoke.bb2.magnitude-4];
      } else if(mvName==='Present' && [40,80,120].includes(attPoke.bb2?.presentBP)){
        overrideBp=attPoke.bb2.presentBP;
      } else if (mvName === 'Rage Fist') {
        overrideBp=50*(1+(attPoke.bb2?.timesHit||0));
      } else if (mvName === 'Last Respects') {
        overrideBp=50*(1+(attPoke.alliesFainted||0));
      } else if (mvName==='Spit Up' && attPoke.bb2?.stockpile) {
        overrideBp=100*attPoke.bb2.stockpile;
      } else if ((mvName==='Return'||mvName==='Frustration') && attPoke.bb2?.friendship!=null) {
        const happiness=attPoke.bb2.friendship;
        overrideBp=Math.max(1,Math.floor((mvName==='Return'?happiness:255-happiness)*2/5));
      }

      // Fishious Rend and Bolt Beak are doubled only inside the engine.
      const ability = defPoke?.ability==='Neutralizing Gas' ? '' : attPoke.ability;
      const item = field?.isMagicRoom || ability==='Klutz' ? '' : attPoke.item;
      const team = mvName==='Beat Up' && attPoke.bb2?.beatUp;
      const count = item==='Metronome' && (!attPoke.bb2?.lastMove||attPoke.bb2.lastMove===mvName) && attPoke.bb2?.metronome;
      if (!calcMove._userHits) {
        if (mvName==='Population Bomb') overrideHits=10;
        else if(MULTI_HIT_2_5.has(mvName)) {
          if (ability==='Skill Link') overrideHits=5;
          else if(item==='Loaded Dice') overrideHits=4;
        }
      }

      // Always-crit moves (Surging Strikes, Wicked Blow, Frost Breath, Storm Throw, Flower Trick)
      if (!calcMove.isCrit && ALWAYS_CRIT_MOVES.has(mvName)) {
        const attAbil = ability;
        const defAbil = ability==='Neutralizing Gas' ? '' : (defPoke?.ability || '');
        const ignores = attAbil === 'Mold Breaker' || attAbil === 'Teravolt' || attAbil === 'Turboblaze';
        const blocked = !ignores && (defAbil === 'Battle Armor' || defAbil === 'Shell Armor');
        if (!blocked) overrideCrit = true;
      }

      if (team?.length || count || overrideType || overrideBp !== null || overrideCat || overrideHits !== null || overrideCrit !== null || overrideTarget) {
        const cloned = calcMove.clone ? calcMove.clone() : new engine.Move(gen, mvName, { isCrit: !!calcMove.isCrit });
        // The engine clones once more before calculation. Carry dynamic
        // changes through that constructor too (e.g. Revelation Dance).
        cloned.overrides = {...cloned.overrides};
        if (team?.length) {
          cloned.beatUpParty=team;
          cloned.listedHits=cloned.hits=team.length;
        }
        if(count)cloned.timesUsedWithMetronome=count;
        if (overrideType) cloned.overrides.type = cloned.type = overrideType;
        if (overrideBp !== null) cloned.bp = overrideBp;
        if (overrideCat) cloned.overrides.category = cloned.category = overrideCat;
        if (overrideHits !== null) cloned.hits = overrideHits;
        if (overrideCrit !== null) cloned.isCrit = overrideCrit;
        if (overrideTarget) cloned.overrides.target = cloned.target = overrideTarget;
        return cloned;
      }
      return calcMove;
    }

    function calculate(attPoke, defPoke, calcMove, field) {
      const effMove = resolveDynamicMove(attPoke, defPoke, calcMove, field);
      return engine.calculate(gen, attPoke, defPoke, effMove, field);
    }

    function effectiveSpeed(calcPoke, field, isEnemy, opponent) {
      return engine.bb2Speed(gen,calcPoke,field,isEnemy,opponent);
    }

    function localizeWeather(w) {
      if (!w) return '';
      const map = {
        Sun: 'field.sun',
        'Harsh Sunshine': 'field.harsh_sun',
        Rain: 'field.rain',
        'Heavy Rain': 'field.heavy_rain',
        Sand: 'field.sandstorm',
        Hail: 'field.hail',
        Snow: 'field.snow',
        'Strong Winds': 'field.strong_winds',
      };
      return map[w] ? T(map[w]) : w;
    }

    function localizeTerrain(tr) {
      if (!tr) return '';
      const map = {
        Electric: 'field.electric_terrain',
        Grassy: 'field.grassy_terrain',
        Misty: 'field.misty_terrain',
        Psychic: 'field.psychic_terrain',
      };
      return map[tr] ? T(map[tr]) : tr;
    }

    function localizeStatEvToken(evStr) {
      if (!evStr) return '';
      const statMap = {
        HP: T('trainers.stat_hp'),
        Atk: T('trainers.stat_atk'),
        Def: T('trainers.stat_def'),
        SpA: T('trainers.stat_spa'),
        SpD: T('trainers.stat_spd'),
        Spe: T('trainers.stat_spe'),
      };
      return evStr.replace(/\b(HP|Atk|Def|SpA|SpD|Spe)\b/g, (m) => statMap[m] || m);
    }

    function localizeEotPhrase(enText) {
      if (!enText) return '';
      const staticMap = {
        'hail damage': 'calc.desc_eot_hail',
        'sandstorm damage': 'calc.desc_eot_sand',
        'burn damage': 'calc.desc_eot_burn',
        'reduced burn damage': 'calc.desc_eot_burn_red',
        'poison damage': 'calc.desc_eot_poison',
        'toxic damage': 'calc.desc_eot_toxic',
        'Leftovers recovery': 'calc.desc_eot_leftovers',
        'Black Sludge recovery': 'calc.desc_eot_black_sludge_heal',
        'Black Sludge damage': 'calc.desc_eot_black_sludge_dmg',
        'Grassy Terrain recovery': 'calc.desc_eot_grassy',
        'Ice Body recovery': 'calc.desc_eot_ice_body',
        'Rain Dish recovery': 'calc.desc_eot_rain_dish',
        'Dry Skin recovery': 'calc.desc_eot_dry_skin_heal',
        'Dry Skin damage': 'calc.desc_eot_dry_skin_dmg',
        'Solar Power damage': 'calc.desc_eot_solar_power',
        'Poison Heal': 'calc.desc_eot_poison_heal',
        'Leech Seed damage': 'calc.desc_eot_leech_dmg',
        'Leech Seed recovery': 'calc.desc_eot_leech_heal',
        'Sticky Barb damage': 'calc.desc_eot_sticky_barb',
        'Stealth Rock': 'calc.desc_eot_sr',
        '1 layer of Spikes': 'calc.desc_eot_spikes_1',
        '2 layers of Spikes': 'calc.desc_eot_spikes_2',
        '3 layers of Spikes': 'calc.desc_eot_spikes_3',
      };
      let out = enText;
      for (const [en, key] of Object.entries(staticMap)) {
        if (out.includes(en)) out = out.replaceAll(en, T(key));
      }
      out = out.replace(/ and /g, ' ' + T('calc.desc_and') + ' ');
      return out;
    }

    function localizeKoText(enKo) {
      if (!enKo) return '';
      let s = enKo.trim();
      let prefix = '';
      if (s.startsWith('approx. ')) {
        prefix = T('calc.desc_approx') + ' ';
        s = s.slice(8);
      }
      if (s === 'not a KO') return prefix + T('calc.desc_not_ko');

      const fmtAfter = (rawAfter) => {
        if (!rawAfter) return '';
        const clean = rawAfter.replace(/^\s*after\s+/i, '').trim();
        return ' ' + T('calc.desc_after', { x: localizeEotPhrase(clean) });
      };
      const fmtKoNoun = (koRaw) => {
        const mTurn = koRaw.match(/^KO in (\d+) turns$/i);
        if (mTurn) return T('calc.desc_ko_turns', { n: mTurn[1] });
        return koRaw;
      };

      // e.g. "50% chance to 2HKO after Stealth Rock (guaranteed 2HKO after hail damage)"
      const parenMatch = s.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
      let mainPart = parenMatch ? parenMatch[1].trim() : s;
      let parenPart = parenMatch ? parenMatch[2].trim() : '';

      const translateClause = (cl) => {
        let m;
        if ((m = cl.match(/^guaranteed (OHKO|\d+HKO|KO in \d+ turns)(?:\s+(after .+))?$/i))) {
          return T('calc.desc_guaranteed', { ko: fmtKoNoun(m[1]) }) + fmtAfter(m[2]);
        }
        if ((m = cl.match(/^([\d.]+)% chance to (OHKO|\d+HKO|KO in \d+ turns)(?:\s+(after .+))?$/i))) {
          return T('calc.desc_chance', { pct: m[1], ko: fmtKoNoun(m[2]) }) + fmtAfter(m[3]);
        }
        if ((m = cl.match(/^possible (OHKO|\d+HKO|KO in \d+ turns)(?:\s+(after .+))?$/i))) {
          return T('calc.desc_possible', { ko: fmtKoNoun(m[1]) }) + fmtAfter(m[2]);
        }
        return localizeEotPhrase(cl);
      };

      let result = prefix + translateClause(mainPart);
      if (parenPart) result += ' (' + translateClause(parenPart) + ')';
      return result;
    }

    function koOnHit(res, hp) {
      const raw=res.damage;
      if(Number.isFinite(raw))return Number(raw>=hp);
      if(!Array.isArray(raw)||!raw.length)return null;
      if(raw.length===2&&raw.every(Number.isFinite))return Number(res.range()[0]>=hp);
      if(raw.every(Number.isFinite))return raw.filter(d=>d>=hp).length/raw.length;
      const [min,max]=res.range();
      if(min>=hp||max<hp)return Number(min>=hp);
      let dist=new Map([[0,1]]);
      for (const hit of raw) {
        if(!Array.isArray(hit)||!hit.length||!hit.every(Number.isFinite))return null;
        const next=new Map();
        for(const [prev,prob] of dist)for(const d of hit) {
          const key=Math.min(hp,prev+d);
          next.set(key,(next.get(key)||0)+prob/hit.length);
        }
        dist=next;
      }
      return Math.min(1,dist.get(hp)||0);
    }

    function summarizeRolls(res, maxHp) {
      const range = res.range();
      const raw = res.damage;
      let rolls = [];
      if (Array.isArray(raw)) {
        if (Array.isArray(raw[0])) {
          // The expected sum is the sum of the individual means.
          rolls = [raw.reduce((sum,h)=>sum+h.reduce((a,b)=>a+b,0)/h.length,0)];
        } else {
          rolls = raw.length===2 && range[0]===range[1] ? [range[0]] : raw.filter((x) => typeof x === 'number');
        }
      } else if (typeof raw === 'number') {
        rolls = [raw];
      }
      const min = range[0] || 0;
      const max = range[1] || 0;
      const avg = rolls.length ? rolls.reduce((a, b) => a + b, 0) / rolls.length : (min + max) / 2;
      const hp = Math.max(1, maxHp || 1);
      const minPct = (min / hp) * 100;
      const avgPct = (avg / hp) * 100;
      const maxPct = (max / hp) * 100;
      let koEn = '';
      try {
        const ko = res.kochance();
        koEn = ko && ko.text ? ko.text : '';
      } catch {}
      return {
        min,
        avg: Math.round(avg * 10) / 10,
        max,
        minPct,
        avgPct,
        maxPct,
        koText: localizeKoText(koEn),
      };
    }

    function formatLocalizedHeadline(res, attState, defState, fieldState) {
      const rd = res.rawDesc || {};
      const attRec = monByKey.get(attState.key) || speciesList[0];
      const defRec = monByKey.get(defState.key) || speciesList[0];
      const parts = [];

      if (rd.attackBoost) parts.push((rd.attackBoost > 0 ? '+' : '') + rd.attackBoost);
      parts.push(T('calc.desc_lvl', { n: attState.level }));
      if (rd.attackEVs) parts.push(localizeStatEvToken(rd.attackEVs));
      if (rd.attackerItem) parts.push(localizeItemName(rd.attackerItem));
      if (rd.attackerAbility) parts.push(localizeAbilityName(rd.attackerAbility));
      if (rd.isBurned) parts.push(T('calc.desc_burned'));
      parts.push(attRec.locName);
      if (rd.isHelpingHand) parts.push(T('calc.desc_helping_hand'));
      parts.push(localizeMoveName(rd.moveName || ''));
      if (rd.hits) parts.push('(' + T('calc.desc_hits', { n: rd.hits }) + ')');

      const defParts = [];
      if (rd.defenseBoost) defParts.push((rd.defenseBoost > 0 ? '+' : '') + rd.defenseBoost);
      if (defState.level !== attState.level) defParts.push(T('calc.desc_lvl', { n: defState.level }));
      const hpEv = localizeStatEvToken(rd.HPEVs || '');
      const defEv = localizeStatEvToken(rd.defenseEVs || '');
      if (hpEv && defEv) defParts.push(hpEv + ' / ' + defEv);
      else if (hpEv) defParts.push(hpEv);
      else if (defEv) defParts.push(defEv);
      if (rd.defenderItem) defParts.push(localizeItemName(rd.defenderItem));
      if (rd.defenderAbility) defParts.push(localizeAbilityName(rd.defenderAbility));
      defParts.push(defRec.locName);

      let line = parts.filter(Boolean).join(' ') + ' ' + T('calc.desc_vs') + ' ' + defParts.filter(Boolean).join(' ');

      const wLoc = rd.weather ? localizeWeather(rd.weather) : '';
      const tLoc = rd.terrain ? localizeTerrain(rd.terrain) : '';
      if (wLoc && tLoc) line += ' ' + T('calc.desc_in_both', { w: wLoc, t: tLoc });
      else if (wLoc) line += ' ' + T('calc.desc_in_weather', { w: wLoc });
      else if (tLoc) line += ' ' + T('calc.desc_in_terrain', { t: tLoc });

      if (rd.isReflect) line += ' ' + T('calc.desc_through', { x: T('field.reflect') });
      else if (rd.isLightScreen) line += ' ' + T('calc.desc_through', { x: T('field.light_screen') });
      if (rd.isAuroraVeil) line += ' ' + T('calc.desc_through', { x: T('field.aurora_veil') });
      if (fieldState && fieldState.isMagicRoom) line += ' ' + T('calc.desc_magic_room');

      return line;
    }

    function resolveMoveEnName(mv, localizedInput=false) {
      if (typeof mv === 'number') return moveById.get(mv)?.enName || '';
      const s = norm(mv);
      if (!s) return '';
      // Internal moves are stored in English. A localized name may
      // designate a different move (French Barrage vs English Barrage).
      const key=s.toLowerCase();
      const id = (localizedInput && localMoveIds.get(key)) || moveIdByLower.get(key) ||
        localMoveIds.get(key) || moveIdByToId.get(toID(s));
      return id ? moveById.get(id).enName : s;
    }

    function localizeMoveName(enName) {
      const id = moveIdByLower.get(norm(enName).toLowerCase());
      return id ? moveById.get(id).locName : enName;
    }

    function localizeAbilityName(enName) {
      for (const a of abilList) {
        if (a.enName.toLowerCase() === norm(enName).toLowerCase()) return a.locName;
      }
      return enName;
    }

    // Item localization using existing ui.json domains.items dictionary (zero extra files!)
    const itemLocalByEnLower = new Map();
    const itemEnByLocalLower = new Map();
    if (uiDomains && uiDomains.items) {
      for (const [enIt, locIt] of Object.entries(uiDomains.items)) {
        const enL = norm(enIt).toLowerCase();
        const locL = norm(locIt).toLowerCase();
        if (enL && locIt) itemLocalByEnLower.set(enL, locIt);
        if (locL && enIt) {
          if(lang!=='ja') itemEnByLocalLower.set(locL, enIt);
          else {const exact=itemList.find(x=>norm(x).toLowerCase()===enL);if(exact&&!itemEnByLocalLower.has(locL))itemEnByLocalLower.set(locL,exact);}
        }
      }
    }
    for (const [alias,canonical] of Object.entries(itemAliases)) {
      const label=itemLocalByEnLower.get(alias.toLowerCase());
      if(label&&!itemLocalByEnLower.has(canonical.toLowerCase()))itemLocalByEnLower.set(canonical.toLowerCase(),label);
      if(label) itemEnByLocalLower.set(norm(label).toLowerCase(),canonical);
    }
    const itemEnByLower = new Map(itemList.map((it) => [norm(it).toLowerCase(), it]));
    function registerItemLabel(labels) {
      const en = canonicalItem(labels[1]);
      const label = labels[['fr','en','it','es'].indexOf(lang)];
      if (!label) return;
      itemLocalByEnLower.set(norm(en).toLowerCase(), label);
      itemEnByLocalLower.set(norm(label).toLowerCase(), en);
    }

    function localizeItemName(enName) {
      const s = norm(enName);
      if (!s) return '';
      const label=itemLocalByEnLower.get(s.toLowerCase()) || s;
      const back=itemEnByLocalLower.get(norm(label).toLowerCase());
      return back && back!==s ? label+' ['+s+']' : label;
    }

    function resolveItemEnName(val) {
      const s = norm(val);
      if (!s) return '';
      const low = s.toLowerCase();
      const suffix=s.match(/\[([^\]]+)\]$/);
      if(suffix&&itemNameSet.has(suffix[1]))return suffix[1];
      return itemEnByLocalLower.get(low) || itemEnByLower.get(low) || s;
    }

    const HIGH_CRIT_MOVES = new Set([
      'Aeroblast', 'Air Cutter', 'Aqua Cutter', 'Attack Order', 'Blaze Kick',
      'Crabhammer', 'Cross Chop', 'Cross Poison', 'Dire Claw', 'Drill Run',
      'Esper Wing', 'Ivy Cudgel', 'Karate Chop', 'Leaf Blade', 'Night Slash',
      'Poison Tail', 'Psycho Cut', 'Razor Leaf', 'Razor Wind', 'Shadow Claw',
      'Sky Attack', 'Slash', 'Snipe Shot', 'Spacial Rend', 'Stone Edge',
      'Triple Arrows', 'Stone Axe', 'Ceaseless Edge',
    ]);
    const ALWAYS_CRIT_MOVES = new Set([
      'Frost Breath', 'Storm Throw', 'Wicked Blow', 'Surging Strikes', 'Flower Trick',
    ]);
    const GEN5_CRIT_TABLE = [
      { chance: 1 / 16, fraction: '1/16' },
      { chance: 1 / 8, fraction: '1/8' },
      { chance: 1 / 4, fraction: '1/4' },
      { chance: 1 / 3, fraction: '1/3' },
      { chance: 1 / 2, fraction: '1/2' },
    ];

    function computeCritInfo(attPoke, defPoke, calcMove, attState, defState, fieldState) {
      const attAbil = defPoke?.ability==='Neutralizing Gas' ? '' : (attPoke?.ability ?? attState?.ability ?? '');
      const defAbil = attPoke?.ability==='Neutralizing Gas' ? '' : (defPoke?.ability ?? defState?.ability ?? '');
      const ignoresAbil = attAbil === 'Mold Breaker' || attAbil === 'Teravolt' || attAbil === 'Turboblaze';
      if (!ignoresAbil && (defAbil === 'Battle Armor' || defAbil === 'Shell Armor')) {
        return {
          stage: 0,
          chance: 0,
          fraction: '0',
          blocked: true,
          alwaysCrit: false,
          sources: [localizeAbilityName(defAbil)],
        };
      }
      const mvName = calcMove?.name || '';
      if (calcMove?.willCrit || ALWAYS_CRIT_MOVES.has(mvName)) {
        return {
          stage: 4,
          chance: 1,
          fraction: '1/1',
          blocked: false,
          alwaysCrit: true,
          sources: [localizeMoveName(mvName)],
        };
      }
      let stage = attPoke?.bb2?.critStage || 0;
      const sources = stage ? ['+'+stage] : [];
      const item = fieldState?.isMagicRoom || attAbil==='Klutz' ? '' : (attPoke?.item || attState?.item || '');
      const attRec = monByKey.get(attState?.key);
      const speciesEn = (attRec?.enName || attPoke?.name || '').toLowerCase();

      if (item === 'Scope Lens' || item === 'Razor Claw') {
        stage += 1;
        sources.push(`${localizeItemName(item)} (+1)`);
      } else if ((item === 'Stick' || item === 'Leek') && speciesEn.includes('farfetch')) {
        stage += 2;
        sources.push(`${localizeItemName(item)} (+2)`);
      } else if (item === 'Lucky Punch' && speciesEn.includes('chansey')) {
        stage += 2;
        sources.push(`${localizeItemName(item)} (+2)`);
      }

      if (attAbil === 'Super Luck' || attAbil === 'Deadeye') {
        stage += 1;
        sources.push(`${localizeAbilityName(attAbil)} (+1)`);
      }

      if (HIGH_CRIT_MOVES.has(mvName)) {
        stage += 1;
        sources.push(`${localizeMoveName(mvName)} (+1)`);
      }

      const clamped = Math.min(stage, GEN5_CRIT_TABLE.length - 1);
      const entry = GEN5_CRIT_TABLE[clamped];
      return {
        stage,
        chance: entry.chance,
        fraction: entry.fraction,
        blocked: false,
        alwaysCrit: false,
        sources,
      };
    }

    const MULTI_HIT_2_5 = new Set([
      'Arm Thrust', 'Barrage', 'Bone Rush', 'Bullet Seed', 'Comet Punch',
      'Double Slap', 'Fury Attack', 'Fury Swipes', 'Icicle Spear', 'Pin Missile',
      'Rock Blast', 'Scale Shot', 'Spike Cannon', 'Tail Slap', 'Water Shuriken',
    ]);

    function computeMultiHitInfo(attPoke, calcMove, attState, fieldState, opponent) {
      const mvName = calcMove?.name || '';
      const abil = opponent?.ability==='Neutralizing Gas' ? '' : (attPoke?.ability ?? attState?.ability ?? '');
      const item = fieldState?.isMagicRoom || abil==='Klutz' ? '' : (attPoke?.item || attState?.item || '');

      if (mvName === 'Population Bomb') {
        if (abil==='Skill Link')return {isVariable:true,minHits:1,maxHits:10,avgHits:10,curHits:calcMove.hits||10,source:localizeAbilityName(abil)};
        if (item === 'Loaded Dice') {
          return { isVariable: true, minHits: 4, maxHits: 10, avgHits: 7.0, curHits: calcMove.hits || 10, source: localizeItemName('Loaded Dice') };
        }
        if (item === 'Wide Lens') {
          // 99% per hit (assuming first hit lands): sum_{k=0..9} 0.99^k = 9.56
          return { isVariable: true, minHits: 1, maxHits: 10, avgHits: 9.56, curHits: calcMove.hits || 10, source: localizeItemName('Wide Lens') };
        }
        // 90% per hit (assuming first hit lands): sum_{k=0..9} 0.9^k = 6.51
        return { isVariable: true, minHits: 1, maxHits: 10, avgHits: 6.51, curHits: calcMove.hits || 10, source: T('calc.crit_base') };
      }

      if (MULTI_HIT_2_5.has(mvName)) {
        if (abil === 'Skill Link') {
          return { isVariable: true, minHits: 2, maxHits: 5, avgHits: 5.0, curHits: calcMove.hits || 5, source: localizeAbilityName('Skill Link') };
        }
        if (item === 'Loaded Dice') {
          return { isVariable: true, minHits: 2, maxHits: 5, avgHits: 4.5, curHits: calcMove.hits || 4, source: localizeItemName('Loaded Dice') };
        }
        // Gen 5+ standard 2-5 distribution: 35%*2 + 35%*3 + 15%*4 + 15%*5 = 3.10
        return { isVariable: true, minHits: 2, maxHits: 5, avgHits: 3.1, curHits: calcMove.hits || 3, source: T('calc.crit_base') };
      }

      if (mvName === 'Triple Axel' || mvName === 'Triple Kick') {
        if(abil==='Skill Link')return {isVariable:true,minHits:1,maxHits:3,avgHits:3,curHits:calcMove.hits||3,source:localizeAbilityName(abil)};
        if (item === 'Wide Lens') {
          return { isVariable: true, minHits: 1, maxHits: 3, avgHits: 2.97, curHits: calcMove.hits || 3, source: localizeItemName('Wide Lens') };
        }
        return { isVariable: true, minHits: 1, maxHits: 3, avgHits: 2.71, curHits: calcMove.hits || 3, source: T('calc.crit_base') };
      }

      return null;
    }

    function localizeNature(enNat) {
      const idx = NATURES.indexOf(enNat);
      return idx >= 0 ? T(NATURE_I18N_KEYS[idx]) : enNat;
    }

    return {
      lang,
      engine,
      gen,
      T,
      TYPES_EN,
      NATURES,
      colours: dexGame.colours,
      typesLocal: localDex.types || TYPES_EN,
      monByKey,
      speciesList,
      moveById,
      moveList,
      matchLiveTrainer,
      abilById,
      abilList,
      itemList,
      regions: [regionsMap.unova, regionsMap.johto, regionsMap.venues],
      allTrainers,
      ensureRegionLoaded,
      getRegion,
      getAllTrainers,
      findTrainerByArticle,
      getMoveChoicesForMon,
      loadSavedBoxAndTeam,
      buildCalcPokemon,
      needsTrainerInput,
      buildCalcMove,
      buildCalcField,
      syncFormForItem,
      getEffectiveTypes,
      calculate,
      effectiveSpeed,
      resolveMoveEnName,
      localizeMoveName,
      localizeAbilityName,
      localizeItemName,
      resolveItemEnName,
      localizeNature,
      localizeWeather,
      localizeTerrain,
      summarizeRolls, koOnHit, canonicalItem,
      computeCritInfo,
      computeMultiHitInfo,
      formatLocalizedHeadline,
      getMegaInfo,
      getRequiredMegaItem,
      PRIMAL_WEATHER_BY_ABILITY,
      levelFromExp, MAX_LEVEL, normalizeLevel,
    };
  }

  global.BB2CalcAdapter = Object.freeze({ createAdapter, levelFromExp, HELD_ITEMS });
})(typeof window !== 'undefined' ? window : globalThis);
