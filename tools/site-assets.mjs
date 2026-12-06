// Shared checks for prerendered HTML and the public smoke test.
import assert from 'node:assert/strict';
export function entryAssets(html){
 const css=[...html.matchAll(/<link\b[^>]*\brel="stylesheet"[^>]*\bhref="([^"]+)"[^>]*>/g)].map(m=>m[1]);
 const js=[...html.matchAll(/<script\b[^>]*\btype="module"[^>]*\bsrc="([^"]+)"[^>]*>/g)].map(m=>m[1]);
 assert.ok(css.length,'No stylesheet reference');
 assert.ok(js.length,'No module script reference');
 for(const path of [...css,...js])assert.match(path,/^\/assets\/[A-Za-z0-9_.-]+\.(css|js)$/,'Expected root-relative hashed asset');
 return [...css,...js].sort();
}
