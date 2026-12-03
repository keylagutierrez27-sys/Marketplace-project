import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {previewFile,publicPreviewResponse} from '../scripts/pages-browser-smoke.mjs';
test('preview sirve solo entradas inventariadas, sin traversal, archivos privados o escrituras',()=>{
  const files={'index.html':'hash','assets/index-12345678.js':'hash','_headers':'hash','.env':'forbidden'};
  assert.equal(previewFile('GET','/',files),'index.html');assert.equal(previewFile('HEAD','/assets/index-12345678.js',files),'assets/index-12345678.js');
  for(const target of ['/.env','/_headers','/../index.html','/%2e%2e/.env','/assets/missing-12345678.js','/?secret=private'])assert.equal(previewFile('GET',target,files),null);
  assert.equal(previewFile('POST','/',files),null);
});
test('doble solo admite GET públicos exactos sin identidad ni privilegios',()=>{
  const list=publicPreviewResponse(new URL('https://api.example.org/api/v1/products?offset=0'),'GET');assert.equal(list.items.length,1);
  const row=list.items[0];assert.equal(Object.keys(row).length,7);assert.equal(row.owner_id,undefined);
  assert.equal(publicPreviewResponse(new URL('https://api.example.org/api/v1/products/'+row.id),'GET'),row);
  for(const target of ['https://other.example.org/api/v1/products','https://api.example.org/api/v1/session','https://api.example.org/api/v1/requests'])assert.equal(publicPreviewResponse(new URL(target),'GET'),null);
  assert.equal(publicPreviewResponse(new URL('https://api.example.org/api/v1/products'),'POST'),null);
  assert.equal(publicPreviewResponse(new URL('https://api.example.org/api/v1/products'),'GET',{authorization:'DO_NOT_PRINT'}),null);
});
test('smoke del build es opt-in, loopback, headless y bloquea toda petición no permitida',async()=>{
  const code=await readFile(new URL('../scripts/pages-browser-smoke.mjs',import.meta.url),'utf8');
  assert.match(code,/listen\(0,'127\.0\.0\.1'/);assert.match(code,/channel:'msedge',headless:true/);assert.match(code,/route\('\*\*\/\*'/);assert.match(code,/route\.abort\(\)/);
  assert.doesNotMatch(code,/storageState\(\)|\.env|http\.(?:post|put|patch|delete)|supabase\.com/);
});
