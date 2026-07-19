import type { Request, Response } from 'express';
import type { Role } from '@prisma/client';
import { asyncHandler } from '../middleware/asyncHandler';
import { parsePagination } from '../lib/pagination';
import { parseId } from '../lib/parseId';
import { BadRequestError } from '../errors';
import * as userService from '../services/user.service';

const ROLES: Role[] = ['CUSTOMER', 'PROVIDER', 'ADMIN'];

export const updateMe = asyncHandler(async (req: Request, res: Response) => {
  const user = await userService.updateMe(req.user!.id, req.body);
  res.json({ user });
});

// --- Admin-only ---

export const list = asyncHandler(async (req: Request, res: Response) => {
  const roleRaw = req.query.role;
  if (roleRaw !== undefined && !ROLES.includes(roleRaw as Role)) {
    throw new BadRequestError('Invalid role filter');
  }
  const result = await userService.listUsers(parsePagination(req.query), roleRaw as Role | undefined);
  res.json(result);
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  const user = await userService.createUser(req.body);
  res.status(201).json({ user });
});

export const setActive = asyncHandler(async (req: Request, res: Response) => {
  const id = parseId(req.params.id);
  // An admin cannot deactivate their own account (would lock themselves out).
  if (id === req.user!.id && req.body.isActive === false) {
    throw new BadRequestError('You cannot deactivate your own account');
  }
  const user = await userService.setUserActive(id, req.body.isActive);
  res.json({ user });
});
