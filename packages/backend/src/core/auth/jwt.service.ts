import jwt from 'jsonwebtoken';
import { config } from '../../config';
import { UserPayload } from './types';
import { UnauthorizedError } from '../../utils/errors';
import { createLogger } from '../../utils/logger';

const logger = createLogger('JwtService');

export class JwtService {
  generateToken(payload: UserPayload): string {
    logger.debug(`Generating token for user ${payload.id}`);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return jwt.sign(payload as object, config.jwt.secret, { expiresIn: config.jwt.expiresIn } as any);
  }

  verifyToken(token: string): UserPayload {
    try {
      return jwt.verify(token, config.jwt.secret) as UserPayload;
    } catch (err) {
      logger.warn('Token verification failed', err);
      throw new UnauthorizedError('Invalid or expired token');
    }
  }

  decodeToken(token: string): UserPayload | null {
    try {
      return jwt.decode(token) as UserPayload;
    } catch {
      return null;
    }
  }
}

export const jwtService = new JwtService();
