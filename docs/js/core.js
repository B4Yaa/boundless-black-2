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
  root.BB2Core = Object.freeze({escapeHTML,lookup,createDataStore,getDex});
})(globalThis);
