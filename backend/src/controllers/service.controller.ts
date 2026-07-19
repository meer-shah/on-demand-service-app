import type { Request, Response } from 'express';
import { asyncHandler } from '../middleware/asyncHandler';
import { parsePagination } from '../lib/pagination';
import { parseId } from '../lib/parseId';
import * as serviceService from '../services/service.service';

export const list = asyncHandler(async (req: Request, res: Response) => {
  const categoryId = req.query.categoryId ? Number(req.query.categoryId) : undefined;
  const includeInactive = req.user?.role === 'ADMIN' && req.query.includeInactive === '1';
  const result = await serviceService.listServices(parsePagination(req.query), categoryId, includeInactive);
  res.json(result);
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  const service = await serviceService.createService(req.body);
  res.status(201).json({ service });
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  const service = await serviceService.updateService(parseId(req.params.id), req.body);
  res.json({ service });
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  const service = await serviceService.deactivateService(parseId(req.params.id));
  res.json({ service });
});

export const providers = asyncHandler(async (req: Request, res: Response) => {
  const items = await serviceService.listProvidersForService(parseId(req.params.id));
  res.json({ items });
});
