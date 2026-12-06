import {Router} from 'express';
import type {RequestHandler} from 'express';
import type {createIncidents} from '../application/incidents.js';
export function createIncidentRouter(cases:ReturnType<typeof createIncidents>,guard:RequestHandler){const router=Router();router.get('/incidents',guard,async(_req,res)=>res.json({items:await cases.list(res.locals.jwt)}));router.get('/incidents/:id',guard,async(req,res)=>res.json(await cases.detail(String(req.params.id),res.locals.jwt)));router.post('/incidents',guard,async(req,res)=>res.json(await cases.report(req.body,res.locals.jwt)));router.post('/incidents/:id/evidence',guard,async(req,res)=>res.json(await cases.attach(String(req.params.id),req.body,res.locals.jwt)));return router;}
