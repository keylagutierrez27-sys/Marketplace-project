import {test,expect} from '@playwright/test';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {readFileSync} from 'node:fs';
import {offlineEnvironment} from '../../../scripts/test-environment.mjs';
const origin='http://127.0.0.1:5191';let server:ReturnType<typeof spawn>;
test.use({offline:false});
test.beforeAll(async()=>{server=spawn(process.execPath,[fileURLToPath(new URL('../../../node_modules/vite/bin/vite.js',import.meta.url)),'--host','127.0.0.1','--port','5191','--strictPort'],{cwd:new URL('../../../apps/web/',import.meta.url),env:offlineEnvironment(),stdio:'ignore',windowsHide:true});await expect.poll(async()=>{try{return(await fetch(origin)).status;}catch{return 0;}}).toBe(200);});
test.afterAll(()=>server?.kill());
test('Logo/favicon: navegador obtiene los assets locales exactos, iconos decodifican y manifest sin prometer PWA',async({page})=>{
 await page.route('**/*',route=>new URL(route.request().url()).origin===origin&&!new URL(route.request().url()).pathname.startsWith('/api/')?route.continue():route.abort());
 await page.goto(origin);await expect(page.locator('link[rel="icon"][href="/brand/favicon.ico"]')).toHaveCount(1);
 const icons=['favicon-16x16.png','favicon-32x32.png','favicon-48x48.png','apple-touch-icon.png','icon-192.png','icon-512.png'];
 for(const name of [...icons,'favicon.ico']){const response=await page.request.get(origin+'/brand/'+name);expect(response.status()).toBe(200);expect(await response.body()).toEqual(readFileSync(new URL('../../../apps/web/public/brand/'+name,import.meta.url)));}
 const sizes=await page.evaluate(async names=>Promise.all(names.map(name=>new Promise<number[]>((resolve,reject)=>{const image=new Image();image.onload=()=>resolve([image.naturalWidth,image.naturalHeight]);image.onerror=()=>reject(Error('local_icon_invalid'));image.src='/brand/'+name;}))),icons);
 expect(sizes).toEqual([16,32,48,180,192,512].map(n=>[n,n]));
 const manifest=await(await page.request.get(origin+'/brand/site.webmanifest')).json();expect(manifest.name).toBe('UniMarket');expect(manifest.display).toBe('browser');expect(manifest.icons).toHaveLength(2);
});
