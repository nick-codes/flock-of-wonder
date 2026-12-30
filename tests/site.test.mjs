import test from 'node:test';import assert from 'node:assert/strict';import {readFile,access} from 'node:fs/promises';import {join} from 'node:path';import {books,validateBooks} from '../src/content/books.js';import {routes} from '../src/content/routes.js';
test('reject unapproved excerpts',()=>{assert.equal(validateBooks(books),books);assert.throws(()=>validateBooks([{...books[0],excerpts:[{title:'Draft',markdown:'private',approved:false}]}]))});
test('built route HTML and environment',async()=>{const prod=process.env.SITE_ENV==='production';for(const r of routes){const html=await readFile(join('dist',r.path,'index.html'),'utf8');assert.match(html,/<h1[ >]/);assert.ok(html.includes('data-route="'+r.path+'"'));assert.ok(html.includes('href="https://flockofwonder.org'+r.path+'"'));assert.equal(html.includes('noindex,nofollow'),!prod);assert.ok(!html.includes('<!--page-meta-->'))}const missing=await readFile('dist/404.html','utf8');assert.ok(missing.includes('A different path'));assert.ok(missing.includes('noindex,nofollow'));assert.equal((await readFile('dist/CNAME','utf8')).trim(),prod?'flockofwonder.org':'flockofwonder.nick.codes');if(prod)await access('dist/sitemap.xml');else await assert.rejects(access('dist/sitemap.xml'))});

test('approved brand assets are published and referenced',async()=>{const home=await readFile('dist/index.html','utf8');assert.match(home,/src="\/brand-logo.svg"/);assert.match(home,/src="\/favicon.svg"/);const logo=await readFile('dist/brand-logo.svg','utf8');const icon=await readFile('dist/favicon.svg','utf8');assert.match(logo,/Flock of Wonder/);assert.match(icon,/Flock of Wonder emblem/);assert.match(logo,/id="swirl"/);assert.match(icon,/id="swirl"/);});

import {entryAssets} from '../tools/site-assets.mjs';
test('every prerendered route and 404 use exactly the current CSS and JS',async()=>{const expected=entryAssets(await readFile('dist/index.html','utf8'));for(const r of [...routes,{path:'/404'}]){const file=r.path==='/404'?'dist/404.html':join('dist',r.path,'index.html');const html=await readFile(file,'utf8');assert.deepEqual(entryAssets(html),expected,file);for(const asset of expected)assert.ok((await readFile(join('dist',asset))).length>0,asset);}const version=JSON.parse(await readFile('dist/version.json','utf8'));assert.equal(version.sha,process.env.GITHUB_SHA||'local');assert.equal(version.environment,process.env.SITE_ENV||'staging');});

test('Preamble is published in full while the book remains forthcoming',async()=>{const book=books.find(b=>b.slug==='the-curiosity-of-participation');assert.equal(book.status,'forthcoming');assert.equal(book.excerpts.length,1);const e=book.excerpts[0];assert.equal(e.title,'Preamble');assert.equal(e.approved,true);assert.equal(e.markdown.split('\n\n').length,12);const html=await readFile('dist/books/the-curiosity-of-participation/index.html','utf8');assert.ok(html.includes('<h2>Preamble</h2>'));assert.ok(html.includes('<h3>Reader’s Covenant</h3>'));for(const paragraph of e.markdown.split('\n\n').filter(p=>!p.startsWith('## ')))assert.ok(html.includes(paragraph.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#x27;')),'Missing source paragraph');assert.equal(books.find(b=>b.slug==='companion-guide').excerpts.length,0);});

import {participation,participationPath} from '../src/content/participation.js';
test('the Cycle of Participation is prerendered, ordered and linked',async()=>{
  const html=await readFile(join('dist',participationPath,'index.html'),'utf8');
  assert.ok(routes.some(r=>r.path===participationPath&&r.title===participation.title));
  assert.match(html,/<h1>The Cycle of Participation<\/h1>/);
  assert.match(html,/<ol class="cycle-steps">/);
  let previous=-1;
  for(const [name] of participation.stages){
    const index=html.indexOf('<h3>'+name+'</h3>');
    assert.ok(index>previous,'Missing or misordered stage: '+name);
    previous=index;
  }
  assert.equal(participation.stages.length,8);
  assert.ok(html.includes('Participation is not control'));
  assert.ok(html.includes('An invitation to reflect'));
  for(const path of ['/','/theology','/books/the-curiosity-of-participation']){
    const linked=await readFile(join('dist',path,'index.html'),'utf8');
    assert.ok(linked.includes('href="'+participationPath+'"'),'Missing link from '+path);
  }
  assert.ok(html.includes('href="/books/the-curiosity-of-participation"'));
});
