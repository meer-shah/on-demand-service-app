import { BadRequestError } from '../errors';

// Parse a route :id param into a positive integer, or 400.
export function parseId(raw: string): number {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) throw new BadRequestError('Invalid id parameter');
  return id;
}
