import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
test('failed preview diagnostics preserve errors without dumping resource inputs or credentials',()=>{
 const dir=mkdtempSync(join(tmpdir(),'fow-diagnostic-'));
 try{
  const out=join(dir,'events'),err=join(dir,'stderr');
  writeFileSync(out,[{diagnosticEvent:{severity:'error',urn:'urn:pulumi:staging::project::cloudflare:index/dnsRecord:DnsRecord::staging-cname',message:'provider rejected test-token-value'}},{resourcePreEvent:{metadata:{new:{inputs:{password:'unrelated-sensitive-input'}}}}},{diagnosticEvent:{severity:'info',message:'not an error'}}].map(e=>JSON.stringify(e)).join('\n'));
  writeFileSync(err,'request failed: Bearer test-token-value\n::error::untrusted workflow command');
  const output=execFileSync(process.execPath,['preview-diagnostics.mjs',out,err],{env:{...process.env,CLOUDFLARE_API_TOKEN:'test-token-value'},stdio:['ignore','pipe','pipe']});
  // stderr is captured using spawnSync below, since execFileSync returns stdout.
  assert.equal(output.toString(),'');
  const {spawnSync}=require('node:child_process') as typeof import('node:child_process');
  const result=spawnSync(process.execPath,['preview-diagnostics.mjs',out,err],{env:{...process.env,CLOUDFLARE_API_TOKEN:'test-token-value'},encoding:'utf8'});
  assert.equal(result.status,0);assert.match(result.stderr,/staging-cname: provider rejected \[REDACTED\]/);
  assert.match(result.stderr,/Pulumi diagnostic: ::error::untrusted workflow command/);
  assert.doesNotMatch(result.stderr,/test-token-value|unrelated-sensitive-input|not an error/);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
