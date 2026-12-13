import type { AcuPulseDevice, TherapySession, User } from '../types/acupulse';

const STORAGE_KEYS = {
  TOKEN: 'acupulse_access_token',
  USER: 'acupulse_local_user',
  DEVICES: 'acupulse_local_devices',
  SESSIONS: 'acupulse_local_sessions',
  ENDPOINT_OVERRIDE: 'acupulse_endpoint_override',
  RECENT_ENDPOINTS: 'acupulse_recent_endpoints',
};

export interface PingResult {
  ok: boolean;
  resolvedUrl: string;
  latencyMs: number;
  statusCode?: number;
  message: string;
}

export class ApiError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
  }
}

export function normalizeEndpointUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) return '';

  // If user entered a bare IP or mDNS hostname (e.g. "192.168.1.105" or "acupressure.local" or "192.168.1.105:8000")
  if (!/^https?:\/\//i.test(trimmed)) {
    const hasPort = /:\d+$/.test(trimmed);
    const hasPath = trimmed.includes('/');
    if (hasPath) {
      return `http://${trimmed}`;
    }
    return `http://${trimmed}${hasPort ? '' : ':8000'}/api/v1`;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.pathname === '' || parsed.pathname === '/') {
      return `${parsed.origin}/api/v1`;
    }
    return trimmed;
  } catch {
    return trimmed;
  }
}

function getEnvFallbackUrl(): string {
  const envApiUrl = import.meta.env.VITE_API_URL as string | undefined;
  if (envApiUrl && envApiUrl.trim()) {
    return normalizeEndpointUrl(envApiUrl);
  }
  const envDeviceIp = import.meta.env.VITE_DEVICE_IP as string | undefined;
  if (envDeviceIp && envDeviceIp.trim()) {
    return normalizeEndpointUrl(envDeviceIp);
  }
  return '';
}

class ApiClient {
  private isOfflineMode = false;

  public getEnvDefaultUrl(): string {
    return getEnvFallbackUrl();
  }

  public getRuntimeOverride(): string {
    return localStorage.getItem(STORAGE_KEYS.ENDPOINT_OVERRIDE) || '';
  }

  public getBaseUrl(): string {
    const runtime = this.getRuntimeOverride();
    if (runtime) return normalizeEndpointUrl(runtime);
    return getEnvFallbackUrl();
  }

  public getRecentEndpoints(): string[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.RECENT_ENDPOINTS);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  }

  public setRuntimeEndpoint(rawInput: string): string {
    const normalized = normalizeEndpointUrl(rawInput);
    if (!normalized) {
      localStorage.removeItem(STORAGE_KEYS.ENDPOINT_OVERRIDE);
      return this.getBaseUrl();
    }
    localStorage.setItem(STORAGE_KEYS.ENDPOINT_OVERRIDE, normalized);

    const recent = this.getRecentEndpoints().filter((u) => u !== normalized);
    localStorage.setItem(
      STORAGE_KEYS.RECENT_ENDPOINTS,
      JSON.stringify([normalized, ...recent].slice(0, 6))
    );
    this.isOfflineMode = false;
    return normalized;
  }

  public clearRuntimeEndpoint() {
    localStorage.removeItem(STORAGE_KEYS.ENDPOINT_OVERRIDE);
  }

  public async pingEndpoint(rawInput?: string): Promise<PingResult> {
    const targetUrl = rawInput ? normalizeEndpointUrl(rawInput) : this.getBaseUrl();
    if (!targetUrl) {
      return {
        ok: false,
        resolvedUrl: '',
        latencyMs: 0,
        message: 'Enter an IP address, mDNS hostname, or URL to test.',
      };
    }

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 3000);
    const start = performance.now();

    try {
      // Probe root or /devices/ to verify reachability without requiring auth
      const probeUrl = targetUrl.replace(/\/api\/v1$/, '') || targetUrl;
      const res = await fetch(probeUrl, {
        method: 'GET',
        headers: { 'ngrok-skip-browser-warning': 'true' },
        signal: controller.signal,
      });
      const latencyMs = Math.round(performance.now() - start);
      return {
        ok: res.status < 500,
        resolvedUrl: targetUrl,
        latencyMs,
        statusCode: res.status,
        message: `Reachable (HTTP ${res.status}) in ${latencyMs} ms`,
      };
    } catch (err) {
      const latencyMs = Math.round(performance.now() - start);
      const isAbort = err instanceof Error && err.name === 'AbortError';
      return {
        ok: false,
        resolvedUrl: targetUrl,
        latencyMs,
        message: isAbort
          ? 'Connection timed out after 3s. Check Wi-Fi/subnet or mDNS name.'
          : 'Unreachable from browser (host offline or CORS blocked).',
      };
    } finally {
      window.clearTimeout(timeout);
    }
  }

  public getOfflineMode(): boolean {
    return this.isOfflineMode;
  }

  public getToken(): string | null {
    return localStorage.getItem(STORAGE_KEYS.TOKEN);
  }

  public saveToken(token: string) {
    localStorage.setItem(STORAGE_KEYS.TOKEN, token);
  }

  public deleteToken() {
    localStorage.removeItem(STORAGE_KEYS.TOKEN);
  }

  private buildHeaders(): HeadersInit {
    const token = this.getToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'ngrok-skip-browser-warning': 'true',
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
  }

  private async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const baseUrl = this.getBaseUrl();
    if (!baseUrl) {
      this.isOfflineMode = true;
      throw new ApiError('No endpoint configured — running in local browser mode.', 503);
    }

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 3000);

    try {
      const response = await fetch(`${baseUrl}${path}`, {
        ...options,
        headers: {
          ...this.buildHeaders(),
          ...(options.headers || {}),
        },
        signal: controller.signal,
      });

      this.isOfflineMode = false;

      if (!response.ok) {
        let message = `Request failed (${response.status})`;
        try {
          const errData = await response.json();
          if (typeof errData?.detail === 'string') {
            message = errData.detail;
          } else if (Array.isArray(errData?.detail) && errData.detail[0]?.msg) {
            message = String(errData.detail[0].msg);
          }
        } catch {
          // ignore JSON parse error
        }
        throw new ApiError(message, response.status);
      }

      if (response.status === 204) {
        return null as T;
      }
      const text = await response.text();
      return (text ? JSON.parse(text) : null) as T;
    } catch (err) {
      if (err instanceof ApiError) {
        throw err;
      }
      this.isOfflineMode = true;
      throw new ApiError('Backend unreachable — running in local browser mode.', 503);
    } finally {
      window.clearTimeout(timeout);
    }
  }

  // --- Legacy Local Storage Helpers (kept for compatibility) ---
  public getLocalUser(): User | null {
    const raw = localStorage.getItem(STORAGE_KEYS.USER);
    return raw ? (JSON.parse(raw) as User) : null;
  }

  public saveLocalUser(user: User | null) {
    if (user) {
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_KEYS.USER);
    }
  }

  public getLocalDevices(): AcuPulseDevice[] {
    const raw = localStorage.getItem(STORAGE_KEYS.DEVICES);
    return raw ? (JSON.parse(raw) as AcuPulseDevice[]) : [];
  }

  public saveLocalDevices(devices: AcuPulseDevice[]) {
    localStorage.setItem(STORAGE_KEYS.DEVICES, JSON.stringify(devices));
  }

  public getLocalSessions(): TherapySession[] {
    const raw = localStorage.getItem(STORAGE_KEYS.SESSIONS);
    return raw ? (JSON.parse(raw) as TherapySession[]) : [];
  }

  public saveLocalSessions(sessions: TherapySession[]) {
    localStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(sessions));
  }

  // --- REST Methods ---
  public get<T>(path: string): Promise<T> {
    return this.request<T>(path, { method: 'GET' });
  }

  public post<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>(path, {
      method: 'POST',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  }

  public patch<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>(path, {
      method: 'PATCH',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  }

  public delete<T>(path: string): Promise<T> {
    return this.request<T>(path, { method: 'DELETE' });
  }
}

export const apiClient = new ApiClient();
