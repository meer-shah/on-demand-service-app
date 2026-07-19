import jwt, { type SignOptions } from 'jsonwebtoken';
import type { Role } from '@prisma/client';
import { env } from '../config/env';
import { UnauthorizedError } from '../errors';
import type { AuthUser } from '../types';

interface TokenSubject {
  id: number;
  role: Role;
  email: string;
}

export function signToken(user: TokenSubject): string {
  const options: SignOptions = {
    subject: String(user.id),
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  };
  return jwt.sign({ role: user.role, email: user.email }, env.JWT_SECRET, options);
}

export function verifyToken(token: string): AuthUser {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as jwt.JwtPayload;
    return { id: Number(decoded.sub), role: decoded.role as Role, email: decoded.email as string };
  } catch {
    throw new UnauthorizedError('Invalid or expired token');
  }
}
