import type { Request, Response, NextFunction, RequestHandler } from 'express';

// Wrap an async controller so any thrown/rejected error is forwarded to the
// central error handler — no try/catch boilerplate in every controller (DRY).
export const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler =>
  (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
