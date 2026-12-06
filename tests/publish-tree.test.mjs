import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,readFile,utimes,rm,access} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';
test('publication replaces same-size same-mtime HTML and version; retains old assets',async()=>{
 const root=await mkdtemp(join(tmpdir(),'fow-publish-'));
 const src=join(root,'src'),dst=join(root,'dst');
 try{
  for(const d of [src,dst]){await mkdir(join(d,'about'),{recursive:true});await mkdir(join(d,'assets'));}
  execFileSync('git',['init',dst],{stdio:'ignore'});
  for(const [file,a,b] of [['about/index.html','new page','old page'],['version.json','new version','old version']]){
    await writeFile(join(src,file),a);await writeFile(join(dst,file),b);
    const t=new Date('2026-01-01T00:00:00Z');await utimes(join(src,file),t,t);await utimes(join(dst,file),t,t);
  }
  await writeFile(join(src,'assets/new.css'),'new');await writeFile(join(dst,'assets/old.css'),'old');await writeFile(join(dst,'stale.html'),'remove');
  execFileSync('bash',['tools/publish-tree.sh',src,dst],{stdio:'pipe'});
  assert.equal(await readFile(join(dst,'about/index.html'),'utf8'),'new page');
  assert.equal(await readFile(join(dst,'version.json'),'utf8'),'new version');
  assert.equal(await readFile(join(dst,'assets/new.css'),'utf8'),'new');
  assert.equal(await readFile(join(dst,'assets/old.css'),'utf8'),'old');
  await assert.rejects(access(join(dst,'stale.html')));
 }finally{await rm(root,{recursive:true,force:true});}
});
