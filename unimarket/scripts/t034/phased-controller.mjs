import { randomUUID } from 'node:crypto';
import { ensure, CASES, isUuid } from './journal.mjs';
import { validateAccount } from './reconcile-contract.mjs';
import { phaseSqlBundle } from './phased-sql.mjs';
import { executePreflight } from '../t034-rls-preflight.mjs';
const actors=['A','B','C','D','E'];
const productActors={P_A:'A',P_H:'A',P_B:'B',P_D:'D',P_N:'A'};
const requestProducts={R_A:'P_A',R_R:'P_A',R_H:'P_H',R_N:'P_A'};
const eq=(a,b)=>JSON.stringify([...a].sort())===JSON.stringify([...b].sort());
const values=alias=>({title:`T034 ${alias}`,description:'Publicación sintética de comprobación',category:'Prueba',
  price_amount:alias==='P_N'?'1.230':'1.23',condition_description:'Prueba sintética'});
const one=r=>{ensure(r.status===201,'fixture_write_rejected');const row=Array.isArray(r.data)?r.data[0]:r.data;
  ensure(row&&isUuid(row.id)&&(!Array.isArray(r.data)||r.data.length===1),'fixture_response_uncertain');return row;};
export function validateInventory(m,inv,{technical=false,beforeCases=true,members=true}={}){
  ensure(inv&&['members','products','requests'].every(k=>Array.isArray(inv[k])),'inventory_invalid');
  ensure(Object.values(m.unexpected).every(v=>v.length===0),'unexpected_resources');
  if(members){ensure(inv.members.length===4&&eq(inv.members.map(r=>r.user_id),actors.slice(0,4).map(a=>m.users[a].id)),'inventory_mismatch');
    for(const a of actors.slice(0,4))ensure(inv.members.find(r=>r.user_id===m.users[a].id).enabled===(a!=='D'||!technical),'inventory_mismatch');}
  else ensure(inv.members.length===0,'inventory_mismatch');
  ensure(eq(inv.products.map(r=>r.id),Object.values(m.products).map(r=>r.id))&&eq(inv.requests.map(r=>r.id),Object.values(m.requests).map(r=>r.id)),'unexpected_resources');
  for(const [alias,rec]of Object.entries(m.products)){
    const r=inv.products.find(r=>r.id===rec.id),v=values(alias);
    ensure(r.owner_id===m.users[productActors[alias]].id&&r.title===v.title&&r.description===v.description&&r.category===v.category
      &&r.condition_description===v.condition_description&&Number(r.price_amount)===1.23&&typeof r.created_at==='string'&&Number.isFinite(Date.parse(r.created_at)),'fixture_identity_mismatch');
    ensure(r.is_available===!(technical&&alias==='P_H'),'inventory_mismatch');
  }
  for(const [alias,rec]of Object.entries(m.requests)){
    const r=inv.requests.find(r=>r.id===rec.id);
    ensure(r.buyer_id===m.users.B.id&&r.seller_id===m.users.A.id&&r.product_id===m.products[requestProducts[alias]].id
      &&r.idempotency_key===m.attempts[alias]&&typeof r.created_at==='string'&&Number.isFinite(Date.parse(r.created_at)),'fixture_identity_mismatch');
    if(beforeCases)ensure(r.status==='pending'&&r.decided_at===null,'inventory_mismatch');
    else {
      ensure(['pending','accepted','rejected'].includes(r.status),'inventory_mismatch');
      ensure(r.status==='pending'?r.decided_at===null:typeof r.decided_at==='string'&&Number.isFinite(Date.parse(r.decided_at)),'inventory_mismatch');
      if(m.cases.F10==='observed')ensure(r.status===({R_A:'accepted',R_R:'rejected'}[alias]??'pending'),'inventory_mismatch');
    }
  }
  return inv;
}
const empty=inv=>inv&&['members','products','requests'].every(k=>Array.isArray(inv[k])&&inv[k].length===0);
function cleanupSnapshot(m,s,inv){
  // Cleanup data state is not proof that the pre-disable JWT was retained/tested.
  const prior=s.cleanupSnapshot??(s.artifacts['cleanup.sql']?(s.verified.technical?'after_technical':'before_technical'):null);
  if(empty(inv))return prior??'empty';
  let snapshot=prior;
  if(!snapshot){
    const ph=m.products.P_H?inv.products?.find(r=>r.id===m.products.P_H.id):null;
    const memberD=inv.members?.find(r=>r.user_id===m.users.D.id);
    const before=(!ph||ph.is_available===true)&&memberD?.enabled===true;
    const after=ph?.is_available===false&&memberD?.enabled===false;
    ensure(before||after,'cleanup_snapshot_mismatch');snapshot=after?'after_technical':'before_technical';
  }
  ensure(snapshot!=='empty'&&(!s.verified.technical||snapshot==='after_technical'),'cleanup_snapshot_mismatch');
  validateInventory(m,inv,{technical:snapshot==='after_technical',beforeCases:false});return snapshot;
}
export async function advancePhased({journal:j,driver:d,action='continue',passwords={},runCases=executePreflight,uuid=randomUUID,waitForTechnical=null}){
  const m=j.manifest,s=j.state;
  let preDisableSessionsRetained=false;
  const save=()=>j.save();
  const boundary=async phase=>{m.phase=phase;d.setPhase(phase);await save();await d.verifyTarget();};
  const accounts=async({login=false,allowPlanned=false}={})=>{
    for(const a of actors){
      await boundary(m.phase);const u=await d.inspectAccount(a);
      if(m.users[a].state==='planned'&&allowPlanned){ensure(u===null,'identity_mismatch');continue;}
      ensure(u,'identity_mismatch');validateAccount(m,a,u);
      if(login){ensure(typeof passwords[a]==='string'&&passwords[a].length>0,'missing_synthetic_password');
        await d.login(a,`${a.toLowerCase()}.t034.${m.run}@example.com`,passwords[a]);}
    }
  };
  const bundle=async kind=>{const b=phaseSqlBundle(m,kind,{expectEmpty:kind==='cleanup'&&s.cleanupSnapshot==='empty'});await j.bundle(`${kind}.sql`,b.sql);await j.bundle(`${kind}-verify.sql`,b.verify);};
  const paused=()=>{const prefix={members_wait:'members',technical_wait:'technical',business_wait:'cleanup'}[s.stage];return {
    category:'awaiting_sql_editor',stage:s.stage,runPreserved:true,lockReleased:false,
    accountsCreated:Object.values(m.users).filter(u=>u.state==='created').length,
    registeredMembers:m.members.length,registeredProducts:Object.keys(m.products).length,registeredRequests:Object.keys(m.requests).length,
    sqlFilesReady:!!prefix&&!!s.artifacts[`${prefix}.sql`]&&!!s.artifacts[`${prefix}-verify.sql`],cases:{...m.cases}};};
  const validateRecorded=async(technical=false,beforeCases=true)=>validateInventory(m,await d.inventory(),{technical,beforeCases});
  try{
    ensure(m.version===2&&s.stage!=='completed'&&m.cleanup!=='complete','closed_run');
    ensure(['continue','cleanup','auth-only'].includes(action),'phase_action_invalid');
    await boundary(['business_wait','auth_ready','auth_cleaning','blocked'].includes(s.stage)||action==='cleanup'?'cleanup':'preparation');
    if(action==='cleanup'){
      ensure(!['accounts','auth_ready','auth_cleaning'].includes(s.stage),'phase_action_invalid');await accounts();
      // A missing ID or uncertain POST cannot be guessed or expanded into the cleanup set.
      if(m.pending&&/^(product_|request_|account_)/.test(m.pending))ensure(false,'uncertain_write_requires_reconciliation');
      const inv=await d.inventory();s.cleanupSnapshot=cleanupSnapshot(m,s,inv);
      s.stage='business_wait';m.pending='delete_business';await save();await bundle('cleanup');return paused();
    }
    if(action==='auth-only'){
      ensure(['auth_ready','auth_cleaning'].includes(s.stage)&&s.verified.business,'business_absence_unconfirmed');
      await j.verifyBundles('cleanup');ensure(empty(await d.inventory()),'business_resources_present');
      // Preserve a later uncertain delete while earlier, already absent accounts are processed.
      const uncertainDelete=/^delete_user_([A-E])$/.exec(m.pending??'')?.[1];
      // Confirm every identity before deleting the first; allow absent only for a recorded delete.
      for(const a of actors){const u=await d.inspectAccount(a);
        if(u){ensure(m.users[a].state==='created','identity_mismatch');validateAccount(m,a,u);}
        else ensure(m.users[a].state==='deleted'||uncertainDelete===a,'identity_mismatch');}
      s.stage='auth_cleaning';await save();
      for(const a of actors){
        await boundary('cleanup');ensure(empty(await d.inventory()),'business_resources_present');
        const u=await d.inspectAccount(a);
        if(u){ensure(m.users[a].state==='created','identity_mismatch');validateAccount(m,a,u);
          m.pending=`delete_user_${a}`;await save();await d.deleteAccount(a);ensure(await d.inspectAccount(a)===null,'absence_not_confirmed');}
        else ensure(m.users[a].state==='deleted'||uncertainDelete===a,'identity_mismatch');
        m.users[a].state='deleted';if(m.pending===`delete_user_${a}`)m.pending=null;await save();
      }
      await boundary('cleanup');ensure(empty(await d.inventory()),'business_resources_present');
      for(const a of actors)ensure(await d.inspectAccount(a)===null,'absence_not_confirmed');
      const passed=Object.values(m.cases).every(v=>v==='observed');
      if(passed)for(const id of CASES)m.cases[id]='passed';
      m.outcome=passed?'passed':'aborted_clean';m.cleanup='complete';m.phase='completed';m.pending=null;
      m.closure={accountsAbsenceVerified:5};s.stage='completed';await j.finish();
      return {category:passed?'passed':'aborted_clean',stage:'completed',accountsAbsenceVerified:5,lockReleased:true,cases:{...m.cases}};
    }
    ensure(!['auth_ready','auth_cleaning','blocked','cases_running'].includes(s.stage),'phase_requires_review');
    if(s.stage==='accounts'){
      ensure(Object.values(m.cases).every(v=>v==='not_run'),'phase_requires_review');
      // Before creating any account, require empty business data and absent planned IDs.
      if(actors.every(a=>m.users[a].state==='planned'))await d.ensureEmpty();
      ensure(empty(await d.inventory()),'unexpected_resources');
      for(const a of actors){
        await boundary('preparation');const row=m.users[a];let u=await d.inspectAccount(a);
        if(row.state==='planned'){
          ensure(u===null,'identity_mismatch');ensure(typeof passwords[a]==='string'&&passwords[a].length>0,'missing_synthetic_password');
          row.state='inflight';m.pending=`account_${a}`;await save();
          await d.createAccount(a,row.id,`${a.toLowerCase()}.t034.${m.run}@example.com`,passwords[a]);u=await d.inspectAccount(a);
        }
        ensure(u,'uncertain_account_requires_reconciliation');validateAccount(m,a,u);row.state='created';m.pending=null;await save();
      }
      ensure(empty(await d.inventory()),'unexpected_resources');
      s.stage='members_wait';m.outcome='pending';m.pending='members';await save();await bundle('members');return paused();
    }
    if(s.stage==='members_wait'){
      await accounts();await bundle('members');await j.verifyBundles('members');const inv=await d.inventory();
      if(empty(inv))return paused();
      validateInventory(m,inv);ensure(Object.keys(m.products).length===0&&Object.keys(m.requests).length===0,'phase_state_invalid');
      m.members=actors.slice(0,4).map(a=>m.users[a].id);m.pending=null;m.outcome='pending';s.verified.members=true;s.stage='fixtures';await save();
    }
    if(s.stage==='fixtures'){
      ensure(s.verified.members&&Object.values(m.cases).every(v=>v==='not_run'),'phase_requires_review');
      await accounts({login:true});await d.startApi();
      const reconcilePending=async()=>{
        if(!m.pending)return;const product=/^product_(P_[ABHD])$/.exec(m.pending),request=/^request_(R_[ARH])$/.exec(m.pending);
        ensure(product?m.products[product[1]]:request?m.requests[request[1]]:false,'uncertain_write_requires_reconciliation');
        await validateRecorded();m.pending=null;await save();
      };
      await reconcilePending();await validateRecorded();
      for(const [alias,actor,channel]of [['P_A','A','api'],['P_H','A','api'],['P_B','B','data'],['P_D','D','data']]){
        if(m.products[alias])continue;
        await boundary('preparation');await validateRecorded();m.pending=`product_${alias}`;await save();
        const response=channel==='api'?await d.api(actor,'/products',{method:'POST',body:values(alias)}):await d.rest(actor,'unimarket_products',{method:'POST',body:values(alias)});
        const row=one(response);ensure(!Object.values(m.products).some(r=>r.id===row.id),'fixture_response_uncertain');
        m.products[alias]={id:row.id,actor,channel};await save();await validateRecorded();m.pending=null;await save();
      }
      for(const [alias,product,channel]of [['R_A','P_A','api'],['R_R','P_A','data'],['R_H','P_H','api']]){
        if(m.requests[alias])continue;
        await boundary('preparation');await validateRecorded();ensure(!m.attempts[alias],'uncertain_write_requires_reconciliation');
        m.attempts[alias]=uuid();m.pending=`request_${alias}`;await save();
        const body={product_id:m.products[product].id,idempotency_key:m.attempts[alias]};
        const response=channel==='api'?await d.api('B','/requests',{method:'POST',body}):await d.rest('B','unimarket_purchase_requests',{method:'POST',body});
        const row=one(response);ensure(!Object.values(m.requests).some(r=>r.id===row.id),'fixture_response_uncertain');
        m.requests[alias]={id:row.id,actor:'B',channel};await save();await validateRecorded();m.pending=null;await save();
      }
      s.stage='technical_wait';m.pending='technical';await save();await bundle('technical');return paused();
    }
    if(s.stage==='technical_wait'){
      await accounts();await bundle('technical');await j.verifyBundles('technical');const inv=await d.inventory();
      const hidden=inv.products?.find(r=>r.id===m.products.P_H.id)?.is_available===false;
      const disabled=inv.members?.find(r=>r.user_id===m.users.D.id)?.enabled===false;
      ensure(!hidden&&!disabled,'pre_disable_session_lost');validateInventory(m,inv);
      if(!waitForTechnical)return paused();
      await accounts({login:true});preDisableSessionsRetained=true;
      await waitForTechnical(j); // local handshake; credentials/JWT stay only in this process
      await boundary('preparation');await accounts();const changed=await d.inventory();
      ensure(changed.products?.find(r=>r.id===m.products.P_H.id)?.is_available===false
        &&changed.members?.find(r=>r.user_id===m.users.D.id)?.enabled===false,'technical_change_not_confirmed');
      validateInventory(m,changed,{technical:true});
      const identity=await d.identity('D');ensure(identity.status===200&&identity.data?.id===m.users.D.id,'pre_disable_session_expired');
      s.verified.technical=true;s.stage='cases_ready';m.pending=null;await save();
    }
    if(s.stage==='cases_ready'){
      ensure(s.verified.members&&s.verified.technical&&Object.values(m.cases).every(v=>v==='not_run'),'phase_requires_review');
      ensure(preDisableSessionsRetained,'pre_disable_session_lost');
      await accounts();const inv=await validateRecorded(true);await d.startApi();
      s.stage='cases_running';await save();
      const result=await runCases({driver:d,manifest:m,journal:j,functionalOnly:inv});
      ensure(result.category==='cases_observed'&&Object.values(m.cases).every(v=>v==='observed'),'functional_cases_failed');
      s.cleanupSnapshot='after_technical';s.stage='business_wait';m.phase='cleanup';m.pending='delete_business';await save();await bundle('cleanup');return paused();
    }
    if(s.stage==='business_wait'){
      await accounts();await bundle('cleanup');await j.verifyBundles('cleanup');const inv=await d.inventory();
      if(!empty(inv)){cleanupSnapshot(m,s,inv);return paused();}
      s.verified.business=true;s.stage='auth_ready';m.cleanup='business_deleted';m.pending=null;await save();
      return {category:'ready_auth_only',stage:s.stage,lockReleased:false};
    }
    ensure(false,'phase_action_invalid');
  }catch(error){
    const safe=new Set(['closed_run','phase_action_invalid','identity_mismatch','missing_synthetic_password','inventory_invalid','inventory_mismatch','unexpected_resources',
      'fixture_identity_mismatch','fixture_write_rejected','fixture_response_uncertain','uncertain_account_requires_reconciliation','uncertain_write_requires_reconciliation',
      'phase_state_invalid','phase_requires_review','business_absence_unconfirmed','business_resources_present','absence_not_confirmed','sql_artifact_changed',
      'functional_cases_failed','target_mismatch','inventory_visibility_unconfirmed','manual_sql_required','count_mismatch','cleanup_partial',
      'pre_disable_session_lost','pre_disable_session_expired','technical_change_not_confirmed','technical_wait_timeout','technical_signal_invalid','cleanup_snapshot_mismatch']);
    const category=safe.has(error?.category)?error.category:'phase_execution_failed';
    if(s.stage==='cases_running')s.stage='blocked';m.outcome='failed';await save();
    return {category,stage:s.stage,lockReleased:false,cases:{...m.cases}};
  }finally{for(const a of Object.keys(passwords))passwords[a]=null;await d.close();}
}
