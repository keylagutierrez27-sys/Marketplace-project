import {test} from '@jest/globals';import assert from 'node:assert/strict';import express from 'express';
import {createOperations} from '../apps/api/dist/modules/agreements/application/operations.js';
import {createOperationRouter} from '../apps/api/dist/modules/agreements/presentation/operation-routes.js';
import {httpErrors} from '../apps/api/dist/shared/presentation/http-errors.js';
const id='20000000-0000-4000-8000-000000000001',key='30000000-0000-4000-8000-000000000001';
test('operation HTTP requires session, preserves no-store and rejects protected payload',async()=>{
 let writes=0;const cases=createOperations({requireEnabled:async()=>({user_id:id,enabled:true})},{list:async()=>[],detail:async()=>null,command:async()=>{writes++;return {id,revision:1,buyer_id:id,seller_id:key,state:{}};}});
 const app=express();app.use(express.json());app.use((_req,res,next)=>{res.set('cache-control','no-store');next();});app.use(createOperationRouter(cases,(req,res,next)=>{if(req.headers.authorization!=='Bearer synthetic')return res.sendStatus(401);res.locals.jwt='synthetic';next();}));app.use(httpErrors);
 const server=app.listen(0,'127.0.0.1');await new Promise(resolve=>server.once('listening',resolve));const base=`http://127.0.0.1:${server.address().port}`;
 try{assert.equal((await fetch(base+'/agreements')).status,401);const headers={authorization:'Bearer synthetic','content-type':'application/json'};let r=await fetch(base+'/agreements',{headers});assert.equal(r.status,200);assert.equal(r.headers.get('cache-control'),'no-store');assert.equal(JSON.stringify(await r.json()),JSON.stringify({items:[]}));
 r=await fetch(base+`/agreements/${id}/commands`,{method:'POST',headers,body:JSON.stringify({action:'accept',revision:0,key,owner_id:id})});assert.equal(r.status,422);assert.equal(writes,0);
 r=await fetch(base+`/agreements/${id}/commands`,{method:'POST',headers,body:JSON.stringify({action:'accept',revision:0,key})});assert.equal(r.status,200);assert.equal(writes,1);
 }finally{await new Promise(resolve=>server.close(resolve));}
});
