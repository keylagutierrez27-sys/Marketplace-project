import {Router} from 'express';
import type {RequestHandler} from 'express';
import type {createOperations} from '../application/operations.js';
export function createOperationRouter(cases:ReturnType<typeof createOperations>,guard:RequestHandler){const router=Router();
 router.get('/agreements',guard,async(_req,res)=>res.json({items:await cases.list(res.locals.jwt)}));
 router.get('/agreements/:id',guard,async(req,res)=>res.json(await cases.detail(String(req.params.id),res.locals.jwt)));
 router.post('/agreements/:id/commands',guard,async(req,res)=>res.json(await cases.command(String(req.params.id),req.body,res.locals.jwt)));
 return router;
}
