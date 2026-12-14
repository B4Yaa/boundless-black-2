// Render dedicated SEO entry points with the original wiki shell, not a second application.
export function renderInteractiveEntry(shell,registry,id,tab,slug,reference,tabLabel){
 const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
 const decode=s=>s.replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">");
 const langs=registry.languages.filter(l=>l.enabled),root=shell.match(/<link href="([^"]+)" rel="canonical">/)?.[1],guideTitle=decode(shell.match(/<title>([^<]+)<\/title>/)?.[1]||""),guideDescription=decode(shell.match(/<meta name="description" content="([^"]+)">/)?.[1]||"");
 const title=decode(reference.match(/<title>([^<]+)<\/title>/)?.[1]||""),description=decode(reference.match(/<meta name="description" content="([^"]+)">/)?.[1]||"");
 const snapshot=reference.match(/<main>([\s\S]*?)<\/main>/)?.[1]?.replace(/<a class="cta"[^>]*>[\s\S]*?<\/a>/g,"").replace(/<img class="map"[^>]*>/g,"");
 if(!root||!guideTitle||!guideDescription||!title||!description||!snapshot)throw Error("Missing entry metadata or snapshot");
 const route=(l,s)=>l+"/"+s+"/",url=root+route(id,slug);
 const label=tabLabel||(tab==="carte"?{fr:"Carte",en:"Map",it:"Mappa",es:"Mapa",ja:"マップ"}[id]:{fr:"CT/CS",en:"TM/HM",it:"MT/MN",es:"MT/MO",ja:"わざマシン"}[id]);
 function one(s,needle,repl){let n=0;const out=s.replace(needle,(...args)=>{n++;return typeof repl==="function"?repl(...args):repl;});if(n!==1)throw Error("Expected one wiki entry replacement "+needle+" got "+n);return out;}
 function meta(s,key,value){return one(s,new RegExp('(<meta '+key+' content=")[^"]+(")'),(_,a,b)=>a+esc(value)+b);}
 const alternates=langs.map(l=>`<link rel="alternate" hreflang="${l.id}" href="${root+route(l.id,slug)}" data-bb2-dex-alternate>`).concat(`<link rel="alternate" hreflang="x-default" href="${root+route("en",slug)}" data-bb2-dex-alternate>`).join("\n");
 const links=langs.map(l=>`<a href="${route(l.id,slug)}" lang="${l.id}" hreflang="${l.id}">${esc(l.name)}</a>`).join(" · ");
 let html=one(shell,'<html lang="fr">',`<html lang="${id}" data-bb2-guide-title="${esc(guideTitle)}" data-bb2-guide-description="${esc(guideDescription)}" data-bb2-guide-url="${root}">`);
 html=one(html,'<meta charset="utf-8">','<meta charset="utf-8">\n<base href="../../" data-bb2-profile-base>');
 html=one(html,/<title>[^<]+<\/title>/,"<title>"+esc(title)+"</title>");
 html=meta(html,'name="description"',description);html=meta(html,'property="og:title"',title);html=meta(html,'property="og:description"',description);html=meta(html,'property="og:url"',url);
 html=one(html,/<link href="[^"]+" rel="canonical">/,'<link href="'+url+'" rel="canonical">\n'+alternates);
 html=one(html,/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/,(_,a,data,b)=>a+JSON.stringify({...JSON.parse(data),name:title,description,url,inLanguage:id})+b);
 html=one(html,'<main id="wild" role="tabpanel"></main>','<main id="wild" role="tabpanel" hidden></main>');
 const content='<section data-seo-interactive="'+tab+'">'+snapshot+'</section>';
 if(tab==="carte"){
  html=one(html,'<main id="carte" hidden></main>','<main id="carte">'+content+'</main>');
  html=one(html,'aria-current="page" href="../docs/index.html"','href="../docs/index.html"');
  html=one(html,'<a href="#carte" data-tab="carte">Carte</a>','<a href="'+route(id,"map")+'" data-tab="carte" aria-current="page">'+esc(label)+'</a>');
 }else if(tab==="secrets"||tab==="story-guide"){
  if(tab==="secrets")html=one(html,'<main hidden="" id="secrets" role="tabpanel"></main>','<main id="secrets" role="tabpanel">'+content+'</main>');
  else html=one(html,'<main id="story-guide" role="tabpanel" hidden><div id="story-guide-root"></div></main>','<main id="story-guide" role="tabpanel"><div id="story-guide-root">'+content+'</div></main>');
  html=one(html,new RegExp('(<a href="fr/'+tab+'/" aria-controls="'+tab+'" aria-selected=")false("[^>]*>)[^<]+'),(_,a,b)=>a+'true'+b+esc(label));
  html=one(html,'<a href="#carte" data-tab="carte">','<a href="'+route(id,"map")+'" data-tab="carte">');
 }else{
  html=one(html,'<main hidden="" id="tms" role="tabpanel"></main>','<main id="tms" role="tabpanel">'+content+'</main>');
  html=one(html,/(<a href="#tms" aria-controls="tms" aria-selected=")false("[^>]*>)[^<]+(<span>\d+<\/span><\/a>)/,(_,a,b,c)=>a+'true'+b+esc(label)+c);
  html=one(html,'<a href="#carte" data-tab="carte">','<a href="'+route(id,"map")+'" data-tab="carte">');
 }
 html=one(html,'aria-controls="wild" aria-selected="true"','aria-controls="wild" aria-selected="false"');
 html=one(html,'<a href="#tms" aria-controls="tms"','<a href="'+route(id,"tms")+'" aria-controls="tms"');
 html=one(html,/<a href="#dex" aria-controls="dex"/,'<a href="'+(id==="fr"?"pokedex/":id+"/pokedex/")+'" aria-controls="dex"');
 for(const [,section] of shell.matchAll(/<a href="fr\/([a-z-]+)\/" aria-controls="\1"/g))html=one(html,'<a href="fr/'+section+'/" aria-controls="'+section+'"','<a href="'+route(id,section)+'" aria-controls="'+section+'"');
 html=one(html,/(<select id="bb2-language"[^>]*>)[\s\S]*?(<\/select>)/,(_,a,b)=>a+langs.map(l=>'<option value="'+l.id+'"'+(l.id===id?' selected':'')+'>'+l.id.toUpperCase()+'</option>').join("")+b);
 html=html.replace(/(<[^>]+data-for="wild"[^>]*)(>)/g,(all,a,b)=>/\bhidden(?:\s|=|$)/.test(a)?all:a+" hidden"+b);
 html=one(html,"</head><body>",'<noscript><style>#bb2-data-status{display:none!important}</style></noscript>\n</head><body>\n<noscript><nav>'+links+'</nav></noscript>');
 return html;
}
