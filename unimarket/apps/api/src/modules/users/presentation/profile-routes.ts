import {Router} from 'express';
import type {RequestHandler} from 'express';
import type {createProfiles} from '../application/profiles.js';
export function createProfileRouter(cases:ReturnType<typeof createProfiles>,guard:RequestHandler) {
 const router=Router();
 router.get('/profiles/:id',async(req,res)=>res.json(await cases.public(String(req.params.id))));
 router.get('/me/profile',guard,async(_req,res)=>res.json(await cases.own(res.locals.jwt)));
 router.patch('/me/profile',guard,async(req,res)=>res.json(await cases.save(req.body,res.locals.jwt)));
 return router;
}
