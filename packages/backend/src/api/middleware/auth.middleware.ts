import { Request, Response, NextFunction } from 'express';
import { jwtService } from '../../core/auth/jwt.service';
import { UserPayload } from '../../core/auth/types';
import { UnauthorizedError, ForbiddenError } from '../../utils/errors';

declare module 'express-serve-static-core' {
  interface Request {
    user?: UserPayload;
  }
}

export function authMiddleware(req: Request, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new UnauthorizedError('No token provided');
  }

  const token = authHeader.substring(7);
  const payload = jwtService.verifyToken(token);
  req.user = payload;
  next();
}

export function optionalAuth(req: Request, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    try {
      req.user = jwtService.verifyToken(token);
    } catch {
      // Continue without auth
    }
  }
  next();
}
