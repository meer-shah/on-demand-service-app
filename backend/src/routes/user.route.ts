import { Router } from 'express';
import { validate } from '../middleware/validate';
import { requireAuth } from '../middleware/requireAuth';
import { requireRole } from '../middleware/requireRole';
import { updateMeSchema, createUserSchema, updateUserSchema } from '../validators/user.schema';
import * as userController from '../controllers/user.controller';

export const userRouter = Router();

// Self-service (any authenticated role). Registered before /:id so "me" is
// never captured as an :id param.
userRouter.patch('/me', requireAuth, validate(updateMeSchema), userController.updateMe);

// Admin user management.
userRouter.get('/', requireAuth, requireRole('ADMIN'), userController.list);
userRouter.post('/', requireAuth, requireRole('ADMIN'), validate(createUserSchema), userController.create);
userRouter.patch('/:id', requireAuth, requireRole('ADMIN'), validate(updateUserSchema), userController.setActive);
