import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth';
import { requireRole } from '../middleware/requireRole';
import { validate } from '../middleware/validate';
import { createServiceSchema, updateServiceSchema } from '../validators/service.schema';
import * as serviceController from '../controllers/service.controller';

export const serviceRouter = Router();

serviceRouter.get('/', requireAuth, serviceController.list);
serviceRouter.get('/:id/providers', requireAuth, serviceController.providers);
serviceRouter.post('/', requireAuth, requireRole('ADMIN'), validate(createServiceSchema), serviceController.create);
serviceRouter.put('/:id', requireAuth, requireRole('ADMIN'), validate(updateServiceSchema), serviceController.update);
serviceRouter.delete('/:id', requireAuth, requireRole('ADMIN'), serviceController.remove);
