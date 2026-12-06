import {Router} from 'express';
import type {RequestHandler} from 'express';
import type {createNotices} from '../application/notices.js';
export function createNoticeRouter(cases:ReturnType<typeof createNotices>,guard:RequestHandler){const router=Router();
 router.get('/notifications',guard,async(_req,res)=>res.json(await cases.list(res.locals.jwt)));
 router.post('/notifications/:id/read',guard,async(req,res)=>res.json(await cases.read(String(req.params.id),req.body,res.locals.jwt)));
 return router;
}
