import test from 'node:test';
import assert from 'node:assert/strict';
import * as pulumi from '@pulumi/pulumi';
import {provision} from '../bootstrap/resources';
import {provisionDns} from '../dns/resources';
import {desired} from '../dns/spec';
const captured:pulumi.runtime.MockResourceArgs[]=[];
pulumi.runtime.setMocks({
  newResource(args){captured.push(args);return {id:args.name+'_id',state:{...args.inputs,name:args.inputs.name??args.name,email:args.inputs.accountId?args.inputs.accountId+'@test.iam.gserviceaccount.com':undefined}};},
  call(args){return args.inputs;}
},'test','test',false);
test('bootstrap protected storage configuration and WIF boundaries',async()=>{
  const result=provision({project:'fow-test-project',projectNumber:'123456',repositoryId:'1484755198',ownerId:'14146925',repository:'nick-codes/flock-of-wonder',location:'us-central1'});
  await new Promise<void>((resolve,reject)=>{pulumi.output(result).apply(()=>{setImmediate(resolve);return true;});setTimeout(()=>reject(Error('mock outputs timed out')),10000).unref();});
  await pulumi.runtime.disconnect();
  const buckets=captured.filter(x=>x.type==='gcp:storage/bucket:Bucket');
  assert.equal(buckets.length,3);
  for(const b of buckets){assert.equal(b.inputs.uniformBucketLevelAccess,true);assert.equal(b.inputs.publicAccessPrevention,'enforced');assert.equal(b.inputs.versioning.enabled,true);assert.equal(b.inputs.forceDestroy,false);}
  const providers=captured.filter(x=>x.type.includes('workloadIdentityPoolProvider:'));
  assert.equal(providers.length,2);
  for(const p of providers){assert.match(p.inputs.attributeCondition,/repository_id == "1484755198"/);assert.match(p.inputs.attributeCondition,/refs\/heads\/main/);assert.match(p.inputs.attributeCondition,/workflow_ref/);}
});
