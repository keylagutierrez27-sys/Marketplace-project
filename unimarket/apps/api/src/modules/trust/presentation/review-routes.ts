import {Router} from 'express';
import type {RequestHandler} from 'express';
import type {createReviews} from '../application/reviews.js';
export function createReviewRouter(cases:ReturnType<typeof createReviews>,guard:RequestHandler){const router=Router();router.get('/profiles/:id/reputation',async(req,res)=>res.json(await cases.reputation(String(req.params.id))));router.get('/agreements/:id/review',guard,async(req,res)=>res.json(await cases.own(String(req.params.id),res.locals.jwt)));router.post('/agreements/:id/review',guard,async(req,res)=>res.json(await cases.save(String(req.params.id),req.body,res.locals.jwt)));return router;}
