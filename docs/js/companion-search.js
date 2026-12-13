/* Search-only normalization and bounded Damerau distance. Never changes gameplay keys. */
(function(root){'use strict';
const norm=v=>String(v??'').toLowerCase().normalize('NFKC').normalize('NFD').replace(/[\u0300-\u036f]/g,'').normalize('NFC').replace(/œ/g,'oe').replace(/æ/g,'ae').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
function distance(a,b){if(a===b)return 0;let prev=Array.from({length:b.length+1},(_,i)=>i),older;for(let i=1;i<=a.length;i++){const row=[i];for(let j=1;j<=b.length;j++){let v=Math.min(row[j-1]+1,prev[j]+1,prev[j-1]+(a[i-1]!==b[j-1]));if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])v=Math.min(v,older[j-2]+1);row.push(v);}older=prev;prev=row;}return prev[b.length];}
let lastQuery='',lastRawQuery='',queryTokens=[],wordScores=new Map();
const normalized=new Map();let normalizedChars=0;
function cachedNorm(value){const raw=String(value??'');if(normalized.has(raw))return normalized.get(raw);const result=norm(raw);const cost=raw.length+result.length;if(normalized.size<4096&&normalizedChars+cost<=400000){normalized.set(raw,result);normalizedChars+=cost;}return result;}
function cachedDistance(w,t){const key=t+'\u0000'+w;if(wordScores.has(key))return wordScores.get(key);const v=distance(w,t);if(wordScores.size<20000)wordScores.set(key,v);return v;}
function tokenScore(hay,t){if(/^\d+$/.test(t))return hay.split(' ').includes(t)?0:Infinity;if(hay.includes(t))return 0;if(t.length<4||t.length>48)return Infinity;const max=t.length>=8?2:1;let best=Infinity;for(const w of hay.split(' ')){if(w.length<3||/^\d+$/.test(w))continue;if(Math.abs(w.length-t.length)<=max)best=Math.min(best,cachedDistance(w,t));}return best<=max?best:Infinity;}
function score(hay,query){const raw=String(query??'');if(raw!==lastRawQuery){lastRawQuery=raw;const q=norm(raw);if(q!==lastQuery){lastQuery=q;queryTokens=q?q.split(' '):[];wordScores=new Map();}}if(!lastQuery)return 0;const h=cachedNorm(hay);let sum=0;for(const t of queryTokens){const v=tokenScore(h,t);if(!Number.isFinite(v))return Infinity;sum+=v;}return sum;}
const aliases=(cat,key)=>{const a=root.BB2SearchAliases?.[cat]?.[key];return Array.isArray(a)?a:[];};
const label=s=>[...aliases('labels',s),...aliases('items',s),...aliases('locations',s)].join(' ');
const node=n=>n?[...aliases('slots',n.dataset?.bb2I18n),n.dataset?.bb2Fr||'',label(n.textContent.trim()),label(n.dataset?.bb2Fr||'')].join(' '):'';
root.BB2Search=Object.freeze({norm,distance,score,aliases,label,node});
})(typeof window==='undefined'?globalThis:window);
