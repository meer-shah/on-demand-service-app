import { Router } from 'express';
import { authRouter } from './auth.route';
import { userRouter } from './user.route';
import { categoryRouter } from './category.route';
import { serviceRouter } from './service.route';
import { bookingRouter } from './booking.route';
import { providerRouter } from './provider.route';
import { adminRouter } from './admin.route';

// Aggregates every resource router under /api. New resources are mounted here.
export const apiRouter = Router();

apiRouter.use('/auth', authRouter);
apiRouter.use('/users', userRouter);
apiRouter.use('/categories', categoryRouter);
apiRouter.use('/services', serviceRouter);
apiRouter.use('/bookings', bookingRouter);
apiRouter.use('/providers', providerRouter);
apiRouter.use('/admin', adminRouter);
