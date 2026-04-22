import { Request, Response, NextFunction } from 'express';
import { ValidationError } from '../../utils/errors';

export function validateRegister(req: Request, _res: Response, next: NextFunction): void {
  const { email, username, password } = req.body;
  if (!email || typeof email !== 'string' || !email.includes('@')) {
    throw new ValidationError('Valid email is required');
  }
  if (!username || typeof username !== 'string' || username.length < 3) {
    throw new ValidationError('Username must be at least 3 characters');
  }
  if (!password || typeof password !== 'string' || password.length < 6) {
    throw new ValidationError('Password must be at least 6 characters');
  }
  next();
}

export function validateLogin(req: Request, _res: Response, next: NextFunction): void {
  const { email, password } = req.body;
  if (!email || typeof email !== 'string') {
    throw new ValidationError('Email is required');
  }
  if (!password || typeof password !== 'string') {
    throw new ValidationError('Password is required');
  }
  next();
}
