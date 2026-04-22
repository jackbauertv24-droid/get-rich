import { User } from '../../infra/db/types';

export interface UserProfile {
  id: string;
  email: string;
  username: string;
  displayName: string | null;
  role: 'user' | 'admin';
  pointBalance: number;
  createdAt: string;
}

export function toUserProfile(user: User): UserProfile {
  return {
    id: user.id,
    email: user.email,
    username: user.username,
    displayName: user.displayName,
    role: user.role,
    pointBalance: user.pointBalance,
    createdAt: user.createdAt,
  };
}

export interface UpdateProfileData {
  displayName?: string;
  username?: string;
}
