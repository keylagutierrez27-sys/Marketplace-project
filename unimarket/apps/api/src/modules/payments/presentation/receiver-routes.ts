import {Router} from 'express';
import type {RequestHandler} from 'express';
import type {createReceiver} from '../application/receiver.js';
export function createReceiverRouter(cases:ReturnType<typeof createReceiver>,guard:RequestHandler) {
 const router=Router();
 router.get('/me/payment-settings',guard,async(_req,res)=>res.json(await cases.read(res.locals.jwt)));
 router.patch('/me/payment-settings',guard,async(req,res)=>res.json(await cases.save(req.body,res.locals.jwt)));
 return router;
}
