import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth';
import { requireRole } from '../middleware/requireRole';
import { validate } from '../middleware/validate';
import { createCategorySchema, updateCategorySchema } from '../validators/category.schema';
import * as categoryController from '../controllers/category.controller';

export const categoryRouter = Router();

// Any authenticated user can list; only admins mutate.
categoryRouter.get('/', requireAuth, categoryController.list);
categoryRouter.post('/', requireAuth, requireRole('ADMIN'), validate(createCategorySchema), categoryController.create);
categoryRouter.put('/:id', requireAuth, requireRole('ADMIN'), validate(updateCategorySchema), categoryController.update);
categoryRouter.delete('/:id', requireAuth, requireRole('ADMIN'), categoryController.remove);
