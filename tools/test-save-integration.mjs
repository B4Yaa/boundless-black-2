import fs from 'node:fs';import path from 'node:path';import vm from 'node:vm';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const source=fs.readFileSync(path.join(root,'docs/profile-save-reader.js'),'utf8');
// Only expose private helpers inside the isolated test context.
const context={};vm.createContext(context);vm.runInContext(source.replace('root.BB2SaveReader={','root.testHelpers={readForms,crc};\nroot.BB2SaveReader={'),context);
vm.runInContext(`
const a=new Uint8Array(0x100000),v=new DataView(a.buffer),known=new Set([25]);
function putMon(off,party,egg=false){
 const pid=0,raw=new Uint8Array(128),r=new DataView(raw.buffer);r.setUint16(0,25,true);r.setUint16(2,42,true);r.setUint32(8,1000,true);raw[0xd]=9;raw[0x38]=8;raw[0x39]=3;r.setUint16(0x20,85,true);r.setUint32(0x30,egg?0x7fffffff:0x3fffffff,true);
 let sum=0;for(let i=0;i<128;i+=2)sum=(sum+r.getUint16(i,true))&65535;
 v.setUint32(off,pid,true);v.setUint16(off+6,sum,true);let seed=sum;
 for(let i=0;i<128;i+=2){seed=(Math.imul(seed,0x41c64e6d)+0x6073)>>>0;v.setUint16(off+8+i,r.getUint16(i,true)^(seed>>>16),true);}
 if(party){const b=new Uint8Array(84),d=new DataView(b.buffer);b[4]=50;d.setUint16(6,80,true);d.setUint16(8,100,true);seed=pid;for(let i=0;i<84;i+=2){seed=(Math.imul(seed,0x41c64e6d)+0x6073)>>>0;v.setUint16(off+136+i,d.getUint16(i,true)^(seed>>>16),true);}}
}
a[0x18e04]=1;putMon(0x18e08,true);v.setUint16(0x19336,testHelpers.crc(a,0x18e00,0x534),true);putMon(0x400,false);putMon(0x400+136,false,true);v.setUint16(0x13f2,testHelpers.crc(a,0x400,0xff0),true);
globalThis.result=testHelpers.readForms(a,v,0,known);`,context);
const r=context.result;assert.equal(r.partyRead,true);assert.equal(r.partyMons.length,1);assert.equal(r.partyMons[0].level,50);assert.equal(r.partyMons[0].hp,80);assert.equal(r.partyMons[0].stats[0],100);assert.equal(r.boxMons.length,1);assert.equal(r.boxEggs.length,1);assert.equal(r.boxEggs[0].slot,1);assert.equal(r.boxMons[0].box,0);assert.equal(r.boxMons[0].slot,0);assert.equal(r.boxMons[0].key,'25-1');assert.equal(r.boxMons[0].moves[0],85);assert.equal(r.boxMons[0].heldItem,42);assert.equal(r.shinySpecies[0],25);assert(!('plain' in r.boxMons[0]));assert(!('battle' in r.boxMons[0]));assert(!source.includes('localStorage.setItem'));console.log('OK: synthetic PK5 party and PC box decoding, form/held item/moves/shiny, read-only reader.');
