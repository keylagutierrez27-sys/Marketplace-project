import {mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
const names=['desktop-catalogo.png','desktop-detalle.png','movil-catalogo.png','movil-detalle.png'];
const png=Buffer.from([137,80,78,71,13,10,26,10]);
export async function savePresentationCaptures(directory,records){
  if(records.length!==4||records.some((r,i)=>r.name!==names[i]||!Buffer.isBuffer(r.bytes)||!r.bytes.subarray(0,8).equals(png)))throw new Error('presentation_capture_invalid');
  const manifest={version:1,source:'compiled-vite-local',provider:'intercepted-public-synthetic',releaseApproved:false,
    captures:records.map((r,i)=>({file:names[i],sha256:createHash('sha256').update(r.bytes).digest('hex'),viewport:i<2?{width:1280,height:800}:{width:390,height:844},view:i%2?'detalle':'catalogo'}))};
  // Exclusive directory: never overwrite historical images or another artifact.
  await mkdir(directory);
  for(const r of records)await writeFile(path.join(directory,r.name),r.bytes,{flag:'wx'});
  await writeFile(path.join(directory,'index.json'),JSON.stringify(manifest,null,2)+'\n',{flag:'wx'});
  return {count:4,manifest:'index.json',source:manifest.source,provider:manifest.provider,releaseApproved:false};
}
