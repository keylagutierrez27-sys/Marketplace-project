// Fixed read-only SQL + five fixed anonymous HTTP requests. No arbitrary commands.
import {spawnSync} from 'node:child_process';
import {check,MARKER} from './core.mjs';
const text=x=>Buffer.isBuffer(x)?x.toString('utf8'):typeof x==='string'?x:'';
export function createTransport({program,connection,workspace,password,key,queries,requestPlan,local,onAttempt=()=>{},run=spawnSync,fetcher=fetch,parent=process.env,projectRef}){
 const env={};for(const n of ['PATH','SystemRoot','WINDIR','ComSpec','PATHEXT'])if(parent[n])env[n]=parent[n];
 for(const n of ['HOME','USERPROFILE','APPDATA','LOCALAPPDATA','TEMP','TMP'])env[n]=workspace;
 Object.assign(env,connection.env,{PGPASSWORD:password});
 const safe=value=>{for(const secret of [password,key])check(!value.includes(secret)&&!value.includes(encodeURIComponent(secret)),'secret_detected');};
 let index=0,disposed=false;
 return {
  async read(name){
   check(!disposed&&['context','inventory'].includes(name)&&Object.hasOwn(queries,name),'read_failed');
   await local();const args=['db','query',`--remote=${connection.url}`,'--workdir',workspace,'--read-only','--output-format','json'];
   safe(args.join(' '));onAttempt();
   const r=run(program,args,{cwd:workspace,env,input:queries[name],encoding:'utf8',windowsHide:true,timeout:45000,maxBuffer:2*1024*1024});
   const out=text(r.stdout),err=text(r.stderr);safe(out);safe(err);
   if(r.error||r.status!==0){const t=out+'\n'+err;check(false,r.error?.code==='ETIMEDOUT'?'read_timeout':/certificate|hostname|TLS|SSL/i.test(t)?'tls_failure':/28P01|password authentication failed/i.test(t)?'authentication':/42501|permission denied/i.test(t)?'permissions':'read_failed');}
   let rows;try{rows=JSON.parse(out);}catch{check(false,'read_failed');}
   check(Array.isArray(rows)&&rows.length===1&&rows[0]&&typeof rows[0]==='object','read_failed');return rows[0];
  },
  async http(request){
   check(!disposed&&index<5&&JSON.stringify(request)===JSON.stringify(requestPlan[index]),'http_response_invalid');
   index++;await local();
   const url=new URL(`/rest/v1/unimarket_public_products`, `https://${projectRef}.supabase.co`);url.search=request.query;
   const headers={apikey:key,'Content-Type':'application/json',Prefer:'return=representation,count=exact'};
   onAttempt();
   try{
    const response=await fetcher(url,{method:request.method,headers,...(request.body?{body:JSON.stringify(request.body)}:{}),redirect:'error',cache:'no-store',signal:AbortSignal.timeout(20000)});
    // Bound the body in memory; never return or persist provider messages.
    const chunks=[];let size=0;
    if(response.body){for await(const part of response.body){size+=part.length;check(size<=1024*1024,'http_response_invalid');chunks.push(Buffer.from(part));}}
    const raw=Buffer.concat(chunks).toString('utf8');
    safe(raw);
    if(request.method==='HEAD')return {status:response.status,empty:raw.length===0,contentRange:response.headers.get('content-range')};
    let body;try{body=raw?JSON.parse(raw):null;}catch{check(false,'http_response_invalid');}
    return request.method==='GET'?{status:response.status,data:body}:{status:response.status,code:body?.code==='42501'?'42501':null,marker:body?.message===MARKER};
   }catch(e){if(e?.category)throw e;check(false,['TimeoutError','AbortError'].includes(e?.name)?'http_timeout':'http_connection');}
  },
  dispose(){disposed=true;for(const k of Object.keys(env))delete env[k];password='';key='';}
 };
}
