import assert from 'node:assert/strict';
import {routes} from '../src/content/routes.js';
const [origin,sha,environment]=process.argv.slice(2);
if(!origin||!sha||!['production','staging'].includes(environment))throw Error('Usage: node tools/smoke.mjs URL SHA staging|production');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
let current=false;
for(let i=0;i<30;i++){
  try{const response=await fetch(origin+'/version.json?check='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(10000)});const v=await response.json();if(response.ok&&v.sha===sha&&v.environment===environment){current=true;break}}catch{/* Pages may still be deploying */}
  await delay(10000);
}
assert.ok(current,'Expected deployed version not visible; verify Pages and DNS');
for(const route of routes){
 const response=await fetch(origin+route.path,{redirect:'follow',signal:AbortSignal.timeout(10000)});
 assert.equal(response.status,200,route.path);
 const html=await response.text();
 assert.ok(html.includes('data-route="'+route.path+'"'),route.path);
 assert.ok(html.includes('href="https://flockofwonder.org'+route.path+'"'),route.path);
 assert.equal(html.includes('noindex,nofollow'),environment==='staging',route.path);
}
const missing=await fetch(origin+'/__missing_route_'+Date.now());assert.equal(missing.status,404);
console.log('Verified '+environment+' '+sha);
