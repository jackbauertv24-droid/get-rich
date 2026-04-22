import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { getDb } from '../../infra/db/connection';
import { SqliteUserRepository } from '../../infra/db/repositories';
import { config } from '../../config';
import { createLogger } from '../../utils/logger';
import { ConflictError, UnauthorizedError, NotFoundError } from '../../utils/errors';
import { jwtService } from './jwt.service';
import { AuthResult, RegisterData, LoginData } from './types';
import { User } from '../../infra/db/types';

const logger = createLogger('AuthService');

export class AuthService {
  private userRepo = new SqliteUserRepository(getDb());

  async registerWithEmail(data: RegisterData): Promise<AuthResult> {
    const { email, username, password, displayName } = data;
    logger.info(`Registering user with email: ${email}`);

    const existingEmail = this.userRepo.findByEmail(email);
    if (existingEmail) {
      throw new ConflictError('Email already registered');
    }

    const existingUsername = this.userRepo.findByEmail(username);
    if (existingUsername) {
      throw new ConflictError('Username already taken');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const role = config.adminEmails.includes(email) ? 'admin' : 'user';

    const user = this.userRepo.create({
      id: uuidv4(),
      email,
      username,
      passwordHash,
      displayName: displayName || username,
      oauthProvider: undefined,
      oauthId: undefined,
      role,
    });

    const token = jwtService.generateToken({
      id: user.id,
      email: user.email,
      role: user.role,
    });

    logger.info(`User registered successfully: ${user.id}`);
    return { user, token };
  }

  async loginWithEmail(data: LoginData): Promise<AuthResult> {
    const { email, password } = data;
    logger.info(`Login attempt for email: ${email}`);

    const user = this.userRepo.findByEmail(email);
    if (!user || !user.passwordHash) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const token = jwtService.generateToken({
      id: user.id,
      email: user.email,
      role: user.role,
    });

    logger.info(`User logged in: ${user.id}`);
    return { user, token };
  }

  async handleGoogleOAuth(profile: { id: string; displayName: string; emails: Array<{ value: string }> }): Promise<AuthResult> {
    const email = profile.emails[0]?.value;
    if (!email) {
      throw new Error('No email from Google profile');
    }

    logger.info(`Google OAuth for email: ${email}`);

    let user = this.userRepo.findByOAuth('google', profile.id);

    if (!user) {
      user = this.userRepo.findByEmail(email);
      if (user) {
        logger.warn(`User with email ${email} already exists but not linked to Google`);
      }
    }

    if (!user) {
      const role = config.adminEmails.includes(email) ? 'admin' : 'user';
      user = this.userRepo.create({
        id: uuidv4(),
        email,
        username: `google_${profile.id.substring(0, 8)}`,
        displayName: profile.displayName || email.split('@')[0],
        oauthProvider: 'google',
        oauthId: profile.id,
        role,
      });
      logger.info(`New user created via Google OAuth: ${user.id}`);
    }

    const token = jwtService.generateToken({
      id: user.id,
      email: user.email,
      role: user.role,
    });

    return { user, token };
  }

  getUserById(id: string): User {
    const user = this.userRepo.findById(id);
    if (!user) {
      throw new NotFoundError('User', id);
    }
    return user;
  }
}

export const authService = new AuthService();
