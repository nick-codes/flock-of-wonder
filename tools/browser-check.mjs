import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,join,extname,sep} from 'node:path';
import {createRequire} from 'node:module';
import {routes} from '../src/content/routes.js';
const require=createRequire(join(process.env.BROWSER_TOOLS,'package.json'));
const {chromium}=require('playwright');
const root=resolve('dist');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.txt':'text/plain'};
const server=createServer(async(req,res)=>{
  let file,status=200;
  try{
    const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    file=resolve(root,'.'+path);
    if(file!==root&&!file.startsWith(root+sep))throw Error('Invalid path');
    if((await stat(file)).isDirectory())file=join(file,'index.html');
    await stat(file);
  }catch{file=join(root,'404.html');status=404}
  try{res.writeHead(status,{'Content-Type':types[extname(file)]||'application/octet-stream'});res.end(await readFile(file))}catch{res.writeHead(500);res.end()}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
let browser;
try{
  browser=await chromium.launch({headless:true});
  for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
    const page=await browser.newPage({viewport});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.on('response',response=>{if(['stylesheet','script','image'].includes(response.request().resourceType())&&response.status()>=400)errors.push('Asset '+response.status()+' '+response.url());});
    page.on('requestfailed',request=>{if(['stylesheet','script','image'].includes(request.resourceType()))errors.push('Asset request failed '+request.url());});
    for(const route of routes){
      const response=await page.goto(origin+route.path);
      assert.equal(response.status(),200,route.path);
      await page.locator('main h1').waitFor();
      assert.equal(await page.locator('main h1').count(),1);
      const styles=await page.evaluate(()=>({background:getComputedStyle(document.documentElement).backgroundColor,header:getComputedStyle(document.querySelector('.header')).display,heading:getComputedStyle(document.querySelector('main h1')).fontFamily,sheets:[...document.querySelectorAll('link[rel=stylesheet]')].every(l=>!!l.sheet)}));
      assert.equal(styles.background,'rgb(250, 245, 239)','Missing site background: '+route.path);
      assert.equal(styles.header,'flex','Missing header styling: '+route.path);
      assert.match(styles.heading,/Georgia/,'Missing heading styling: '+route.path);
      const failures=await page.evaluate(()=>{
        const lum=rgb=>rgb.slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
        const parse=s=>{
          const match=/^rgba?\(\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)(?:\s*,\s*(\d+(?:\.\d+)?))?\s*\)$/.exec(s);
          return match ? match.slice(1,match[4]===undefined?4:5).map(Number) : null;
        };
        // Exercise the parser in Chromium before checking page content.
        for(const [input,expected] of [['rgb(26, 84, 91)',[26,84,91]],['rgba(0, 0, 0, 0)',[0,0,0,0]],['rgba(12, 34, 56, 0.5)',[12,34,56,0.5]],['rgb(invalid)',null],['transparent',null]]){
          if(JSON.stringify(parse(input))!==JSON.stringify(expected))throw new Error('Color parser regression: '+input);
        }
        const failures=[];
        for(const el of document.querySelectorAll('body *')){
          if(![...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())||!el.getClientRects().length)continue;
          const style=getComputedStyle(el),fg=parse(style.color);
          let bg=null;
          for(let p=el;p;p=p.parentElement){const c=parse(getComputedStyle(p).backgroundColor);if(c&&(c.length===3||c[3]===1)){bg=c;break}}
          if(!fg||!bg||(fg.length===4&&fg[3]!==1)){failures.push('Unresolved or translucent text colors: '+el.tagName+' '+style.color);continue}
          const a=lum(fg),b=lum(bg),ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
          if(ratio<4.5)failures.push(el.tagName+' '+el.textContent.trim().slice(0,60)+' '+ratio.toFixed(2));
        }
        return failures;
      });
      assert.deepEqual(failures,[],'Text contrast: '+route.path);
      assert.ok(styles.sheets,'Stylesheet failed to load: '+route.path);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Horizontal overflow: '+route.path+' '+viewport.width);
      assert.ok(await page.locator('meta[name="robots"]').getAttribute('content')==='noindex,nofollow');
    }
    await page.goto(origin+'/');
    const brand=page.locator('.brand img');assert.ok(await brand.isVisible());assert.ok(await brand.evaluate(img=>img.complete&&img.naturalWidth>0));
    const heroLogo=page.locator('.hero-brand img');assert.equal(await heroLogo.count(),1);
    if(viewport.width>800){assert.ok(await heroLogo.isVisible());assert.ok(await heroLogo.evaluate(img=>img.complete&&img.naturalWidth>0));}
    else{assert.equal(await heroLogo.isVisible(),false);}
    await page.keyboard.press('Tab');
    assert.equal(await page.locator(':focus').getAttribute('href'),'#main','Skip link must be first keyboard target');
    await page.getByRole('link',{name:'Explore our theology'}).click();
    await page.waitForURL('**/theology');
    await page.getByRole('link',{name:'Discover the books'}).click();
    await page.waitForURL('**/books');
    await page.getByRole('link',{name:'The Curiosity of Participation',exact:true}).click();
    await page.waitForURL('**/books/the-curiosity-of-participation');
    assert.ok(await page.getByRole('heading',{name:'Preamble',exact:true}).isVisible());
    assert.ok(await page.getByRole('heading',{name:'Reader’s Covenant',exact:true}).isVisible());
    assert.ok(await page.getByText('Forthcoming — read the approved excerpt below; the complete book is not yet available',{exact:true}).isVisible());
    await page.getByRole('link',{name:'Explore the Cycle of Participation',exact:true}).click();
    await page.waitForURL('**/theology/cycle-of-participation');
    assert.ok(await page.getByRole('heading',{name:'The Cycle of Participation',exact:true}).isVisible());
    assert.equal(await page.locator('.cycle-steps > li').count(),8);
    assert.ok(await page.getByRole('heading',{name:'Renewed curiosity',exact:true}).isVisible());
    await page.getByRole('link',{name:'Our theology',exact:false}).click();
    await page.waitForURL('**/theology');
    assert.ok(await page.getByRole('link',{name:'Explore the cycle of participation',exact:true}).isVisible());
    await page.goto(origin+'/');
    await page.getByRole('link',{name:'Explore the cycle →',exact:true}).click();
    await page.waitForURL('**/theology/cycle-of-participation');
    const missing=await page.goto(origin+'/unrecognized-path');
    assert.equal(missing.status(),404);
    assert.ok(await page.getByRole('heading',{name:'A different path'}).isVisible());
    assert.deepEqual(errors,[],'Browser runtime errors');
    await page.close();
  }
  console.log('Desktop and mobile Chromium route, keyboard, navigation and 404 checks passed.');
}finally{
  await browser?.close();
  await new Promise(r=>server.close(r));
}
