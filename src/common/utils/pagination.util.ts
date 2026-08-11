export interface PaginationParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface ResolvedPagination {
  skip: number;
  take: number;
  page: number;
  limit: number;
  orderBy: Record<string, 'asc' | 'desc'>;
}

/**
 * Resolves pagination + sorting params safely.
 * `allowedSortFields` acts as a whitelist so the client can never
 * inject an arbitrary/unsafe column into the ORDER BY clause.
 */
export function resolvePagination(
  params: PaginationParams,
  allowedSortFields: string[],
  defaultSortField = 'createdAt',
): ResolvedPagination {
  const page = Math.max(1, Number(params.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(params.limit) || 10));
  const skip = (page - 1) * limit;

  const sortBy =
    params.sortBy && allowedSortFields.includes(params.sortBy) ? params.sortBy : defaultSortField;
  const sortOrder = params.sortOrder === 'asc' ? 'asc' : 'desc';

  return {
    skip,
    take: limit,
    page,
    limit,
    orderBy: { [sortBy]: sortOrder },
  };
}

export function buildMeta(page: number, limit: number, total: number) {
  return {
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}
