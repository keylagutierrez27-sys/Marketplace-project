// Visible automated demo only: UI real, Auth/API intercepted by the existing suite.
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { offlineEnvironment } from './test-environment.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
export function presentationPlan(source=process.env){
  const env=offlineEnvironment(source);
  env.PLAYWRIGHT_CHANNEL=source.PLAYWRIGHT_CHANNEL||'msedge';
  return {program:process.execPath,args:[path.join(root,'node_modules/@playwright/test/cli.js'),'test','--config='+path.join(root,'playwright.config.ts'),
    'tests/e2e/offline/first-delivery-ui.spec.ts','--headed','--debug'],cwd:root,env};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
  if(process.argv.length!==2){console.error('DEMO_BLOCKED: argumentos no admitidos.');process.exitCode=2;}
  else{
    console.info('DEMO LOCAL AUTOMATIZADA: Auth y API simulados; no usa Supabase ni certifica RLS. Usa Resume en Playwright Inspector.');
    const plan=presentationPlan();
    const result=spawnSync(plan.program,plan.args,{cwd:plan.cwd,env:plan.env,stdio:'inherit',windowsHide:false});
    process.exitCode=result.status??1;
  }
}
