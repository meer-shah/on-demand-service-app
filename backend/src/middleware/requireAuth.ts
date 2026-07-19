import type { Request, Response, NextFunction } from 'express';
import { UnauthorizedError } from '../errors';
import { verifyToken } from '../lib/jwt';

// Verify the Bearer JWT and attach the principal to req.user.
export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    throw new UnauthorizedError('Missing or malformed Authorization header');
  }
  req.user = verifyToken(header.slice('Bearer '.length));
  next();
}
