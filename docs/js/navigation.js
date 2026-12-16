
const tabs=[...document.querySelectorAll('[data-tab]')];
// The dedicated Profile entry shares the wiki's runtime and storage. Keep its
// asset base in /docs/ while the address bar uses the real /docs/profile/ URL.
const bb2GuideURL=new URL('../',document.currentScript.src);
const bb2ProfileURL=new URL('profile/',bb2GuideURL);
// Shared with tools/build-seo-pokedex.mjs: canonical route and localized metadata.
const bb2DexCopy=/* BB2_SEO_DEX_COPY */ {"fr":{"name":"Français","title":"Pokémon Boundless Black 2 — Pokédex, types et statistiques","description":"Consultez le Pokédex de Boundless Black 2 : types, statistiques, talents, capacités, évolutions, lieux de capture et suivi des Pokémon obtenus.","heading":"Pokédex de Pokémon Boundless Black 2","search":"Rechercher un nom, un type ou un talent","headers":["Nº","","Nom","Type","PV","Att.","Déf.","Att. Spé.","Déf. Spé.","Vit.","Total"],"mega":"Méga"},"en":{"name":"English","title":"Pokémon Boundless Black 2 Pokédex — Types & Base Stats","description":"Explore the Boundless Black 2 Pokédex: Pokémon types, base stats, abilities, moves, evolutions, encounter locations and capture tracking.","heading":"Pokémon Boundless Black 2 Pokédex","search":"Search name, type or ability","headers":["No.","","Name","Type","HP","Atk","Def","SpA","SpD","Spe","Total"],"mega":"Mega"},"it":{"name":"Italiano","title":"Pokémon Boundless Black 2 — Pokédex, tipi e statistiche","description":"Consulta il Pokédex di Boundless Black 2: tipi, statistiche base, abilità, mosse, evoluzioni, luoghi di cattura e progressi.","heading":"Pokédex di Pokémon Boundless Black 2","search":"Cerca nome, tipo o abilità","headers":["N°","","Nome","Tipo","PS","Att.","Dif.","Att. Sp.","Dif. Sp.","Vel.","Totale"],"mega":"Mega"},"es":{"name":"Español","title":"Pokémon Boundless Black 2 — Pokédex, tipos y estadísticas","description":"Consulta la Pokédex de Boundless Black 2: tipos, estadísticas base, habilidades, movimientos, evoluciones, ubicaciones y seguimiento de capturas.","heading":"Pokédex de Pokémon Boundless Black 2","search":"Buscar nombre, tipo o habilidad","headers":["N.º","","Nombre","Tipo","PS","At.","Def.","At. Esp.","Def. Esp.","Vel.","Total"],"mega":"Mega"},"ja":{"name":"日本語","title":"Pokémon Boundless Black 2 ポケモン図鑑・タイプ・種族値","description":"Boundless Black 2のポケモン図鑑。タイプ、種族値、特性、技、進化、出現場所、捕獲状況を確認できます。","heading":"Boundless Black 2 ポケモン図鑑","search":"ポケモン名・タイプ・特性で検索","headers":["No.","","名前","タイプ","HP","攻撃","防御","特攻","特防","素早さ","合計"],"mega":"メガ"}} /* END_BB2_SEO_DEX_COPY */;
const bb2DexLanguages=Object.keys(bb2DexCopy);
const bb2GuideCopy=/* BB2_SEO_GUIDE_COPY */ {"fr":{"name":"Français","title":"Pokémon Boundless Black 2 — Wiki, Pokédex & Guide","description":"Wiki communautaire de Pokémon Boundless Black 2 : lieux de capture, Pokédex, dresseurs, objets, légendaires, guide et suivi de progression.","heading":"Wiki de Pokémon Boundless Black 2","intro":"Retrouvez les zones de Pokémon Boundless Black 2, les rencontres sauvages, les équipes des dresseurs, les objets, les Pokémon légendaires et le guide de l’aventure. Le wiki interactif permet aussi de suivre votre progression.","zones":"Zones répertoriées","dex":"Pokédex","profile":"Profil et progression","calc":"Calculateur de dégâts","languages":"Langues du wiki","links":"Outils et documentation"},"en":{"name":"English","title":"Pokémon Boundless Black 2 Wiki — Pokédex & Walkthrough","description":"Community wiki for Boundless Black 2: Pokémon locations, Pokédex, trainers, items, legendaries, shiny rates, walkthrough and progress tracker.","heading":"Pokémon Boundless Black 2 Wiki","intro":"Explore the locations, wild Pokémon, trainer teams, items, legendary Pokémon and story walkthrough of Boundless Black 2. The interactive wiki also lets you track your progress.","zones":"Listed locations","dex":"Pokédex","profile":"Profile and progress tracker","calc":"Damage calculator","languages":"Wiki languages","links":"Wiki tools and documentation"},"it":{"name":"Italiano","title":"Pokémon Boundless Black 2 Wiki — Pokédex e Guida","description":"Wiki di Boundless Black 2: luoghi di cattura, Pokédex, allenatori, strumenti, Pokémon leggendari, guida e monitoraggio dei progressi.","heading":"Wiki di Pokémon Boundless Black 2","intro":"Consulta i luoghi, i Pokémon selvatici, le squadre degli allenatori, gli strumenti, i Pokémon leggendari e la guida dell’avventura di Boundless Black 2. Il wiki interattivo consente anche di seguire i progressi.","zones":"Zone elencate","dex":"Pokédex","profile":"Profilo e progressi","calc":"Calcolatore danni","languages":"Lingue del wiki","links":"Strumenti e documentazione"},"es":{"name":"Español","title":"Pokémon Boundless Black 2 Wiki — Pokédex y Guía","description":"Wiki de Boundless Black 2: ubicaciones de Pokémon, Pokédex, entrenadores, objetos, legendarios, guía y seguimiento del progreso.","heading":"Wiki de Pokémon Boundless Black 2","intro":"Consulta las ubicaciones, los Pokémon salvajes, los equipos de entrenadores, los objetos, los Pokémon legendarios y la guía de la aventura de Boundless Black 2. La wiki interactiva permite seguir tu progreso.","zones":"Zonas registradas","dex":"Pokédex","profile":"Perfil y progreso","calc":"Calculadora de daño","languages":"Idiomas de la wiki","links":"Herramientas y documentación"},"ja":{"name":"日本語","title":"Pokémon Boundless Black 2 攻略Wiki・ポケモン図鑑","description":"Boundless Black 2の攻略Wiki。出現場所、ポケモン図鑑、トレーナー、道具、伝説のポケモン、攻略ガイド、進捗管理を掲載。","heading":"Boundless Black 2 攻略Wiki","intro":"Boundless Black 2の出現場所、野生ポケモン、トレーナーの手持ち、道具、伝説のポケモン、ストーリー攻略を確認できます。攻略Wikiの機能で進捗も管理できます。","zones":"掲載エリア","dex":"ポケモン図鑑","profile":"プロフィール・進捗管理","calc":"ダメージ計算","languages":"Wikiの言語","links":"攻略情報・ツール"}} /* END_BB2_SEO_GUIDE_COPY */;
const bb2LocalizedGuideURL=(lang,base=bb2GuideURL)=>new URL((bb2GuideCopy[lang]?lang:'en')+'/',base);
const bb2IsLocalizedGuideRoute=()=>bb2DexLanguages.some(lang=>location.pathname.replace(/index\.html$/,'')===bb2LocalizedGuideURL(lang).pathname);
const bb2InitialLocalizedGuide=bb2IsLocalizedGuideRoute();
const bb2DexPath=lang=>lang==='fr'?'pokedex/':lang+'/pokedex/';
const bb2DexURL=(lang,base=bb2GuideURL)=>new URL(bb2DexPath(bb2DexCopy[lang]?lang:'en'),base);
const bb2IsDexRoute=()=>bb2DexLanguages.some(lang=>location.pathname.replace(/index\.html$/,'')===bb2DexURL(lang).pathname);
const bb2InitialDex=bb2IsDexRoute();
// Shared with tools/build-seo-sections.mjs.
const bb2SectionCopy=/* BB2_SEO_SECTION_COPY */ {"shiny-rates":{"fr":{"title":"Pokémon Boundless Black 2 — Taux de shiny — DexNav et Charme Chroma","description":"Boundless Black 2: Taux de shiny selon le niveau de recherche, les chaînes DexNav et le Charme Chroma."},"en":{"title":"Pokémon Boundless Black 2 — Shiny Rates — DexNav & Shiny Charm","description":"Boundless Black 2: Shiny encounter odds by DexNav search level and chain, with and without the Shiny Charm."},"it":{"title":"Pokémon Boundless Black 2 — Probabilità shiny — DexNav e Cromamuleto","description":"Boundless Black 2: Probabilità dei Pokémon cromatici per livello di ricerca e catena DexNav, con o senza Cromamuleto."},"es":{"title":"Pokémon Boundless Black 2 — Probabilidades shiny — DexNav y Amuleto Iris","description":"Boundless Black 2: Probabilidades de Pokémon variocolor según el nivel de búsqueda y la cadena DexNav, con o sin Amuleto Iris."},"ja":{"title":"Pokémon Boundless Black 2 — 色違い確率・ずかんナビ・ひかるおまもり","description":"Boundless Black 2: ずかんナビのサーチレベル・連鎖数とひかるおまもりの有無別に色違い出現率を確認。"}},"level-caps":{"fr":{"title":"Pokémon Boundless Black 2 — Limites de niveau — Badges et Ligue","description":"Boundless Black 2: Consultez les limites de niveau avant chaque Champion d’Arène et la Ligue."},"en":{"title":"Pokémon Boundless Black 2 — Level Caps — Badges & Pokémon League","description":"Boundless Black 2: Find the level cap before each Gym Leader and the Pokémon League."},"it":{"title":"Pokémon Boundless Black 2 — Limiti di livello — Medaglie e Lega","description":"Boundless Black 2: Consulta i limiti di livello prima di ogni Capopalestra e della Lega Pokémon."},"es":{"title":"Pokémon Boundless Black 2 — Límites de nivel — Medallas y Liga","description":"Boundless Black 2: Consulta los límites de nivel antes de cada líder de gimnasio y de la Liga Pokémon."},"ja":{"title":"Pokémon Boundless Black 2 — レベル上限・ジムバッジ・ポケモンリーグ","description":"Boundless Black 2: 各ジムリーダーとポケモンリーグまでのレベル上限を確認。"}},"trainers":{"fr":{"title":"Pokémon Boundless Black 2 — Dresseurs et équipes Pokémon","description":"Boundless Black 2: Retrouvez les dresseurs, les Champions d’Arène, leurs lieux et les Pokémon de leurs équipes.","tab":"Dresseurs","heading":"Dresseurs et équipes par lieu","intro":"Les Pokémon listés regroupent les différentes variantes d’équipes. Les détails, niveaux et capacités sont disponibles dans les fiches interactives."},"en":{"title":"Pokémon Boundless Black 2 — Trainers & Pokémon Teams","description":"Boundless Black 2: Find trainers, Gym Leaders, their locations and team Pokémon in Boundless Black 2.","tab":"Trainers","heading":"Trainers and teams by location","intro":"Listed Pokémon cover the different team variants. Open the interactive trainer cards for levels, moves and full team details."},"it":{"title":"Pokémon Boundless Black 2 — Allenatori e squadre Pokémon","description":"Boundless Black 2: Consulta gli allenatori, i Capipalestra, le loro zone e i Pokémon delle squadre.","tab":"Allenatori","heading":"Allenatori e squadre per zona","intro":"I Pokémon elencati comprendono le varianti delle squadre. Consulta le schede interattive per livelli, mosse e dettagli."},"es":{"title":"Pokémon Boundless Black 2 — Entrenadores y equipos Pokémon","description":"Boundless Black 2: Consulta los entrenadores, los líderes de gimnasio, sus ubicaciones y los Pokémon de sus equipos.","tab":"Entrenadores","heading":"Entrenadores y equipos por ubicación","intro":"Los Pokémon indicados incluyen las variantes de los equipos. Consulta las fichas interactivas para niveles, movimientos y detalles."},"ja":{"title":"Pokémon Boundless Black 2 — トレーナー・ジムリーダー・手持ちポケモン","description":"Boundless Black 2: トレーナー、ジムリーダーの場所と手持ちポケモンを確認できます。","tab":"トレーナー","heading":"エリア別トレーナーと手持ちポケモン","intro":"手持ちポケモンは各編成パターンをまとめたものです。レベル・技・詳細は攻略Wikiのトレーナー情報で確認できます。"}},"key-items":{"fr":{"title":"Pokémon Boundless Black 2 — Objets et lieux d’obtention","description":"Boundless Black 2: Retrouvez les objets, Méga-Gemmes, objets d’évolution et leurs lieux d’obtention.","tab":"Objets","heading":"Objets et lieux d’obtention","intro":"Les conditions d’accès des nouveaux ramassages ne sont pas toutes confirmées en jeu. Consultez les fiches pour les détails."},"en":{"title":"Pokémon Boundless Black 2 — Item Locations & Mega Stones","description":"Boundless Black 2: Find items, Mega Stones and evolution items, with their documented locations and acquisition methods.","tab":"Items","heading":"Items and where to find them","intro":"Some newly listed item locations and access requirements have not been verified in-game. See the interactive cards for details."},"it":{"title":"Pokémon Boundless Black 2 — Strumenti, Megapietre e luoghi","description":"Boundless Black 2: Trova strumenti, Megapietre e strumenti evolutivi con luoghi e metodi di ottenimento.","tab":"Strumenti","heading":"Strumenti e luoghi di ottenimento","intro":"Alcuni luoghi e requisiti di accesso non sono ancora verificati in gioco. Consulta le schede per i dettagli."},"es":{"title":"Pokémon Boundless Black 2 — Objetos, megapiedras y ubicaciones","description":"Boundless Black 2: Encuentra objetos, megapiedras y objetos evolutivos, con sus ubicaciones y métodos de obtención.","tab":"Objetos","heading":"Objetos y ubicaciones","intro":"Algunas ubicaciones y requisitos de acceso aún no se han verificado en el juego. Consulta las fichas para más detalles."},"ja":{"title":"Pokémon Boundless Black 2 — 道具・メガストーン・入手場所","description":"Boundless Black 2: 道具、メガストーン、進化用の道具と入手場所・入手方法を確認できます。","tab":"道具","heading":"道具と入手場所","intro":"一部の新しい入手場所や条件はゲーム内で未確認です。詳細は攻略Wikiの道具情報を確認してください。"}},"legendaries":{"fr":{"title":"Pokémon Boundless Black 2 — Pokémon légendaires et fabuleux","description":"Boundless Black 2: Découvrez les lieux, niveaux et conditions de rencontre des Pokémon légendaires et fabuleux.","tab":"Légendaires","heading":"Légendaires et fabuleux","intro":"Consultez les lieux et conditions documentés pour chaque rencontre."},"en":{"title":"Pokémon Boundless Black 2 — Legendary & Mythical Pokémon Locations","description":"Boundless Black 2: Find Legendary and Mythical Pokémon, encounter locations, levels and requirements.","tab":"Legendaries","heading":"Legendary and Mythical Pokémon","intro":"See the documented locations and requirements for each encounter."},"it":{"title":"Pokémon Boundless Black 2 — Pokémon leggendari e misteriosi","description":"Boundless Black 2: Scopri i Pokémon leggendari e misteriosi, i luoghi, i livelli e le condizioni di incontro.","tab":"Leggendari","heading":"Pokémon leggendari e misteriosi","intro":"Consulta i luoghi e i requisiti documentati per ogni incontro."},"es":{"title":"Pokémon Boundless Black 2 — Pokémon legendarios y singulares","description":"Boundless Black 2: Consulta los Pokémon legendarios y singulares, sus ubicaciones, niveles y requisitos de encuentro.","tab":"Legendarios","heading":"Pokémon legendarios y singulares","intro":"Consulta las ubicaciones y requisitos documentados de cada encuentro."},"ja":{"title":"Pokémon Boundless Black 2 — 伝説・幻のポケモンの出現場所","description":"Boundless Black 2: 伝説・幻のポケモンの出現場所、レベル、遭遇条件を確認できます。","tab":"伝説のポケモン","heading":"伝説・幻のポケモン","intro":"各ポケモンの掲載されている出現場所と条件を確認できます。"}}} /* END_BB2_SEO_SECTION_COPY */;
// Additional routes use the same metadata and in-place navigation, with a URL alias for the Carte tab.
Object.assign(bb2SectionCopy,/* BB2_SEO_INTERACTIVE_COPY */ {"carte":{"fr":{"title":"Pokémon Boundless Black 2 — Carte d’Unys et de Johto","description":"Carte de Pokémon Boundless Black 2 : villes, routes, grottes et autres lieux d’Unys et de Johto."},"en":{"title":"Pokémon Boundless Black 2 — Unova and Johto maps","description":"Pokémon Boundless Black 2 maps of Unova and Johto: cities, routes, caves and other locations."},"it":{"title":"Pokémon Boundless Black 2 — Mappe di Unima e Johto","description":"Mappe di Pokémon Boundless Black 2: città, percorsi, grotte e altri luoghi di Unima e Johto."},"es":{"title":"Pokémon Boundless Black 2 — Mapas de Teselia y Johto","description":"Mapas de Pokémon Boundless Black 2: ciudades, rutas, cuevas y otros lugares de Teselia y Johto."},"ja":{"title":"Pokémon Boundless Black 2 — イッシュ・ジョウト地方のマップ","description":"Pokémon Boundless Black 2のイッシュ・ジョウト地方のマップ。街、道路、洞窟などの場所を掲載。"}},"tms":{"fr":{"title":"Pokémon Boundless Black 2 — CT et CS — lieux d’obtention","description":"Toutes les 194 CT et 7 CS de Pokémon Boundless Black 2 : capacités et lieux d’obtention."},"en":{"title":"Pokémon Boundless Black 2 — TM and HM locations","description":"All 194 TMs and 7 HMs in Pokémon Boundless Black 2: moves and where to find them."},"it":{"title":"Pokémon Boundless Black 2 — MT e MN — luoghi di ottenimento","description":"Tutte le 194 MT e 7 MN di Pokémon Boundless Black 2: mosse e luoghi di ottenimento."},"es":{"title":"Pokémon Boundless Black 2 — MT y MO — ubicaciones","description":"Las 194 MT y 7 MO de Pokémon Boundless Black 2: movimientos y lugares de obtención."},"ja":{"title":"Pokémon Boundless Black 2 — わざマシン・ひでんマシンの入手場所","description":"Pokémon Boundless Black 2のわざマシン194個とひでんマシン7個。技と入手場所を掲載。"}}} /* END_BB2_SEO_INTERACTIVE_COPY */);
Object.assign(bb2SectionCopy,/* BB2_SEO_ADVENTURE_COPY */ {"secrets":{"fr":{"tab":"Secrets","title":"Pokémon Boundless Black 2 — Secrets et Pokémon spéciaux","description":"Découvrez les rencontres secrètes, Pokémon chromatiques garantis, Pikachu spéciaux et starters chromatiques de Johto : lieux et conditions."},"en":{"tab":"Secrets","title":"Pokémon Boundless Black 2 — Secrets & Special Pokémon","description":"Find secret encounters, guaranteed shiny Pokémon, special Pikachu and shiny Johto starters: locations and requirements."},"it":{"tab":"Segreti","title":"Pokémon Boundless Black 2 — Segreti e Pokémon speciali","description":"Scopri gli incontri segreti, i Pokémon cromatici garantiti, i Pikachu speciali e gli starter cromatici di Johto: luoghi e condizioni."},"es":{"tab":"Secretos","title":"Pokémon Boundless Black 2 — Secretos y Pokémon especiales","description":"Descubre los encuentros secretos, Pokémon variocolor garantizados, Pikachu especiales e iniciales variocolor de Johto: lugares y requisitos."},"ja":{"tab":"隠し要素","title":"Pokémon Boundless Black 2 — 隠し要素・特別なポケモン","description":"隠し遭遇、確定色違い、特別なピカチュウ、ジョウトの色違い御三家の入手場所と条件を確認。"}},"story-guide":{"fr":{"tab":"Guide de l’aventure","title":"Pokémon Boundless Black 2 — Guide de l’aventure Unys et Johto","description":"Suivez les étapes de l’histoire d’Unys et de Johto, les quêtes principales et annexes. Le guide interactif synchronise votre progression avec votre sauvegarde.","main":"Quête principale","side":"Annexes"},"en":{"tab":"Adventure guide","title":"Pokémon Boundless Black 2 — Unova & Johto Walkthrough","description":"Follow the Unova and Johto story, main objectives and side quests. The interactive walkthrough tracks your progress from your save.","main":"Main story","side":"Side quests"},"it":{"tab":"Guida all’avventura","title":"Pokémon Boundless Black 2 — Guida all’avventura di Unima e Johto","description":"Segui la storia di Unima e Johto, gli obiettivi principali e le missioni secondarie. La guida interattiva sincronizza i progressi con il salvataggio.","main":"Storia principale","side":"Missioni secondarie"},"es":{"tab":"Guía de la aventura","title":"Pokémon Boundless Black 2 — Guía de la aventura de Teselia y Johto","description":"Sigue la historia de Teselia y Johto, los objetivos principales y las misiones secundarias. La guía interactiva sincroniza el progreso con tu partida.","main":"Historia principal","side":"Misiones secundarias"},"ja":{"tab":"冒険ガイド","title":"Pokémon Boundless Black 2 — イッシュ・ジョウト攻略チャート","description":"イッシュとジョウトのストーリー攻略、メイン目標、サブイベントを掲載。セーブデータから進捗を同期できる冒険ガイド。","main":"メインストーリー","side":"サブイベント"}}} /* END_BB2_SEO_ADVENTURE_COPY */);
const bb2SectionURL=(id,lang,base=bb2GuideURL)=>new URL((bb2DexCopy[lang]?lang:'en')+'/'+(id==='carte'?'map':id)+'/',base);
const bb2SectionRoute=()=>Object.keys(bb2SectionCopy).find(id=>bb2DexLanguages.some(l=>location.pathname.replace(/index\.html$/,'')===bb2SectionURL(id,l).pathname));
const bb2InitialSection=bb2SectionRoute();
const bb2IsProfileRoute=()=>location.pathname.replace(/index\.html$/,'')===bb2ProfileURL.pathname;
// The loader normally installs an absolute base before the large catalogues are mounted.
// Keep it for the lifetime of the document; changing a base invalidates relative URLs
// throughout the DOM. The fallback also supports old cached loaders.
let bb2ProfileBase=document.querySelector('base[data-bb2-profile-base]');
const bb2StableBase=new URL(bb2GuideURL.href);
bb2StableBase.search=location.search;
if(window.BB2_LANG)bb2StableBase.searchParams.set('lang',window.BB2_LANG);
if(!bb2ProfileBase){bb2ProfileBase=document.createElement('base');bb2ProfileBase.setAttribute('data-bb2-profile-base','');bb2ProfileBase.href=bb2StableBase.href;document.head.prepend(bb2ProfileBase);}
else if(bb2ProfileBase.href!==bb2StableBase.href)bb2ProfileBase.href=bb2StableBase.href;
const bb2Canonical=document.querySelector('link[rel="canonical"]');
const bb2ProfilePanel=document.getElementById('profile');
const bb2InitialProfile=bb2IsProfileRoute();
const bb2GuideMeta={
 title:document.documentElement.dataset.bb2GuideTitle||document.title,
 description:document.documentElement.dataset.bb2GuideDescription||document.querySelector('meta[name="description"]')?.content||'',
 url:document.documentElement.dataset.bb2GuideUrl||(bb2InitialProfile?new URL('../',bb2Canonical.href).href:bb2Canonical.href)
};
if(window.BB2_LANG==='ja'){bb2GuideMeta.title='Pokémon Boundless Black 2 — 攻略情報・ポケモン図鑑';bb2GuideMeta.description='ポケモン図鑑、出現場所、トレーナー、道具、攻略ガイド、進捗管理をまとめた非公式攻略情報。';}
const bb2ProfileCopy={
 fr:{title:bb2ProfilePanel.dataset.bb2ProfileTitle,description:bb2ProfilePanel.dataset.bb2ProfileDescription},
 en:{title:'Boundless Black 2 — Trainer Profile & Progress Tracker',description:'Import your Pokémon Boundless Black 2 save (.sav, .dsv or .srm) to track your Pokédex, defeated trainers, collected items, shiny Pokémon, badges and overall progress.',heading:'Boundless Black 2 progress tracker',body:'Import a .sav, .dsv or .srm save to sync your Pokédex, shiny Pokémon, defeated trainers, collected items, badges and overall completion. You can also view your team and use the shiny hunt counter.',privacy:'Your save is read locally, in read-only mode. Progress stays in your browser. Auto-sync is available in compatible browsers.'},
 es:{title:'Pokémon Boundless Black 2 — Perfil y progreso',description:'Importa tu partida de Pokémon Boundless Black 2 (.sav, .dsv o .srm) para seguir tu Pokédex, entrenadores derrotados, objetos recogidos, Pokémon variocolor, medallas y progreso.',heading:'Progreso en Boundless Black 2',body:'Importa una partida .sav, .dsv o .srm para sincronizar la Pokédex, los Pokémon variocolor, los entrenadores derrotados, los objetos recogidos, las medallas y el progreso total. También puedes consultar tu equipo y usar el contador de búsqueda de Pokémon variocolor.',privacy:'La partida se lee localmente, en modo de solo lectura. El progreso se guarda en tu navegador. La sincronización automática está disponible en navegadores compatibles.'},
 it:{title:'Pokémon Boundless Black 2 — Profilo e progressi',description:'Importa il salvataggio di Pokémon Boundless Black 2 (.sav, .dsv o .srm) per tenere traccia del Pokédex, degli allenatori sconfitti, degli strumenti, dei Pokémon cromatici, delle medaglie e dei progressi.',heading:'Progressi in Boundless Black 2',body:'Importa un salvataggio .sav, .dsv o .srm per sincronizzare il Pokédex, i Pokémon cromatici, gli allenatori sconfitti, gli strumenti raccolti, le medaglie e i progressi complessivi. Puoi anche consultare la squadra e usare il contatore per la caccia ai Pokémon cromatici.',privacy:'Il salvataggio viene letto localmente, in sola lettura. I progressi rimangono nel browser. La sincronizzazione automatica è disponibile nei browser compatibili.'}
};
bb2ProfileCopy.ja={title:'Boundless Black 2 — トレーナープロフィールと進捗',description:'セーブデータを読み込んで、ポケモン図鑑、倒したトレーナー、入手した道具、色違い、バッジ、全体の進捗を確認できます。',heading:'Boundless Black 2 の進捗',body:'.sav、.dsv、.srm のセーブデータを読み込んで、図鑑・色違い・トレーナー・道具・バッジの進捗を同期できます。手持ちの確認や色違い厳選カウンターも利用できます。',privacy:'セーブデータは端末内で読み取り専用として処理され、進捗はブラウザーに保存されます。対応ブラウザーでは自動同期も利用できます。'};
const bb2ProfileText=bb2ProfileCopy[window.BB2_LANG]||bb2ProfileCopy.en;
if(bb2ProfileText.heading){
 const about=document.getElementById('bb2-profile-about');
 about.querySelector('h2').textContent=bb2ProfileText.heading;
 const paragraphs=about.querySelectorAll('p');paragraphs[0].textContent=bb2ProfileText.body;paragraphs[1].textContent=bb2ProfileText.privacy;
}
let bb2MetadataKey='';
function bb2RouteMetadata(kind){
 const lang=bb2DexCopy[window.BB2_LANG]?window.BB2_LANG:'en';
 const key=kind+'|'+lang;
 if(key===bb2MetadataKey)return;
 bb2MetadataKey=key;
 const meta=kind==='dex'?{...bb2DexCopy[lang],url:bb2DexURL(lang,bb2GuideMeta.url).href}:Object.hasOwn(bb2SectionCopy,kind)?{...bb2SectionCopy[kind][lang],url:bb2SectionURL(kind,lang,bb2GuideMeta.url).href}:kind==='profile'?{...bb2ProfileText,url:new URL('profile/',bb2GuideMeta.url).href}:kind==='localized-guide'?{...bb2GuideCopy[lang],url:bb2LocalizedGuideURL(lang,bb2GuideMeta.url).href}:bb2GuideMeta;
 if(document.title!==meta.title)document.title=meta.title;if(bb2Canonical.href!==meta.url)bb2Canonical.href=meta.url;
 for(const [selector,value] of [['meta[name="description"]',meta.description],['meta[property="og:title"]',meta.title],['meta[property="og:description"]',meta.description],['meta[property="og:url"]',meta.url]]){
  const node=document.querySelector(selector);if(node&&node.content!==value)node.content=value;
 }
 const node=document.querySelector('script[type="application/ld+json"]');
 if(node){const data=JSON.parse(node.textContent);Object.assign(data,{name:meta.title,description:meta.description,url:meta.url,inLanguage:kind==='dex'||kind==='localized-guide'||Object.hasOwn(bb2SectionCopy,kind)?lang:bb2DexLanguages});node.textContent=JSON.stringify(data);}
 for(const link of document.querySelectorAll('link[data-bb2-dex-alternate]'))link.remove();
 if(kind==='dex'||kind==='localized-guide'||Object.hasOwn(bb2SectionCopy,kind))for(const [id,target] of [...bb2DexLanguages.map(id=>[id,id]),['x-default','en']]){
  const link=document.createElement('link');link.rel='alternate';link.hreflang=id;link.href=(Object.hasOwn(bb2SectionCopy,kind)?bb2SectionURL(kind,target,bb2GuideMeta.url):(kind==='dex'?bb2DexURL:bb2LocalizedGuideURL)(target,bb2GuideMeta.url)).href;link.setAttribute('data-bb2-dex-alternate','');document.head.append(link);
 }
}
function bb2ProfileRoute(id,quiet){
 const guide=new URL(bb2GuideURL.href);guide.search=location.search;
 const wasDex=bb2IsDexRoute(),wasGuide=bb2IsLocalizedGuideRoute(),wasSection=bb2SectionRoute(),section=Object.hasOwn(bb2SectionCopy,id),lang=bb2DexCopy[window.BB2_LANG]?window.BB2_LANG:'en';
 const localizedWild=id==='wild'&&(bb2InitialLocalizedGuide||bb2InitialSection);
 // An explicit language path must remain selected when returning to the legacy guide or Profile.
 if(wasDex||wasGuide||wasSection||section||id==='dex'||localizedWild)guide.searchParams.set('lang',lang);
 if(id==='profile'||id==='dex'||section||localizedWild){
  const next=id==='dex'?bb2DexURL(lang):section?bb2SectionURL(id,lang):localizedWild?bb2LocalizedGuideURL(lang):new URL(bb2ProfileURL.href);
  next.search=guide.search;
  if(localizedWild||section)next.searchParams.delete('lang');
  if(section&&location.hash.startsWith('#'+id+'/'))next.hash=location.hash;
  if(id==='dex'){
   next.searchParams.delete('lang');
   if(location.hash.startsWith('#dex/'))next.hash=location.hash;
  }
  if(location.href!==next.href)history.replaceState(null,'',next.href);
  bb2RouteMetadata(localizedWild?'localized-guide':id);
 }else if(bb2IsProfileRoute()||wasDex||wasGuide||wasSection){
  const hash=location.hash;guide.hash=quiet&&hash.slice(1).split('/')[0]===id?hash:'#'+id;
  if(location.href!==guide.href)history.replaceState(null,'',guide.href);
  bb2RouteMetadata('guide');
 }else if(!quiet&&location.hash!=='#'+id)history.replaceState(null,'',new URL('#'+id,location.href).href);
}
for(const tab of tabs)if(tab.tagName==='A'){
 if(tab.dataset.tab==='dex')tab.href=bb2DexURL(window.BB2_LANG).href;
 if(Object.hasOwn(bb2SectionCopy,tab.dataset.tab))tab.href=bb2SectionURL(tab.dataset.tab,window.BB2_LANG).href;
}
if(window.BB2_LANG==='ja'&&!bb2InitialDex&&!bb2InitialLocalizedGuide&&!bb2InitialSection)bb2RouteMetadata(bb2InitialProfile?'profile':'guide');

const bb2TabPositions=new Map();
let bb2ActiveTab=null,bb2ScrollToken=0;
try{for(const [k,v] of Object.entries(JSON.parse(sessionStorage.getItem('bb2-tab-scroll-v1')||'{}')))if(Number.isFinite(v)&&v>=0)bb2TabPositions.set(k,v);}catch{}
function bb2RememberTab(){if(bb2ActiveTab&&!document.getElementById('explore-zone')?.matches(':not([hidden])')){
 bb2TabPositions.set(bb2ActiveTab,window.scrollY);try{sessionStorage.setItem('bb2-tab-scroll-v1',JSON.stringify(Object.fromEntries(bb2TabPositions)));}catch{}
}}
addEventListener('pagehide',bb2RememberTab);
function show(id,quiet){
 if(id==='dex')window.BB2_prepareDexRows?.();
 const changed=bb2ActiveTab!==id;if(changed)bb2RememberTab();bb2ActiveTab=id;
 const token=++bb2ScrollToken;
 tabs.forEach(b=>{const on=b.dataset.tab===id,panel=document.getElementById(b.dataset.tab);
 if(b.getAttribute('aria-selected')!==String(on))b.setAttribute('aria-selected',on);
 if(panel.hidden===on)panel.hidden=!on;});
 document.querySelectorAll('[data-for]').forEach(x=>{const hide=!x.dataset.for.split(' ').includes(id);if(x.hidden!==hide)x.hidden=hide;});
 bb2ProfileRoute(id,quiet);const ready=window.BB2Lazy.ensure(id);
 if(document.documentElement.dataset.bb2Ready==='true')window.dispatchEvent(new CustomEvent('bb2:tab-active',{detail:{id}}));
 if(changed&&!quiet){const y=bb2TabPositions.get(id)||0;
  if(window.BB2Lazy.isLoaded(id))window.scrollTo(0,y);
  else ready.then(()=>{if(token===bb2ScrollToken&&bb2ActiveTab===id)window.scrollTo(0,y);}).catch(()=>{});
 }
 ready.catch(()=>{});}
tabs.forEach(b=>b.addEventListener('click',e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;e.preventDefault();show(b.dataset.tab);const m=document.getElementById(b.dataset.tab);
 try{const x=+localStorage.getItem('scroll:'+m.id);if(x)m.scrollLeft=x}catch(e){}}));
// A stable absolute base must not turn a fragment-only link into a full
// page load. Respect every existing document click handler first.
addEventListener('click',e=>{
 if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
 const link=e.target.closest?.('a[href^="#"]');
 if(!link||link.hasAttribute('download')||(link.target&&link.target!=='_self'))return;
 const hash=link.getAttribute('href');
 if(!hash||hash==='#')return;
 e.preventDefault();
 if(location.hash!==hash)location.hash=hash;
 else {let id;try{id=decodeURIComponent(hash.slice(1));}catch{return;}document.getElementById(id)?.scrollIntoView();}
});
const wanted=location.hash.slice(1).split('/')[0]||(bb2InitialProfile?'profile':bb2InitialDex?'dex':bb2InitialSection||'');if(tabs.some(b=>b.dataset.tab===wanted))show(wanted,true);
else if(tabs.length)show(document.querySelector('.tabs [data-tab]').dataset.tab,true);   /* the first tab's bars (the Story switch) without a #tab link */
function starter(k){document.querySelectorAll('[data-starter-pick]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.starterPick===k));
 document.querySelectorAll('.trainer[data-by-starter] [data-v]').forEach(x=>x.hidden=x.dataset.v!==k);
  window.BB2TrainerCatalogue?.refreshVariants?.(document);
 try{localStorage.setItem('starter',k)}catch(e){}}
document.addEventListener('click',e=>{const s=e.target.closest('[data-starter-pick]');if(s)return starter(s.dataset.starterPick);
 const c=e.target.closest('[data-pick]');if(!c)return;const a=c.closest('.trainer');
 a.querySelectorAll('[data-pick]').forEach(x=>x.setAttribute('aria-pressed',x===c));
 a.querySelectorAll('[data-v]').forEach(x=>x.hidden=x.dataset.v!==c.dataset.pick)});
try{const k=localStorage.getItem('starter');if(k&&document.querySelector(`[data-starter-pick="${k}"]`))starter(k)}catch(e){}
function phase(k){document.querySelectorAll('[data-phase-pick]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.phasePick===k));
 document.querySelectorAll('[data-phase]').forEach(x=>x.hidden=k!=='all'&&!x.dataset.phase.split(' ').includes(k));
 if(k!=='all')document.querySelectorAll('.trainer[data-phase="pre post"]').forEach(a=>{   /* a rematch card: that half's team */
  const b=a.querySelector(k==='post'?'[data-pick][data-late]':'[data-pick]:not([data-late])');if(b)b.click()});
 try{localStorage.setItem('phase',k)}catch(e){}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-phase-pick]');if(!b)return;phase(b.dataset.phasePick);
 scrollTo(0,0);['wild','trainers'].forEach(id=>{const m=document.getElementById(id);if(m)m.scrollLeft=0})});   /* a new list: from its start */
{let k='pre';try{k=localStorage.getItem('phase')||k}catch(e){}if(document.querySelector(`[data-phase-pick="${k}"]`))phase(k)}
function mode(k){document.querySelectorAll('[data-mode-pick]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.modePick===k));
 document.querySelectorAll('.plv[data-dl]').forEach(x=>{const lv=+x.dataset.lv,d=+x.dataset.dl;   /* the zone's levels off or on */
  x.textContent=BB2_T('Niv. ')+(k==='easy'?Math.max(1,lv-d):k==='challenge'?lv+d:lv)});
 const want=k==='challenge'?'challenge':'normal';   /* Easy fights the usual trainer, as Normal */
 document.querySelectorAll(`.vchip[data-mode="${want}"]`).forEach(b=>{if(b.getAttribute('aria-pressed')!=='true')b.click()});
 try{localStorage.setItem('mode',k)}catch(e){}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-mode-pick]');if(b)mode(b.dataset.modePick)});
try{const k=localStorage.getItem('mode');if(k&&document.querySelector(`[data-mode-pick="${k}"]`))mode(k)}catch(e){}
function season(k){document.querySelectorAll('[data-season-pick]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.seasonPick===k));
 document.querySelectorAll('[data-seasons]').forEach(x=>x.hidden=!x.dataset.seasons.split(' ').includes(k));
 try{localStorage.setItem('season',k)}catch(e){}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-season-pick]');if(b)season(b.dataset.seasonPick)});
try{const k=localStorage.getItem('season');if(k&&document.querySelector(`[data-season-pick="${k}"]`))season(k)}catch(e){}
document.querySelectorAll('main').forEach(m=>{const key='scroll:'+m.id;    /* each tab keeps its sideways scroll over reloads */
 try{const x=+localStorage.getItem(key);if(x)requestAnimationFrame(()=>{m.scrollLeft=x})}catch(e){}
 let t;m.addEventListener('scroll',()=>{clearTimeout(t);t=setTimeout(()=>{try{localStorage.setItem(key,m.scrollLeft)}catch(e){}},150)})});
document.addEventListener('click',e=>{const b=e.target.closest('[data-tier-pick]');if(!b)return;const k=b.dataset.tierPick,v=b.closest('.venue');
 v.querySelectorAll('[data-tier-pick]').forEach(x=>x.setAttribute('aria-pressed',x===b));
 v.querySelectorAll('.trainer[data-tiers]').forEach(a=>{a.querySelectorAll('[data-pick]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.pick===k));
  a.querySelectorAll('[data-v]').forEach(x=>x.hidden=x.dataset.v!==k)});
 v.querySelectorAll('[data-tier-only]').forEach(a=>a.hidden=a.dataset.tierOnly!==k)});
{const bar=document.querySelector('.hscroll'),inner=bar.firstElementChild,fine=matchMedia('(pointer:fine)');
 let main=null,idle,frame=0,dragMain=null,dragSnap='';
 const near=(a,b)=>Math.abs(a-b)<1;
 const watched=new Set();
 const observer=typeof ResizeObserver==='undefined'?null:new ResizeObserver(scheduleFit);
 function scheduleFit(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;fit();});}
 function syncObserved(next){
  // Observe only the visible section and a bounded set of direct children.
  // Hidden catalogues do not need thousands of ResizeObserver registrations.
  const children=next?[...next.children]:[];
  const wanted=new Set(next?[next,...(children.length<=8?children:[children[0],children.at(-1)])]:[]);
  for(const node of watched)if(!wanted.has(node)){observer?.unobserve(node);watched.delete(node);}
  for(const node of wanted)if(!watched.has(node)){observer?.observe(node);watched.add(node);}
 }
 function setStyle(node,key,value){if(node.style[key]!==value)node.style[key]=value;}
 function fit(){
  main=[...document.querySelectorAll('main')].find(m=>!m.hidden)||null;
  // Wild uses a vertical-only layout; scrollWidth can force expensive layout.
  const horizontal=main&&main.id!=='wild'&&fine.matches;
  syncObserved(horizontal?main:null);
  const width=horizontal?main.clientWidth:0;
  const scrollWidth=width?main.scrollWidth:0;
  const on=!!main&&scrollWidth>width+1;
  const left=on?main.getBoundingClientRect().left:0,x=on?main.scrollLeft:0;
  if(bar.hidden===on)bar.hidden=!on;
  if(document.body.classList.contains('has-hscroll')!==on)document.body.classList.toggle('has-hscroll',on);
  if(!on)return;
  setStyle(bar,'left',left+'px');setStyle(bar,'width',width+'px');setStyle(inner,'width',scrollWidth+'px');
  if(!near(bar.scrollLeft,x))bar.scrollLeft=x;
 }
 function endDrag(){if(dragMain){dragMain.style.scrollSnapType=dragSnap;dragMain=null;}}
 bar.addEventListener('scroll',()=>{if(!main||main.hidden||near(bar.scrollLeft,main.scrollLeft))return;
  if(dragMain!==main){endDrag();dragMain=main;dragSnap=main.style.scrollSnapType;main.style.scrollSnapType='none';}
  main.scrollLeft=bar.scrollLeft;clearTimeout(idle);idle=setTimeout(endDrag,200);
 });
 document.addEventListener('scroll',e=>{if(e.target===main&&!near(bar.scrollLeft,main.scrollLeft))bar.scrollLeft=main.scrollLeft;},true);
 for(const event of ['resize','bb2:ready','bb2:tab-active','bb2:section-ready','bb2-zone-close'])addEventListener(event,scheduleFit);
 fine.addEventListener('change',scheduleFit);
 document.addEventListener('click',e=>{if(e.target.closest?.('main:not([hidden]),.tabs,.tabselect,[data-tab],[data-for]'))scheduleFit();});
 scheduleFit();
}

/* Apply current story, starter, mode and season settings to newly mounted content. */
for(const id of ['trainers','venues','key-items','level-caps','natures']){
 window.BB2Lazy.onMount(id,root=>{
  const selected=(type,fallback)=>document.querySelector('[data-'+type+'-pick][aria-pressed="true"]')?.dataset[type+'Pick']||fallback;
  const st=selected('starter','0'), ph=selected('phase','pre'), mo=selected('mode','normal'), se=selected('season','0');
  root.querySelectorAll('.trainer[data-by-starter] [data-v]').forEach(x=>x.hidden=x.dataset.v!==st);
  window.BB2TrainerCatalogue?.refreshVariants?.(root);
  root.querySelectorAll('[data-phase]').forEach(x=>x.hidden=ph!=='all'&&!x.dataset.phase.split(' ').includes(ph));
  if(ph!=='all')root.querySelectorAll('.trainer[data-phase="pre post"]').forEach(a=>{
   const b=a.querySelector(ph==='post'?'[data-pick][data-late]':'[data-pick]:not([data-late])');if(b)b.click();
  });
  root.querySelectorAll('.plv[data-dl]').forEach(x=>{const lv=+x.dataset.lv,dl=+x.dataset.dl;
   x.textContent=BB2_T('Niv. ')+(mo==='easy'?Math.max(1,lv-dl):mo==='challenge'?lv+dl:lv);
  });
  root.querySelectorAll('.vchip[data-mode="'+(mo==='challenge'?'challenge':'normal')+'"]').forEach(b=>{if(b.getAttribute('aria-pressed')!=='true')b.click();});
  root.querySelectorAll('[data-seasons]').forEach(x=>x.hidden=!x.dataset.seasons.split(' ').includes(se));
 });
}
