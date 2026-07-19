import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth';
import { requireRole } from '../middleware/requireRole';
import { validate } from '../middleware/validate';
import { availabilitySchema, offeredServicesSchema } from '../validators/provider.schema';
import * as providerController from '../controllers/provider.controller';

export const providerRouter = Router();

// Provider self-service only.
providerRouter.use(requireAuth, requireRole('PROVIDER'));

providerRouter.get('/me/availability', providerController.getAvailability);
providerRouter.put('/me/availability', validate(availabilitySchema), providerController.setAvailability);
providerRouter.get('/me/services', providerController.getServices);
providerRouter.put('/me/services', validate(offeredServicesSchema), providerController.setServices);
