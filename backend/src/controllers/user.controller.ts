import type { Request, Response } from 'express';
import type { Role } from '@prisma/client';
import { asyncHandler } from '../middleware/asyncHandler';
import { parsePagination } from '../lib/pagination';
import { parseId } from '../lib/parseId';
import * as userService from '../services/user.service';

export const updateMe = asyncHandler(async (req: Request, res: Response) => {
  const user = await userService.updateMe(req.user!.id, req.body);
  res.json({ user });
});

// --- Admin-only ---

export const list = asyncHandler(async (req: Request, res: Response) => {
  const role = req.query.role as Role | undefined;
  const result = await userService.listUsers(parsePagination(req.query), role);
  res.json(result);
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  const user = await userService.createUser(req.body);
  res.status(201).json({ user });
});

export const setActive = asyncHandler(async (req: Request, res: Response) => {
  const user = await userService.setUserActive(parseId(req.params.id), req.body.isActive);
  res.json({ user });
});
