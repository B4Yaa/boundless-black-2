/* Shiny encounter reference; DexNav item and egg-move bonuses verified in BB2 EN v1.0.9 ARM9. */
(() => {
  'use strict';
  const prefix = 'shiny_rates.';
  const t = (key, params) => BB2_I18N.t(prefix + key, params);
  const root = document.getElementById('shiny-rates');
  const tab = document.querySelector('[data-tab="shiny-rates"]');
  tab.textContent = t('title');
  tab.id = 'shiny-rates-tab';
  root.setAttribute('aria-labelledby', tab.id);
  const make = (tag, text, className) => {
    const el = document.createElement(tag);
    if (text !== undefined) el.textContent = text;
    if (className) el.className = className;
    return el;
  };
  // Situation, approximate encounter rates, rolls, egg, item, IV distribution,
  // shiny probabilities, precise odds and 95% columns, in the supplied order.
  const rows = [
    [null, null, 512,171,0,'0','0','0','0.20','0.58','512.3','171.1','1535.2','512.7'],
    ['0–4',null,512,171,0,'10','0','0','0.20','0.58','512.3','171.1','1535.2','512.7'],
    ['5–9',null,456,164,1,'20','10','0','0.22','0.61','455.4','164.3','1364.8','492.3'],
    ['10–24',null,410,158,2,'30','15','1 - 100%','0.24','0.63','409.9','158.0','1228.5','473.4'],
    ['25–49',null,373,152,3,'40','20','1 - 50% / 2 - 50%','0.27','0.66','372.7','152.1','1116.9','455.9'],
    ['50–99',null,342,147,4,'50','25','2 - 100%','0.29','0.68','341.7','146.7','1024.0','439.7'],
    ['50–99','50–99',256,128,8,'50','25','2 - 100%','0.39','0.78','256.4','128.4','768.3','384.9'],
    ['100+',null,293,137,6,'60','30','2 - 50% / 3 - 50%','0.34','0.73','293.0','137.0','877.9','410.5'],
    ['100+','50–99',228,121,10,'60','30','3 - 50% / 3 - 50%','0.44','0.83','228.0','120.9','683.1','362.4'],
    ['100+','100+',158,98,18,'60','30','4 - 50% / 3 - 50%','0.63','1.02','158.0','98.0','473.4','293.6'],
  ];
  const wrap = make('div', undefined, 'sr-wrap');
  wrap.append(make('h1',t('title')), make('p',t('intro'),'sr-intro'));
  const card = make('section',undefined,'sr-card');
  const heading = make('h2',t('table')); heading.id = 'sr-heading';
  const scroll = make('div',undefined,'sr-scroll');
  scroll.tabIndex = 0;
  scroll.setAttribute('role','region');
  scroll.setAttribute('aria-labelledby',heading.id);
  const table = make('table'); table.setAttribute('aria-labelledby',heading.id);
  const columns = ['situation','without','with','rolls','egg','item','iv','prob','prob_charm','odds','odds_charm','sigma','sigma_charm'];
  // The source includes 13 columns: situation plus 12 numeric/detail columns.
  const head = table.createTHead().insertRow();
  columns.forEach((key,i) => {
    const th = make('th',t(key),i === 2 ? 'sr-charm' : ''); th.scope='col'; head.append(th);
  });
  const body = table.createTBody();
  const locale = BB2_I18N.locale;
  const decimal = value => {
    const s = String(value), digits = s.includes('.') ? s.split('.')[1].length : 0;
    return new Intl.NumberFormat(locale,{useGrouping:false,minimumFractionDigits:digits,maximumFractionDigits:digits}).format(Number(s));
  };
  const percent = value => decimal(value) + (locale.startsWith('fr') ? '\u00a0%' : '%');
  rows.forEach(([level,chain,without,withCharm,rolls,egg,item,iv,prob,probCharm,odds,oddsCharm,sigma,sigmaCharm],i) => {
    const row = body.insertRow();
    if (i===rows.length-1) row.className='sr-best';
    const label = level === null ? t('normal') : chain === null ? t('search',{level}) : t('chain',{level,chain});
    const th=make('th',label); th.scope='row'; row.append(th);
    const values=[t('one_in',{n:without}),t('one_in',{n:withCharm}),String(rolls),level===null?'—':level==='100+'?`${percent(50)} (100) / ${percent(Number(egg))} (101+)`:percent(Number(egg)),level===null?'—':level==='100+'?`${percent(25)} (100) / ${percent(Number(item))} (101+)`:percent(Number(item)),iv,percent(prob),percent(probCharm),decimal(odds),decimal(oddsCharm),decimal(sigma),decimal(sigmaCharm)];
    values.forEach((value,j) => row.append(make('td',value,j===0?'sr-odds':j===1?'sr-odds sr-charm':'')));
  });
  scroll.append(table);
  card.append(heading,make('p',t('scroll'),'sr-scroll-note'),scroll,make('p',t('dexnav_bonus_note'),'sr-intro'));
  wrap.append(card);
  const params = make('section',undefined,'sr-card sr-parameters');
  params.append(make('h2',t('parameters')));
  const dl = make('dl',undefined,'sr-parameter-grid');
  for(const [key,value] of [['base_rolls','8'],['base_fraction',new Intl.NumberFormat(locale).format(65536)],['bb2_rolls','16'],['charm_multiplier','× 3'],['nav_roll','1 / 4096']]) {
    const item=make('div',undefined,'sr-parameter');item.append(make('dt',t(key)),make('dd',value));dl.append(item);
  }
  params.append(dl);wrap.append(params);root.replaceChildren(wrap);
})();
