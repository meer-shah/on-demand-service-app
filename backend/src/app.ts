import express, { type Application } from 'express';
import cors from 'cors';
import { env } from './config/env';
import { apiRouter } from './routes';
import { errorHandler } from './middleware/errorHandler';
import { NotFoundError } from './errors';

// Assemble the Express app (kept separate from server.ts so tests can import
// it without opening a port).
export function createApp(): Application {
  const app = express();

  app.use(cors({ origin: env.CORS_ORIGINS }));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api', apiRouter);

  // Unknown route → 404 through the same error pipeline.
  app.use((_req, _res, next) => next(new NotFoundError('Route not found')));

  app.use(errorHandler);
  return app;
}
