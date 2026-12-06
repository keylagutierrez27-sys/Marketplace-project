import {test,expect,type Page} from '@playwright/test';
import {spawn} from 'node:child_process';import{fileURLToPath}from'node:url';import{mkdirSync}from'node:fs';
import{offlineEnvironment}from'../../../scripts/test-environment.mjs';import{syntheticImage}from'../../helpers/synthetic-image.mjs';
const origin='http://127.0.0.1:5187',provider='https://unimarket-development.invalid';
const uid='10000000-0000-4000-8000-000000000001',id='20000000-0000-4000-8000-000000000001';
let server:ReturnType<typeof spawn>;
test.use({offline:false});
test.beforeAll(async()=>{server=spawn(process.execPath,[fileURLToPath(new URL('../../../node_modules/vite/bin/vite.js',import.meta.url)),'--host','127.0.0.1','--port','5187','--strictPort'],{cwd:new URL('../../../apps/web/',import.meta.url),env:{...offlineEnvironment(),UNIMARKET_TEST_MODE:'home-products-offline'},stdio:'ignore',windowsHide:true});await expect.poll(async()=>{try{return(await fetch(origin)).status;}catch{return 0;}}).toBe(200);});
test.afterAll(()=>server?.kill());
async function fixture(page:Page){
 const state={failList:false,twoPhotos:false,failCreate:false,failAttach:false,writes:0,uploads:0,queries:[] as URL[],photo:false,row:{id,owner_id:uid,title:'Libro de álgebra sintético',description:'Ejercicios de matrices',category:'Libros',price_amount:'12.30',condition_description:'Usado',is_available:true,created_at:'2026-12-04T00:00:00Z'}};
 const path=`${id}/30000000-0000-4000-8000-000000000001.png`;const attached:string[]=[];
 await page.route('**/*',async route=>{const url=new URL(route.request().url()),method=route.request().method();
  if(url.origin===provider){const headers={'access-control-allow-origin':origin,'access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,DELETE,OPTIONS'};
   if(method==='OPTIONS')return route.fulfill({status:204,headers});
   const user={id:uid,aud:'authenticated',email:'synthetic@example.invalid',email_confirmed_at:'2026-12-04T00:00:00Z',app_metadata:{},user_metadata:{},created_at:'2026-12-04T00:00:00Z'};
   if(url.pathname==='/auth/v1/token')return route.fulfill({headers,json:{access_token:'synthetic',refresh_token:'synthetic',expires_in:3600,token_type:'bearer',user}});
   if(url.pathname==='/auth/v1/user')return route.fulfill({headers,json:user});
   if(url.pathname.includes('/rpc/unimarket_product_images')||url.pathname.includes('/rpc/unimarket_owner_product_images'))return route.fulfill({headers,json:state.photo?(state.twoPhotos?[path,path.replace('000000000001.png','000000000002.png')]:attached.length?attached:[path]):[]});
   if(url.pathname.includes('/rpc/unimarket_attach_product_image')){if(state.failAttach)return route.fulfill({headers,status:403,json:{code:'42501'}});const selected=route.request().postDataJSON().p_path;if(!attached.includes(selected))attached.push(selected);state.photo=true;return route.fulfill({headers,json:null});}
   if(url.pathname.includes('/rpc/unimarket_detach_product_image')){state.photo=false;return route.fulfill({headers,json:null});}
   if(url.pathname.startsWith('/storage/v1/object/')){
    if(method==='POST'){state.uploads++;return route.fulfill({headers,json:{Id:'synthetic-object',Key:'synthetic'}});}
    if(method==='DELETE')return route.fulfill({headers,json:[]});
    if(method==='GET')return route.fulfill({headers,body:syntheticImage(),contentType:'image/png'});
   }return route.abort();
  }
  if(url.origin!==origin)return route.abort();
  if(url.pathname==='/api/v1/session')return route.fulfill({json:{user_id:uid,enabled:true}});
  if(url.pathname==='/api/v1/my/products')return route.fulfill({json:{items:[state.row]}});
  if(url.pathname.startsWith('/api/v1/my/products/'))return route.fulfill({status:url.pathname.endsWith(id)?200:404,json:url.pathname.endsWith(id)?state.row:{error:{code:'not_found'}}});
  if(url.pathname===`/api/v1/products/${id}/availability`&&method==='POST'){state.row.is_available=route.request().postDataJSON().is_available;return route.fulfill({json:state.row});}
  if(url.pathname==='/api/v1/products'&&method==='GET'){
   state.queries.push(url);if(state.failList)return route.fulfill({status:503,json:{error:{code:'provider_unavailable'}}});
   const q=url.searchParams.get('q')?.toLocaleLowerCase()??'',category=url.searchParams.get('category');
   const found=(state.row.title+' '+state.row.description).toLocaleLowerCase().includes(q)&&(!category||category===state.row.category);
   const{owner_id:_,is_available:__,...publicRow}=state.row;return route.fulfill({json:{items:found?[publicRow]:[],next_offset:null}});
  }
  if(url.pathname==='/api/v1/products'&&method==='POST'||url.pathname===`/api/v1/products/${id}`&&method==='PATCH'){
   state.writes++;if(state.failCreate)return route.fulfill({status:503,json:{error:{code:'provider_unavailable',message:'No se pudo guardar.'}}});state.row={...state.row,...route.request().postDataJSON()};return route.fulfill({status:method==='POST'?201:200,json:state.row});
  }
  if(url.pathname===`/api/v1/products/${id}`)return route.fulfill({json:state.row});
  if(url.pathname.startsWith('/api/'))return route.abort();return route.continue();
 });return state;
}
async function login(page:Page){await page.getByLabel('Correo electrónico',{exact:true}).fill('synthetic@example.invalid');await page.getByLabel('Contraseña',{exact:true}).fill('synthetic-password');await page.getByRole('button',{name:'Entrar',exact:true}).click();}
test('Inicio público, búsqueda/filtros remotos, vacío/error y detalle; smoke escritorio/móvil con API interceptada',async({page})=>{
 test.setTimeout(45000);const state=await fixture(page);mkdirSync('docs/testing/evidencias/inicio-productos-2026-12-04',{recursive:true});
 for(const width of[1280,390]){await page.setViewportSize({width,height:900});await page.goto(origin);await expect(page.getByRole('heading',{name:/Tu comunidad/})).toBeVisible();await expect(page.getByRole('status')).toContainText('1 publicaciones');
  await page.screenshot({path:`docs/testing/evidencias/inicio-productos-2026-12-04/inicio-${width}.png`,fullPage:true});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.getByLabel('Buscar publicaciones',{exact:true}).fill('MATRICES');await page.getByRole('button',{name:'Buscar',exact:true}).click();await expect.poll(()=>state.queries.at(-1)?.searchParams.get('q')).toBe('MATRICES');await expect(page.getByRole('status')).toContainText('1 publicaciones');
  await page.getByLabel('Categoría',{exact:true}).fill('Materiales');await page.getByRole('button',{name:'Aplicar filtros',exact:true}).click();await expect(page.getByRole('heading',{name:'No encontramos publicaciones',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Limpiar búsqueda y filtros',exact:true}).click();await expect(page.getByRole('status')).toContainText('1 publicaciones');
  state.failList=true;await page.getByRole('button',{name:'Buscar',exact:true}).click();await expect(page.getByRole('alert')).toBeVisible();state.failList=false;await page.getByRole('button',{name:'Reintentar consulta',exact:true}).click();await expect(page.getByRole('status')).toContainText('1 publicaciones');
  await page.getByRole('button',{name:`Ver producto: ${state.row.title}`,exact:true}).click();await expect(page.getByRole('heading',{name:state.row.title,exact:true})).toBeVisible();await page.getByRole('button',{name:'Iniciar sesión para solicitar',exact:true}).click();await expect(page.getByRole('heading',{name:'Iniciar sesión',exact:true})).toBeVisible();expect(state.writes).toBe(0);
 }
});
test('Alta, edición propia e imágenes; falla parcial no muestra éxito ni duplica publicación',async({page})=>{
 test.setTimeout(45000);const state=await fixture(page);await page.goto(origin);await page.getByRole('button',{name:'Crear producto',exact:true}).click();await login(page);await expect(page.getByRole('heading',{name:'Crear producto',exact:true})).toBeVisible();expect(state.writes).toBe(0);
 for(const[label,value]of[['Título','Alta sintética'],['Descripción','Texto sintético'],['Categoría','Libros'],['Precio','1.23'],['Conservación','Usado']])await page.getByLabel(label!,{exact:true}).fill(value!);
 await page.getByRole('button',{name:'Continuar a fotos',exact:true}).click();await page.getByLabel('Fotos de la publicación',{exact:true}).setInputFiles({name:'synthetic.png',mimeType:'image/png',buffer:syntheticImage()});await expect(page.getByRole('region',{name:'Selección: Fotos de la publicación',exact:true}).getByRole('img',{name:'Imagen de publicación 1: synthetic.png',exact:true})).toBeVisible();state.failAttach=true;await page.getByRole('button',{name:'Revisar publicación',exact:true}).click();await page.getByRole('button',{name:'Publicar producto',exact:true}).click();await expect(page.getByRole('alert')).toContainText('imágenes no están confirmadas');await expect(page.getByRole('heading',{name:'Publicación confirmada',exact:true})).toHaveCount(0);expect(state.writes).toBe(1);await expect(page.getByRole('button',{name:'Publicar producto',exact:true})).toBeDisabled();
 state.failAttach=false;state.photo=true;await page.getByRole('button',{name:'Mis publicaciones',exact:true}).click();await page.getByRole('button',{name:'Editar Alta sintética',exact:true}).click();await expect(page.getByLabel('Título',{exact:true})).toHaveValue('Alta sintética');await expect(page.getByRole('img',{name:'Foto guardada 1',exact:true})).toBeVisible();await page.getByRole('button',{name:'Retirar foto guardada 1',exact:true}).click();await expect(page.getByText('Sin imágenes guardadas.',{exact:true})).toBeVisible();
 await page.getByLabel('Título',{exact:true}).fill('Edición sintética');await page.getByRole('button',{name:'Guardar cambios',exact:true}).click();await expect(page.getByRole('status')).toContainText('Cambios confirmados por la API');expect(state.writes).toBe(2);expect(state.row.owner_id).toBe(uid);
 await page.goto(origin+'/#/editar-producto/20000000-0000-4000-8000-000000000099');await expect(page.getByRole('alert')).toContainText('no tienes permiso');await expect(page.getByLabel('Título',{exact:true})).toHaveCount(0);
});

test('revisión no guarda automáticamente; fallo API conserva datos y permite reintento explícito',async({page})=>{
 const state=await fixture(page);await page.goto(origin);await page.getByRole('button',{name:'Crear producto',exact:true}).click();await login(page);
 for(const[label,value]of[['Título','Fallo de guardado sintético'],['Descripción','Ensayo offline'],['Categoría','Libros'],['Precio','2.00'],['Conservación','Usado']])await page.getByLabel(label!,{exact:true}).fill(value!);
 await page.getByRole('button',{name:'Continuar a fotos',exact:true}).click();await page.getByRole('button',{name:'Revisar publicación',exact:true}).click();expect(state.writes).toBe(0);state.failCreate=true;
 await page.getByRole('button',{name:'Publicar producto',exact:true}).click();await expect(page.getByRole('region',{name:'Publicación confirmada'})).toHaveCount(0);await expect(page.getByRole('status')).toBeVisible();expect(state.writes).toBe(1);await page.getByRole('button',{name:'Volver',exact:true}).click();await page.getByRole('button',{name:'Volver',exact:true}).click();await expect(page.getByLabel('Título',{exact:true})).toHaveValue('Fallo de guardado sintético');
 state.failCreate=false;await page.getByRole('button',{name:'Continuar a fotos',exact:true}).click();await page.getByRole('button',{name:'Revisar publicación',exact:true}).click();await page.getByRole('button',{name:'Publicar producto',exact:true}).click();await expect(page.getByRole('region',{name:'Publicación confirmada'})).toContainText('Fallo de guardado sintético');expect(state.writes).toBe(2);state.photo=true;state.twoPhotos=true;await page.goto(origin+'/#/productos/'+id);await expect(page.getByRole('group',{name:'Galería guardada'})).toBeVisible();await page.getByRole('button',{name:'Ver foto guardada 2',exact:true}).click();await expect(page.getByRole('button',{name:'Ver foto guardada 2',exact:true})).toHaveAttribute('aria-pressed','true');await expect(page.locator('.storage-gallery-main').getByRole('img')).toHaveAttribute('alt',/foto 2$/);
});


test('Fallo attach reanuda solo fotos del producto existente y permite releerlas desde Storage privado',async({page})=>{
 const state=await fixture(page);state.failAttach=true;
 await page.goto(origin+'/#/publicar');await login(page);
 for(const [label,value]of [['Título','Producto de reintento'],['Descripción','Solo sintético'],['Categoría','Libros'],['Precio','1.23'],['Conservación','Usado']])await page.getByLabel(label!,{exact:true}).fill(value!);
 await page.getByRole('button',{name:'Continuar a fotos',exact:true}).click();
 await page.getByLabel('Fotos de la publicación',{exact:true}).setInputFiles({name:'retry.png',mimeType:'image/png',buffer:syntheticImage()});await expect(page.getByRole('region',{name:'Selección: Fotos de la publicación',exact:true}).getByRole('img')).toHaveCount(1);
 await page.getByRole('button',{name:'Revisar publicación',exact:true}).click();await page.getByRole('button',{name:'Publicar producto',exact:true}).click();await expect(page.getByRole('alert')).toContainText('no están confirmadas');await expect(page.getByRole('region',{name:'Publicación confirmada'})).toHaveCount(0);expect(state.writes).toBe(1);expect(state.uploads).toBe(1);
 state.failAttach=false;await page.getByRole('button',{name:'Reintentar imágenes del producto existente',exact:true}).click();await expect(page.getByRole('region',{name:'Publicación confirmada'})).toBeVisible();expect(state.writes).toBe(1);expect(state.uploads).toBe(1);
 await page.goto(origin+'/#/editar-producto/'+id);await expect(page.getByRole('heading',{name:'Editar producto',exact:true})).toBeVisible();await expect(page.getByRole('img',{name:'Foto guardada 1',exact:true})).toBeVisible();
});


test('No avanza ni publica mientras se valida una foto; PNG inválido conserva selección previa',async({page})=>{
 const state=await fixture(page);await page.addInitScript(()=>{const original=window.createImageBitmap.bind(window);delete (window as unknown as {releaseImage?:()=>void}).releaseImage;window.createImageBitmap=((...args:unknown[])=>new Promise((resolve,reject)=>{(window as unknown as {releaseImage:()=>void}).releaseImage=()=>{(original as (...args:unknown[])=>Promise<ImageBitmap>)(...args).then(resolve,reject);};})) as typeof createImageBitmap;});
 await page.goto(origin+'/#/publicar');await login(page);for(const[label,value]of [['Título','Validación pendiente'],['Descripción','Solo prueba local'],['Categoría','Libros'],['Precio','1.23'],['Conservación','Usado']])await page.getByLabel(label!,{exact:true}).fill(value!);await page.getByRole('button',{name:'Continuar a fotos',exact:true}).click();
 await page.getByLabel('Fotos de la publicación',{exact:true}).setInputFiles({name:'pending.png',mimeType:'image/png',buffer:syntheticImage()});await expect(page.getByRole('button',{name:'Revisar publicación',exact:true})).toBeDisabled();expect(state.writes).toBe(0);
 await page.evaluate(()=>(window as unknown as {releaseImage:()=>void}).releaseImage());await expect(page.getByRole('button',{name:'Revisar publicación',exact:true})).toBeEnabled();await expect(page.getByRole('region',{name:'Selección: Fotos de la publicación',exact:true}).getByRole('img')).toHaveCount(1);
 await page.getByLabel('Fotos de la publicación',{exact:true}).setInputFiles({name:'bad.png',mimeType:'image/png',buffer:Buffer.from('not a png')});await expect(page.getByRole('alert')).toContainText('Se conservan');await expect(page.getByRole('region',{name:'Selección: Fotos de la publicación',exact:true}).getByRole('img')).toHaveCount(1);expect(state.writes).toBe(0);
});

test('Mis publicaciones: retirar y reactivar usa confirmación API, conserva producto e historial',async({page})=>{const state=await fixture(page);await page.goto(origin+'/#/mis-publicaciones');await login(page);await page.getByRole('button',{name:`Pausar ${state.row.title}`,exact:true}).click();await expect(page.getByRole('status')).toContainText('Publicación retirada');expect(state.row.is_available).toBe(false);await page.reload();await expect(page.getByRole('button',{name:`Reactivar ${state.row.title}`,exact:true})).toBeVisible();await page.getByRole('button',{name:`Reactivar ${state.row.title}`,exact:true}).click();await expect(page.getByRole('status')).toContainText('Disponibilidad confirmada');expect(state.row.is_available).toBe(true);expect(state.writes).toBe(0);});
