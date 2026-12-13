import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { apiClient } from '../services/apiClient';
import { authService } from '../services/authService';
import { bleService, type BleStatusSnapshot } from '../services/bleService';
import { userProfileService } from '../services/userProfileService';
import {
  MASSAGE_COMMAND,
  type AcuPulseDevice,
  type AppRoute,
  type BackendTherapyFocus,
  type CustomPreset,
  type ReliefArea,
  type TherapyFocusCode,
  type TherapySession,
  type User,
  type UserPreferences,
  type VibrationPattern,
} from '../types/acupulse';

interface AppContextValue {
  route: AppRoute;
  navigate: (next: AppRoute, options?: { authLoginMode?: boolean }) => void;
  authLoginMode: boolean;
  setAuthLoginMode: (val: boolean) => void;
  authReady: boolean;

  isLoading: boolean;
  errorMessage: string | null;
  clearError: () => void;
  isOfflineBackend: boolean;

  currentUser: User | null;
  preferences: UserPreferences;
  presets: CustomPreset[];
  devices: AcuPulseDevice[];
  connectedDevice: AcuPulseDevice | null;
  activeSession: TherapySession | null;
  history: TherapySession[];

  selectedFocus: TherapyFocusCode;
  setSelectedFocus: (focus: TherapyFocusCode) => void;
  pattern: VibrationPattern;
  setPattern: (pattern: VibrationPattern) => void;
  intensity: number;
  setIntensity: (val: number) => void;
  sessionDurationMinutes: number;
  setSessionDurationMinutes: (mins: number) => void;
  secondsRemaining: number;
  sessionFootstepCount: number;
  totalFootstepCount: number;

  ble: BleStatusSnapshot;

  login: (email: string, password: string) => Promise<void>;
  register: (fullName: string, email: string, password: string, age?: number | null) => Promise<void>;
  continueAsGuest: () => void;
  resetPassword: (email: string, newPassword: string) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  updateProfile: (profileUpdates: Partial<User>, prefUpdates: Partial<UserPreferences>) => Promise<void>;
  logout: () => void;

  saveCustomPreset: (name: string, targetPoints?: ReliefArea[]) => void;
  deleteCustomPreset: (presetId: string) => void;
  applyPreset: (preset: CustomPreset) => void;

  loadDevices: () => Promise<void>;
  pairDevice: (modelName: string) => Promise<void>;
  calibrateDevice: (deviceId?: string) => Promise<void>;
  disconnectDevice: (deviceId?: string) => Promise<void>;
  deleteDevice: (deviceId: string) => Promise<void>;

  startTherapySession: (focus?: TherapyFocusCode) => Promise<void>;
  pauseTherapySession: () => Promise<void>;
  resumeTherapySession: () => Promise<void>;
  endTherapySession: () => Promise<void>;
  emergencyStop: () => Promise<void>;
  loadHistory: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

const PUBLIC_ROUTES: AppRoute[] = ['welcome', 'auth'];

function mapFocusToBackend(focus: string): BackendTherapyFocus {
  const upper = focus.toUpperCase();
  if (upper === 'ANXIETY') return 'anxiety';
  if (upper === 'SLEEP_ISSUES') return 'sleep_issues';
  if (upper === 'LOW_ENERGY') return 'low_energy';
  return 'persistent_sadness';
}

const DEFAULT_PREFS: UserPreferences = {
  intensitySafetyCap: 8,
  preferredDurationMinutes: 20,
  targetReliefAreas: ['sole_arch', 'stress_headache'],
  healthNotes: '',
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<AppRoute>('welcome');
  const [authLoginMode, setAuthLoginMode] = useState(true);
  const [authReady, setAuthReady] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isOfflineBackend, setIsOfflineBackend] = useState(false);

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [preferences, setPreferences] = useState<UserPreferences>(DEFAULT_PREFS);
  const [presets, setPresets] = useState<CustomPreset[]>([]);
  const [devices, setDevices] = useState<AcuPulseDevice[]>([]);
  const [connectedDevice, setConnectedDevice] = useState<AcuPulseDevice | null>(null);
  const [activeSession, setActiveSession] = useState<TherapySession | null>(null);
  const [history, setHistory] = useState<TherapySession[]>([]);

  const [selectedFocus, setSelectedFocus] = useState<TherapyFocusCode>('SADNESS');
  const [pattern, setPatternState] = useState<VibrationPattern>('steady');
  const [intensity, setIntensityState] = useState<number>(3);
  const [sessionDurationMinutes, setSessionDurationMinutes] = useState<number>(20);
  const [secondsRemaining, setSecondsRemaining] = useState<number>(1200);
  const [sessionFootstepCount, setSessionFootstepCount] = useState<number>(0);

  const [ble, setBle] = useState<BleStatusSnapshot>(bleService.getSnapshot());
  const timerRef = useRef<number | null>(null);
  const currentUserRef = useRef<User | null>(null);
  const connectedDeviceRef = useRef<AcuPulseDevice | null>(null);
  const activeSessionRef = useRef<TherapySession | null>(null);
  const intensityRef = useRef<number>(intensity);
  const sessionStepsRef = useRef<number>(0);
  const safetyCapRef = useRef<number>(preferences.intensitySafetyCap);

  currentUserRef.current = currentUser;
  connectedDeviceRef.current = connectedDevice;
  activeSessionRef.current = activeSession;
  intensityRef.current = intensity;
  sessionStepsRef.current = sessionFootstepCount;
  safetyCapRef.current = preferences.intensitySafetyCap;

  const clearError = useCallback(() => setErrorMessage(null), []);

  // Route protection: unauthenticated users can only access welcome & auth
  const navigate = useCallback(
    (next: AppRoute, options?: { authLoginMode?: boolean }) => {
      clearError();
      if (options?.authLoginMode !== undefined) {
        setAuthLoginMode(options.authLoginMode);
      }
      if (!currentUserRef.current && !PUBLIC_ROUTES.includes(next)) {
        setAuthLoginMode(true);
        setRoute('auth');
        return;
      }
      setRoute(next);
    },
    [clearError]
  );

  const hydrateUserScope = useCallback((user: User) => {
    const scoped = userProfileService.getOrInitUserData(user);
    setCurrentUser(scoped.profile);
    setPreferences(scoped.preferences);
    setPresets(scoped.presets);
    setDevices(scoped.devices);
    setConnectedDevice(
      scoped.devices.find((d) => d.status === 'connected') || scoped.devices[0] || null
    );
    setHistory(scoped.sessions);
    setSessionDurationMinutes(scoped.preferences.preferredDurationMinutes || 20);
    setIntensityState((prev) => Math.min(prev, scoped.preferences.intensitySafetyCap || 10));
  }, []);

  // Subscribe to BLE state updates
  useEffect(() => {
    const unsubBle = bleService.subscribe(setBle);
    const unsubSteps = bleService.onStepDetected(() => {
      setSessionFootstepCount((prev) => prev + 1);
      const dev = connectedDeviceRef.current;
      const usr = currentUserRef.current;
      if (dev) {
        setConnectedDevice((prev) =>
          prev ? { ...prev, footstep_count: (prev.footstep_count ?? 0) + 1 } : prev
        );
        setDevices((prev) => {
          const updated = prev.map((d) =>
            d.id === dev.id ? { ...d, footstep_count: (d.footstep_count ?? 0) + 1 } : d
          );
          if (usr) userProfileService.saveDevices(usr.id, updated);
          return updated;
        });
        if (!dev.id.startsWith('local-') && !dev.id.startsWith('guest-')) {
          apiClient.post(`/devices/${dev.id}/steps?increment=1`).catch(() => {});
        }
      }
    });

    return () => {
      unsubBle();
      unsubSteps();
    };
  }, []);

  const stopTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const loadHistory = useCallback(async () => {
    const usr = currentUserRef.current;
    if (!usr) return;
    const token = apiClient.getToken();
    if (token && token !== 'local-token' && token !== 'guest-token') {
      try {
        const res = await apiClient.get<TherapySession[]>('/therapy/sessions?skip=0&limit=50');
        if (Array.isArray(res)) {
          setHistory(res);
          userProfileService.saveSessions(usr.id, res);
          setIsOfflineBackend(false);
          return;
        }
      } catch {
        setIsOfflineBackend(true);
      }
    }
    const scoped = userProfileService.getOrInitUserData(usr);
    setHistory(scoped.sessions);
  }, []);

  const loadDevices = useCallback(async () => {
    const usr = currentUserRef.current;
    if (!usr) return;
    const token = apiClient.getToken();
    if (token && token !== 'local-token' && token !== 'guest-token') {
      try {
        const res = await apiClient.get<AcuPulseDevice[]>('/devices/');
        if (Array.isArray(res)) {
          setDevices(res);
          userProfileService.saveDevices(usr.id, res);
          setConnectedDevice(res.find((d) => d.status === 'connected') || res[0] || null);
          setIsOfflineBackend(false);
          return;
        }
      } catch {
        setIsOfflineBackend(true);
      }
    }
    const scoped = userProfileService.getOrInitUserData(usr);
    setDevices(scoped.devices);
    setConnectedDevice(
      scoped.devices.find((d) => d.status === 'connected') || scoped.devices[0] || null
    );
  }, []);

  // Restore persisted user session on page reload
  useEffect(() => {
    const restore = async () => {
      const { user, backendConnected } = await authService.restoreSession();
      if (user) {
        setIsOfflineBackend(!backendConnected);
        hydrateUserScope(user);
        if (backendConnected) {
          currentUserRef.current = user;
          await loadDevices();
          await loadHistory();
        }
        setRoute('therapy-control');
      }
      setAuthReady(true);
    };
    void restore();
    return () => stopTimer();
  }, [hydrateUserScope, loadDevices, loadHistory, stopTimer]);

  const endTherapySession = useCallback(async () => {
    const session = activeSessionRef.current;
    const usr = currentUserRef.current;
    if (!session || !usr) return;

    stopTimer();
    await bleService.sendCommand(MASSAGE_COMMAND.STOP);

    const elapsedMinutes = Math.max(
      1,
      Math.round((sessionDurationMinutes * 60 - secondsRemaining) / 60)
    );
    const finalRecord: TherapySession = {
      ...session,
      status: 'completed',
      duration_minutes: elapsedMinutes,
      avg_intensity: Math.round(intensityRef.current),
      footstep_count: sessionStepsRef.current,
      ended_at: new Date().toISOString(),
    };

    if (!session.id.startsWith('local-')) {
      try {
        await apiClient.post(`/therapy/sessions/${session.id}/end`, {
          avg_intensity: Math.round(intensityRef.current),
          duration_minutes: elapsedMinutes,
          footstep_count: sessionStepsRef.current,
        });
      } catch {
        setIsOfflineBackend(true);
      }
    }

    const scoped = userProfileService.getOrInitUserData(usr);
    const updatedHistory = [
      finalRecord,
      ...scoped.sessions.filter((s) => s.id !== finalRecord.id),
    ];
    userProfileService.saveSessions(usr.id, updatedHistory);
    setHistory(updatedHistory);
    setActiveSession(null);
  }, [secondsRemaining, sessionDurationMinutes, stopTimer]);

  const startTimer = useCallback(() => {
    stopTimer();
    timerRef.current = window.setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          stopTimer();
          void endTherapySession();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, [endTherapySession, stopTimer]);

  const setPattern = useCallback((nextPattern: VibrationPattern) => {
    setPatternState(nextPattern);
    void bleService.setPattern(nextPattern);
  }, []);

  const setIntensity = useCallback((val: number) => {
    const cap = safetyCapRef.current || 10;
    const clamped = Math.min(cap, Math.max(1, val));
    setIntensityState(clamped);
    const pwm = Math.round(((clamped - 1) / 9) * 255);
    void bleService.sendMotorSpeedPwm(pwm);
  }, []);

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const { user, backendConnected } = await authService.login(email, password);
      setIsOfflineBackend(!backendConnected);
      currentUserRef.current = user;
      hydrateUserScope(user);
      if (backendConnected) {
        await loadDevices();
        await loadHistory();
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Login failed';
      setErrorMessage(msg);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (
    fullName: string,
    email: string,
    password: string,
    age?: number | null
  ) => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const { user, backendConnected } = await authService.register(
        fullName,
        email,
        password,
        age
      );
      setIsOfflineBackend(!backendConnected);
      currentUserRef.current = user;
      hydrateUserScope(user);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Registration failed';
      setErrorMessage(msg);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const continueAsGuest = () => {
    clearError();
    const { user } = authService.continueAsGuest();
    setIsOfflineBackend(true);
    currentUserRef.current = user;
    hydrateUserScope(user);
    setRoute('therapy-control');
  };

  const resetPassword = async (email: string, newPassword: string) => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      await authService.resetPassword(email, newPassword);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reset password';
      setErrorMessage(msg);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const changePassword = async (currentPassword: string, newPassword: string) => {
    if (!currentUser) return;
    setIsLoading(true);
    setErrorMessage(null);
    try {
      await authService.changePassword(currentUser.id, currentPassword, newPassword);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to change password';
      setErrorMessage(msg);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const updateProfile = async (
    profileUpdates: Partial<User>,
    prefUpdates: Partial<UserPreferences>
  ) => {
    if (!currentUser) return;
    setIsLoading(true);
    try {
      const updated = await userProfileService.updateProfileAndPreferences(
        currentUser.id,
        profileUpdates,
        prefUpdates
      );
      setCurrentUser(updated.profile);
      authService.saveActiveSessionUser(updated.profile);
      setPreferences(updated.preferences);
      setSessionDurationMinutes(updated.preferences.preferredDurationMinutes);
      setIntensityState((prev) => Math.min(prev, updated.preferences.intensitySafetyCap));
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    stopTimer();
    bleService.disconnect();
    authService.logout();
    currentUserRef.current = null;
    setCurrentUser(null);
    setConnectedDevice(null);
    setDevices([]);
    setPresets([]);
    setHistory([]);
    setActiveSession(null);
    setRoute('welcome');
  };

  const saveCustomPreset = (name: string, targetPoints?: ReliefArea[]) => {
    if (!currentUser) return;
    const next = userProfileService.savePreset(currentUser.id, {
      name: name.trim() || 'Custom Preset',
      focus: selectedFocus,
      intensity: Math.round(intensity),
      durationMinutes: sessionDurationMinutes,
      pattern,
      targetPoints: targetPoints || preferences.targetReliefAreas,
    });
    setPresets(next);
  };

  const deleteCustomPreset = (presetId: string) => {
    if (!currentUser) return;
    const next = userProfileService.deletePreset(currentUser.id, presetId);
    setPresets(next);
  };

  const applyPreset = (preset: CustomPreset) => {
    setSelectedFocus(preset.focus);
    setSessionDurationMinutes(preset.durationMinutes);
    if (preset.pattern) {
      setPattern(preset.pattern);
    }
    setIntensity(preset.intensity);
  };

  const pairDevice = async (modelName: string) => {
    const usr = currentUserRef.current;
    if (!usr) return;
    setIsLoading(true);
    setErrorMessage(null);
    const cleanName = modelName.trim() || 'AcuPulse Smart Shoe';
    const token = apiClient.getToken();

    if (token && token !== 'local-token' && token !== 'guest-token') {
      try {
        const res = await apiClient.post<AcuPulseDevice>('/devices/', {
          model_name: cleanName,
        });
        setConnectedDevice(res);
        await loadDevices();
        setIsLoading(false);
        return;
      } catch {
        setIsOfflineBackend(true);
      }
    }

    const localDev: AcuPulseDevice = {
      id: `local-dev-${Date.now()}`,
      model_name: cleanName,
      status: 'connected',
      left_battery_pct: ble.batteryLevel,
      right_battery_pct: ble.batteryLevel,
      footstep_count: ble.footstepCount,
    };
    const next = [localDev, ...devices.filter((d) => d.model_name !== cleanName)];
    setDevices(next);
    setConnectedDevice(localDev);
    userProfileService.saveDevices(usr.id, next);
    setIsLoading(false);
  };

  const calibrateDevice = async (deviceId?: string) => {
    const usr = currentUserRef.current;
    const targetId = deviceId || connectedDevice?.id;
    if (!targetId || !usr) return;
    setErrorMessage(null);
    if (!targetId.startsWith('local-')) {
      try {
        const res = await apiClient.post<AcuPulseDevice>(`/devices/${targetId}/calibrate`);
        setConnectedDevice(res);
        await loadDevices();
        return;
      } catch {
        setIsOfflineBackend(true);
      }
    }
    const updated = devices.map((d) =>
      d.id === targetId ? { ...d, last_calibrated_at: new Date().toISOString() } : d
    );
    setDevices(updated);
    userProfileService.saveDevices(usr.id, updated);
  };

  const disconnectDevice = async (deviceId?: string) => {
    const usr = currentUserRef.current;
    const targetId = deviceId || connectedDevice?.id;
    bleService.disconnect();
    if (!targetId || !usr) return;
    if (!targetId.startsWith('local-')) {
      try {
        await apiClient.post(`/devices/${targetId}/disconnect`);
        await loadDevices();
        return;
      } catch {
        setIsOfflineBackend(true);
      }
    }
    const updated = devices.map((d) =>
      d.id === targetId ? { ...d, status: 'disconnected' } : d
    );
    setDevices(updated);
    if (connectedDevice?.id === targetId) {
      setConnectedDevice({ ...connectedDevice, status: 'disconnected' });
    }
    userProfileService.saveDevices(usr.id, updated);
  };

  const deleteDevice = async (deviceId: string) => {
    const usr = currentUserRef.current;
    if (!usr) return;
    setIsLoading(true);
    if (!deviceId.startsWith('local-')) {
      try {
        await apiClient.delete(`/devices/${deviceId}`);
        await loadDevices();
        setIsLoading(false);
        return;
      } catch {
        setIsOfflineBackend(true);
      }
    }
    const next = devices.filter((d) => d.id !== deviceId);
    setDevices(next);
    if (connectedDevice?.id === deviceId) {
      setConnectedDevice(next[0] || null);
    }
    userProfileService.saveDevices(usr.id, next);
    setIsLoading(false);
  };

  const startTherapySession = async (focusOverride?: TherapyFocusCode) => {
    const focus = focusOverride || selectedFocus;
    const device = connectedDevice;
    if (!device && !ble.isConnected) {
      setErrorMessage('Please pair or connect an AcuPulse device first.');
      return;
    }

    setErrorMessage(null);
    const mappedFocus = mapFocusToBackend(focus);
    const mappedLevel1to5 = Math.min(5, Math.max(1, Math.round(intensity / 2)));

    await bleService.sendCommand(
      MASSAGE_COMMAND.START,
      mappedLevel1to5,
      sessionDurationMinutes,
      pattern
    );

    const totalSeconds = sessionDurationMinutes * 60;
    setSecondsRemaining(totalSeconds);
    setSessionFootstepCount(0);

    if (device && !device.id.startsWith('local-')) {
      try {
        const res = await apiClient.post<TherapySession>('/therapy/sessions', {
          device_id: device.id,
          focus: mappedFocus,
        });
        setActiveSession(res);
        startTimer();
        return;
      } catch {
        setIsOfflineBackend(true);
      }
    }

    const localSession: TherapySession = {
      id: `local-${Date.now()}`,
      device_id: device?.id || 'mock-device',
      focus: mappedFocus,
      pattern,
      status: 'active',
      created_at: new Date().toISOString(),
    };
    setActiveSession(localSession);
    startTimer();
  };

  const pauseTherapySession = async () => {
    if (!activeSession) return;
    stopTimer();
    await bleService.sendCommand(MASSAGE_COMMAND.PAUSE);
    if (!activeSession.id.startsWith('local-')) {
      try {
        const res = await apiClient.post<TherapySession>(`/therapy/sessions/${activeSession.id}/pause`);
        setActiveSession(res);
        return;
      } catch {
        setIsOfflineBackend(true);
      }
    }
    setActiveSession({ ...activeSession, status: 'paused' });
  };

  const resumeTherapySession = async () => {
    if (!activeSession) return;
    startTimer();
    await bleService.sendCommand(MASSAGE_COMMAND.RESUME);
    if (!activeSession.id.startsWith('local-')) {
      try {
        const res = await apiClient.post<TherapySession>(`/therapy/sessions/${activeSession.id}/resume`);
        setActiveSession(res);
        return;
      } catch {
        setIsOfflineBackend(true);
      }
    }
    setActiveSession({ ...activeSession, status: 'active' });
  };

  const emergencyStop = async () => {
    stopTimer();
    setIntensityState(1);
    await bleService.sendMotorSpeedPwm(0);
    await bleService.sendCommand(MASSAGE_COMMAND.STOP);
    if (activeSession) {
      await endTherapySession();
    }
  };

  const totalFootstepCount = Math.max(
    connectedDevice?.footstep_count ?? 0,
    ble.footstepCount
  );

  return (
    <AppContext.Provider
      value={{
        route,
        navigate,
        authLoginMode,
        setAuthLoginMode,
        authReady,
        isLoading,
        errorMessage,
        clearError,
        isOfflineBackend,
        currentUser,
        preferences,
        presets,
        devices,
        connectedDevice,
        activeSession,
        history,
        selectedFocus,
        setSelectedFocus,
        pattern,
        setPattern,
        intensity,
        setIntensity,
        sessionDurationMinutes,
        setSessionDurationMinutes,
        secondsRemaining,
        sessionFootstepCount,
        totalFootstepCount,
        ble,
        login,
        register,
        continueAsGuest,
        resetPassword,
        changePassword,
        updateProfile,
        logout,
        saveCustomPreset,
        deleteCustomPreset,
        applyPreset,
        loadDevices,
        pairDevice,
        calibrateDevice,
        disconnectDevice,
        deleteDevice,
        startTherapySession,
        pauseTherapySession,
        resumeTherapySession,
        endTherapySession,
        emergencyStop,
        loadHistory,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
