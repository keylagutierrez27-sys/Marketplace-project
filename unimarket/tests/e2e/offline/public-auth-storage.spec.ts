import { test, expect } from '@playwright/test';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { offlineEnvironment } from '../../../scripts/test-environment.mjs';
const origin = 'http://127.0.0.1:5186';
const provider = 'https://unimarket-development.invalid';
const user = { id:'10000000-0000-4000-8000-000000000001', aud:'authenticated', role:'authenticated', email:'synthetic@example.invalid', email_confirmed_at:'2026-12-04T00:00:00Z', app_metadata:{provider:'email'},user_metadata:{},created_at:'2026-12-04T00:00:00Z' };
let server: ReturnType<typeof spawn>;
test.use({ offline:false });
test.beforeAll(async()=>{
  server=spawn(process.execPath,[fileURLToPath(new URL('../../../node_modules/vite/bin/vite.js',import.meta.url)),'--host','127.0.0.1','--port','5186','--strictPort'],{
    cwd:new URL('../../../apps/web/',import.meta.url),env:{...offlineEnvironment(),UNIMARKET_TEST_MODE:'public-auth-offline'},stdio:'ignore',windowsHide:true,
  });
  await expect.poll(async()=>{try{return(await fetch(origin)).status;}catch{return 0;}}).toBe(200);
});
test.afterAll(()=>server?.kill());
test('Auth público y JFIF: registro, login, recarga, destino sin publicación automática y logout, móvil/escritorio con proveedor interceptado',async({page})=>{
  test.setTimeout(60000); let signup=0,productsCreated=0,uploads=0,attachments=0;const linked:string[]=[];
  const productId='20000000-0000-4000-8000-000000000001';
  await page.route('**/*',async route=>{
    const url=new URL(route.request().url()),method=route.request().method();
    const headers={'access-control-allow-origin':origin,'access-control-allow-headers':'*','access-control-allow-methods':'POST,GET,PUT,DELETE,OPTIONS'};
    if(url.origin===provider){
      if(method==='OPTIONS')return route.fulfill({status:204,headers});
      if(url.pathname==='/auth/v1/signup'){signup++;return route.fulfill({headers,json:{id:user.id,email:user.email,identities:[]}});}
      if(url.pathname==='/auth/v1/token')return route.fulfill({headers,json:{access_token:'synthetic-ui-access',refresh_token:'synthetic-ui-refresh',expires_in:3600,token_type:'bearer',user}});
      if(url.pathname==='/auth/v1/user')return route.fulfill({headers,json:user});
      if(url.pathname==='/auth/v1/logout')return route.fulfill({status:204,headers});
      if(url.pathname.startsWith('/storage/v1/object/unimarket-publications/')) {
        expect(method).toBe('POST'); expect(route.request().headers().authorization).toBe('Bearer synthetic-ui-access');
        expect(route.request().headers()['x-upsert']).toBe('false');
        const body=route.request().postDataBuffer();expect(body?.includes(Buffer.from('image/jpeg'))).toBe(true);
        expect(url.pathname).toContain(`/unimarket-publications/${productId}/`);expect(url.pathname).not.toContain(user.id);
        uploads++;return route.fulfill({headers,json:{Id:'30000000-0000-4000-8000-000000000001',Key:'synthetic-object'}});
      }
      if(url.pathname==='/rest/v1/rpc/unimarket_owner_product_images')return route.fulfill({headers,json:linked});
      if(url.pathname==='/rest/v1/rpc/unimarket_attach_product_image') {
        const body=route.request().postDataJSON();expect(body.p_product_id).toBe(productId);expect(body.p_path).toMatch(new RegExp(`^${productId}/.+\\.jpg$`));
        if(!linked.includes(body.p_path))linked.push(body.p_path);attachments++;return route.fulfill({headers,json:null});
      }
      return route.abort();
    }
    if(url.origin!==origin)return route.abort();
    if(url.pathname==='/api/v1/session')return route.fulfill({json:{user_id:user.id,enabled:true}});
    if(url.pathname==='/api/v1/products'){
      if(method==='POST'){productsCreated++;return route.fulfill({status:201,json:{...route.request().postDataJSON(),id:productId,owner_id:user.id,is_available:true,created_at:'2026-12-04T00:00:00Z'}});}
      return route.fulfill({json:{items:[],next_offset:null}});
    }
    if(url.pathname.startsWith('/api/'))return route.abort();
    return route.continue();
  });
  for(const width of [1280,390]){
    const before=productsCreated;
    await page.setViewportSize({width,height:844});await page.goto(origin);await page.evaluate(()=>localStorage.clear());await page.reload();
    await page.getByRole('button',{name:'Crear producto',exact:true}).click();
    await page.getByRole('button',{name:'Registrarme',exact:true}).click();
    await page.getByLabel('Correo electrónico',{exact:true}).fill(user.email);
    await page.getByLabel('Contraseña (mínimo 8 caracteres)',{exact:true}).fill('synthetic-password');
    await page.getByLabel('Confirmar contraseña',{exact:true}).fill('synthetic-password');
    await page.getByRole('button',{name:'Crear cuenta',exact:true}).click();
    await expect(page.getByRole('status')).toContainText('recibirás un enlace');
    await page.getByRole('button',{name:'Iniciar sesión',exact:true}).last().click();
    await page.getByLabel('Correo electrónico',{exact:true}).fill(user.email);
    await page.getByLabel('Contraseña',{exact:true}).fill('synthetic-password');
    await page.getByRole('button',{name:'Entrar',exact:true}).click();
    await expect(page.getByRole('heading',{name:'Crear producto',exact:true})).toBeVisible();
    await page.reload();await expect(page.getByRole('heading',{name:'Crear producto',exact:true})).toBeVisible();
    for(const [label,value] of [['Título','Producto sintético'],['Descripción','Prueba sin proveedor real'],['Categoría','Libros'],['Precio','1.23'],['Conservación','Sintético']]) await page.getByLabel(label!,{exact:true}).fill(value!);
    await page.getByRole('button',{name:'Continuar a fotos',exact:true}).click();
    const jpeg=await page.evaluate(()=>{const canvas=document.createElement('canvas');canvas.width=32;canvas.height=24;canvas.getContext('2d')!.fillRect(0,0,32,24);return Array.from(atob(canvas.toDataURL('image/jpeg').split(',')[1]!),c=>c.charCodeAt(0));});
    await page.getByLabel('Fotos de la publicación',{exact:true}).setInputFiles({name:'sintetica.jfif',mimeType:'image/jfif',buffer:Buffer.from(jpeg)});
    await expect(page.getByRole('region',{name:'Selección: Fotos de la publicación',exact:true}).getByRole('img',{name:'Imagen de publicación 1: sintetica.jpg',exact:true})).toBeVisible();
    await page.getByRole('button',{name:'Retirar imagen 1',exact:true}).click();
    await expect(page.getByRole('region',{name:'Selección: Fotos de la publicación',exact:true}).getByRole('img',{name:'Imagen de publicación 1: sintetica.jpg',exact:true})).toHaveCount(0);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    expect(productsCreated).toBe(before);
    // Explicit submission only: SDK upload is intercepted, never sent to a provider.
    await page.getByLabel('Fotos de la publicación',{exact:true}).setInputFiles({name:'sintetica.jfif',mimeType:'image/jfif',buffer:Buffer.from(jpeg)});
    await expect(page.getByRole('region',{name:'Selección: Fotos de la publicación',exact:true}).getByRole('img',{name:'Imagen de publicación 1: sintetica.jpg',exact:true})).toBeVisible();
    await page.getByRole('button',{name:'Revisar publicación',exact:true}).click();
    await page.getByRole('button',{name:'Publicar producto',exact:true}).click();
    await expect(page.getByRole('status')).toContainText('Publicación creada y confirmada por la API');
    expect(productsCreated).toBe(before+1);expect(uploads).toBe(before+1);expect(attachments).toBe(before+1);
    await page.getByRole('button',{name:'Cerrar sesión',exact:true}).click();
    await expect(page.getByRole('button',{name:'Entrar',exact:true})).toBeVisible();
    expect(await page.evaluate(()=>localStorage.getItem('unimarket:auth:v1'))).toBeNull();
  }
  expect(signup).toBe(2);
});


test('Registro SDK: error seguro, confirmación pendiente, reenvío y callback PKCE al destino sin publicar',async({page})=>{
 let attempts=0,resends=0,exchanges=0,creates=0;
 await page.route('**/*',async route=>{
  const url=new URL(route.request().url()),method=route.request().method();
  const headers={'access-control-allow-origin':origin,'access-control-allow-headers':'*','access-control-allow-methods':'POST,GET,OPTIONS'};
  if(url.origin===provider){
   if(method==='OPTIONS')return route.fulfill({status:204,headers});
   if(url.pathname==='/auth/v1/signup'){attempts++;const data=route.request().postDataJSON();expect(data.email).toBe('synthetic@example.invalid');if(attempts===1)return route.fulfill({status:429,headers,json:{error_code:'over_email_send_rate_limit',msg:'PRIVATE_PROVIDER_MESSAGE'}});return route.fulfill({headers,json:{id:user.id,email:user.email,identities:[]}});}
   if(url.pathname==='/auth/v1/resend'){resends++;return route.fulfill({headers,json:{}});}
   if(url.pathname==='/auth/v1/token'){expect(url.searchParams.get('grant_type')).toBe('pkce');exchanges++;return route.fulfill({headers,json:{access_token:'synthetic-callback-token',refresh_token:'synthetic-refresh',expires_in:3600,token_type:'bearer',user}});}
   if(url.pathname==='/auth/v1/user')return route.fulfill({headers,json:user});
   return route.abort();
  }
  if(url.origin!==origin)return route.abort();
  if(url.pathname==='/api/v1/session')return route.fulfill({json:{user_id:user.id,enabled:true}});
  if(url.pathname==='/api/v1/products'){if(method==='POST')creates++;return route.fulfill({json:{items:[],next_offset:null}});}
  if(url.pathname.startsWith('/api/'))return route.abort();return route.continue();
 });
 await page.goto(origin+'/#/publicar');await page.getByRole('button',{name:'Registrarme',exact:true}).click();
 await page.getByLabel('Correo electrónico',{exact:true}).fill('synthetic@example.invalid');
 const fillPasswords=async()=>{await page.getByLabel('Contraseña (mínimo 8 caracteres)',{exact:true}).fill('synthetic-password');await page.getByLabel('Confirmar contraseña',{exact:true}).fill('synthetic-password');};
 await fillPasswords();await page.getByRole('button',{name:'Crear cuenta',exact:true}).click();await expect(page.getByRole('alert')).toContainText('Espera');await expect(page.getByRole('alert')).not.toContainText('PRIVATE');
 await fillPasswords();await page.getByRole('button',{name:'Crear cuenta',exact:true}).click();await expect(page.getByRole('status')).toContainText('pendiente de verificación');expect(creates).toBe(0);
 await page.getByRole('button',{name:'Reenviar confirmación',exact:true}).click();await expect.poll(()=>resends).toBe(1);
 await page.goto(origin+'/auth/callback?code=synthetic-code');await expect(page.getByRole('heading',{name:'Crear producto',exact:true})).toBeVisible();expect(exchanges).toBe(1);expect(creates).toBe(0);
});
