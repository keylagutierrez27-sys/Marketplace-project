// T063: local compiled artifact only. No deployment or live provider.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {localBrowserChannel} from './local-browser.mjs';
import {savePresentationCaptures} from './pages-presentation-captures.mjs';

const row=Object.freeze({id:'00000000-0000-4000-8000-000000000063',title:'Producto sintético para presentación',description:'Vista previa local sin proveedor real.',
  category:'Prueba',price_amount:'1.23',condition_description:'Sintético',created_at:'2026-12-03T12:00:00Z'});
export function previewFile(method,rawPath,files){
  if(!['GET','HEAD'].includes(method)||typeof rawPath!=='string'||rawPath.includes('?')||rawPath.includes('#'))return null;
  const name=rawPath==='/'?'index.html':rawPath.slice(1);
  return (name==='index.html'||/^assets\/[A-Za-z0-9_-]+-[A-Za-z0-9_-]{8,}\.(js|css|svg|png|webp|woff2)$/.test(name))&&Object.hasOwn(files,name)?name:null;
}
export function publicPreviewResponse(url,method,headers={}){
  if(headers.authorization||url.origin!=='https://api.example.org'||method!=='GET')return null;
  if(url.pathname==='/api/v1/products'&&[...url.searchParams.keys()].every(k=>k==='offset'||k==='limit'))return {items:[row],next_offset:null};
  if(url.pathname==='/api/v1/products/'+row.id&&!url.search)return row;
  return null;
}
export async function checkPagesBrowser(directory,manifest,{capture=false}={}){
  const channel=localBrowserChannel({UNIMARKET_TEST_MODE:'offline'},process.platform,existsSync);
  if(channel!=='msedge')throw Object.assign(new Error(),{category:'local_edge_unavailable'});
  let server,browser,context;const seen={list:0,detail:0,unexpected:0},captures=[];
  try{
    server=createServer(async(req,res)=>{
      const name=previewFile(req.method,req.url,manifest.files);
      if(!name){res.writeHead(404,{'Cache-Control':'no-store'});res.end();return;}
      try{const content=await readFile(path.join(directory,name));const ext=path.extname(name);
        res.writeHead(200,{'Content-Type':({'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css'})[ext]??'application/octet-stream','Cache-Control':'no-store'});
        res.end(req.method==='HEAD'?undefined:content);
      }catch{res.writeHead(500,{'Cache-Control':'no-store'});res.end();}
    });
    await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
    const origin=`http://127.0.0.1:${server.address().port}`;
    const {chromium,expect}=await import('@playwright/test');browser=await chromium.launch({channel:'msedge',headless:true});
    context=await browser.newContext({serviceWorkers:'block',acceptDownloads:false,storageState:{cookies:[],origins:[]}});
    await context.route('**/*',async route=>{
      const request=route.request(),url=new URL(request.url());
      if(url.origin===origin&&previewFile(request.method(),url.pathname,manifest.files))return route.continue();
      const data=publicPreviewResponse(url,request.method(),request.headers());
      if(data){if(url.pathname.endsWith(row.id))seen.detail++;else seen.list++;
        return route.fulfill({json:data,headers:{'access-control-allow-origin':origin,'cache-control':'no-store'}});}
      if(request.method()==='OPTIONS'&&request.headers()['access-control-request-method']==='GET'&&publicPreviewResponse(url,'GET'))return route.fulfill({status:204,headers:{'access-control-allow-origin':origin,'access-control-allow-methods':'GET','access-control-allow-headers':'accept,content-type'}});
      seen.unexpected++;return route.abort();
    });
    const page=await context.newPage();page.setDefaultTimeout(10000);
    for(const viewport of [{width:1280,height:800},{width:390,height:844}]){
      await page.setViewportSize(viewport);await page.goto(origin);
      await expect(page.getByRole('heading',{name:'Catálogo',exact:true})).toBeVisible();
      await expect(page.getByRole('heading',{name:row.title,exact:true})).toBeVisible();
      await expect(page.getByRole('button',{name:'Crear producto',exact:true})).toHaveCount(0);
      const label=viewport.width===1280?'desktop':'movil';
      if(capture){await expect(page.getByLabel('Contraseña',{exact:true})).toHaveValue('');captures.push({name:label+'-catalogo.png',bytes:await page.screenshot({fullPage:true})});}
      await page.getByRole('button',{name:'Ver producto: '+row.title,exact:true}).click();
      await expect(page.getByRole('heading',{name:row.title,exact:true})).toBeVisible();
      await expect(page.getByText('Inicia sesión con una cuenta habilitada para enviar una solicitud. La lectura del catálogo es pública.',{exact:true})).toBeVisible();
      await expect(page.getByRole('button',{name:'Enviar solicitud',exact:true})).toHaveCount(0);
      if(!await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))throw new Error('layout');
      if(capture){await expect(page.getByLabel('Contraseña',{exact:true})).toHaveValue('');captures.push({name:label+'-detalle.png',bytes:await page.screenshot({fullPage:true})});}
    }
    if(seen.list<2||seen.detail!==2||seen.unexpected!==0)throw new Error('request_contract');
    const exported=capture?await savePresentationCaptures(fileURLToPath(new URL('../docs/testing/evidencias/063-capturas-presentacion',import.meta.url)),captures):null;
    return {status:'passed-local-browser',channel:'msedge',viewports:2,listReadObserved:true,detailReads:seen.detail,unexpectedRequests:0,provider:'intercepted-public-synthetic',privateWrites:false,...(exported?{captures:exported}:{})};
  }catch(error){throw Object.assign(new Error(),{category:error.category==='local_edge_unavailable'?error.category:'local_pages_browser_failed'});}
  finally{try{await context?.close();}finally{try{await browser?.close();}finally{if(server?.listening){server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}}}}
}
