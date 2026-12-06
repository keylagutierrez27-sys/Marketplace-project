import {createIncidentRouter} from '../apps/api/dist/modules/trust/presentation/incident-routes.js';
import {createTutoringRouter} from '../apps/api/dist/modules/tutoring/presentation/tutoring-routes.js';
import {createAdministrationRouter} from '../apps/api/dist/modules/administration/presentation/administration-routes.js';
import {createOperationRouter} from '../apps/api/dist/modules/agreements/presentation/operation-routes.js';
import {exportAdministration} from '../apps/api/dist/modules/administration/infrastructure/xlsx-report.js';
import {createReviews} from '../apps/api/dist/modules/trust/application/reviews.js';
import {createReviewRouter} from '../apps/api/dist/modules/trust/presentation/review-routes.js';
import {createNotices} from '../apps/api/dist/modules/notifications/application/notices.js';
import {createNoticeRouter} from '../apps/api/dist/modules/notifications/presentation/notice-routes.js';
import {createProfiles} from '../apps/api/dist/modules/users/application/profiles.js';
import {createProfileRouter} from '../apps/api/dist/modules/users/presentation/profile-routes.js';
import {createReceiver} from '../apps/api/dist/modules/payments/application/receiver.js';
import {createReceiverRouter} from '../apps/api/dist/modules/payments/presentation/receiver-routes.js';
import { test, expect } from '@jest/globals';
import { spawnSync } from 'node:child_process';
import { offlineEnvironment } from '../scripts/test-environment.mjs';
import { productContractCases, catalogRows, validProductInput } from './fixtures/products.mjs';
import { requestContractCases } from './fixtures/requests.mjs';
import { createRealRequestFixture } from './helpers/request-real-fixture.mjs';
import { withHttpHarness } from './helpers/http-harness.mjs';
import { createProductCases } from '../apps/api/dist/modules/catalog/application/products.js';
import { createPublicProductCases } from '../apps/api/dist/modules/catalog/application/public-products.js';
import { createProductRouter } from '../apps/api/dist/modules/catalog/presentation/product-routes.js';
import { createRequestRouter } from '../apps/api/dist/modules/agreements/presentation/request-routes.js';
import { createSessionRouter } from '../apps/api/dist/modules/users/presentation/session-routes.js';
import { createAccess } from '../apps/api/dist/modules/users/application/get-session.js';
import { AccessFailure } from '../apps/api/dist/modules/users/application/access-ports.js';

test('T050: operaciones modulares HTTP reales concuerdan con OpenAPI, sin persistir inválidos', async () => {
  const captures = [];
  async function capture(base, path, method = 'GET', input, authorization = 'Bearer synthetic-test-only') {
    const response = await fetch(base + '/api/v1' + path, {
      method, headers: { 'content-type': 'application/json', authorization }, ...(input === undefined ? {} : { body: JSON.stringify(input) }),
    });
    const observation = { path, method, status: response.status, cache_control: response.headers.get('cache-control'), response: response.headers.get('content-type')?.includes('spreadsheetml.sheet')?Buffer.from(await response.arrayBuffer()).toString('base64'):await response.json(), ...(input === undefined ? {} : { request: input }) };
    captures.push(observation); return observation;
  }
  for (const item of productContractCases) {
    let rows = structuredClone(catalogRows); const before = structuredClone(rows); const inserts = [];
    const repository = {
      async insert(input) {
        inserts.push(input);
        const row = { ...input, id: '10000000-0000-4000-8000-000000000100', owner_id: item.actorId, is_available: true, created_at: '2026-11-26T13:00:00.000Z' };
        rows.push(row); return row;
      },
      async list() { return item.expectedRows ?? []; }, async detail() { return item.expectedRows?.[0] ?? null; },
    };
    const cases = createProductCases({ requireEnabled: async () => ({ user_id: item.actorId, enabled: true }) }, repository);
    const publicCases = createPublicProductCases({ async list() { return item.expectedRows ?? []; }, async detail() { return item.expectedRows?.[0] ?? null; } });
    await withHttpHarness(createProductRouter, { cases, publicCases, guard: (_req, res, next) => { res.locals.jwt = item.bearer; next(); } }, async base => {
      const write = ['create', 'invalid'].includes(item.kind);
      const result = await capture(base, item.kind === 'detail' ? `/products/${item.productId}` : '/products', write ? 'POST' : 'GET', write ? item.input : undefined);
      expect(result.status).toBe(item.status);
      if (item.kind === 'invalid') {
        expect(result.response.error.fields.length).toBeGreaterThan(0); expect(inserts).toEqual([]); expect(rows).toEqual(before);
      }
    });
  }
  for (const item of requestContractCases) {
    const fixture = createRealRequestFixture(item);
    const guard = (_req, res, next) => { if (item.authorization === '') throw new AccessFailure('unauthorized'); res.locals.jwt = item.bearer; next(); };
    await withHttpHarness(createRequestRouter, { ...fixture, guard }, async base => {
      const path = item.action === 'send' ? '/requests' : item.action === 'decision' ? `/requests/${item.requestId}/decision` : item.action === 'detail' ? `/requests/${item.requestId}` : `/requests${item.direction === undefined ? '' : '?direction=' + item.direction}`;
      const write = ['send', 'decision'].includes(item.action);
      const result = await capture(base, path, write ? 'POST' : 'GET', write ? item.input : undefined);
      expect(result.status).toBe(item.status);
      if (item.id === 'send-retry-hidden') {
        expect(fixture.calls.map(call => call.operation)).toEqual(['authorize', 'findOwnAttempt']);
        expect(fixture.snapshot()).toEqual(item.beforeRows);
      }
    });
  }
  const access = createAccess({ async verifyIdentity() { return { user_id: catalogRows[0].owner_id }; }, async readMembership(user_id) { return { user_id, enabled: true }; } });
  await withHttpHarness(createSessionRouter, access, async base => {
    expect((await capture(base, '/session')).status).toBe(200);
    expect((await capture(base, '/session', 'GET', undefined, '')).status).toBe(401);
  });
  const ownRow={...catalogRows[0]};
  const ownCases=createProductCases(access,{async owned(){return ownRow;},async listOwned(){return [ownRow];},async update(_id,_user,input){return {...ownRow,...input};},async setAvailability(_id,_user,available){return {...ownRow,is_available:available};}});
  await withHttpHarness(createProductRouter,{cases:ownCases,publicCases:createPublicProductCases({}),guard:(_req,res,next)=>{res.locals.jwt='synthetic';next();}},async base=>{
    expect((await capture(base,'/my/products')).status).toBe(200);
    expect((await capture(base,`/my/products/${ownRow.id}`)).status).toBe(200);
    expect((await capture(base,`/products/${ownRow.id}`,'PATCH',validProductInput)).status).toBe(200);
    expect((await capture(base,`/products/${ownRow.id}/availability`,'POST',{is_available:false})).status).toBe(200);
  });
  let ownProfile=null,receiver=null;
  const profileInput={name:'Synthetic member',school:'Synthetic school',description:'Synthetic biography'};
  const receiverInput={method:'Yape',holder:'Synthetic holder',destination:'Synthetic destination'};
  const guard=(_req,res,next)=>{res.locals.jwt='synthetic';next();};
  const profiles=createProfiles(access,{async read(id){return ownProfile?.user_id===id?ownProfile:null;},async save(input){ownProfile={...input,user_id:ownRow.owner_id,email_verified:true};return ownProfile;}});
  await withHttpHarness(()=>createProfileRouter(profiles,guard),undefined,async base=>{
    expect((await capture(base,'/me/profile')).response).toBeNull();
    expect((await capture(base,'/me/profile','PATCH',profileInput)).status).toBe(200);
    expect((await capture(base,`/profiles/${ownRow.owner_id}`)).status).toBe(200);
  });
  const receivers=createReceiver(access,{async read(){return receiver;},async save(input){receiver=input;return receiver;}});
  await withHttpHarness(()=>createReceiverRouter(receivers,guard),undefined,async base=>{
    expect((await capture(base,'/me/payment-settings')).response).toBeNull();
    expect((await capture(base,'/me/payment-settings','PATCH',receiverInput)).status).toBe(200);
  });
  const notice={id:'40000000-0000-4000-8000-000000000001',request_id:'50000000-0000-4000-8000-000000000001',event:'request_created',is_read:false,created_at:'2026-12-05T00:00:00Z'};
  await withHttpHarness(()=>createNoticeRouter(createNotices(access,{list:async()=>[notice],read:async()=>({...notice,is_read:true})}),guard),undefined,async base=>{expect((await capture(base,'/notifications')).status).toBe(200);expect((await capture(base,'/notifications/'+notice.id+'/read','POST',{})).status).toBe(200);});
  const review={id:'60000000-0000-4000-8000-000000000001',agreement_id:notice.request_id,stars:5,created_at:'2026-12-06T00:00:00Z'};
  await withHttpHarness(()=>createReviewRouter(createReviews(access,{own:async()=>null,save:async()=>review,reputation:async()=>({count:0,average:null})}),guard),undefined,async base=>{expect((await capture(base,'/profiles/'+notice.id+'/reputation')).status).toBe(200);expect((await capture(base,'/agreements/'+notice.request_id+'/review')).response).toBeNull();expect((await capture(base,'/agreements/'+notice.request_id+'/review','POST',{stars:5})).status).toBe(200);});

  const stamp='2026-12-06T00:00:00Z',uuid='70000000-0000-4000-8000-000000000001';
  const incident={id:uuid,reporter_id:ownRow.owner_id,target_type:'agreement',target_id:notice.request_id,reason:'Synthetic contract fixture',status:'open',revision:0,created_at:stamp,evidence_paths:[],history:[]};
  await withHttpHarness(()=>createIncidentRouter({list:async()=>[incident],detail:async()=>incident,report:async()=>incident,attach:async()=>incident},guard),undefined,async base=>{await capture(base,'/incidents');await capture(base,'/incidents/'+uuid);await capture(base,'/incidents','POST',{target_type:'agreement',target_id:notice.request_id,reason:'Synthetic',key:uuid});await capture(base,'/incidents/'+uuid+'/evidence','POST',{path:`${uuid}/${ownRow.owner_id}/${uuid}.png`});});
  const reservation={id:uuid,operation_id:notice.request_id,buyer_id:ownRow.owner_id,tutor_id:uuid,slot_id:uuid,starts_at:stamp,ends_at:'2026-12-06T01:00:00Z',status:'requested',revision:0,location:null,proposal_slot_id:null,proposer_id:null,proposal_status:null,history:[]};
  await withHttpHarness(()=>createTutoringRouter({availability:async()=>({items:[{id:uuid,tutor_id:uuid,starts_at:stamp,ends_at:reservation.ends_at}]}),list:async()=>({items:[reservation]}),detail:async()=>reservation,command:async()=>reservation},guard),undefined,async base=>{await capture(base,'/tutoring/availability?provider_id='+uuid);await capture(base,'/tutoring');await capture(base,'/tutoring/'+uuid);await capture(base,'/tutoring/commands','POST',{action:'confirm',key:uuid,id:uuid,revision:0});});
  const snapshot={categories:[],audit:[],incidents:[],publications:[],accounts:[],metrics:{manual_receipts_recorded:0}};
  await withHttpHarness(()=>createAdministrationRouter({categories:async()=>({items:[]}),access:async()=>({authorized:false,requires_mfa:false}),snapshot:async()=>snapshot,command:async()=>({audit_id:uuid,target_id:uuid,action:'category_create'}),report:async()=>exportAdministration(snapshot)},guard),undefined,async base=>{await capture(base,'/categories');await capture(base,'/admin/access');await capture(base,'/admin');await capture(base,'/admin/commands','POST',{action:'category_create',key:uuid,reason:'Synthetic',name:'Synthetic'});await capture(base,'/admin/report.xlsx');});
  const operation={id:notice.request_id,request_id:notice.request_id,buyer_id:ownRow.owner_id,seller_id:uuid,revision:0,state:{versions:[],approvals:[],fulfilled:false,received:false,payment_received:false,cancelled:false,events:[]}};
  await withHttpHarness(()=>createOperationRouter({list:async()=>[operation],detail:async()=>operation,command:async()=>operation},guard),undefined,async base=>{await capture(base,'/agreements');await capture(base,'/agreements/'+operation.id);await capture(base,'/agreements/'+operation.id+'/commands','POST',{action:'create',key:uuid,revision:0});});
  const validate = values => spawnSync('python', ['tools/openapi/validate_http.py'], { input: JSON.stringify(values), encoding: 'utf8', env: { ...offlineEnvironment(), PYTHONUTF8: '1', PYTHONDONTWRITEBYTECODE: '1' }, windowsHide: true });
  const correct = validate(captures);
  expect(correct.error).toBeUndefined(); expect(correct.stdout.trim()).toMatch(/^OPENAPI_HTTP_PASS /); expect(correct.status).toBe(0);
  console.info(correct.stdout.trim());
  for (const mutate of [value => { value[0].cache_control = 'public'; }, value => { value[0].status = 418; }, value => { value[0].response = { undocumented: true }; }]) {
    const bad = structuredClone(captures); mutate(bad); const result = validate(bad); expect(result.status).toBe(1);
  }
}, 30000);
