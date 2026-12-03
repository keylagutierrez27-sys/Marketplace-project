import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm,readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {savePresentationCaptures} from '../scripts/pages-presentation-captures.mjs';
const records=()=>['desktop-catalogo.png','desktop-detalle.png','movil-catalogo.png','movil-detalle.png'].map(name=>({name,bytes:Buffer.from([137,80,78,71,13,10,26,10]),ignored:'DO_NOT_SAVE'}));
test('capturas acotadas conservan hashes y no sobrescriben evidencia previa',async()=>{
  const base=await mkdtemp(path.join(tmpdir(),'unimarket-presentation-test-')),dir=path.join(base,'captures');
  try{
    const r=await savePresentationCaptures(dir,records());assert.equal(r.count,4);
    const raw=await readFile(path.join(dir,'index.json'),'utf8'),m=JSON.parse(raw);assert.equal(m.releaseApproved,false);assert.ok(!raw.includes('DO_NOT_SAVE'));
    for(const c of m.captures)assert.equal(createHash('sha256').update(await readFile(path.join(dir,c.file))).digest('hex'),c.sha256);
    await assert.rejects(savePresentationCaptures(dir,records()));assert.equal(await readFile(path.join(dir,'index.json'),'utf8'),raw);
  }finally{await rm(base,{recursive:true,force:true});}
});
test('rechaza nombres ajenos, juego incompleto y contenido no PNG antes de escribir',async()=>{
  const base=await mkdtemp(path.join(tmpdir(),'unimarket-presentation-invalid-'));
  try{
    const bad=records();bad[0].name='../private';await assert.rejects(savePresentationCaptures(path.join(base,'bad'),bad));
    await assert.rejects(savePresentationCaptures(path.join(base,'short'),records().slice(0,3)));
    const text=records();text[0].bytes=Buffer.from('DO_NOT_SAVE');await assert.rejects(savePresentationCaptures(path.join(base,'text'),text));
    assert.deepEqual(await readdir(base),[]);
  }finally{await rm(base,{recursive:true,force:true});}
});
