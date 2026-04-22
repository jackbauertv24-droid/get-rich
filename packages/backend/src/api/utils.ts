import { Request } from 'express';

export function queryInt(req: Request, key: string): number | undefined {
  const val = req.query[key];
  if (!val) return undefined;
  if (typeof val === 'string') {
    const num = parseInt(val, 10);
    return isNaN(num) ? undefined : num;
  }
  if (Array.isArray(val) && typeof val[0] === 'string') {
    const num = parseInt(val[0], 10);
    return isNaN(num) ? undefined : num;
  }
  return undefined;
}

export function queryString(req: Request, key: string): string | undefined {
  const val = req.query[key];
  if (!val) return undefined;
  if (typeof val === 'string') return val;
  if (Array.isArray(val) && typeof val[0] === 'string') return val[0];
  return undefined;
}

export function param(req: Request, key: string): string {
  const val = req.params[key];
  return typeof val === 'string' ? val : Array.isArray(val) ? val[0] ?? '' : '';
}
