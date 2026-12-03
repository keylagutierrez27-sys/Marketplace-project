// Local diagnostic only. Never substitutes T058/T059 or a Supabase load test.
import http from 'k6/http';
import { check, sleep } from 'k6';
import exec from 'k6/execution';
import { Gauge } from 'k6/metrics';
import { localWorkerBase, localProductId, syntheticCatalogPayload } from './worker-local-policy.mjs';
const base = localWorkerBase(__ENV.UNIMARKET_K6_LOCAL_BASE);
if (__ENV.K6_NO_USAGE_REPORT !== 'true' || __ENV.K6_LOG_OUTPUT !== 'none') throw new Error('LOCAL_K6_BLOCKED: isolated_output_required');
if (['K6_OUT','K6_CLOUD_TOKEN','K6_HTTP_DEBUG','K6_SUMMARY_EXPORT','HTTP_PROXY','HTTPS_PROXY','ALL_PROXY','http_proxy','https_proxy','all_proxy'].some(name=>Boolean(__ENV[name]))) {
  throw new Error('LOCAL_K6_BLOCKED: external_output_or_proxy');
}
export const options = {
  scenarios: { local_worker: { executor:'constant-vus',vus:1,duration:'10s',gracefulStop:'2s' } },
  maxRedirects:0, summaryTrendStats:['min','med','max','p(95)','p(99)'],
  thresholds: {
    'checks{scope:local-worker}':['rate==1'],
    'http_req_failed{scope:local-worker}':['rate==0'],
    'http_reqs{scope:local-worker}':['count>0'],
    'http_req_duration{scope:local-worker}':['avg>=0'],
  },
};
// Fixed numeric codes only: 1 transport, 2 HTTP, 3 JSON, 4 contract, 5 valid.
const setupCategory=new Gauge('local_setup_category');
const setupStatus=new Gauge('local_setup_http_status');
const setupTransport=new Gauge('local_setup_transport_code');
function recordSetup(category,status=0,code=0){
  setupCategory.add(category);
  setupStatus.add(Number.isInteger(status)&&status>=0&&status<=599?status:0);
  setupTransport.add(Number.isInteger(code)&&code>=1000&&code<=1999?code:0);
}
export function setup() {
  let response;
  try{response=http.get(base.replace('/api/v1','')+'/__local-measurement', { redirects:0,timeout:'2s',tags:{scope:'setup',name:'local_fixture_marker'} });}
  catch{recordSetup(1);return exec.test.abort('LOCAL_K6_STOP: marker_transport_error');}
  if(!response||response.status===0){
    recordSetup(1,response?.status,response?.error_code);return exec.test.abort('LOCAL_K6_STOP: marker_transport_error');
  }
  if(response.status!==200){recordSetup(2,response.status,response.error_code);return exec.test.abort('LOCAL_K6_STOP: marker_http_status');}
  if(response.error_code){recordSetup(1,response.status,response.error_code);return exec.test.abort('LOCAL_K6_STOP: marker_transport_error');}
  let marker;
  try { marker=response.json(); }catch{recordSetup(3,response.status);return exec.test.abort('LOCAL_K6_STOP: marker_invalid_json');}
  if(marker?.scope!=='synthetic-worker-local' || marker?.provider!=='in-memory' || marker?.rlsVerified!==false || marker?.syntheticProducts!==1) {
    recordSetup(4,response.status);return exec.test.abort('LOCAL_K6_STOP: marker_contract_mismatch');
  }
  recordSetup(5,response.status);
  return {localFixtureValidated:true};
}
let sent=0;
// No messages, bodies or destinations are retained; only fixed codes.
const iterationCategory=new Gauge('local_iteration_category');
const iterationStatus=new Gauge('local_iteration_http_status');
const iterationTransport=new Gauge('local_iteration_transport_code');
function recordIteration(category,status=0,code=0){
  iterationCategory.add(category);
  iterationStatus.add(Number.isInteger(status)&&status>=0&&status<=599?status:0);
  iterationTransport.add(Number.isInteger(code)&&code>=1000&&code<=1999?code:0);
}
function rejectRead(category,name,response){
  recordIteration(category,response?.status,response?.error_code);
  check(false,{synthetic_read_contract:value=>value},{scope:'local-worker'});
  return exec.test.abort('LOCAL_K6_STOP: '+name);
}
export default function (setupData) {
  if(setupData?.localFixtureValidated!==true){recordIteration(1);return exec.test.abort('LOCAL_K6_STOP: setup_validation_required');}
  if(exec.vu.idInTest!==1){recordIteration(2);return exec.test.abort('LOCAL_K6_STOP: vu_identity_invalid');}
  if(exec.instance.vusActive>1){recordIteration(3);return exec.test.abort('LOCAL_K6_STOP: active_vu_limit');}
  if(Date.now()-exec.scenario.startTime>11000){recordIteration(4);return exec.test.abort('LOCAL_K6_STOP: execution_window_exceeded');}
  // One marker GET in setup + at most 19 measured GET = at most 20 in total.
  if(sent>=19){sleep(.5);return;}
  const detail=(sent++ % 5)===4;
  let response;
  try{response=http.get(base+'/products'+(detail?'/'+localProductId:''), {redirects:0,timeout:'2s',
    headers:{Accept:'application/json'},tags:{scope:'local-worker',name:detail?'local_detail':'local_list',route:detail?'detail':'list'}});}
  catch{return rejectRead(5,'read_transport_error');}
  if(!response||response.status===0)return rejectRead(5,'read_transport_error',response);
  if(response.status!==200)return rejectRead(6,'read_http_status',response);
  if(response.error_code)return rejectRead(5,'read_transport_error',response);
  let body;try{body=response.json();}catch{return rejectRead(7,'read_invalid_json',response);}
  if(!String(response.headers?.['Cache-Control']??response.headers?.['cache-control']??'').split(',').some(x=>x.trim()==='no-store'))return rejectRead(8,'read_cache_policy_mismatch',response);
  if(!syntheticCatalogPayload(body,detail))return rejectRead(9,'read_payload_mismatch',response);
  recordIteration(10,response.status);
  check(true,{synthetic_read_contract:value=>value},{scope:'local-worker'});
  sleep(.5);
}
export function handleSummary(data) {
  const metrics={};
  for(const name of ['http_req_duration{scope:local-worker}','http_reqs{scope:local-worker}','http_req_failed{scope:local-worker}','checks{scope:local-worker}','http_reqs','vus','vus_max','local_setup_category','local_setup_http_status','local_setup_transport_code','local_iteration_category','local_iteration_http_status','local_iteration_transport_code']){
    const values=data.metrics[name]?.values;
    if(values)metrics[name]=Object.fromEntries(Object.entries(values).filter(([key,value])=>['count','rate','min','max','med','p(95)','p(99)','value'].includes(key)&&typeof value==='number'&&Number.isFinite(value)));
  }
  const duration=data.state?.testRunDurationMs;
  return {stdout:JSON.stringify({scope:'local-worker-synthetic-only',vus:1,durationSeconds:10,maxMeasuredRequests:19,maxTotalRequests:20,
    k6ReportedRunDurationMs:typeof duration==='number'&&Number.isFinite(duration)&&duration>=0?duration:null,
    provider:'in-memory',supabaseContacted:false,rlsVerified:false,capacityClaim:false,metrics})+'\n'};
}
