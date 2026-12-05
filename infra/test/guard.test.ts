import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
test('plan guard refuses delete/replace and incomplete plans',()=>{
 const d=mkdtempSync(join(tmpdir(),'fow-plan-'));const f=join(d,'events');
 const run=(events:unknown[])=>{writeFileSync(f,events.map(e=>JSON.stringify(e)).join('\n'));return execFileSync(process.execPath,['guard-plan.mjs',f],{stdio:'pipe'});};
 try{assert.match(run([{summaryEvent:{resourceChanges:{create:1,same:2}}}]).toString(),/create/);for(const op of ['delete','replace','import','delete-replaced'])assert.throws(()=>run([{summaryEvent:{resourceChanges:{[op]:1}}}]));assert.throws(()=>run([]));}finally{rmSync(d,{recursive:true,force:true});}
});
