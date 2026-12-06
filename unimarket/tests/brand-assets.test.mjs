import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const base=new URL('../apps/web/public/brand/',import.meta.url);
test('Logo fuente preservado y transparente; tamaños PNG e ICO locales correctos',async()=>{
 const source=await readFile(new URL('unimarket-logo.png',base));assert.equal(createHash('sha256').update(source).digest('hex'),'452660f7371d2035c0579328917b7306b698241168755789b62038f39eadb5f0');assert.equal(source[25],6,'PNG RGBA');
 for(const [name,size] of [['favicon-16x16.png',16],['favicon-32x32.png',32],['favicon-48x48.png',48],['apple-touch-icon.png',180],['icon-192.png',192],['icon-512.png',512]]){const b=await readFile(new URL(name,base));assert.equal(b.readUInt32BE(16),size);assert.equal(b.readUInt32BE(20),size);}
 const ico=await readFile(new URL('favicon.ico',base));assert.equal(ico.readUInt16LE(0),0);assert.equal(ico.readUInt16LE(2),1);assert.equal(ico.readUInt16LE(4),3);assert.deepEqual([ico[6],ico[22],ico[38]],[16,32,48]);
 const manifest=JSON.parse(await readFile(new URL('site.webmanifest',base),'utf8'));assert.equal(manifest.display,'browser');assert.deepEqual(manifest.icons.map(x=>x.sizes),['192x192','512x512']);
 const html=await readFile(new URL('../apps/web/index.html',import.meta.url),'utf8');for(const path of ['favicon.ico','favicon-32x32.png','apple-touch-icon.png','site.webmanifest'])assert.ok(html.includes('/brand/'+path));assert.doesNotMatch(html,/https?:/);
});
