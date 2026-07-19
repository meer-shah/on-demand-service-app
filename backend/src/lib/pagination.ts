import type { PageParams } from '../types';

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

// Parse ?page= & ?limit= into safe, clamped pagination params.
export function parsePagination(query: Record<string, unknown>): PageParams {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(MAX_LIMIT, Math.max(1, Number(query.limit) || DEFAULT_LIMIT));
  return { page, limit, skip: (page - 1) * limit, take: limit };
}

// Build a consistent pagination envelope for list responses.
export function buildMeta(total: number, { page, limit }: PageParams) {
  return { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) };
}
