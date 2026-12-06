import type {RequestHandler} from 'express';

export function readDevelopmentCors(env: Record<string,string|undefined>): readonly string[] {
  const value=env.UNIMARKET_DEV_CORS_ORIGINS?.trim();
  if(!value)return [];
  if(env.UNIMARKET_DEPLOYMENT_ENV!=='development')throw new Error('UNIMARKET_DEV_CORS_ORIGINS requiere UNIMARKET_DEPLOYMENT_ENV=development.');
  const items=value.split(',').map(x=>x.trim());
  if(items.length!==1||items[0]!=='http://127.0.0.1:5173')throw new Error('UNIMARKET_DEV_CORS_ORIGINS no válido para el origen de desarrollo autorizado.');
  for(const origin of items){
    try{
      const url=new URL(origin);
      if(!['http:','https:'].includes(url.protocol)||!['127.0.0.1','localhost','[::1]'].includes(url.hostname)||!url.port||url.origin!==origin||url.username||url.password||url.search||url.hash)throw new Error();
    }catch{throw new Error('UNIMARKET_DEV_CORS_ORIGINS requiere orígenes loopback exactos, con puerto y sin rutas.');}
  }
  return Object.freeze([...new Set(items)]);
}

export function developmentCors(origins: readonly string[]): RequestHandler {
  // Validate even callers that bypass the environment reader.
  const allowed=new Set(readDevelopmentCors({UNIMARKET_DEPLOYMENT_ENV:'development',UNIMARKET_DEV_CORS_ORIGINS:origins.join(',')}));
  return (request,response,next)=>{
    const origin=request.get('Origin');
    if(!origin||!allowed.size){next();return;}
    response.vary('Origin');
    // Preserve the existing same-host application behind Railway TLS termination.
    // No ACAO is emitted here: this is not permission for a cross-origin read.
    try{if(new URL(origin).host===request.get('host')){next();return;}}catch{/* Deny malformed origins below. */}
    const deny=()=>{response.status(403).json({error:{code:'forbidden'}});};
    if(!allowed.has(origin)){deny();return;}
    if(request.method==='OPTIONS'){
      response.vary('Access-Control-Request-Method');response.vary('Access-Control-Request-Headers');
      const method=request.get('Access-Control-Request-Method');
      const headers=(request.get('Access-Control-Request-Headers')??'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean);
      if(!method||!['GET','HEAD','POST','PATCH'].includes(method)||headers.some(x=>!['authorization','content-type'].includes(x))){deny();return;}
      response.set('Access-Control-Allow-Origin',origin);
      response.set('Access-Control-Allow-Methods','GET, HEAD, POST, PATCH');
      response.set('Access-Control-Allow-Headers','Authorization, Content-Type');
      response.status(204).end();return;
    }
    response.set('Access-Control-Allow-Origin',origin);
    // credentials: omit in the existing API client; never enable cookie credentials.
    next();
  };
}
