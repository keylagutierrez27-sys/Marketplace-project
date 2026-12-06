import {test,expect,jest} from '@jest/globals';
import {createProductCases} from '../apps/api/dist/modules/catalog/application/products.js';
import {createPublicProductCases} from '../apps/api/dist/modules/catalog/application/public-products.js';
import {createSupabasePublicProducts} from '../apps/api/dist/modules/catalog/infrastructure/supabase-public-products.js';
import {createSupabaseProducts} from '../apps/api/dist/modules/catalog/infrastructure/supabase-products.js';
import {createRequestSupabaseClient} from '../apps/api/dist/shared/infrastructure/supabase-client.js';
import {createProductRouter} from '../apps/api/dist/modules/catalog/presentation/product-routes.js';
import {createAccess} from '../apps/api/dist/modules/users/application/get-session.js';
import {createBusinessGuard} from '../apps/api/dist/modules/users/presentation/session-routes.js';
import {AccessFailure} from '../apps/api/dist/modules/users/application/access-ports.js';
import {withHttpHarness} from './helpers/http-harness.mjs';
import {catalogRows,validProductInput} from './fixtures/products.mjs';
const row=catalogRows[0],a=row.owner_id,b='00000000-0000-4000-8000-000000000099';
function fixture(){let current={...row};let enabled=true;const writes=[];
 const access=createAccess({async verifyIdentity(jwt){if(!['a','b'].includes(jwt))throw new AccessFailure('unauthorized');return{user_id:jwt==='a'?a:b};},async readMembership(id){return{user_id:id,enabled};}});
 const repo={async insert(){return current;},async list(){return[current];},async detail(){return current;},async owned(id,user){return id===current.id&&user===current.owner_id?current:null;},async listOwned(user){return current.owner_id===user?[current]:[];},async update(id,user,input){if(id!==current.id||user!==current.owner_id)return null;writes.push(input);current={...current,...input};return current;}};
 return {access,repo,writes,disable(){enabled=false;},snapshot:()=>({...current})};
}
test('Inicio: filtros se delegan a la fuente con paginación; sin filtrar solo el navegador',async()=>{
 const list=jest.fn(async()=>[]);await createPublicProductCases({list,detail:async()=>null}).list({q:'CÁLCULO',category:'Libros',min_price:'1.20',max_price:'20.00',condition:'Usado'});
 expect(list).toHaveBeenCalledWith(21,0,{q:'CÁLCULO',category:'Libros',min_price:'1.20',max_price:'20.00',condition:'Usado'});
});
test.each([{q:[]},{q:'x'.repeat(101)},{q:'\n'},{category:'x'.repeat(81)},{condition:'x'.repeat(201)},{min_price:'-1'},{max_price:'1.001'},{min_price:'20',max_price:'2'},{owner_id:a}])('Filtros inválidos no consultan el proveedor %#',async input=>{
 const list=jest.fn();await expect(createPublicProductCases({list}).list(input)).rejects.toMatchObject({code:'bad_request'});expect(list).not.toHaveBeenCalled();
});
test('SDK búsqueda: ilike título/descripción, literales escapados y filtros numéricos/categoría',async()=>{
 let url;const client=createRequestSupabaseClient({url:'https://synthetic.invalid',publishableKey:'sb_publishable_synthetic'},'synthetic',{fetch:async input=>{url=new URL(String(input));return Response.json([]);}});
 await createSupabasePublicProducts(()=>client).list(21,0,{q:'x%,owner_id.eq.y',category:'Libros',min_price:'1.20',max_price:'20.00',condition:'usado'});
 expect(url.searchParams.get('or')).toContain('title.ilike.');expect(url.searchParams.get('or')).toContain('description.ilike.');expect(url.searchParams.get('or')).toContain('\\%');expect(url.searchParams.get('category')).toBe('eq.Libros');expect(url.searchParams.get('price_amount')).toBe('gte.1.20');expect(url.searchParams.getAll('price_amount')).toContain('lte.20.00');
});
test('HTTP: editar solo propio; no propietario, anónimo y disabled sin escrituras',async()=>{
 const f=fixture(),cases=createProductCases(f.access,f.repo),publicCases=createPublicProductCases({list:async()=>[],detail:async()=>null});
 await withHttpHarness(createProductRouter,{cases,publicCases,guard:createBusinessGuard(f.access)},async base=>{
  const call=(path,method='GET',body,token='a')=>fetch(base+'/api/v1'+path,{method,headers:{...(token?{authorization:`Bearer ${token}`}:{ }),'content-type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
  expect((await call('/my/products')).status).toBe(200);expect((await call(`/my/products/${row.id}`)).status).toBe(200);
  expect((await call(`/products/${row.id}`,'PATCH',validProductInput,'b')).status).toBe(404);
  expect((await call(`/products/${row.id}`,'PATCH',validProductInput,'')).status).toBe(401);
  for(const field of ['owner_id','is_available','moderation_status','image_paths','created_at','id'])expect((await call(`/products/${row.id}`,'PATCH',{...validProductInput,[field]:'forged'})).status).toBe(422);
  expect(f.writes).toHaveLength(0);
  const changed=await call(`/products/${row.id}`,'PATCH',{...validProductInput,title:'Cambio permitido'});expect(changed.status).toBe(200);expect(changed.headers.get('cache-control')).toBe('no-store');expect((await changed.json()).title).toBe('Cambio permitido');expect(f.writes).toHaveLength(1);
  f.disable();expect((await call(`/products/${row.id}`,'PATCH',validProductInput)).status).toBe(403);expect(f.writes).toHaveLength(1);
 });
});
test('Edición no convierte fallos del proveedor o datos protegidos alterados en éxito',async()=>{
 const f=fixture();const cases=createProductCases(f.access,{...f.repo,update:async()=>({...row,owner_id:b})});
 await expect(cases.update(row.id,validProductInput,'a')).rejects.toMatchObject({code:'provider_unavailable'});
 const missing=createProductCases(f.access,{...f.repo,owned:async()=>null});await expect(missing.owned(row.id,'a')).rejects.toMatchObject({code:'not_found'});
 const readonly=createProductCases(f.access,{});await expect(readonly.listOwned('a')).rejects.toMatchObject({code:'provider_unavailable'});
});
test('SDK UPDATE tiene columnas explícitas y ambos predicados; usa el JWT del actor',async()=>{
 let observed;const repo=createSupabaseProducts(jwt=>createRequestSupabaseClient({url:'https://synthetic.invalid',publishableKey:'sb_publishable_synthetic'},jwt,{fetch:async(url,init)=>{observed={url:new URL(String(url)),body:JSON.parse(init.body??'{}'),headers:new Headers(init.headers)};return Response.json({...row,...validProductInput});}}));
 await repo.update(row.id,a,{...validProductInput,owner_id:b},'synthetic');expect(observed.body).toEqual(validProductInput);expect(observed.url.searchParams.get('owner_id')).toBe(`eq.${a}`);expect(observed.headers.get('authorization')).toBe('Bearer synthetic');
});

test('Visibilidad: propietario habilitado y payload mínimo; invalida catálogo sin borrar historial',async()=>{
 const f=fixture();const changes=[];f.repo.setAvailability=async(id,user,available)=>{changes.push({id,user,available});return{...f.snapshot(),is_available:available};};const invalidate=jest.fn();const cases=createProductCases(f.access,f.repo,{invalidate});
 expect((await cases.availability(row.id,{is_available:false},'a')).is_available).toBe(false);expect(invalidate).toHaveBeenCalledTimes(1);expect(changes).toHaveLength(1);
 for(const payload of [null,[],{}, {is_available:'false'},{is_available:false,owner_id:b}])await expect(cases.availability(row.id,payload,'a')).rejects.toMatchObject({code:'validation_failed'});
 await expect(cases.availability(row.id,{is_available:true},'b')).rejects.toMatchObject({code:'not_found'});f.disable();await expect(cases.availability(row.id,{is_available:true},'a')).rejects.toMatchObject({code:'forbidden'});expect(changes).toHaveLength(1);
});
test('Visibilidad: HTTP nuevo requiere sesión y devuelve respuesta mínima del servidor',async()=>{const f=fixture();f.repo.setAvailability=async(_id,_user,available)=>({...f.snapshot(),is_available:available});await withHttpHarness(createProductRouter,{cases:createProductCases(f.access,f.repo),publicCases:createPublicProductCases({}),guard:createBusinessGuard(f.access)},async base=>{
 const send=auth=>fetch(base+'/api/v1/products/'+row.id+'/availability',{method:'POST',headers:{'content-type':'application/json',...(auth?{authorization:'Bearer a'}:{})},body:JSON.stringify({is_available:false})});expect((await send(false)).status).toBe(401);const result=await send(true);expect(result.status).toBe(200);expect((await result.json()).is_available).toBe(false);expect(result.headers.get('cache-control')).toBe('no-store');});});
test('Visibilidad SDK usa RPC con parámetros explícitos, no UPDATE de campos arbitrarios',async()=>{let seen;const client=createRequestSupabaseClient({url:'https://synthetic.invalid',publishableKey:'sb_publishable_synthetic'},'synthetic',{fetch:async(input,init)=>{seen={path:new URL(String(input)).pathname,body:JSON.parse(init.body)};return Response.json({...row,is_available:false});}});const result=await createSupabaseProducts(()=>client).setAvailability(row.id,row.owner_id,false,'synthetic');expect(result.is_available).toBe(false);expect(seen).toEqual({path:'/rest/v1/rpc/unimarket_product_availability',body:{p_product_id:row.id,p_available:false}});});
