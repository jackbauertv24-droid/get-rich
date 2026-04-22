import { api, setToken, getToken, isAuthenticated } from '../api/client.js';

let currentUser = null;

export function getCurrentUser() {
  return currentUser;
}

export function isAdmin() {
  return currentUser?.role === 'admin';
}

export async function init() {
  if (!isAuthenticated()) return null;

  try {
    currentUser = await api.users.me();
    return currentUser;
  } catch (err) {
    console.error('Auth init failed:', err);
    setToken(null);
    return null;
  }
}

export async function register(email, username, password, displayName) {
  const result = await api.auth.register({ email, username, password, displayName });
  setToken(result.token);
  currentUser = result.user;
  return result;
}

export async function login(email, password) {
  const result = await api.auth.login({ email, password });
  setToken(result.token);
  currentUser = result.user;
  return result;
}

export function logout() {
  setToken(null);
  currentUser = null;
}

export async function updateProfile(data) {
  currentUser = await api.users.update(data);
  return currentUser;
}
