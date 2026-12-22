/* Load on demand, off the UI thread. */
'use strict';
importScripts('../profile-save-reader.js?v=d154774813fb3df9','living-dex.js?v=f235fe2c7bba30c0');
self.onmessage=async({data})=>{try{const result=await BB2LivingDex.prepare(data.bytes,data.mapping);const sav=BB2LivingDex.exportBytes(result.bytes,'sav'),dsv=BB2LivingDex.exportBytes(result.bytes,'dsv');delete result.bytes;self.postMessage({...result,sav,dsv},[sav.buffer,dsv.buffer]);}catch(e){self.postMessage({error:e.code||'unexpected',detail:e.detail||''});}};
