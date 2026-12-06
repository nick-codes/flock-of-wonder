import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {routes} from '../src/content/routes.js';
import {entryAssets} from './site-assets.mjs';
const [origin,sha,environment]=process.argv.slice(2);
if(!origin||!sha||!['production','staging'].includes(environment))throw Error('Usage: node tools/smoke.mjs URL SHA staging|production');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const expected=entryAssets(await readFile('dist/index.html','utf8'));
const timeout=Number(process.env.PAGES_VERIFY_TIMEOUT_SECONDS||900);
if(!Number.isFinite(timeout)||timeout<=0)throw Error('Invalid verification timeout');
const deadline=Date.now()+timeout*1000;
let last='not checked',attempt=0,verified=false;
function request(path){const u=new URL(path,origin);u.searchParams.set('check',sha+'-'+attempt);return fetch(u,{cache:'no-store',redirect:'follow',headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(15000)});}
async function verify(){
 const response=await request('/version.json');
 assert.equal(response.status,200,'version.json HTTP status');
 const v=await response.json();
 assert.equal(v.sha,sha,'Published source SHA');
 assert.equal(v.environment,environment,'Published environment');
 const checks=await Promise.allSettled([...routes.map(async route=>{
   const response=await request(route.path);
   assert.equal(response.status,200,route.path+' HTTP status');
   const html=await response.text();
   assert.ok(html.includes('data-route="'+route.path+'"'),route.path+' prerendered route');
   assert.ok(html.includes('href="https://flockofwonder.org'+route.path+'"'),route.path+' canonical');
   assert.equal(html.includes('noindex,nofollow'),environment==='staging',route.path+' indexing policy');
   assert.deepEqual(entryAssets(html),expected,route.path+' asset references');
 }),...expected.map(async path=>{
   const response=await request(path);
   assert.equal(response.status,200,path+' HTTP status');
   assert.match(response.headers.get('content-type')||'',path.endsWith('.css')?/text\/css/:/(javascript|ecmascript)/i,path+' MIME type');
   const actual=Buffer.from(await response.arrayBuffer()),local=await readFile(join('dist',path));
   assert.ok(actual.equals(local),path+' content differs from build');
 }), (async()=>{const missing=await request('/__missing_route_'+sha);assert.equal(missing.status,404,'404 status');assert.deepEqual(entryAssets(await missing.text()),expected,'404 asset references');})()]);
 const failures=checks.filter(x=>x.status==='rejected').map(x=>x.reason.message);
 if(failures.length)throw Error(failures.join('; '));
}
while(Date.now()<deadline){
 attempt++;
 try{await verify();console.log('Verified '+environment+' '+sha+' and all route assets');verified=true;break;}
 catch(error){last=error.message;console.log('Attempt '+attempt+': '+last.slice(0,1500));if(Date.now()>=deadline)break;await delay(Math.min(15000,Math.max(0,deadline-Date.now())));continue;}
}
if(!verified)throw Error('Pages verification timed out after '+timeout+'s: '+last);
