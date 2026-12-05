import {readFileSync} from 'node:fs';
export function guard(events){
 const summary=events.findLast(e=>e.summaryEvent)?.summaryEvent;
 if(!summary)throw Error('No completed Pulumi preview summary');
 const allowed=new Set(['same','create','update','read','refresh']);
 for(const [op,count] of Object.entries(summary.resourceChanges??{})){
   if(count>0&&!allowed.has(op))throw Error('Refusing unexpected Pulumi operation: '+op+' ('+count+')');
 }
 for(const e of events){
   for(const m of [e.resourcePreEvent?.metadata,e.resOutputsEvent?.metadata]){
     if(m&&!allowed.has(m.op))throw Error('Refusing '+m.op+' on '+m.urn);
   }
 }
 return summary.resourceChanges;
}
if(process.argv[1]?.endsWith('guard-plan.mjs')){
 const events=readFileSync(process.argv[2],'utf8').split('\n').filter(l=>l.trim()).map(l=>JSON.parse(l));
 const changes=guard(events);
 for(const event of events){const m=event.resourcePreEvent?.metadata;if(m&&m.op!=='same')console.log(m.op+' '+m.urn.split('::').at(-1));}
 console.log('Reviewed operation counts:',JSON.stringify(changes));
}
