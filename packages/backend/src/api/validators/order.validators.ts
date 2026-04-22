import { Request, Response, NextFunction } from 'express';
import { ValidationError } from '../../utils/errors';

export function validatePlaceOrder(req: Request, _res: Response, next: NextFunction): void {
  const { itemId, side, price, quantity } = req.body;
  if (!itemId || typeof itemId !== 'string') {
    throw new ValidationError('itemId is required');
  }
  if (!side || !['bid', 'ask'].includes(side)) {
    throw new ValidationError('side must be "bid" or "ask"');
  }
  if (typeof price !== 'number' || price <= 0) {
    throw new ValidationError('price must be a positive number');
  }
  if (typeof quantity !== 'number' || quantity <= 0 || !Number.isInteger(quantity)) {
    throw new ValidationError('quantity must be a positive integer');
  }
  next();
}
