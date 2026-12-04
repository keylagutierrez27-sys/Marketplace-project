// Explicit manual frontend demo, loopback and an in-memory provider only.
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {offlineEnvironment} from './test-environment.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
if(process.argv.length!==3||!['--check','--serve'].includes(process.argv[2])){
  console.error('Usa --check o --serve.');process.exitCode=2;
}else if(process.argv[2]==='--check'){
  console.log(JSON.stringify({category:'synthetic_ui_demo_prepared',host:'127.0.0.1',port:5180,provider:'memory',remoteEnabled:false,environmentFilesRead:false}));
}else{
  const env={...offlineEnvironment(),UNIMARKET_ENV_SOURCE:'process',UNIMARKET_UI_DEMO:'synthetic'};
  const child=spawn(process.execPath,[fileURLToPath(new URL('../node_modules/vite/bin/vite.js',import.meta.url)),'--host','127.0.0.1','--port','5180','--strictPort','--clearScreen','false'],{
    cwd:new URL('../apps/web/',import.meta.url),env,windowsHide:true,stdio:'inherit',shell:false,
  });
  console.log('Demo sintética: http://127.0.0.1:5180 · memoria local, sin Supabase. Ctrl+C para cerrar.');
  for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>{if(!child.killed)child.kill();});
  child.once('error',()=>{console.error('No se pudo iniciar la demo local.');process.exitCode=1;});
  child.once('exit',code=>{process.exitCode=code??0;});
}
