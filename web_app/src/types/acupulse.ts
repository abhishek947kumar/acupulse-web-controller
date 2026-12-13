export const BLE_CONFIG = {
  serviceUuid: '4fafc201-1fb5-459e-8fcc-c5c9c331914b',
  commandCharacteristicUuid: 'beb5483e-36e1-4688-b7f5-ea07361b26a8',
  stepCounterCharacteristicUuid: 'd8794d01-5d9c-49a6-8968-07e3240e340a',
  batteryServiceUuid: '0000180f-0000-1000-8000-00805f9b34fb',
  batteryLevelCharacteristicUuid: '00002a19-0000-1000-8000-00805f9b34fb',
  targetDeviceKeywords: [
    'esp32_vibration_control',
    'esp32',
    'acupulse',
    'footwear',
    'sole',
    'acupressure',
    'shoe',
    'esp',
  ],
} as const;

export const MASSAGE_COMMAND = {
  START: 0x01,
  PAUSE: 0x02,
  RESUME: 0x03,
  STOP: 0x04,
  SET_INTENSITY: 0x05,
  SET_PATTERN: 0x06,
} as const;

export type MassageCommandByte = (typeof MASSAGE_COMMAND)[keyof typeof MASSAGE_COMMAND];

export type VibrationPattern = 'steady' | 'wave' | 'pulse' | 'ramp';

export const VIBRATION_PATTERNS: {
  id: VibrationPattern;
  byteValue: number;
  label: string;
  description: string;
}[] = [
  { id: 'steady', byteValue: 0, label: 'Steady', description: 'Continuous constant pressure' },
  { id: 'wave', byteValue: 1, label: 'Calming Wave', description: '2.4s smooth rise & fall' },
  { id: 'pulse', byteValue: 2, label: 'Rhythmic Pulse', description: '500ms tap / 350ms rest' },
  { id: 'ramp', byteValue: 3, label: 'Ramp-Up', description: 'Gradual 3s build-up' },
];

export type TherapyFocusCode = 'SADNESS' | 'ANXIETY' | 'SLEEP_ISSUES' | 'LOW_ENERGY';
export type BackendTherapyFocus = 'persistent_sadness' | 'anxiety' | 'sleep_issues' | 'low_energy';

export interface TherapyFocusOption {
  code: TherapyFocusCode;
  backendFocus: BackendTherapyFocus;
  title: string;
  subtitle: string;
  recommendedIntensity: number;
  targetZone: string;
}

export const THERAPY_FOCUS_OPTIONS: TherapyFocusOption[] = [
  {
    code: 'SADNESS',
    backendFocus: 'persistent_sadness',
    title: 'Persistent Sadness',
    subtitle: 'Gentle stimulation to promote emotional balance.',
    recommendedIntensity: 3,
    targetZone: 'Heart & Solar Plexus Reflex Zone',
  },
  {
    code: 'ANXIETY',
    backendFocus: 'anxiety',
    title: 'Anxiety',
    subtitle: 'Calming pulses to reduce restlessness.',
    recommendedIntensity: 4,
    targetZone: 'Yongquan (KI-1) Grounding Point',
  },
  {
    code: 'SLEEP_ISSUES',
    backendFocus: 'sleep_issues',
    title: 'Sleep Issues',
    subtitle: 'Deep, slow waves to prepare for rest.',
    recommendedIntensity: 2,
    targetZone: 'Heel Insomnia & Pineal Reflex Point',
  },
  {
    code: 'LOW_ENERGY',
    backendFocus: 'low_energy',
    title: 'Low Energy',
    subtitle: 'Invigorating patterns to stimulate blood flow.',
    recommendedIntensity: 6,
    targetZone: 'Arch & Metatarsal Vitality Zone',
  },
];

export interface User {
  id: string;
  email: string;
  full_name: string;
  age?: number | null;
  gender?: 'male' | 'female' | 'non-binary' | 'prefer_not_to_say' | '';
  patient_code?: string;
  is_guest?: boolean;
  is_active?: boolean;
  created_at?: string;
}

export type ReliefArea =
  | 'neck'
  | 'shoulders'
  | 'lower_back'
  | 'stress_headache'
  | 'sole_arch'
  | 'heel_sleep';

export const RELIEF_AREA_OPTIONS: { id: ReliefArea; label: string }[] = [
  { id: 'sole_arch', label: 'Sole & Arch' },
  { id: 'heel_sleep', label: 'Heel & Sleep Point' },
  { id: 'neck', label: 'Neck Tension' },
  { id: 'shoulders', label: 'Shoulders' },
  { id: 'lower_back', label: 'Lower Back' },
  { id: 'stress_headache', label: 'Stress / Headache' },
];

export interface UserPreferences {
  intensitySafetyCap: number; // 1..10 max allowed intensity
  preferredDurationMinutes: number; // 10, 15, 20, 30, 45
  targetReliefAreas: ReliefArea[];
  healthNotes: string;
}

export interface CustomPreset {
  id: string;
  name: string;
  focus: TherapyFocusCode;
  intensity: number;
  durationMinutes: number;
  pattern?: VibrationPattern;
  targetPoints: ReliefArea[];
  createdAt: string;
}

export interface AcuPulseDevice {
  id: string;
  owner_id?: string;
  model_name: string;
  status: 'connected' | 'disconnected' | 'calibrating' | string;
  left_battery_pct?: number;
  right_battery_pct?: number;
  footstep_count: number;
  last_calibrated_at?: string;
}

export interface TherapySession {
  id: string;
  device_id?: string;
  focus: string;
  pattern?: VibrationPattern;
  status: 'active' | 'paused' | 'completed' | string;
  duration_minutes?: number;
  avg_intensity?: number;
  footstep_count?: number;
  created_at?: string;
  ended_at?: string;
}

export type AppRoute =
  | 'welcome'
  | 'auth'
  | 'connect-device'
  | 'select-therapy'
  | 'therapy-control'
  | 'therapy-history'
  | 'my-devices'
  | 'patient-profile';
