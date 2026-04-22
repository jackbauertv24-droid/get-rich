export interface UserPayload {
  id: string;
  email: string;
  role: 'user' | 'admin';
}

export interface AuthResult {
  user: import('../../infra/db/types').User;
  token: string;
}

export interface RegisterData {
  email: string;
  username: string;
  password: string;
  displayName?: string;
}

export interface LoginData {
  email: string;
  password: string;
}
