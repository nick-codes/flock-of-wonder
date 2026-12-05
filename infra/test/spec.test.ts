import test from 'node:test';
import assert from 'node:assert/strict';
import {desired,expression,target} from '../dns/spec';
import {ruleMatches} from '../dns/inventory';
const env={CLOUDFLARE_NICK_CODES_ZONE_ID:'a'.repeat(32),CLOUDFLARE_ORG_ZONE_ID:'b'.repeat(32),CLOUDFLARE_COM_ZONE_ID:'c'.repeat(32)};
test('stack isolation and Pages records',()=>{
  const s=desired('staging',env),p=desired('production',env);
  assert.equal(s.records.length,1);assert.equal(s.records[0].host,'flockofwonder.nick.codes');assert.equal(s.records[0].proxied,false);
  assert.deepEqual(p.records.filter(r=>r.host==='flockofwonder.org').map(r=>r.content),[108,109,110,111].map(n=>'185.199.'+n+'.153'));
  assert.equal(p.records.filter(r=>r.proxied).length,2);
  assert.equal(p.redirects.length,1);assert.ok(!p.records.some(r=>r.zoneId===s.records[0].zoneId));
  assert.throws(()=>desired('staging',{}));
});
test('redirect scope, path and query preservation',()=>{
  const p=desired('production',{...env,ENABLE_STAGING_ALIAS:'true'}),r=p.redirects[0];
  assert.equal(p.redirects.length,2);
  assert.equal(expression(r),'http.host eq "flockofwonder.com" or http.host eq "www.flockofwonder.com"');
  assert.equal(target(r),'concat("https://flockofwonder.org", http.request.uri.path)');
  const live={action:'redirect',enabled:true,expression:expression(r),action_parameters:{from_value:{status_code:301,preserve_query_string:true,target_url:{expression:target(r)}}}};
  assert.ok(ruleMatches(live,r));assert.ok(!ruleMatches({...live,expression:'true'},r));
  assert.ok(!ruleMatches({...live,enabled:false},r));
});
