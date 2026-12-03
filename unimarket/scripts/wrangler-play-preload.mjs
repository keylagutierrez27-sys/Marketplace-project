// Loaded only in the owned Wrangler child, never in the deployable Worker.
import Module from 'node:module';
import childProcess from 'node:child_process';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {installRuntimeObserver} from './wrangler-runtime-observer.mjs';
import {instrumentControlEnqueue,generationHook} from './wrangler-control-generation.mjs';
import {instrumentBundleEvents,bundleHook} from './wrangler-bundle-observer.mjs';
import {instrumentFrozenWorker} from './frozen-worker-inputs.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const token=process.env.UNIMARKET_LOCAL_OBSERVER_NONCE;
const send=message=>{if(process.connected)process.send?.({type:'unimarket-lifecycle-v1',token,...message},()=>{});};
try{
  if(!token||!process.send)throw new Error();
  const pin=JSON.parse(readFileSync(new URL('./wrangler-observer-pin.json',import.meta.url),'utf8'));
  for(const [name,version] of [['wrangler',pin.wranglerVersion],['miniflare',pin.miniflareVersion]])
    if(JSON.parse(readFileSync(path.join(root,'node_modules',name,'package.json'),'utf8')).version!==version)throw new Error();
  for(const [file,hash] of Object.entries(pin.files))if(createHash('sha256').update(readFileSync(path.join(root,file))).digest('hex')!==hash)throw new Error();
  const observer=installRuntimeObserver({Module,childProcess,send});
  globalThis[generationHook]=observer.tagControlMessage;
  globalThis[bundleHook]=observer.bundleObserver;
  const extension=Module._extensions['.js'];
  const cliFile=path.join(root,'node_modules/wrangler/wrangler-dist/cli.js');
  Module._extensions['.js']=function(module,filename){
    if(path.resolve(filename)===path.resolve(cliFile))return module._compile(instrumentControlEnqueue(instrumentBundleEvents(instrumentFrozenWorker(readFileSync(filename,'utf8')))),filename);
    return extension(module,filename);
  };
}catch{send({event:'observer_unsupported',id:0,role:'unknown'});process.exitCode=1;throw new Error('LOCAL_OBSERVER_UNAVAILABLE');}
