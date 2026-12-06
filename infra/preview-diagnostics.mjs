import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

// Do not dump complete engine events or resource inputs into public CI logs.
export function report(stdout,stderr,env=process.env){
 const secrets=Object.entries(env).filter(([name,value])=>value&&/TOKEN|PASSPHRASE|PASSWORD|SECRET|PRIVATE_KEY|API_KEY/i.test(name)&&!/PROVIDER|BUCKET|ZONE_ID/i.test(name)).map(([,value])=>value).sort((a,b)=>b.length-a.length);
 const clean=value=>{
   let s=String(value).replace(/\x1b\[[0-?]*[ -/]*[@-~]/g,'').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g,'');
   for(const secret of secrets)s=s.split(secret).join('[REDACTED]');
   s=s.replace(/(Bearer\s+)[^\s"']+/gi,'$1[REDACTED]');
   return s.slice(0,8000);
 };
 const result=[];
 const add=message=>{const s=clean(message).trim();if(s&&!result.includes(s)&&result.length<30)result.push(s);};
 // Pulumi streaming preview emits one JSON engine event per line. Also support
 // the non-streaming JSON object, without printing unrelated resource data.
 const inspect=event=>{
   if(!event||typeof event!=='object')return;
   const d=event.diagnosticEvent;
   if(d&&['error','warning'].includes(d.severity))add(d.severity+': '+(d.urn?d.urn.split('::').at(-1)+': ':'')+d.message);
   if(Array.isArray(event.diagnostics))for(const diag of event.diagnostics){if(['error','warning'].includes(diag.severity))add(diag.severity+': '+diag.message);}
 };
 for(const line of stdout.split('\n')){
   if(!line.trim())continue;
   try{inspect(JSON.parse(line));}catch{/* Never print arbitrary non-JSON stdout. */}
 }
 try{inspect(JSON.parse(stdout));}catch{/* Streaming JSON. */}
 if(stderr.trim())add(stderr);
 return result.length?result:['Pulumi emitted no error/warning diagnostic events or stderr. Inspect the runner and CLI exit status.'];
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [out,err]=process.argv.slice(2);
 const read=file=>{try{return readFileSync(file,'utf8');}catch{return '';}};
 for(const message of report(read(out),read(err))){
   // Prefix every line to prevent runner workflow commands in external errors.
   for(const line of message.split('\n'))console.error('Pulumi diagnostic: '+line);
 }
}
