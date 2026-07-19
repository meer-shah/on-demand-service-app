import { UnauthorizedError } from '../errors';
import { verifyToken } from '../lib/jwt';
import { prisma } from '../lib/prisma';
import { asyncHandler } from './asyncHandler';

// Verify the Bearer JWT AND confirm the account still exists and is active.
// The DB check means a deactivated/deleted user's still-valid token is rejected
// immediately (JWTs are stateless, so we can't rely on the token alone).
export const requireAuth = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    throw new UnauthorizedError('Missing or malformed Authorization header');
  }

  const payload = verifyToken(header.slice('Bearer '.length));
  const user = await prisma.user.findUnique({
    where: { id: payload.id },
    select: { id: true, role: true, email: true, isActive: true },
  });
  if (!user || !user.isActive) {
    throw new UnauthorizedError('Account is inactive or no longer exists');
  }

  req.user = { id: user.id, role: user.role, email: user.email };
  next();
});
