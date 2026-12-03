// Local fixture only; never a deployable entry. Production build rejects it.
import provider from './local-supabase-double.mjs';
import { createWorkerHandler } from '../../spikes/t062-workers/application.ts';
import { withWebOriginCors } from './worker-cors.mjs';
const transport:typeof fetch=(input,init)=>provider.fetch(new Request(input,init));
const handler=withWebOriginCors(createWorkerHandler(transport));
let ready:Promise<void>|undefined;
export default { async fetch(request:Request,env:Record<string,unknown>,context:unknown){
  if(!['127.0.0.1','localhost'].includes(new URL(request.url).hostname) || env.UNIMARKET_LOCAL_MEASUREMENT!=='synthetic-only') {
    return new Response('Local fixture only',{status:503,headers:{'Cache-Control':'no-store'}});
  }
  ready??=(async()=>{
    await provider.fetch(new Request('https://test-control.example.org/reset'));
    const response=await provider.fetch(new Request('https://worker.example.org/rest/v1/unimarket_products',{method:'POST',headers:{
      apikey:'sb_publishable_local_smoke',Authorization:'Bearer local-a','Content-Type':'application/json'},
      body:JSON.stringify({title:'Producto sintético de medición local',description:'Solo memoria; sin Supabase',category:'Prueba',price_amount:'1.23',condition_description:'Sintético'})}));
    if(response.status!==201)throw new Error('Local fixture unavailable');
  })();
  await ready;
  if(new URL(request.url).pathname==='/__local-measurement')return Response.json({scope:'synthetic-worker-local',provider:'in-memory',syntheticProducts:1,rlsVerified:false},{headers:{'Cache-Control':'no-store'}});
  return handler.fetch(request,env,context);
} };
