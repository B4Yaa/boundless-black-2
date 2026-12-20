/* Load on demand, off the UI thread. */
'use strict';
importScripts('../profile-save-reader.js?v=31bbf851dd1b8f87','living-dex.js?v=d0c9235c8a512545');
self.onmessage=async({data})=>{try{const result=await BB2LivingDex.prepare(data.bytes,data.mapping);const sav=BB2LivingDex.exportBytes(result.bytes,'sav'),dsv=BB2LivingDex.exportBytes(result.bytes,'dsv');delete result.bytes;self.postMessage({...result,sav,dsv},[sav.buffer,dsv.buffer]);}catch(e){self.postMessage({error:e.code||'unexpected',detail:e.detail||''});}};
