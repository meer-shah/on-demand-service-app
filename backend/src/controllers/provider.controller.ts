import type { Request, Response } from 'express';
import { asyncHandler } from '../middleware/asyncHandler';
import * as providerService from '../services/provider.service';

export const getAvailability = asyncHandler(async (req: Request, res: Response) => {
  const items = await providerService.getAvailability(req.user!.id);
  res.json({ items });
});

export const setAvailability = asyncHandler(async (req: Request, res: Response) => {
  const items = await providerService.setAvailability(req.user!.id, req.body);
  res.json({ items });
});

export const getServices = asyncHandler(async (req: Request, res: Response) => {
  const items = await providerService.getOfferedServices(req.user!.id);
  res.json({ items });
});

export const setServices = asyncHandler(async (req: Request, res: Response) => {
  const items = await providerService.setOfferedServices(req.user!.id, req.body);
  res.json({ items });
});
