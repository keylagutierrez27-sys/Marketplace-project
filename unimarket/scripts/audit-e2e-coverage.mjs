import ts from 'typescript';
import {readdir,readFile,mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
async function files(dir){const out=[];for(const e of await readdir(dir,{withFileTypes:true})){const full=path.join(dir,e.name);if(e.isDirectory())out.push(...await files(full));else if(e.isFile())out.push(full);}return out;}
const relative=file=>path.relative(root,file).replaceAll('\\','/');
const modules=[];
for(const entry of await readdir(path.join(root,'apps/api/src/modules'),{withFileTypes:true}))if(entry.isDirectory()){
 const list=await files(path.join(root,'apps/api/src/modules',entry.name));
 const inventory=[];
 for(const file of list){const text=await readFile(file,'utf8');const code=file.endsWith('.ts');inventory.push({path:relative(file),kind:!text.trim()||file.endsWith('.gitkeep')?'empty':code&&/export\s+(function|class|interface|type)/.test(text)?'implementation_or_contract':code?'placeholder_or_metadata':'documentation'});}
 modules.push({module:entry.name,files:inventory});
}
const controls=[];const routes=[];
for(const file of await files(path.join(root,'apps/web/src'))){if(!/\.tsx?$/.test(file))continue;const source=ts.createSourceFile(file,await readFile(file,'utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
 function visit(node){if(ts.isJsxOpeningElement(node)||ts.isJsxSelfClosingElement(node)){
  const tag=node.tagName.getText(source);
  if(['button','a','input','select','textarea','form','summary'].includes(tag)){
   const attrs=node.attributes.properties.filter(ts.isJsxAttribute);const names=attrs.map(a=>a.name.getText(source));
   const target=attrs.find(a=>a.name.getText(source)==='href')?.initializer;
   controls.push({file:relative(file),line:source.getLineAndCharacterOfPosition(node.getStart()).line+1,tag,events:names.filter(a=>a.startsWith('on')),disabled:names.includes('disabled'),hasDestination:!!target,review:tag==='button'&&!names.includes('onClick')?'check_form_submit_or_blocked':tag==='a'&&!target?'missing_destination':'inspect_handler_and_backend'});
  }
 }ts.forEachChild(node,visit);}visit(source);
}
for(const file of await files(path.join(root,'apps/api/src/modules'))){if(!file.endsWith('.ts'))continue;const text=await readFile(file,'utf8');for(const m of text.matchAll(/router\.(get|post|put|patch|delete)\(['"]([^'"]+)['"]/g))routes.push({file:relative(file),method:m[1].toUpperCase(),path:'/api/v1'+m[2]});}
const report={scope:'static_only_not_acceptance',modules,controls,routes};const output=path.join(root,'docs/testing/evidencias/2026-12-05-cobertura-integral');await mkdir(output,{recursive:true});
await writeFile(path.join(output,'inventario.json'),JSON.stringify(report,null,2)+'\n');
const md=['# Inventario estático integral','', 'No ejecuta aplicaciones ni servicios. Un handler o una ruta no acreditan persistencia, montaje ni aceptación remota.','',`Controles JSX: ${controls.length}. Declaraciones de rutas: ${routes.length}.`,'','## Módulos y todos sus archivos',''];
for(const module of modules){md.push(`### ${module.module}`,'',...module.files.map(f=>`- ${f.path}: ${f.kind}`),'');}
md.push('## Declaraciones de rutas','',...routes.map(x=>`- ${x.method} ${x.path} — ${x.file}`),'','## Controles','', '| Archivo:línea | Tipo | Eventos | Destino | Revisión |','| --- | --- | --- | --- | --- |',...controls.map(c=>`| ${c.file}:${c.line} | ${c.tag} | ${c.events.join(', ')} | ${c.hasDestination} | ${c.review} |`));
await writeFile(path.join(output,'inventario.md'),md.join('\n')+'\n');console.info(`STATIC_AUDIT modules=${modules.length}; controls=${controls.length}; routeDeclarations=${routes.length}; remoteExecuted=false`);
