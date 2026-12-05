export type Stack='staging'|'production';
export type RecordSpec={name:string;zoneId:string;host:string;type:'A'|'CNAME';content:string;proxied:boolean};
export type RedirectSpec={name:string;zoneId:string;hosts:string[];target:string};
export type Spec={zones:Record<string,string>;records:RecordSpec[];redirects:RedirectSpec[]};
const pages='nick-codes.github.io';
function zone(value:string|undefined,label:string){if(!value||!/^[a-f0-9]{32}$/i.test(value))throw Error('Missing or invalid '+label);return value;}
export function desired(stack:Stack,env:NodeJS.ProcessEnv):Spec{
  if(stack==='staging'){
    const id=zone(env.CLOUDFLARE_NICK_CODES_ZONE_ID,'CLOUDFLARE_NICK_CODES_ZONE_ID');
    return {zones:{'nick.codes':id},records:[{name:'staging-cname',zoneId:id,host:'flockofwonder.nick.codes',type:'CNAME',content:pages,proxied:false}],redirects:[]};
  }
  if(stack!=='production')throw Error('Unsupported stack');
  const org=zone(env.CLOUDFLARE_ORG_ZONE_ID,'CLOUDFLARE_ORG_ZONE_ID'),com=zone(env.CLOUDFLARE_COM_ZONE_ID,'CLOUDFLARE_COM_ZONE_ID');
  if(org===com)throw Error('Distinct zones required');
  const records:RecordSpec[]=[108,109,110,111].map(n=>({name:'org-apex-'+n,zoneId:org,host:'flockofwonder.org',type:'A',content:'185.199.'+n+'.153',proxied:false}));
  records.push({name:'org-www',zoneId:org,host:'www.flockofwonder.org',type:'CNAME',content:pages,proxied:false});
  const redirectRecord=(name:string,zoneId:string,host:string):RecordSpec=>({name,zoneId,host,type:'A',content:'192.0.2.1',proxied:true});
  records.push(redirectRecord('com-apex',com,'flockofwonder.com'),redirectRecord('com-www',com,'www.flockofwonder.com'));
  const redirects:RedirectSpec[]=[{name:'com-redirect',zoneId:com,hosts:['flockofwonder.com','www.flockofwonder.com'],target:'https://flockofwonder.org'}];
  // The production stack alone owns .org redirect rules to avoid overlapping ruleset ownership.
  if(env.ENABLE_STAGING_ALIAS==='true'){
    records.push(redirectRecord('org-staging-alias',org,'staging.flockofwonder.org'));
    redirects.push({name:'org-staging-redirect',zoneId:org,hosts:['staging.flockofwonder.org'],target:'https://flockofwonder.nick.codes'});
  }
  return {zones:{'flockofwonder.org':org,'flockofwonder.com':com},records,redirects};
}
export const phase='http_request_dynamic_redirect';
export const expression=(r:RedirectSpec)=>r.hosts.map(h=>`http.host eq "${h}"`).join(' or ');
export const target=(r:RedirectSpec)=>`concat("${r.target}", http.request.uri.path)`;
