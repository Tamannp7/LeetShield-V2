import { Request, Response, NextFunction } from 'express';

export function errorHandler(
  err: Error & { statusCode?: number },
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  const statusCode = err.statusCode || (err.name==='CastError'||err.name==='ValidationError'?400:(err as any).code===11000?409:500);
  console.error(`[Error] ${statusCode}: ${err.message}`);
  res.status(statusCode).json({
    error: statusCode === 500 ? 'Internal server error' : err.message,
  });
}
