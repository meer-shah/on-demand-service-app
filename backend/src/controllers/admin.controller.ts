import type { Request, Response } from 'express';
import { asyncHandler } from '../middleware/asyncHandler';
import * as adminService from '../services/admin.service';

export const dashboard = asyncHandler(async (_req: Request, res: Response) => {
  res.json(await adminService.getDashboard());
});
