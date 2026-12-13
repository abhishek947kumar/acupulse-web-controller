import { apiClient, ApiError } from './apiClient';
import type { User } from '../types/acupulse';

interface LocalAuthRecord {
  id: string;
  email: string;
  full_name: string;
  age?: number | null;
  gender?: User['gender'];
  patient_code: string;
  passwordHash: string;
  created_at: string;
}

const AUTH_USERS_KEY = 'acupulse_auth_users_v1';
const ACTIVE_USER_KEY = 'acupulse_active_user_v1';

async function hashPassword(password: string): Promise<string> {
  const input = `acupulse-salt::${password}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback deterministic hash for non-HTTPS/non-crypto environments
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `fnv-${(hash >>> 0).toString(16)}`;
}

function readLocalUsers(): LocalAuthRecord[] {
  try {
    const raw = localStorage.getItem(AUTH_USERS_KEY);
    return raw ? (JSON.parse(raw) as LocalAuthRecord[]) : [];
  } catch {
    return [];
  }
}

function writeLocalUsers(users: LocalAuthRecord[]) {
  localStorage.setItem(AUTH_USERS_KEY, JSON.stringify(users));
}

export interface AuthResult {
  user: User;
  isNewAccount: boolean;
  backendConnected: boolean;
}

class AuthService {
  public getActiveSessionUser(): User | null {
    try {
      const raw = localStorage.getItem(ACTIVE_USER_KEY);
      return raw ? (JSON.parse(raw) as User) : null;
    } catch {
      return null;
    }
  }

  public saveActiveSessionUser(user: User | null) {
    if (user) {
      localStorage.setItem(ACTIVE_USER_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(ACTIVE_USER_KEY);
    }
  }

  public async restoreSession(): Promise<{ user: User | null; backendConnected: boolean }> {
    const token = apiClient.getToken();
    const cached = this.getActiveSessionUser();

    if (token && token !== 'local-token' && token !== 'guest-token') {
      try {
        const remoteUser = await apiClient.get<User>('/users/me');
        const merged: User = { ...cached, ...remoteUser };
        this.saveActiveSessionUser(merged);
        return { user: merged, backendConnected: true };
      } catch {
        // Fall back to cached user if backend is offline
      }
    }

    return { user: cached, backendConnected: false };
  }

  public async register(
    fullName: string,
    email: string,
    password: string,
    age?: number | null
  ): Promise<AuthResult> {
    const normalizedEmail = email.trim().toLowerCase();
    const cleanName = fullName.trim();

    try {
      await apiClient.post('/auth/register', {
        email: normalizedEmail,
        password,
        full_name: cleanName,
        age: age ?? null,
      });
      const loginRes = await this.login(normalizedEmail, password);
      return { ...loginRes, isNewAccount: true };
    } catch (err) {
      if (err instanceof ApiError && err.statusCode !== 503) {
        throw err;
      }

      // Local AuthService registration
      const users = readLocalUsers();
      if (users.some((u) => u.email === normalizedEmail)) {
        throw new Error('An account with this email already exists.');
      }

      const id = `usr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const patientCode = `AP-${Math.floor(10000 + Math.random() * 90000)}`;
      const passwordHash = await hashPassword(password);
      const created_at = new Date().toISOString();

      const record: LocalAuthRecord = {
        id,
        email: normalizedEmail,
        full_name: cleanName,
        age: age ?? null,
        gender: '',
        patient_code: patientCode,
        passwordHash,
        created_at,
      };
      writeLocalUsers([...users, record]);

      const user: User = {
        id: record.id,
        email: record.email,
        full_name: record.full_name,
        age: record.age,
        gender: record.gender,
        patient_code: record.patient_code,
        created_at: record.created_at,
      };
      apiClient.saveToken('local-token');
      this.saveActiveSessionUser(user);
      return { user, isNewAccount: true, backendConnected: false };
    }
  }

  public async login(email: string, password: string): Promise<AuthResult> {
    const normalizedEmail = email.trim().toLowerCase();

    try {
      const res = await apiClient.post<{ access_token: string }>('/auth/login', {
        email: normalizedEmail,
        password,
      });
      apiClient.saveToken(res.access_token);
      const user = await apiClient.get<User>('/users/me');
      this.saveActiveSessionUser(user);
      return { user, isNewAccount: false, backendConnected: true };
    } catch (err) {
      if (err instanceof ApiError && err.statusCode !== 503) {
        throw err;
      }

      // Local AuthService login
      const users = readLocalUsers();
      const found = users.find((u) => u.email === normalizedEmail);
      if (!found) {
        throw new Error('Invalid email or password.');
      }
      const incomingHash = await hashPassword(password);
      if (found.passwordHash !== incomingHash) {
        throw new Error('Invalid email or password.');
      }

      const user: User = {
        id: found.id,
        email: found.email,
        full_name: found.full_name,
        age: found.age ?? null,
        gender: found.gender ?? '',
        patient_code: found.patient_code,
        created_at: found.created_at,
      };
      apiClient.saveToken('local-token');
      this.saveActiveSessionUser(user);
      return { user, isNewAccount: false, backendConnected: false };
    }
  }

  public continueAsGuest(): AuthResult {
    const guestUser: User = {
      id: 'guest-demo-user',
      email: 'guest@acupulse.demo',
      full_name: 'Guest Demo User',
      patient_code: 'AP-DEMO',
      is_guest: true,
      created_at: new Date().toISOString(),
    };
    apiClient.saveToken('guest-token');
    this.saveActiveSessionUser(guestUser);
    return { user: guestUser, isNewAccount: false, backendConnected: false };
  }

  public async resetPassword(email: string, newPassword: string): Promise<void> {
    const normalizedEmail = email.trim().toLowerCase();
    try {
      await apiClient.post('/auth/forgot-password', {
        email: normalizedEmail,
        new_password: newPassword,
      });
      return;
    } catch (err) {
      if (err instanceof ApiError && err.statusCode !== 503) {
        throw err;
      }
    }

    const users = readLocalUsers();
    const idx = users.findIndex((u) => u.email === normalizedEmail);
    if (idx === -1) {
      throw new Error('No local account found for that email address.');
    }
    users[idx].passwordHash = await hashPassword(newPassword);
    writeLocalUsers(users);
  }

  public async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string
  ): Promise<void> {
    const token = apiClient.getToken();
    if (token && token !== 'local-token' && token !== 'guest-token') {
      await apiClient.post('/auth/change-password', {
        current_password: currentPassword,
        new_password: newPassword,
      });
      return;
    }

    const users = readLocalUsers();
    const idx = users.findIndex((u) => u.id === userId);
    if (idx === -1) {
      throw new Error('Password changes are unavailable for Guest accounts.');
    }
    const currentHash = await hashPassword(currentPassword);
    if (users[idx].passwordHash !== currentHash) {
      throw new Error('Current password is incorrect.');
    }
    users[idx].passwordHash = await hashPassword(newPassword);
    writeLocalUsers(users);
  }

  public logout() {
    apiClient.deleteToken();
    this.saveActiveSessionUser(null);
  }
}

export const authService = new AuthService();
