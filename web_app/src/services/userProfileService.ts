import { apiClient } from './apiClient';
import type {
  AcuPulseDevice,
  CustomPreset,
  TherapySession,
  User,
  UserPreferences,
} from '../types/acupulse';

export interface ScopedUserData {
  profile: User;
  preferences: UserPreferences;
  presets: CustomPreset[];
  devices: AcuPulseDevice[];
  sessions: TherapySession[];
}

const USER_DATA_PREFIX = 'acupulse_user_data_v1::';

const DEFAULT_PREFERENCES: UserPreferences = {
  intensitySafetyCap: 8,
  preferredDurationMinutes: 20,
  targetReliefAreas: ['sole_arch', 'stress_headache'],
  healthNotes: '',
};

function createStarterPresets(userId: string): CustomPreset[] {
  const now = new Date().toISOString();
  return [
    {
      id: `preset-calm-${userId.slice(-4)}`,
      name: 'Evening Wind-Down',
      focus: 'SLEEP_ISSUES',
      intensity: 3,
      durationMinutes: 20,
      targetPoints: ['heel_sleep', 'stress_headache'],
      createdAt: now,
    },
    {
      id: `preset-relief-${userId.slice(-4)}`,
      name: 'Tension & Anxiety Relief',
      focus: 'ANXIETY',
      intensity: 4,
      durationMinutes: 15,
      targetPoints: ['sole_arch', 'neck', 'shoulders'],
      createdAt: now,
    },
    {
      id: `preset-boost-${userId.slice(-4)}`,
      name: 'Morning Vitality Boost',
      focus: 'LOW_ENERGY',
      intensity: 6,
      durationMinutes: 10,
      targetPoints: ['sole_arch', 'lower_back'],
      createdAt: now,
    },
  ];
}

function createStarterSessions(userId: string): TherapySession[] {
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;
  return [
    {
      id: `seed-1-${userId.slice(-4)}`,
      device_id: 'starter-sole',
      focus: 'sleep_issues',
      status: 'completed',
      duration_minutes: 20,
      avg_intensity: 3,
      footstep_count: 142,
      created_at: new Date(now - 1 * day).toISOString(),
    },
    {
      id: `seed-2-${userId.slice(-4)}`,
      device_id: 'starter-sole',
      focus: 'anxiety',
      status: 'completed',
      duration_minutes: 15,
      avg_intensity: 4,
      footstep_count: 86,
      created_at: new Date(now - 3 * day).toISOString(),
    },
    {
      id: `seed-3-${userId.slice(-4)}`,
      device_id: 'starter-sole',
      focus: 'low_energy',
      status: 'completed',
      duration_minutes: 25,
      avg_intensity: 6,
      footstep_count: 310,
      created_at: new Date(now - 5 * day).toISOString(),
    },
  ];
}

class UserProfileService {
  private getStorageKey(userId: string): string {
    return `${USER_DATA_PREFIX}${userId}`;
  }

  public getOrInitUserData(user: User): ScopedUserData {
    const key = this.getStorageKey(user.id);
    const raw = localStorage.getItem(key);
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as ScopedUserData;
        return {
          profile: { ...user, ...parsed.profile },
          preferences: { ...DEFAULT_PREFERENCES, ...parsed.preferences },
          presets: Array.isArray(parsed.presets) ? parsed.presets : createStarterPresets(user.id),
          devices: Array.isArray(parsed.devices) ? parsed.devices : [],
          sessions: Array.isArray(parsed.sessions) ? parsed.sessions : createStarterSessions(user.id),
        };
      } catch {
        // Fall through to re-seed
      }
    }

    const seeded: ScopedUserData = {
      profile: user,
      preferences: { ...DEFAULT_PREFERENCES },
      presets: createStarterPresets(user.id),
      devices: [],
      sessions: createStarterSessions(user.id),
    };
    this.saveUserData(user.id, seeded);
    return seeded;
  }

  public saveUserData(userId: string, data: ScopedUserData) {
    localStorage.setItem(this.getStorageKey(userId), JSON.stringify(data));
  }

  public async updateProfileAndPreferences(
    userId: string,
    profileUpdates: Partial<User>,
    prefUpdates: Partial<UserPreferences>
  ): Promise<ScopedUserData> {
    const current = this.getOrInitUserData({
      id: userId,
      email: profileUpdates.email || '',
      full_name: profileUpdates.full_name || '',
    });

    const nextProfile: User = {
      ...current.profile,
      ...profileUpdates,
    };
    const nextPrefs: UserPreferences = {
      ...current.preferences,
      ...prefUpdates,
    };

    const token = apiClient.getToken();
    if (token && token !== 'local-token' && token !== 'guest-token') {
      try {
        const remote = await apiClient.patch<User>('/users/me', {
          full_name: nextProfile.full_name,
          age: nextProfile.age ?? null,
        });
        Object.assign(nextProfile, remote);
      } catch {
        // Keep local updates even if backend is offline
      }
    }

    const next: ScopedUserData = {
      ...current,
      profile: nextProfile,
      preferences: nextPrefs,
    };
    this.saveUserData(userId, next);
    return next;
  }

  public savePreset(userId: string, preset: Omit<CustomPreset, 'id' | 'createdAt'>): CustomPreset[] {
    const current = this.getOrInitUserData({ id: userId, email: '', full_name: '' });
    const newPreset: CustomPreset = {
      ...preset,
      id: `preset-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    const nextPresets = [newPreset, ...current.presets];
    this.saveUserData(userId, { ...current, presets: nextPresets });
    return nextPresets;
  }

  public deletePreset(userId: string, presetId: string): CustomPreset[] {
    const current = this.getOrInitUserData({ id: userId, email: '', full_name: '' });
    const nextPresets = current.presets.filter((p) => p.id !== presetId);
    this.saveUserData(userId, { ...current, presets: nextPresets });
    return nextPresets;
  }

  public saveDevices(userId: string, devices: AcuPulseDevice[]) {
    const current = this.getOrInitUserData({ id: userId, email: '', full_name: '' });
    this.saveUserData(userId, { ...current, devices });
  }

  public saveSessions(userId: string, sessions: TherapySession[]) {
    const current = this.getOrInitUserData({ id: userId, email: '', full_name: '' });
    this.saveUserData(userId, { ...current, sessions });
  }
}

export const userProfileService = new UserProfileService();
