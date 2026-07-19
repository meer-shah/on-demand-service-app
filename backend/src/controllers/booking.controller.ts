import type { Request, Response } from 'express';
import { asyncHandler } from '../middleware/asyncHandler';
import { parsePagination } from '../lib/pagination';
import { parseId } from '../lib/parseId';
import * as bookingService from '../services/booking.service';

export const create = asyncHandler(async (req: Request, res: Response) => {
  const booking = await bookingService.createBooking(req.user!.id, req.body);
  res.status(201).json({ booking });
});

export const list = asyncHandler(async (req: Request, res: Response) => {
  const result = await bookingService.listBookings(req.user!, parsePagination(req.query));
  res.json(result);
});

export const getOne = asyncHandler(async (req: Request, res: Response) => {
  const booking = await bookingService.getBooking(parseId(req.params.id), req.user!);
  res.json({ booking });
});

export const updateStatus = asyncHandler(async (req: Request, res: Response) => {
  const booking = await bookingService.updateStatus(parseId(req.params.id), req.body.status, req.user!);
  res.json({ booking });
});
