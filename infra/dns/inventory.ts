import {readFileSync,writeFileSync} from 'node:fs';
import {desired,expression,target,phase,RedirectSpec,Stack} from './spec';
type LiveRecord={id:string;name:string;type:string;content:string;proxied?:boolean;ttl:number};
type StateResource={urn:string;id?:string;type:string};
type Rule={action:string;enabled?:boolean;expression:string;ref?:string;action_parameters?:{from_value?:{status_code?:number;preserve_query_string?:boolean;target_url?:{expression?:string}}}};
type RuleSet={id:string;name:string;kind:string;phase:string;rules:Rule[]};
type Import={name:string;type:string;id:string};
const normalize=(s:string)=>s.toLowerCase().replace(/\.$/,'');
export function ruleMatches(rule:Rule,r:RedirectSpec){
  const v=rule.action_parameters?.from_value;
  return rule.action==='redirect'&&rule.enabled!==false&&rule.expression===expression(r)&&v?.status_code===301&&v.preserve_query_string===true&&v.target_url?.expression===target(r);
}
async function call<T>(path:string,allowMissing=false):Promise<T|null>{
  const res=await fetch('https://api.cloudflare.com/client/v4'+path,{headers:{Authorization:'Bearer '+process.env.CLOUDFLARE_API_TOKEN},signal:AbortSignal.timeout(20000)});
  const body=await res.json() as {success:boolean;result:T;errors?:{code:number}[];result_info?:{total_pages:number}};
  if(allowMissing&&res.status===404&&body.errors?.some(e=>e.code===10003||e.code===10007))return null;
  if(!res.ok||!body.success)throw Error('Cloudflare inventory request failed: '+res.status+' codes '+body.errors?.map(e=>e.code).join(','));
  if((body.result_info?.total_pages??1)>1)throw Error('Inventory pagination required; refusing incomplete inventory');
  return body.result;
}
export async function inventory(stack:Stack,state:StateResource[]){
  const spec=desired(stack,process.env),imports:Import[]=[];
  const managed=(name:string)=>state.find(r=>r.urn.endsWith('::'+name)&&r.id);
  const rawId=(id:string)=>id.split('/').at(-1);
  for(const [name,id] of Object.entries(spec.zones)){
    const z=await call<{name:string}>('/zones/'+id);
    if(z?.name!==name)throw Error('Zone ID does not match '+name);
  }
  const groups=new Map<string,typeof spec.records>();
  for(const r of spec.records){const k=r.zoneId+'/'+r.host;groups.set(k,[...(groups.get(k)||[]),r]);}
  for(const rs of groups.values()){
    const first=rs[0];
    const live=await call<LiveRecord[]>('/zones/'+first.zoneId+'/dns_records?name='+encodeURIComponent(first.host)+'&per_page=100')||[];
    const relevant=live.filter(r=>normalize(r.name)===first.host&&['A','AAAA','CNAME'].includes(r.type));
    for(const r of relevant){
      const owner=rs.find(w=>managed(w.name)&&rawId(managed(w.name)!.id!)===r.id);
      const matches=rs.filter(w=>w.type===r.type&&normalize(w.content)===normalize(r.content));
      if(!owner&&matches.length!==1)throw Error('Conflicting unmanaged address record at '+first.host+'; explicit reconciliation required');
      if(owner&&owner.type!==r.type)throw Error('Unexpected owned record type at '+first.host);
    }
    for(const r of rs){
      const owned=managed(r.name);
      if(owned){if(!relevant.some(x=>x.id===rawId(owned.id!)))throw Error('Owned record missing: '+r.name+'; reconcile state explicitly');continue;}
      const exact=relevant.filter(x=>x.type===r.type&&normalize(x.content)===normalize(r.content));
      if(exact.length>1)throw Error('Ambiguous duplicate '+r.name);
      if(exact.length===1){
        if(Boolean(exact[0].proxied)!==r.proxied||exact[0].ttl!==1)throw Error('Existing record differs in proxy/TTL: '+r.name+'; reconcile explicitly before importing');
        imports.push({name:r.name,type:'cloudflare:index/dnsRecord:DnsRecord',id:r.zoneId+'/'+exact[0].id});
      }
    }
  }
  for(const r of spec.redirects){
    // List first rather than interpreting a permission error as absence.
    const list=await call<Array<{id:string;kind:string;phase:string}>>('/zones/'+r.zoneId+'/rulesets')||[];
    const entries=list.filter(x=>x.kind==='zone'&&x.phase===phase);
    if(entries.length>1)throw Error('Ambiguous redirect phase entrypoint: '+r.name);
    const owned=managed(r.name);
    if(entries.length===0){if(owned)throw Error('Owned ruleset missing: '+r.name);continue;}
    const existing=await call<RuleSet>('/zones/'+r.zoneId+'/rulesets/'+entries[0].id);
    if(!existing||existing.name!=='default'||existing.rules.length!==1||!ruleMatches(existing.rules[0],r))
      throw Error('Shared or differing redirect ruleset for '+r.name+'; stop rather than overwrite existing rules');
    if(owned){if(rawId(owned.id!)!==existing.id)throw Error('Owned ruleset identity mismatch');}
    else imports.push({name:r.name,type:'cloudflare:index/ruleset:Ruleset',id:'zones/'+r.zoneId+'/'+existing.id});
  }
  return imports;
}
if(require.main===module){
  const [stack,stateFile,outFile]=process.argv.slice(2);
  if(stack!=='staging'&&stack!=='production')throw Error('Invalid stack');
  if(!process.env.CLOUDFLARE_API_TOKEN)throw Error('Missing Cloudflare API token');
  const state=JSON.parse(readFileSync(stateFile,'utf8')).deployment?.resources??[];
  inventory(stack,state).then(imports=>{writeFileSync(outFile,JSON.stringify(imports));console.log('Inventory complete; '+imports.length+' matching unmanaged resources require explicit adoption.');}).catch(e=>{console.error(e.message);process.exitCode=1;});
}
