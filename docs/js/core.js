/* Shared browser utilities. Dataset versioning and dictionary lookup follow
 * the approach in the collaborator's Boundless Black 2 Data repository.
 * Keep exact dictionary lookup for the existing FR/EN UI.
 */
(function(root){
  'use strict';
  function escapeHTML(value) {
    return String(value).replace(/[&<>"]/g, c => '&#'+c.charCodeAt(0)+';');
  }
  function lookup(dict, text) {
    return dict && Object.prototype.hasOwnProperty.call(dict,text) ? dict[text] : text;
  }
  function createDataStore(base, fetcher = (...args) => fetch(...args)) {
    const cache = new Map();
    function load(path, type='json', {version, fresh=false}={}) {
      const url = new URL(path,base);
      if(version) url.searchParams.set('v',version);
      const key = type+'|'+url.href;
      if(!fresh && cache.has(key)) return cache.get(key);
      const request = Promise.resolve().then(async () => {
        const response = await fetcher(url,fresh ? {cache:'no-store'} : {});
        if(!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
        return type==='json' ? response.json() : response.text();
      });
      if(!fresh) {
        cache.set(key,request);
        request.catch(()=>{if(cache.get(key)===request) cache.delete(key);});
      }
      return request;
    }
    function entry(record,type='json') {
      if(!record || typeof record.path!=='string') return Promise.reject(new Error('Invalid manifest entry'));
      return load(record.path,type,{version:record.sha256});
    }
    // Release the raw text of a mounted HTML fragment. Its live DOM remains
    // authoritative, and the HTTP cache can still serve the same version later.
    function release(record,type='text') {
      if(!record||typeof record.path!=='string')return false;
      const url=new URL(record.path,base);
      if(record.sha256)url.searchParams.set('v',record.sha256);
      return cache.delete(type+'|'+url.href);
    }
    return Object.freeze({load,entry,release});
  }
  // The boot loader creates one catalogue; legacy consumers can still read #dexdata.
  function getDex() {
    return root.BB2_DEX || JSON.parse(document.getElementById("dexdata").textContent);
  }
  // One observer for the shared header, not one forced layout read per panel.
  const topbarOffsets=new Map();
  let topbarObserver=null,topbarHeight=null,topbarStarted=false,layoutFrame=0;
  function publishTopbarHeight(height){
    if(!Number.isFinite(height))return;
    topbarHeight=Math.round(height);
    for(const [target,variables] of topbarOffsets)for(const variable of variables){
      const value=topbarHeight+'px';
      if(target.style.getPropertyValue(variable)!==value)target.style.setProperty(variable,value);
    }
  }
  function observeTopbarOffset(variable,target=document.documentElement){
    if(!topbarOffsets.has(target))topbarOffsets.set(target,new Set());
    topbarOffsets.get(target).add(variable);
    if(topbarHeight!==null)publishTopbarHeight(topbarHeight);
    if(topbarStarted)return;
    const header=document.querySelector('header.topbar,.topbar');
    if(!header)return;
    topbarStarted=true;
    if(typeof ResizeObserver!=='undefined'){
      topbarObserver=new ResizeObserver(entries=>{
        const entry=entries.find(e=>e.target===header);
        if(!entry)return;
        const box=entry.borderBoxSize;
        const height=(box?.[0]||box)?.blockSize;
        publishTopbarHeight(Number.isFinite(height)?height:header.getBoundingClientRect().height);
      });
      topbarObserver.observe(header,{box:'border-box'});
    }else{
      let pending=false;
      const measure=()=>{if(pending)return;pending=true;requestAnimationFrame(()=>{
        pending=false;publishTopbarHeight(header.getBoundingClientRect().height);
      });};
      root.addEventListener('resize',measure);
      measure();
    }
  }
  function requestLayout(){
    if(layoutFrame)return;
    layoutFrame=requestAnimationFrame(()=>{
      layoutFrame=0;root.dispatchEvent(new Event('resize'));
    });
  }
  // Bound expensive decoration work to the viewport plus a small look-ahead.
  // Ignore the initial non-intersecting entries: they have never been mounted.
  function observeViewport(nodes,update,{rootMargin='700px 0px',batch=4}={}){
    const near=new Set(),pending=new Map();
    let frame=0;
    const schedule=()=>{if(!frame&&pending.size)frame=requestAnimationFrame(flush);};
    function flush(){
      frame=0;
      const start=performance.now();
      let count=0;
      try{
        for(const [node,visible] of pending){
          pending.delete(node);
          update(node,visible);
          if(++count>=batch||performance.now()-start>=8)break;
        }
      }finally{schedule();}
    }
    function enqueue(node,visible){pending.set(node,visible);schedule();}
    if(typeof IntersectionObserver==='undefined'){
      for(const node of nodes){near.add(node);update(node,true);}
      return {refresh(){for(const node of near)update(node,true);},refreshOne(node){update(node,true);},near};
    }
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries){
        const node=entry.target;
        if(entry.isIntersecting){
          if(!near.has(node)){near.add(node);enqueue(node,true);}
        }else if(near.delete(node)){enqueue(node,false);}
      }
    },{rootMargin});
    for(const node of nodes)observer.observe(node);
    return {near,refresh(){for(const node of near)enqueue(node,true);},refreshOne(node){if(near.has(node))enqueue(node,true);}};
  }
  root.BB2Core = Object.freeze({escapeHTML,lookup,createDataStore,getDex,observeTopbarOffset,requestLayout,observeViewport});
})(globalThis);
