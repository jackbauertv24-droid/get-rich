import { getDb } from '../../infra/db/connection';
import { SqliteUserRepository } from '../../infra/db/repositories';
import { NotFoundError, ConflictError } from '../../utils/errors';
import { createLogger } from '../../utils/logger';
import { UserProfile, toUserProfile, UpdateProfileData } from './types';

const logger = createLogger('UserService');

export class UserService {
  private userRepo = new SqliteUserRepository(getDb());

  getProfile(userId: string): UserProfile {
    const user = this.userRepo.findById(userId);
    if (!user) {
      throw new NotFoundError('User', userId);
    }
    return toUserProfile(user);
  }

  updateProfile(userId: string, data: UpdateProfileData): UserProfile {
    logger.info(`Updating profile for user ${userId}`, data);
    if (data.username) {
      const existing = this.userRepo.findByEmail(data.username);
      if (existing && existing.id !== userId) {
        throw new ConflictError('Username already taken');
      }
    }
    const user = this.userRepo.update(userId, data);
    return toUserProfile(user);
  }
}

export const userService = new UserService();
