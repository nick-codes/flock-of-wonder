import {readFile,writeFile,mkdir} from 'node:fs/promises';import {join,dirname} from 'node:path';import {render,routes} from '../.ssr/server.js';
const env=process.env.SITE_ENV||'staging';if(!['production','staging'].includes(env))throw Error('Invalid SITE_ENV');const prod=env==='production',origin='https://flockofwonder.org',host=prod?'flockofwonder.org':'flockofwonder.nick.codes';const template=await readFile('dist/index.html','utf8');const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
for(const r of [...routes,{path:'/404',title:'Page not found',description:'Page not found'}]){
const missing=r.path==='/404',title=r.path==='/'?r.title:r.title+' | Flock of Wonder',url=origin+r.path;
const meta='<meta name="description" content="'+esc(r.description)+'"><meta property="og:title" content="'+esc(title)+'"><meta property="og:description" content="'+esc(r.description)+'">'+(missing?'':'<link rel="canonical" href="'+esc(url)+'"><meta property="og:url" content="'+esc(url)+'">')+(!prod||missing?'<meta name="robots" content="noindex,nofollow">':'');
const html=template.replace(/<title>.*?<\/title>/,'<title>'+esc(title)+'</title>').replace('<!--page-meta-->',meta).replace('<div id="root"></div>','<div id="root" data-route="'+esc(r.path)+'">'+render(r.path)+'</div>');
const file=missing?'dist/404.html':join('dist',r.path,'index.html');await mkdir(dirname(file),{recursive:true});await writeFile(file,html);
}
await writeFile('dist/.nojekyll','');await writeFile('dist/CNAME',host+'\n');await writeFile('dist/robots.txt',prod?'User-agent: *\nAllow: /\nSitemap: '+origin+'/sitemap.xml\n':'User-agent: *\nAllow: /\n# HTML pages specify noindex.\n');
if(prod)await writeFile('dist/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+routes.map(r=>'<url><loc>'+esc(origin+r.path)+'</loc></url>').join('')+'</urlset>');
await writeFile('dist/version.json',JSON.stringify({sha:process.env.GITHUB_SHA||'local',version:process.env.GITHUB_REF_NAME||'local',environment:env})+'\n');
