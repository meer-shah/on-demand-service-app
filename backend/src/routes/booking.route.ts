import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth';
import { requireRole } from '../middleware/requireRole';
import { validate } from '../middleware/validate';
import { createBookingSchema, updateStatusSchema } from '../validators/booking.schema';
import * as bookingController from '../controllers/booking.controller';

export const bookingRouter = Router();

// A booking is always made by the logged-in customer (customerId from the token).
bookingRouter.post('/', requireAuth, requireRole('CUSTOMER'), validate(createBookingSchema), bookingController.create);
bookingRouter.get('/', requireAuth, bookingController.list);
bookingRouter.get('/:id', requireAuth, bookingController.getOne);
// Transition authorization depends on role + ownership + current status (booking-rules).
bookingRouter.patch('/:id/status', requireAuth, validate(updateStatusSchema), bookingController.updateStatus);
