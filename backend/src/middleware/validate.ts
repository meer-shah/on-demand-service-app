import type { Request, Response, NextFunction, RequestHandler } from 'express';
import type { ZodTypeAny } from 'zod';

type Source = 'body' | 'query' | 'params';

// Validate a request part against a zod schema and replace it with the parsed
// (typed, stripped) value. Throwing ZodError is caught by errorHandler → 400.
export function validate(schema: ZodTypeAny, source: Source = 'body'): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    const parsed = schema.parse(req[source]);
    // req.query/params are writable in Express 4; body always is.
    (req as unknown as Record<Source, unknown>)[source] = parsed;
    next();
  };
}
