import test from 'node:test';
import assert from 'node:assert/strict';
import {inventory} from '../dns/inventory';
import {desired,expression,target} from '../dns/spec';
const a='a'.repeat(32),b='b'.repeat(32),c='c'.repeat(32);
const env={CLOUDFLARE_NICK_CODES_ZONE_ID:a,CLOUDFLARE_ORG_ZONE_ID:b,CLOUDFLARE_COM_ZONE_ID:c};
Object.assign(process.env,env);
const original=globalThis.fetch;
const mock=(fn:(path:string)=>unknown)=>{
 globalThis.fetch=async(input)=>{const u=new URL(String(input));const result=fn(u.pathname+u.search);return new Response(JSON.stringify({success:true,result}),{status:200,headers:{'content-type':'application/json'}});};
};
const zoneName=(p:string)=>p.endsWith(a)?'nick.codes':p.endsWith(b)?'flockofwonder.org':'flockofwonder.com';
test('inventory adopts exact matching unowned staging record and preserves TXT/MX',async()=>{
 const rec={id:'existing',name:'flockofwonder.nick.codes',type:'CNAME',content:'nick-codes.github.io.',proxied:false,ttl:1};
 mock(p=>p.includes('dns_records')?[rec,{id:'txt',name:rec.name,type:'TXT',content:'unrelated',ttl:120}]:{name:zoneName(p)});
 try{
  assert.deepEqual(await inventory('staging',[]),[{name:'staging-cname',type:'cloudflare:index/dnsRecord:DnsRecord',id:a+'/existing'}]);
  assert.deepEqual(await inventory('staging',[{urn:'urn::staging-cname',type:'cloudflare:index/dnsRecord:DnsRecord',id:'existing'}]),[]);
 }finally{globalThis.fetch=original;}
});
test('inventory refuses unrelated address conflict and shared redirect ruleset',async()=>{
 mock(p=>p.includes('dns_records')?[{id:'bad',name:'flockofwonder.nick.codes',type:'A',content:'192.0.2.2',proxied:false,ttl:1}]:{name:zoneName(p)});
 try{await assert.rejects(inventory('staging',[]),/Conflicting unmanaged/);}finally{globalThis.fetch=original;}
 const redirect=desired('production',env).redirects[0];
 const good={action:'redirect',enabled:true,expression:expression(redirect),action_parameters:{from_value:{status_code:301,preserve_query_string:true,target_url:{expression:target(redirect)}}}};
 mock(p=>p.includes('dns_records')?[]:p.endsWith('/rulesets')?[{id:'entry',kind:'zone',phase:'http_request_dynamic_redirect'}]:p.endsWith('/rulesets/entry')?{id:'entry',name:'default',kind:'zone',phase:'http_request_dynamic_redirect',rules:[good,{...good,expression:'true'}]}:{name:zoneName(p)});
 try{await assert.rejects(inventory('production',[]),/Shared or differing redirect ruleset/);}finally{globalThis.fetch=original;}
});
