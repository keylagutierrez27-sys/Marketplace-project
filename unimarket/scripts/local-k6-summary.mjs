// Only numeric local results; never return response bodies, URLs or logs.
export function localK6Metrics(summary){
  if(summary?.scope!=='local-worker-synthetic-only')return null;
  const result={};
  for(const name of ['http_req_duration{scope:local-worker}','http_reqs{scope:local-worker}','http_req_failed{scope:local-worker}','checks{scope:local-worker}','http_reqs','vus','vus_max']){
    if(summary.metrics?.[name])result[name]=Object.fromEntries(Object.entries(summary.metrics[name]).filter(([key,value])=>
      ['count','rate','min','max','med','p(95)','p(99)','value'].includes(key)&&typeof value==='number'&&Number.isFinite(value)));
  }
  return result;
}
export function localK6SetupDiagnostic(summary){
  if(summary?.scope!=='local-worker-synthetic-only')return null;
  const categoryCode=summary.metrics?.local_setup_category?.value;
  if(!Number.isInteger(categoryCode)||categoryCode<1||categoryCode>5)return null;
  const category=({1:'marker_transport_error',2:'marker_http_status',3:'marker_invalid_json',4:'marker_contract_mismatch',5:'marker_validated'})[categoryCode];
  const status=summary.metrics?.local_setup_http_status?.value,code=summary.metrics?.local_setup_transport_code?.value;
  return {stage:'setup',category,httpStatus:Number.isInteger(status)&&status>=0&&status<=599?status:null,
    transportCode:Number.isInteger(code)&&(code===0||code>=1000&&code<=1999)?code:null};
}
export function localK6IterationDiagnostic(summary){
  if(summary?.scope!=='local-worker-synthetic-only')return null;
  const categoryCode=summary.metrics?.local_iteration_category?.value;
  if(!Number.isInteger(categoryCode)||categoryCode<1||categoryCode>10)return null;
  const category=({1:'setup_validation_required',2:'vu_identity_invalid',3:'active_vu_limit',4:'execution_window_exceeded',
    5:'read_transport_error',6:'read_http_status',7:'read_invalid_json',8:'read_cache_policy_mismatch',9:'read_payload_mismatch',10:'read_validated'})[categoryCode];
  const status=summary.metrics?.local_iteration_http_status?.value,code=summary.metrics?.local_iteration_transport_code?.value;
  return {stage:'iteration',category,httpStatus:Number.isInteger(status)&&status>=0&&status<=599?status:null,
    transportCode:Number.isInteger(code)&&(code===0||code>=1000&&code<=1999)?code:null};
}
export function localK6AbortCategory(summary,exitCode,timedWindowStarted){
  if(exitCode!==108)return 'local_k6_run_failed';
  const iteration=localK6IterationDiagnostic(summary),setup=localK6SetupDiagnostic(summary);
  if(iteration&&iteration.category!=='read_validated')return iteration.category;
  if(setup&&setup.category!=='marker_validated')return setup.category;
  if(setup?.category==='marker_validated')return 'local_k6_post_setup_aborted';
  return timedWindowStarted?'local_k6_run_failed':'local_k6_setup_aborted';
}
export function localK6BudgetConfirmed(metrics){
  const total=metrics?.http_reqs?.count,measured=metrics?.['http_reqs{scope:local-worker}']?.count;
  return Number.isInteger(total)&&Number.isInteger(measured)&&measured>0&&measured<=19&&total===measured+1&&total<=20
    &&metrics.vus_max?.max===1&&metrics['checks{scope:local-worker}']?.rate===1&&metrics['http_req_failed{scope:local-worker}']?.rate===0;
}
