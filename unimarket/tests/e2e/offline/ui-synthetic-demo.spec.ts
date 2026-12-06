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
async function fit(page:Page){expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);}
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
 await page.getByRole('button',{name:'Publicar producto'}).click();await expect(page.getByLabel('Título',{exact:true})).toBeFocused();
 for(const [name,value] of [['Título','  Publicación de ensayo  '],['Descripción','Descripción sintética de prueba'],['Categoría','Libros'],['Precio','1.231'],['Conservación','Buen estado']])await page.getByLabel(name!,{exact:true}).fill(value!);
 await page.getByRole('button',{name:'Publicar producto'}).click();await expect(page.getByLabel('Precio',{exact:true})).toHaveAttribute('aria-invalid','true');
 await page.getByLabel('Precio',{exact:true}).fill('1.230');await expect(page.getByLabel('Precio',{exact:true})).toHaveAttribute('aria-invalid','false');await page.screenshot({path:`${images}/publicar.png`,fullPage:true});
 await page.getByRole('button',{name:'Publicar producto'}).click();await expect(page.getByRole('status')).toContainText('memoria local');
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
