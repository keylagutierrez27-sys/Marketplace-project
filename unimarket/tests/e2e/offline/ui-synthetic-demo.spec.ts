import { syntheticImage } from '../../helpers/synthetic-image.mjs';
import { test, expect, type Page } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { offlineEnvironment } from '../../../scripts/test-environment.mjs';
const origin='http://127.0.0.1:5180';
const images='docs/testing/evidencias/ui-sprint2-cierre-brechas-2026-12-03/core';
let server:ReturnType<typeof spawn>;
test.use({offline:false});
test.beforeAll(async()=>{
 mkdirSync(images,{recursive:true});
 server=spawn(process.execPath,[fileURLToPath(new URL('../../../node_modules/vite/bin/vite.js',import.meta.url)),'--host','127.0.0.1','--port','5180','--strictPort'],{cwd:new URL('../../../apps/web/',import.meta.url),env:{...offlineEnvironment(),UNIMARKET_ENV_SOURCE:'process',UNIMARKET_UI_DEMO:'synthetic'},stdio:'ignore',windowsHide:true});
 await expect.poll(async()=>{try{return (await fetch(origin)).status;}catch{return 0;}}).toBe(200);
});
test.afterAll(()=>server?.kill());
test.beforeEach(async({page})=>{
 await page.route('**/*',route=>new URL(route.request().url()).origin===origin&&!new URL(route.request().url()).pathname.startsWith('/api/')?route.continue():route.abort());
});
async function access(page:Page,who='comprador'){
 await page.getByLabel('Correo de prueba').fill(`${who}@demo.invalid`);
 await page.getByLabel('Contraseña',{exact:true}).fill('demo-local');
 await page.getByRole('button',{name:'Entrar',exact:true}).click();
}
async function fit(page:Page){await page.evaluate(()=>window.scrollTo(0,0));expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);}
test('público → acceso con destino → confirmación explícita → detalle y decisiones sintéticas',async({page})=>{
 let apiCalls=0;page.on('request',r=>{if(new URL(r.url()).pathname.startsWith('/api/'))apiCalls++;});
 await page.goto(origin);await expect(page.getByRole('heading',{name:'Catálogo',exact:true})).toBeVisible();
 await expect(page.getByRole('note')).toContainText('sintéticos');
 await fit(page);await page.screenshot({path:`${images}/catalogo-desktop.png`,fullPage:true});
 await page.getByRole('button',{name:'Ver producto: Calculadora de estudio',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Calculadora de estudio',exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:'Enviar solicitud',exact:true})).toHaveCount(0);
 await page.screenshot({path:`${images}/detalle-publico.png`,fullPage:true});
 await page.getByRole('button',{name:'Iniciar sesión para solicitar'}).click();
 await expect(page).toHaveURL(/acceso.*volver=/);await page.screenshot({path:`${images}/acceso.png`,fullPage:true});
 await access(page);await expect(page).toHaveURL(/productos.*accion=solicitar/);
 await expect(page.getByRole('heading',{name:'Solicitar compra'})).toBeFocused();
 await expect(page.getByText('Solicitud confirmada en la demo',{exact:false})).toHaveCount(0);
 await page.getByRole('button',{name:'Enviar solicitud',exact:true}).click();
 await expect(page.getByRole('status')).toContainText('Solicitud confirmada en la demo');
 await page.getByRole('button',{name:'Ver mi solicitud'}).click();
 await expect(page.getByRole('heading',{name:'Detalle de solicitud'})).toBeVisible();
 const requestUrl=page.url();await page.screenshot({path:`${images}/solicitud-detalle.png`,fullPage:true});
 await page.getByRole('button',{name:'Cerrar sesión'}).click();await access(page,'vendedor');
 await page.getByRole('button',{name:'Mis solicitudes',exact:true}).click();
 await page.getByRole('button',{name:'Recibidas',exact:true}).click();
 await expect(page.locator('.request-row')).toHaveCount(3);
 await page.screenshot({path:`${images}/solicitudes-recibidas.png`,fullPage:true});
 await page.goto(requestUrl);await page.getByRole('button',{name:'Aceptar para continuar',exact:true}).click();
 await expect(page.getByText('Aceptada para continuar',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Volver a mis solicitudes'}).click();
 await page.getByRole('button',{name:'Recibidas',exact:true}).click();
 await page.getByRole('button',{name:'Rechazar solicitud',exact:true}).first().click();
 await expect(page.getByRole('heading',{name:'Rechazada',exact:true})).toBeVisible();
 expect(apiCalls).toBe(0);
});
test('publicar conserva destino; validación, vista previa y reconsulta en memoria',async({page})=>{
 await page.goto(origin);await page.getByRole('button',{name:'Crear producto',exact:true}).click();
 await expect(page).toHaveURL(/acceso.*publicar/);await access(page);
 await expect(page.getByRole('heading',{name:'Crear producto',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Continuar a fotos'}).click();await expect(page.getByLabel('Título',{exact:true})).toBeFocused();
 for(const [name,value] of [['Título','  Publicación de ensayo  '],['Descripción','Descripción sintética de prueba'],['Categoría','Libros'],['Precio','1.231'],['Conservación','Buen estado']])await page.getByLabel(name!,{exact:true}).fill(value!);
 await page.getByRole('button',{name:'Continuar a fotos'}).click();await expect(page.getByLabel('Precio',{exact:true})).toHaveAttribute('aria-invalid','true');
 await page.getByLabel('Precio',{exact:true}).fill('1.230');await expect(page.getByLabel('Precio',{exact:true})).toHaveAttribute('aria-invalid','false');await page.screenshot({path:`${images}/publicar.png`,fullPage:true});
 await page.getByRole('button',{name:'Continuar a fotos'}).click();await page.getByRole('button',{name:'Revisar publicación'}).click();await page.getByRole('button',{name:'Publicar producto'}).click();await expect(page.getByRole('status')).toContainText('memoria local');
 await page.getByRole('button',{name:'Consultar publicación guardada'}).click();await expect(page.getByRole('status')).toContainText('consultada de nuevo en la demo');
 await expect(page.getByRole('region',{name:'Publicación confirmada'})).toContainText('1.23');
});
test('rutas privadas, cuenta deshabilitada y retorno inseguro no eluden acceso',async({page})=>{
 await page.goto(origin+'/#/solicitudes?direccion=received');await expect(page).toHaveURL(/acceso/);
 await access(page,'deshabilitado');await expect(page.getByRole('heading',{name:'Cuenta sin habilitación'})).toBeVisible();
 await expect(page.getByRole('heading',{name:'Mis solicitudes',exact:true})).toHaveCount(0);
 await page.getByRole('button',{name:'Cerrar sesión'}).click();await page.goto(origin+'/#/acceso?volver=https%3A%2F%2Fevil.invalid');await access(page);
 await expect(page.getByRole('heading',{name:'Catálogo',exact:true})).toBeVisible();
 expect(new URL(page.url()).origin).toBe(origin);
});
test('diseño adaptable de todas las pantallas activas y sesión efímera al recargar',async({page})=>{
 for(const width of [390,768]){
  await page.setViewportSize({width,height:844});await page.goto(origin);await fit(page);
  await page.screenshot({path:`${images}/catalogo-${width}.png`,fullPage:true});
  await page.getByRole('button',{name:'Ver producto: Cuaderno de cálculo',exact:true}).click();await fit(page);
  await page.getByRole('button',{name:'Iniciar sesión para solicitar'}).click();await fit(page);await access(page);await fit(page);
  await page.getByRole('button',{name:'Crear producto',exact:true}).click();await fit(page);
  await page.getByRole('button',{name:'Mis solicitudes',exact:true}).click();await expect(page.locator('.request-row')).toHaveCount(2);await fit(page);
  await page.screenshot({path:`${images}/solicitudes-${width}.png`,fullPage:true});
  await page.getByRole('button',{name:'Ver solicitud',exact:true}).first().click();await fit(page);
  await page.reload();await expect(page.getByRole('heading',{name:'Iniciar sesión',exact:true})).toBeVisible();
  expect(await page.evaluate(()=>[localStorage.length,sessionStorage.length])).toEqual([0,0]);
 }
});


test('asistente adaptable: borrador por cuenta, fotos, revisión explícita y retorno sin publicar',async({page})=>{
 test.setTimeout(35000);mkdirSync('docs/testing/evidencias/publicar-tutoria-2026-12-04',{recursive:true});
 for(const width of [1280,390]){
  await page.setViewportSize({width,height:900});await page.goto(origin);await page.getByRole('button',{name:'Crear producto',exact:true}).click();await access(page);
  await page.getByRole('button',{name:'Continuar a fotos',exact:true}).click();await expect(page.getByLabel('Título',{exact:true})).toBeFocused();
  for(const [label,value]of [['Título',`Borrador ${width}`],['Descripción','Datos sintéticos del asistente'],['Categoría','Libros'],['Precio','12.30'],['Conservación','Usado']])await page.getByLabel(label!,{exact:true}).fill(value!);
  await page.getByRole('button',{name:'Guardar borrador',exact:true}).click();await expect(page.getByRole('status')).toContainText('No se ha publicado');
  await page.getByRole('button',{name:'Cerrar sesión',exact:true}).click();await access(page);await page.getByRole('button',{name:'Crear producto',exact:true}).click();await expect(page.getByLabel('Título',{exact:true})).toHaveValue(`Borrador ${width}`);
  await page.getByRole('button',{name:'Continuar a fotos',exact:true}).click();await page.getByRole('button',{name:'Volver',exact:true}).click();await expect(page.getByLabel('Título',{exact:true})).toHaveValue(`Borrador ${width}`);await page.getByRole('button',{name:'Continuar a fotos',exact:true}).click();
  await page.getByRole('button',{name:'Revisar publicación',exact:true}).click();await expect(page.getByRole('region',{name:'Revisión antes de publicar'})).toContainText(`Borrador ${width}`);await expect(page.getByRole('region',{name:'Publicación confirmada'})).toHaveCount(0);await fit(page);
  await page.screenshot({path:`docs/testing/evidencias/publicar-tutoria-2026-12-04/publicar-revision-${width}.png`,fullPage:true});await page.getByRole('button',{name:'Volver',exact:true}).click();await page.getByRole('button',{name:'Volver',exact:true}).click();await fit(page);await page.screenshot({path:`docs/testing/evidencias/publicar-tutoria-2026-12-04/publicar-detalles-${width}.png`,fullPage:true});
  await page.getByRole('button',{name:'Servicio',exact:false}).filter({hasText:'Diseño, impresiones'}).click();await expect(page.getByRole('heading',{name:'Publicar servicio',exact:true})).toBeVisible();await expect(page.getByText('Demo sintética: no se guarda en Supabase.',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Cerrar sesión',exact:true}).click();
 }
});

test('detalle tutoría adaptable: fecha/hora retenida, galería y reseñas sin invención',async({page})=>{
 test.setTimeout(30000);mkdirSync('docs/testing/evidencias/publicar-tutoria-2026-12-04',{recursive:true});
 for(const width of [1280,390]){
  await page.setViewportSize({width,height:900});await page.goto(origin+'/#/ofertas/40000000-0000-4000-8000-000000000003');await expect(page.getByRole('heading',{name:'Tutoría de Cálculo I',exact:true})).toBeVisible();await expect(page.getByRole('note').filter({hasText:'Oferta, horarios'})).toContainText('sintéticos');
  await page.getByRole('button',{name:'2026-12-10 · 17:00 — 18:00',exact:true}).click();await page.getByRole('button',{name:'Iniciar sesión para reservar',exact:true}).click();await access(page);await expect(page.getByRole('button',{name:'2026-12-10 · 17:00 — 18:00',exact:true})).toHaveAttribute('aria-pressed','true');await expect(page.getByText('Solicitud sintética registrada.',{exact:false})).toHaveCount(0);await expect(page.getByRole('heading',{name:'Reseñas de estudiantes',exact:true})).toBeVisible();await expect(page.getByText('Aún no hay reseñas en esta publicación. Sé el primero en calificar tras completar tu acuerdo.',{exact:true})).toBeVisible();await fit(page);await page.screenshot({path:`docs/testing/evidencias/publicar-tutoria-2026-12-04/tutoria-${width}.png`,fullPage:true});await page.getByRole('button',{name:'Cerrar sesión',exact:true}).click();
 }
});

test('galería de tutoría usa las fotos seleccionadas por el tutor y permite cambiar de imagen',async({page})=>{
 await page.goto(origin+'/#/editar-publicacion/40000000-0000-4000-8000-000000000003');await access(page,'vendedor');
 await page.getByLabel('Fotos sintéticas de la oferta',{exact:true}).setInputFiles([{name:'tutoria-uno.png',mimeType:'image/png',buffer:syntheticImage()},{name:'tutoria-dos.png',mimeType:'image/png',buffer:syntheticImage()}]);
 await expect(page.getByRole('region',{name:'Selección: Fotos sintéticas de la oferta',exact:true}).getByRole('img')).toHaveCount(2);await page.getByRole('button',{name:'Guardar publicación',exact:true}).click();await expect(page.getByRole('status')).toContainText('guardada');
 await page.goto(origin+'/#/ofertas/40000000-0000-4000-8000-000000000003');await expect(page.locator('.tutoring-main-image').getByRole('img')).toHaveAttribute('alt','Imagen sintética 1: tutoria-uno.png');await page.getByRole('button',{name:'Ver imagen 2',exact:true}).click();await expect(page.getByRole('button',{name:'Ver imagen 2',exact:true})).toHaveAttribute('aria-pressed','true');await expect(page.locator('.tutoring-main-image').getByRole('img')).toHaveAttribute('alt','Imagen sintética 1: tutoria-dos.png');
});


test('diseño ZIP agrupado: recursos locales, búsqueda pública, menú por teclado, pagos y portal SDD adaptables',async({page})=>{
 test.setTimeout(40000);const dir='docs/testing/evidencias/interfaz-zip-2026-12-04';mkdirSync(dir,{recursive:true});
 for(const width of [1280,390]){
  await page.setViewportSize({width,height:900});await page.goto(origin+'/#/inicio');expect(await page.evaluate(async()=>{const families=['DM Sans Variable','Plus Jakarta Sans Variable','JetBrains Mono Variable'];return (await Promise.all(families.map(name=>document.fonts.load(`16px \"${name}\"`)))).every(faces=>faces.length>0&&faces.every(face=>face.status==='loaded'));})).toBe(true);const nav=page.getByRole('navigation',{name:width<768?'Principal móvil':'Principal',exact:true});await nav.getByRole('button',{name:'Productos',exact:true}).click();await expect(page.getByRole('heading',{name:'Catálogo',exact:true})).toBeVisible();await expect(page.getByRole('heading',{name:'Iniciar sesión',exact:true})).toHaveCount(0);await nav.getByRole('button',{name:'Inicio',exact:true}).click();expect(await page.locator('header').first().evaluate(el=>getComputedStyle(el).backgroundColor)).toBe('rgb(107, 18, 34)');const hero=page.locator('.zip-campus');await expect(hero).toBeVisible();expect(await hero.evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth>0)).toBe(true);await expect(page.getByText('Sin valoraciones',{exact:true}).first()).toBeVisible();await fit(page);await page.screenshot({path:`${dir}/inicio-${width}.png`,fullPage:true});
  await page.getByLabel('Buscar publicaciones',{exact:true}).fill('CALCULO');await page.getByRole('button',{name:'Buscar',exact:true}).click();await expect(page.getByLabel('Cantidad de resultados')).toContainText('2 publicaciones');
  await page.getByRole('button',{name:'Crear producto',exact:true}).click();await access(page);await expect(page.getByRole('region',{name:'Publicación confirmada'})).toHaveCount(0);
  await page.getByLabel('Abrir menú de cuenta',{exact:true}).click();await expect(page.getByRole('group',{name:'Menú de cuenta'})).toBeVisible();await page.keyboard.press('Escape');await expect(page.getByRole('group',{name:'Menú de cuenta'})).toBeHidden();await expect(page.getByLabel('Abrir menú de cuenta',{exact:true})).toBeFocused();
  await page.getByLabel('Abrir menú de cuenta',{exact:true}).click();await page.getByRole('group',{name:'Menú de cuenta'}).getByRole('button',{name:'Configuración de pagos',exact:true}).click();await expect(page.getByRole('heading',{name:'Configura tus pagos P2P',exact:true})).toBeVisible();await expect(page.getByRole('group',{name:'Menú de cuenta'})).toBeHidden();
  await page.getByLabel('Medio acordado').selectOption('Plin');await page.getByLabel('Titular sintético',{exact:true}).fill('Receptor de ejemplo');await page.getByLabel('Referencia de destino sintética',{exact:true}).fill('DESTINO-FICTICIO-ZIP');await page.getByRole('button',{name:'Guardar datos del receptor',exact:true}).click();await expect(page.getByRole('status')).toContainText('sintéticos guardados');await expect(page.locator('.payment-preview')).toContainText('DESTINO-FICTICIO-ZIP');await fit(page);await page.screenshot({path:`${dir}/pagos-${width}.png`,fullPage:true});
  await page.getByRole('button',{name:'Documentación SDD · 16 criterios',exact:true}).click();await expect(page.getByRole('heading',{name:'Ingeniería SDD (SpecKit) & Matriz de 16 Criterios',exact:true})).toBeVisible();await expect(page.locator('.sdd-portal')).toContainText('T034 pendiente');await fit(page);await page.screenshot({path:`${dir}/sdd-${width}.png`,fullPage:true});await page.getByRole('button',{name:'Cerrar sesión',exact:true}).click();
 }
});
