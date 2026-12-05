import * as cloudflare from '@pulumi/cloudflare';
import {Spec,expression,target,phase} from './spec';
export function provisionDns(spec:Spec){
  const records=spec.records.map(r=>new cloudflare.DnsRecord(r.name,{
    zoneId:r.zoneId,name:r.host,type:r.type,content:r.content,proxied:r.proxied,ttl:1
  },{protect:true}));
  const rulesets=spec.redirects.map(r=>new cloudflare.Ruleset(r.name,{
    zoneId:r.zoneId,name:'default',kind:'zone',phase,
    rules:[{ref:r.name.replaceAll('-','_'),description:'Flock of Wonder managed redirect',action:'redirect',enabled:true,expression:expression(r),
      actionParameters:{fromValue:{statusCode:301,preserveQueryString:true,targetUrl:{expression:target(r)}}}}]
  },{protect:true}));
  return {records:records.map(r=>r.id),rulesets:rulesets.map(r=>r.id)};
}
