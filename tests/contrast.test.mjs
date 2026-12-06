import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const css=await readFile(new URL('../src/style.css',import.meta.url),'utf8');
const tokens=Object.fromEntries([...css.matchAll(/--color-([\w-]+):\s*(#[\da-f]{6})\s*;/gi)].map(m=>[m[1],m[2]]));
function luminance(hex){assert.match(hex,/^#[\da-f]{6}$/i);return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0)}
for(const [fg,bg,min] of [["ink","paper",7],["ink","mist",7],["ink","card",7],["paper","teal",7],["peach","teal",4.5],["deep","peach",4.5],["accent","paper",4.5],["accent","mist",4.5],["accent","card",4.5],["paper","deep-twilight",7],["accent","paper",3],["peach","teal",3],["paper","deep",7],["teal","paper",4.5],["teal","mist",4.5],["teal","card",4.5],["accent","mist",3],["accent","card",3],["twilight","paper",3],["peach","deep",3]])test('contrast '+fg+' on '+bg,()=>{const a=luminance(tokens[fg]),b=luminance(tokens[bg]);const ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);assert.ok(ratio>=min,ratio.toFixed(2)+' < '+min)});
