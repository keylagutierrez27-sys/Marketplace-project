// Closed scalar schema. Never serialize an Error or an incoming IPC object.
const signals=new Set(['SIGTERM','SIGKILL','SIGINT','SIGABRT','SIGSEGV','SIGBREAK','SIGHUP']);
const origins=new Set(['miniflare_initialization','miniflare_set_options','miniflare_dispose','wrangler_child_kill_unknown_context',
  'harness_cleanup','supervision_cancellation','k6_timeout','output_limit','unobserved']);
export const terminationOrigin=value=>origins.has(value)?value:null;
export function exitDetails(code,signal){
  const exitCode=Number.isInteger(code)&&code>=-2147483648&&code<=4294967295?code:null;
  const cleanSignal=signal==null?null:signals.has(signal)?signal:'unknown_signal';
  return {exitCode,signal:cleanSignal,errorCategory:cleanSignal?'process_signaled':exitCode===0?'process_exit_zero':exitCode!==null?'process_exit_nonzero':'exit_details_unavailable'};
}
export function processErrorDetails(error){
  return {exitCode:null,signal:null,errorCategory:error?.code==='ENOENT'?'spawn_not_found':['EACCES','EPERM'].includes(error?.code)?'spawn_permission_denied':'process_error_unclassified'};
}
export function killErrorDetails(error){
  return {exitCode:null,signal:null,errorCategory:['EACCES','EPERM'].includes(error?.code)?'kill_permission_denied':error?.code==='ESRCH'?'kill_target_missing':'kill_error_unclassified'};
}
const events=new Set(['observer_ready','runtime_spawned','runtime_error','runtime_exited','wrangler_ready_log','wrangler_exited','wrangler_error',
  'proxy_paused','play_requested','play_acknowledged','proxy_control_failed','supervision_failed','k6_started','k6_returned','cleanup_started',
  'termination_requested','termination_request_accepted','termination_request_rejected','lifecycle_operation_started','lifecycle_operation_finished','lifecycle_operation_failed',
  'update_started','update_completed','update_failed','runtime_ready','runtime_ready_failed','stale_play_ignored','expected_runtime_exit','bundle_event_received','bundle_event_classified']);
const categories=new Set(['process_signaled','process_exit_zero','process_exit_nonzero','exit_details_unavailable','spawn_not_found','spawn_permission_denied','process_error_unclassified',
  'local_wrangler_exited','local_wrangler_error','local_observer_unavailable','local_runtime_unidentified','local_runtime_identity_mismatch','local_runtime_restarted',
  'local_proxy_exited','local_proxy_error','local_worker_exited','local_worker_error','local_proxy_readiness_lost','local_proxy_control_failed','local_proxy_not_alive',
  'local_proxy_play_missing','local_preparation_timeout','termination_requested','kill_request_accepted','kill_request_rejected',
  'forced_tree_cleanup_requested','lifecycle_operation_started','lifecycle_operation_finished','lifecycle_operation_failed',
  'kill_permission_denied','kill_target_missing','kill_error_unclassified','local_startup_update_limit','local_update_during_load','local_update_after_ack','local_update_invalid',
  'local_startup_update_failed','local_startup_replacement_timeout','local_generation_mismatch','local_play_before_worker_ready','local_unexpected_termination_request','local_unexpected_bundle_producer','local_frozen_input_changed','local_frozen_input_unreadable']);
export function runtimeEvent(stage,event,details={}){
  if(!events.has(event))return null;
  return {stage:['preparation','load','cleanup'].includes(stage)?stage:'preparation',event,
    role:['proxy','worker','wrangler','supervisor','k6','unknown'].includes(details.role)?details.role:'supervisor',
    ordinal:Number.isInteger(details.id)&&details.id>0?details.id:null,
    exitCode:Number.isInteger(details.exitCode)&&details.exitCode>=-2147483648&&details.exitCode<=4294967295?details.exitCode:null,
    signal:details.signal==null?null:signals.has(details.signal)?details.signal:'unknown_signal',
    errorCategory:categories.has(details.errorCategory)?details.errorCategory:null,
    terminationOrigin:terminationOrigin(details.terminationOrigin),
    generation:Number.isInteger(details.generation)&&details.generation>=0&&details.generation<=1000000?details.generation:null,
    ...bundleDiagnostic(details,event==='bundle_event_received'||event==='bundle_event_classified')};
}
export function bundleDiagnostic(value={},full=false){
  const number=v=>Number.isInteger(v)&&v>0&&v<=1000000?v:null;
  const event=number(value.bundleEventOrdinal);if(!full)return event?{bundleEventOrdinal:event}:{};
  const one=(key,allowed)=>allowed.includes(value[key])?value[key]:null;
  return {bundleEventOrdinal:event,bundleOrdinal:number(value.bundleOrdinal),configurationOrdinal:number(value.configurationOrdinal),
    bundlePhase:one('bundlePhase',['received','construct','set_options']),bundleProducer:one('bundleProducer',['custom_build','bundle_callback','asset_refresh','unknown']),
    deliveryRelation:one('deliveryRelation',['repeated_delivery','first_delivery','not_observed']),
    entrySourceRelation:one('entrySourceRelation',['first','same','changed','unavailable']),moduleSourceRelation:one('moduleSourceRelation',['first','same','changed','unavailable']),
    publicConfigRelation:one('publicConfigRelation',['first','same','changed','unavailable']),
    bundleClassification:one('bundleClassification',['repeated_event_identity','first_observation','changed_bundle_payload','public_configuration_changed','reused_bundle_reference','same_visible_payload_new_reference','new_reference_unclassified_payload']),
    configurationFullyCompared:false};
}
