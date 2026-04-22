import { Request, Response, NextFunction } from 'express';
import { ValidationError } from '../../utils/errors';

export function validateCreateListing(req: Request, _res: Response, next: NextFunction): void {
  const { itemId, price, quantity } = req.body;
  if (!itemId || typeof itemId !== 'string') {
    throw new ValidationError('itemId is required');
  }
  if (typeof price !== 'number' || price <= 0) {
    throw new ValidationError('price must be a positive number');
  }
  if (typeof quantity !== 'number' || quantity <= 0 || !Number.isInteger(quantity)) {
    throw new ValidationError('quantity must be a positive integer');
  }
  next();
}

export function validateBuyFromListing(req: Request, _res: Response, next: NextFunction): void {
  const { quantity } = req.body;
  if (typeof quantity !== 'number' || quantity <= 0 || !Number.isInteger(quantity)) {
    throw new ValidationError('quantity must be a positive integer');
  }
  next();
}
