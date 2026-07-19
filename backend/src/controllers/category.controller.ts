import type { Request, Response } from 'express';
import { asyncHandler } from '../middleware/asyncHandler';
import { parsePagination } from '../lib/pagination';
import { parseId } from '../lib/parseId';
import * as categoryService from '../services/category.service';

export const list = asyncHandler(async (req: Request, res: Response) => {
  const includeInactive = req.user?.role === 'ADMIN' && req.query.includeInactive === '1';
  const result = await categoryService.listCategories(parsePagination(req.query), includeInactive);
  res.json(result);
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  const category = await categoryService.createCategory(req.body);
  res.status(201).json({ category });
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  const category = await categoryService.updateCategory(parseId(req.params.id), req.body);
  res.json({ category });
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  const category = await categoryService.deactivateCategory(parseId(req.params.id));
  res.json({ category });
});
