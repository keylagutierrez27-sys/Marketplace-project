// Real Wrangler dev, local-only. Public technical routes only; no provider calls.
import { spawn, spawnSync } from 'node:child_process';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { fileURLToPath,pathToFileURL } from 'node:url';
import { randomUUID } from 'node:crypto';
import { createServer } from 'node:net';
import { request as localRequest } from 'node:http';
import { build } from 'esbuild';
import { localProductId, syntheticCatalogPayload } from '../tests/load/worker-local-policy.mjs';
import path from 'node:path';
import { localK6Metrics,localK6BudgetConfirmed,localK6SetupDiagnostic,localK6IterationDiagnostic,localK6AbortCategory } from './local-k6-summary.mjs';
import {WorkerLifecycle,runSupervisedK6} from './worker-lifecycle.mjs';
import {maxInitialUpdates} from './local-startup-policy.mjs';
import {monitorFrozenInputs} from './frozen-worker-inputs.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const argumentsPassed=process.argv.slice(2);
const preview=argumentsPassed.length===1&&argumentsPassed[0]==='--benchmark-preview';
const nativeLoad=argumentsPassed.length===2&&argumentsPassed[0]==='--benchmark-k6'&&path.isAbsolute(argumentsPassed[1])&&/^k6(?:\.exe)?$/i.test(path.basename(argumentsPassed[1]));
const prepareOnly=argumentsPassed.length===1&&argumentsPassed[0]==='--prepare-only';
if(argumentsPassed.length && !preview && !nativeLoad && !prepareOnly){console.error('LOCAL_WORKER_BLOCKED: unsupported_arguments');process.exit(2);}
const supervised=nativeLoad||prepareOnly;
const measurement=preview||supervised;
const directory = await mkdtemp(path.join(tmpdir(), 'unimarket-wrangler-smoke-'));
let child,k6Child,lifecycle,inputMonitor, logs = '', stage = 'local_setup', lastStatus=null, lastConnectionCode=null, boundPort=null;
let report = { scope:'wrangler-dev-local', deployed:false, providerContacted:false, rlsVerified:false };
const need = (value, category) => { if(!value) throw Object.assign(new Error(category),{category}); };
try {
  need(process.platform === 'win32','local_platform_not_supported');
  const metadata = JSON.parse(await readFile(path.join(root,'node_modules/wrangler/package.json'),'utf8'));
  need(metadata.version === '4.170.0','local_wrangler_version_mismatch');
  if(measurement){
    const document=JSON.parse(await readFile(path.join(root,'apps/api/generated/openapi.json'),'utf8'));
    const assets={};for(const name of ['swagger-ui.css','swagger-ui-bundle.js'])assets[name]=await readFile(path.join(root,'node_modules/swagger-ui-dist',name),'utf8');
    await build({absWorkingDir:root,entryPoints:['deploy/cloudflare/worker-local-measurement.ts'],outfile:path.join(directory,'application.mjs'),
      bundle:true,platform:'node',format:'esm',target:'es2023',external:['cloudflare:*'],logLevel:'silent',
      banner:{js:'import { createRequire } from "node:module"; const require = createRequire(import.meta.url);'},
      plugins:[{name:'local-measurement-docs',setup(builder){
        builder.onResolve({filter:/^t062:docs$/},()=>({path:'docs',namespace:'local-measurement'}));
        builder.onLoad({filter:/.*/,namespace:'local-measurement'},()=>({loader:'js',contents:`export const document=${JSON.stringify(document)};export const assets=${JSON.stringify(assets)};`}));
      }}]});
  }else await writeFile(path.join(directory,'application.mjs'),await readFile(path.join(root,'apps/api/dist-worker/index.mjs')));
  await writeFile(path.join(directory,'configuration.fixture'),'');
  // Populate the watched directory before Wrangler starts. No profile/config
  // writes after ACK: they could themselves provoke a new bundle callback.
  if(nativeLoad){
    for(const name of ['worker-local.k6.js','worker-local-policy.mjs'])await writeFile(path.join(directory,name),await readFile(path.join(root,'tests/load',name)));
    await writeFile(path.join(directory,'k6-config.json'),'{}');
  }
  await writeFile(path.join(directory,'wrangler.toml'),`name="unimarket-local-check"
main="application.mjs"
compatibility_date="2026-11-25"
compatibility_flags=["nodejs_compat"]
no_bundle=true
workers_dev=false
preview_urls=false
[vars]
SUPABASE_URL="${measurement?'https://worker.example.org':'https://no-provider.invalid'}"
SUPABASE_PUBLISHABLE_KEY="${measurement?'sb_publishable_local_smoke':'sb_publishable_local_check'}"
UNIMARKET_WEB_ORIGIN="https://unimarket-development.pages.dev"
${measurement?'UNIMARKET_LOCAL_MEASUREMENT="synthetic-only"':''}
`);
  const server = createServer();
  await new Promise((resolve,reject) => { server.once('error',reject);server.listen(0,'127.0.0.1',resolve); });
  const port = server.address().port;
  boundPort=port;
  await new Promise(resolve => server.close(resolve));
  const env = {};
  for(const name of ['PATH','Path','SystemRoot','WINDIR','ComSpec']) if(process.env[name]) env[name]=process.env[name];
  for(const name of ['HOME','USERPROFILE','APPDATA','LOCALAPPDATA','TEMP','TMP']) env[name]=directory;
  Object.assign(env,{WRANGLER_SEND_METRICS:'false',CI:'true',NO_COLOR:'1',CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV:'false'});
  const nonce=randomUUID();
  if(supervised){env.UNIMARKET_LOCAL_OBSERVER_NONCE=nonce;lifecycle=new WorkerLifecycle(nonce);}
  if(supervised)inputMonitor=await monitorFrozenInputs(directory,category=>lifecycle.fail(category));
  const entry=supervised?['--no-warnings','--import',pathToFileURL(path.join(root,'scripts/wrangler-play-preload.mjs')).href,path.join(root,'node_modules/wrangler/wrangler-dist/cli.js')]:[path.join(root,'node_modules/wrangler/bin/wrangler.js')];
  const args = [...entry,'dev','--local','--config',path.join(directory,'wrangler.toml'),
    '--env-file',path.join(directory,'configuration.fixture'),'--ip','127.0.0.1','--port',String(port),'--inspector-port','0',
    '--local-protocol','http','--log-level','info','--show-interactive-dev-session=false','--persist-to',path.join(directory,'state')];
  stage='wrangler_start';
  child=spawn(process.execPath,args,{cwd:directory,env,stdio:supervised?['ignore','pipe','pipe','ipc']:['ignore','pipe','pipe'],windowsHide:true});
  child.on('error',error=>lifecycle?.wranglerError(error));
  child.on('exit',(code,signal)=>lifecycle?.wranglerExit(code,signal));
  if(supervised)child.on('message',message=>lifecycle.message(message));
  const capture = value => { if(logs.length<1024*1024) logs+=value.toString('utf8');
    if(supervised&&logs.match(/Ready on http:\/\/127\.0\.0\.1:(\d+)/)?.[1]===String(port))lifecycle.logReady();};
  child.stdout.on('data',capture);child.stderr.on('data',capture);
  const origin='https://unimarket-development.pages.dev';
  // A literal loopback socket and agent:false prevent inherited proxy settings
  // from redirecting a health request outside the local test process.
  const call = (route,init={}) => new Promise((resolve,reject)=>{
    const request=localRequest({hostname:'127.0.0.1',port,path:route,method:init.method??'GET',headers:init.headers??{},agent:false},response=>{
      const data=[];response.on('data',part=>data.push(part));response.on('error',reject);
      response.on('end',()=>resolve(new Response(response.statusCode===204?null:Buffer.concat(data),{status:response.statusCode,headers:response.headers})));
    });
    const timer=setTimeout(()=>request.destroy(Object.assign(new Error('Local timeout'),{name:'TimeoutError'})),5000);
    request.on('error',reject);request.on('close',()=>clearTimeout(timer));request.end();
  });
  let ready=false;
  if(supervised){stage='proxy_play_preparation';await lifecycle.waitReady();lifecycle.assertReady();ready=true;}
  else{
  const deadline=Date.now()+35000;
  for(let i=0;i<120 && Date.now()<deadline;i++) {
    if(child.exitCode!==null) break;
    try { const response=await call('/api/v1/health');lastStatus=response.status;ready=response.status===200;void response.body?.cancel();if(ready)break; }
    catch(error){const code=error.cause?.code??error.code;lastConnectionCode=['ECONNREFUSED','ETIMEDOUT','ECONNRESET'].includes(code)?code:['TimeoutError','AbortError'].includes(error.name)?error.name:'local_connection_failed';}
    await new Promise(resolve=>setTimeout(resolve,250));
  }
  }
  need(ready,'local_worker_not_ready');stage='loopback_checks';
  if(prepareOnly){
    report={...report,status:'prepared-no-load',loopbackOnly:true,preparationOnly:true,measurementExecuted:false,readiness:'proxy-play-acknowledged',startupAcceptance:lifecycle.startupAcceptance()};
  }else{
  let checks=0;
  const expect = value => { need(value,'local_assertion_failed');checks++; };
  if(!supervised){
  const health=await call('/api/v1/health',{headers:{Origin:origin}});
  expect(health.status===200);expect(health.headers.get('Cache-Control')==='no-store');
  expect(health.headers.get('Access-Control-Allow-Origin')===origin);await health.body?.cancel();
  stage='cors_denied';const denied=await call('/api/v1/health',{headers:{Origin:'https://other.pages.dev'}});
  expect(denied.status===403);expect(!denied.headers.has('Access-Control-Allow-Origin'));await denied.body?.cancel();
  stage='cors_preflight';const options=await call('/api/v1/products',{method:'OPTIONS',headers:{Origin:origin,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'authorization,content-type'}});
  expect(options.status===204);expect(options.headers.get('Cache-Control')==='no-store');
  for(const route of ['/api/v1/session','/api/v1/requests']) {
    stage=route.endsWith('session')?'session_no_bearer':'requests_no_bearer';
    const response=await call(route);expect(response.status===401);expect(response.headers.get('Cache-Control')==='no-store');await response.body?.cancel();
  }
  for(const route of ['/api/docs','/api/openapi.json','/api/docs/assets/swagger-ui.css','/api/docs/assets/swagger-ui-bundle.js']) {
    stage=route.endsWith('.js')?'swagger_js':route.endsWith('.css')?'swagger_css':route.endsWith('.json')?'openapi':'swagger_html';
    const response=await call(route);expect(response.status===200);expect(response.headers.get('Cache-Control')==='no-store');await response.body?.cancel();
  }
  }
  report={...report,status:'passed-local-wrangler',wranglerVersion:metadata.version,checks,loopbackOnly:true,configurationSource:'synthetic-process-isolated'};
  if(measurement){
    if(!supervised){
    stage='synthetic_measurement_preflight';
    const marker=await (await call('/__local-measurement')).json();
    need(marker.scope==='synthetic-worker-local'&&marker.provider==='in-memory'&&marker.rlsVerified===false&&marker.syntheticProducts===1,'local_fixture_marker_invalid');
    const list=await call('/api/v1/products'),detail=await call('/api/v1/products/'+localProductId);
    need(list.status===200&&detail.status===200&&list.headers.get('Cache-Control')==='no-store'&&detail.headers.get('Cache-Control')==='no-store'
      &&syntheticCatalogPayload(await list.json(),false)&&syntheticCatalogPayload(await detail.json(),true),'local_fixture_contract_invalid');
    report={...report,status:'passed-local-measurement-fixture',provider:'in-memory-double',syntheticProducts:1,fixtureChecks:3,measurementExecuted:false};
    }
    if(nativeLoad){
      stage='native_k6_local';
      const loadEnv={...env,K6_NO_USAGE_REPORT:'true',K6_LOG_OUTPUT:'none',UNIMARKET_K6_LOCAL_BASE:`http://127.0.0.1:${port}/api/v1`};
      // Revalidate within the original deadline; no writes to the watched
      // directory between ACK and starting the one local k6 process.
      await lifecycle.waitReady();
      await inputMonitor.check();
      report.startupAcceptance=lifecycle.startupAcceptance();
      const run=await runSupervisedK6({guard:lifecycle,spawn,command:argumentsPassed[1],
        args:['run','--config',path.join(directory,'k6-config.json'),'--quiet','--no-color','--log-output=none','--new-machine-readable-summary=false',path.join(directory,'worker-local.k6.js')],
        options:{cwd:directory,env:loadEnv,windowsHide:true,stdio:['ignore','pipe','pipe']},onChild:value=>{k6Child=value;}});
      report.measurementExecuted=true;report.k6ExitCode=run.status;
      let summary;try{summary=JSON.parse(run.stdout.trim());}catch{}
      report.metrics=localK6Metrics(summary);
      report.setupDiagnostic=localK6SetupDiagnostic(summary);
      report.iterationDiagnostic=localK6IterationDiagnostic(summary);
      const duration=summary?.k6ReportedRunDurationMs;
      report.k6ReportedRunDurationMs=typeof duration==='number'&&Number.isFinite(duration)&&duration>=0?duration:null;
      report.timedWindowStarted=(report.metrics?.['http_reqs{scope:local-worker}']?.count??0)>0;
      await inputMonitor.check();
      need(!lifecycle.failure,lifecycle.failure??'local_update_invalid');
      need(!run.errorCategory&&run.status===0&&report.metrics,run.errorCategory??localK6AbortCategory(summary,run.status,report.timedWindowStarted));
      need(report.setupDiagnostic?.category==='marker_validated','local_k6_setup_unconfirmed');
      need(localK6BudgetConfirmed(report.metrics),'local_k6_budget_unconfirmed');
      report={...report,status:'passed-local-native-k6',provider:'in-memory-double',syntheticProducts:1,durationSeconds:10,maxTotalRequests:20,
        technicalChecksSkipped:'already-validated',readiness:'proxy-play-acknowledged-no-http-preflight'};
    }
  }
  }
}catch(error){report={...report,status:'blocked-or-failed-local',stage,category:error.category??'local_execution_failed',
  diagnostic:/certificate|TLS|SSL/i.test(logs)?'local_tls_configuration':/address already in use|EADDRINUSE/i.test(logs)?'local_port_in_use'
    :/Cannot find module|Module not found|ENOENT|Could not resolve/i.test(logs)?'local_dependency_missing'
    :/Unknown argument|ParseError|invalid.*config/i.test(logs)?'local_config_invalid'
    :/workerd|Miniflare|runtime/i.test(logs)?'local_runtime_startup':null,
  lastStatus,lastConnectionCode,childExitCode:child?.exitCode??null,logBytes:Buffer.byteLength(logs),
  runtimeReadyLogged:/Ready on http:\/\/127\.0\.0\.1:/.test(logs),
  runtimeReadyPortMatches:logs.match(/Ready on http:\/\/127\.0\.0\.1:(\d+)/)?.[1]===String(boundPort??''),
  errorType:['TypeError','Error','TimeoutError','AbortError'].includes(error.name)?error.name:null,
  errorCode:['ECONNRESET','ECONNREFUSED','ETIMEDOUT','EPIPE'].includes(error.code)?error.code:null,
  diagnosticCodes:[...new Set(logs.match(/\b(?:ERR_[A-Z_]+|[A-Z][A-Za-z]+Error)\b/g)??[])].slice(0,8)};process.exitCode=1;}
finally {
  inputMonitor?.stop();
  lifecycle?.finish();
  if(k6Child?.exitCode===null&&!k6Child.signalCode&&k6Child.pid){
    lifecycle?.note('termination_requested',{role:'k6',errorCategory:'forced_tree_cleanup_requested',terminationOrigin:'harness_cleanup'});
    const stopped=spawnSync(path.join(process.env.SystemRoot??'C:/Windows','System32/taskkill.exe'),['/PID',String(k6Child.pid),'/T','/F'],{windowsHide:true,encoding:'utf8',timeout:15000});
    if(stopped.status!==0){report.status='local_cleanup_unconfirmed';process.exitCode=1;}
  }
  if(child && child.exitCode===null && child.pid) {
    lifecycle?.note('termination_requested',{role:'wrangler',errorCategory:'forced_tree_cleanup_requested',terminationOrigin:'harness_cleanup'});
    // Only the process tree created above, never a named/global process kill.
    const killer=path.join(process.env.SystemRoot ?? 'C:/Windows','System32/taskkill.exe');
    const stopped=spawnSync(killer,['/PID',String(child.pid),'/T','/F'],{windowsHide:true,encoding:'utf8',timeout:15000});
    await Promise.race([new Promise(resolve=>child.once('exit',resolve)),new Promise(resolve=>setTimeout(resolve,1500))]);
    let alive=true;try{process.kill(child.pid,0);}catch(error){if(error.code==='ESRCH')alive=false;}
    if(stopped.status!==0 && alive && child.exitCode===null){report.status='local_cleanup_unconfirmed';report.cleanupExitCode=stopped.status;process.exitCode=1;}
  }
  if(path.dirname(path.resolve(directory))!==path.resolve(tmpdir())) throw new Error('local_cleanup_scope_invalid');
  await rm(directory,{recursive:true,force:true,maxRetries:5,retryDelay:200});
  if(lifecycle)report.supervision={playConfirmed:lifecycle.play,k6Started:lifecycle.started,category:lifecycle.failure,generation:lifecycle.generation,workerOrdinal:lifecycle.workerOrdinal,replacements:lifecycle.updateCount,maxInitialUpdates,events:[...lifecycle.events]};
  report.temporaryResourcesRemoved=true;logs='';console.info(JSON.stringify(report));
}
