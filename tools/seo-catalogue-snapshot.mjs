// Static, localized summaries of original wiki catalogues. No duplicated gameplay data.
export function renderCatalogue(section,id,c,source,translations){
 const {pack={},enUi={},basePatches={},overlay={},dex={},frDex={},enDex={},zoneNames={},trainerGrids={}}=translations;
 const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
 const decode=s=>String(s).replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi,(all,k)=>k[0]==="#"?String.fromCodePoint(k[1].toLowerCase()==="x"?parseInt(k.slice(2),16):Number(k.slice(1))):({amp:"&",lt:"<",gt:">",quot:'"',apos:"'",nbsp:" "}[k.toLowerCase()]??all));
 const plain=s=>decode(s.replace(/<br\s*\/?>/gi," ").replace(/<[^>]*>/g,"")).replace(/\s+/g," ").trim();
 const matches=(s,tag,cls)=>[...s.matchAll(new RegExp("<"+tag+"\\b([^>]*\\bclass=\""+cls+"\"[^>]*)>([\\s\\S]*?)</"+tag+">","g"))].map(m=>({attrs:m[1],raw:m[2]}));
 const elements=(s,tag)=>[...s.matchAll(new RegExp("<"+tag+"\\b([^>]*)>([\\s\\S]*?)</"+tag+">","g"))].map(m=>({attrs:m[1],raw:m[2]}));
 const articles=(s,cls)=>[...s.matchAll(new RegExp('<article\\b[^>]*class="[^"]*\\b'+cls+'\\b[^"]*"[^>]*>[\\s\\S]*?</article>',"g"))].map(m=>m[0]);
 const get=(map,key)=>typeof map?.[key]==="string"&&map[key].trim()?map[key]:undefined;
 const domain=(cat,v,fr)=>get(pack.jaAudit?.[cat],v)||get(pack.jaAudit?.[cat],fr)||get(pack.domains?.[cat],v)||get(pack.domains?.[cat+"Fr"],fr);
 const badge=n=>({fr:n+" badge"+(n===1?"":"s"),en:n+" badge"+(n===1?"":"s"),it:n+" medagli"+(n===1?"a":"e"),es:n+" medalla"+(n===1?"":"s"),ja:"バッジ"+n+"個"}[id]);
 const localize=(node,cat)=>{
  if(!node)throw Error("Missing "+section+" text element");
  const fr=plain(node.raw);
  if(id==="fr")return fr;
  const slot=node.attrs.match(/\bdata-bb2-i18n="(\d+)"/)?.[1];
  const base=basePatches[slot]?.text;
  const english=typeof base==="string"?base.trim():get(enUi,fr)||fr;
  const translated=overlay[slot]?.text;
  if(typeof translated==="string"&&translated.trim())return translated.trim();
  const b=(english.match(/^(\d+) badges?$/i)||fr.match(/^(\d+) badges?$/i));
  if(b)return badge(Number(b[1]));
  const direct=get(pack.ui,fr)||get(pack.jaDisplay,english);
  if(direct)return direct;
  if(cat==="locations"){
   const dot=fr.endsWith(".")?".":"",name=dot?fr.slice(0,-1):fr;
   const mapped=get(zoneNames,fr)||get(zoneNames,name);
   if(mapped)return mapped+(dot&&mapped!==get(zoneNames,fr)?(id==="ja"?"。":"."):"");
   const r=english.match(/^Route (\d+)(\.)?$/i);
   if(r)return id==="ja"?r[1]+"番道路"+(r[2]?"。":""):id==="it"?"Percorso "+r[1]+(r[2]||""):id==="es"?"Ruta "+r[1]+(r[2]||""):english;
  }
  return (cat&&domain(cat,english,fr))||get(pack.domains?.zoneTexts,english)||english;
 };
 const dexName=k=>get(dex.pokemon,k)||get(enDex.pokemon,k);
 const dexPath=id==="fr"?"pokedex/":id+"/pokedex/";
 const dexLink=(key,name)=>'<a href="'+dexPath+'#dex/'+esc(key)+'">'+esc(name)+'</a>';
 const list=xs=>'<ul>'+xs.map(x=>'<li>'+x+'</li>').join("")+'</ul>';
 const heading='<h1>'+esc(c.heading)+'</h1><p>'+esc(c.intro)+'</p>';
 let content="",count=0,omitted=0;
 if(section==="trainers"){
  const groups=[...source.matchAll(/<section\b[^>]*class="place"[^>]*>([\s\S]*?)<\/section>/g)];
  const byArticle=new Map();
  for(const [grid,members] of Object.entries(trainerGrids)){
   if(!/^\d+:\d+$/.test(grid)||!Array.isArray(members))throw Error("Invalid trainer grid "+grid);
   const index=Number(grid.split(":")[0]),set=byArticle.get(index)||new Set();
   for(const m of members){if(!/^\d+-\d+$/.test(m.pokedexKey))throw Error("Invalid trainer Pokémon key");set.add(m.pokedexKey);}
   byArticle.set(index,set);
  }
  let index=0;
  for(const g of groups){
   const h=elements(g[1],"h2")[0],place=localize(h,"locations");
   const excluded=plain(h.raw)==="Autres lieux (non confirmés)";
   const rows=[];
   for(const card of articles(g[1],"trainer")){
    const ref=index++;
    if(excluded){omitted++;continue;}
    const name=localize(matches(card,"p","tname")[0],"characters"),kind=localize(matches(card,"p","tclass")[0],"characters");
    const keys=byArticle.get(ref);if(!keys?.size)throw Error("Missing trainer team "+ref);
    const names=[...new Set([...keys].map(k=>dexName(k)?k:k.replace(/-\d+$/,"-0")))].map(k=>{
     const n=dexName(k);if(!n)throw Error("Missing trainer Pokémon "+id+" "+k);return dexLink(k,n);
    });
    const caps=matches(card,"span","cap").map(n=>localize(n,"conditions")).filter(Boolean);
    rows.push('<li data-seo-record="'+ref+'"><strong>'+esc(kind+" · "+name)+'</strong>'+(caps.length?' — '+esc(caps.join(" · ")):"")+'<div>'+names.join(" · ")+'</div></li>');
    count++;
   }
   if(rows.length)content+='<section><h2>'+esc(place)+'</h2><ul>'+rows.join("")+'</ul></section>\n';
  }
  if(index!==articles(source,"trainer").length||byArticle.size!==index||count+omitted!==index)throw Error("Trainer article identity mismatch");
 }else if(section==="key-items"){
  const groups=[...source.matchAll(/<section\b[^>]*class="keyitems kitable item-section"[^>]*>([\s\S]*?)<\/section>/g)];
  let index=0;
  for(const g of groups){
   const cards=articles(g[1],"item-card"),rows=[];
   let category="";
   for(const card of cards){
    const ref=index++;
    const where=card.match(/<div class="kiwhere">([\s\S]*?)<\/div>/)?.[1];
    if(!where)throw Error("Missing item name wrapper");
    const cat=elements(where,"span")[0];
    if(plain(cat.raw)==="Codes de triche"){omitted++;continue;}
    category=localize(cat,"conditions");
    const name=localize(elements(where,"b")[0],"items");
    const descriptions=[];
    for(const block of card.matchAll(/<(div|details) class="item-source"[^>]*>([\s\S]*?)<\/\1>/g)){
     const label=matches(block[2],"span","item-source-label").map(n=>localize(n,"conditions")).filter(Boolean).join(" · ");
     const locations=[...matches(block[2],"span","item-source-text"),...elements(block[2],"li")].map(n=>localize(n,"locations")).filter(Boolean);
     if(locations.length)descriptions.push((label?esc(label)+": ":"")+locations.map(esc).join(" · "));
    }
    rows.push('<li data-seo-record="'+ref+'"><strong>'+esc(name)+'</strong>'+(descriptions.length?list([...new Set(descriptions)]):"")+'</li>');
    count++;
   }
   if(rows.length)content+='<section><h2>'+esc(category)+'</h2><ul>'+rows.join("")+'</ul></section>\n';
  }
  if(index!==articles(source,"item-card").length||count+omitted!==index)throw Error("Item article identity mismatch "+index);
 }else if(section==="legendaries"){
  const byFr=new Map();for(const [k,n] of Object.entries(frDex.pokemon||{}))if(!byFr.has(n)||k.endsWith("-0"))byFr.set(n,k);
  for(const [ref,card] of articles(source,"legend").entries()){
   const nameNode=matches(card,"span","lname")[0],fr=plain(nameNode.raw),key=byFr.get(fr);
   if(!key||!dexName(key))throw Error("Missing legendary Pokédex name "+fr);
   const levelNode=matches(card,"span","llv")[0];
   const level=levelNode?plain(levelNode.raw).match(/\d+/)?.[0]:null;
   if(levelNode&&!level)throw Error("Invalid legendary level "+fr);
   const levelLabel={fr:"Niv.",en:"Lv.",it:"Lv.",es:"Nv.",ja:"Lv."}[id];
   const requirements=matches(card,"p","lneeds").map(n=>localize(n,"conditions")).filter(Boolean);
   const dt=elements(card,"dt"),dd=elements(card,"dd");
   if(dt.length!==dd.length||!dd.length)throw Error("Missing legendary facts "+fr);
   const facts=dt.map((n,i)=>'<dt>'+esc(localize(n,"conditions"))+'</dt><dd>'+esc(localize(dd[i],"locations"))+'</dd>').join("");
   content+='<section data-seo-record="'+ref+'"><h2>'+dexLink(key,dexName(key))+(level?' — '+levelLabel+' '+level:'')+'</h2>'+(requirements.length?'<p>'+esc(requirements.join(" · "))+'</p>':"")+'<dl>'+facts+'</dl></section>\n';
   count++;
  }
 }else throw Error("Unknown catalogue "+section);
 if(!count)throw Error("Empty catalogue "+section);
 return {html:'<section data-seo-catalogue="'+section+'">'+heading+content+'</section>',title:c.tab,count,omitted};
}
