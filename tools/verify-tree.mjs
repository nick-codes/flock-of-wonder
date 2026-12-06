import {readFile,readdir} from 'node:fs/promises';
import {join} from 'node:path';
import assert from 'node:assert/strict';
export async function verifyTree(src,dst){
 let count=0;
 async function walk(dir=''){
   for(const entry of await readdir(join(src,dir),{withFileTypes:true})){
     const path=join(dir,entry.name);
     if(entry.isDirectory())await walk(path);
     else if(entry.isFile()){
       assert.ok((await readFile(join(src,path))).equals(await readFile(join(dst,path))), 'Publish file differs: '+path);
       count++;
     }else throw Error('Unexpected nonregular build entry: '+path);
   }
 }
 await walk();
 console.log('Verified '+count+' build files byte-for-byte in publish tree');
}
if(process.argv[2]&&process.argv[3])await verifyTree(process.argv[2],process.argv[3]);
