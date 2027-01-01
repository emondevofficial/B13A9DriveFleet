import type { NextFunction, Request, Response } from 'express';

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  console.error('Server error:', err instanceof Error ? err.message : err);
  if (res.headersSent) {
    return;
  }
  const status =
    typeof err === 'object' && err !== null && 'status' in err && typeof (err as { status?: unknown }).status === 'number'
      ? (err as { status: number }).status
      : 500;
  const message =
    status < 500 && err instanceof Error
      ? err.message
      : 'An unexpected server error occurred. Please try again.';
  res.status(status).json({ error: message });
}
