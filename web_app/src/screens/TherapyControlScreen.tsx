import React, { useRef, useState } from 'react';
import {
  Activity,
  Bluetooth,
  BluetoothSearching,
  BookmarkPlus,
  Brain,
  Footprints,
  OctagonAlert,
  Pause,
  Play,
  ShieldAlert,
  Square,
  Terminal,
  Trash2,
  Zap,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useApp } from '../context/AppContext';
import { bleService } from '../services/bleService';
import { THERAPY_FOCUS_OPTIONS, VIBRATION_PATTERNS } from '../types/acupulse';

export const TherapyControlScreen: React.FC = () => {
  const {
    ble,
    connectedDevice,
    activeSession,
    preferences,
    presets,
    selectedFocus,
    pattern,
    setPattern,
    intensity,
    setIntensity,
    sessionDurationMinutes,
    setSessionDurationMinutes,
    secondsRemaining,
    sessionFootstepCount,
    totalFootstepCount,
    saveCustomPreset,
    deleteCustomPreset,
    applyPreset,
    startTherapySession,
    pauseTherapySession,
    resumeTherapySession,
    endTherapySession,
    emergencyStop,
    navigate,
    isLoading,
    errorMessage,
  } = useApp();

  const [autoWalk, setAutoWalk] = useState(bleService.isAutoWalking());
  const [showLogs, setShowLogs] = useState(false);
  const [presetName, setPresetName] = useState('');
  const [showPresetForm, setShowPresetForm] = useState(false);
  const lastPointerRef = useRef<{ x: number; y: number } | null>(null);

  const isActive = activeSession !== null;
  const isPaused = activeSession?.status === 'paused';
  const focusInfo =
    THERAPY_FOCUS_OPTIONS.find((f) => f.code === selectedFocus) || THERAPY_FOCUS_OPTIONS[0];

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60)
      .toString()
      .padStart(2, '0');
    const s = (sec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const pulseDurationMs = Math.round(2000 - (intensity - 1) * (1600 / 9));
  const pwmValue = Math.round(((intensity - 1) / 9) * 255);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    lastPointerRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!lastPointerRef.current) return;
    const dx = e.clientX - lastPointerRef.current.x;
    const dy = e.clientY - lastPointerRef.current.y;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };
    const delta = (dx - dy) / 28;
    if (Math.abs(delta) > 0.02) {
      setIntensity(intensity + delta);
    }
  };

  const handlePointerUp = () => {
    lastPointerRef.current = null;
  };

  const toggleAutoWalk = () => {
    if (autoWalk) {
      bleService.stopMockWalking();
      setAutoWalk(false);
    } else {
      bleService.startMockWalking(2000);
      setAutoWalk(true);
    }
  };

  return (
    <AppShell title="Sole Connect">
      {/* BLE Disconnected Warning Banner */}
      {!ble.isConnected && (
        <div className="mb-6 px-4 py-3 rounded-2xl bg-[#FFFBEB] border border-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-amber-900">
            <BluetoothSearching className="w-5 h-5 text-amber-600 shrink-0" />
            <span className="text-xs sm:text-sm font-medium">
              Bluetooth disconnected. Connect your ESP32 sole controller or activate Demo Mode.
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => bleService.connectMockDevice('AcuPulse Smart Shoe (Demo)')}
              className="px-3 py-1.5 rounded-lg bg-[#62FAE3]/40 text-[#006B5F] text-xs font-bold hover:bg-[#62FAE3]/60 transition cursor-pointer"
            >
              Quick Demo
            </button>
            <button
              onClick={() => navigate('connect-device')}
              className="px-3 py-1.5 rounded-lg bg-[#005A71] text-white text-xs font-bold hover:bg-[#0E7490] transition cursor-pointer"
            >
              Connect
            </button>
          </div>
        </div>
      )}

      {/* Top Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-2.5">
          <span
            className={`w-2.5 h-2.5 rounded-full ${
              isActive ? (isPaused ? 'bg-amber-500' : 'bg-emerald-500 animate-pulse') : 'bg-gray-400'
            }`}
          />
          <span className="text-sm font-semibold text-[#0B1C30]">
            {isActive ? (isPaused ? 'Session Paused' : 'Active Session') : 'Ready for Therapy'}
          </span>
          <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#E5EEFF] text-[#005A71] font-semibold">
            {focusInfo.title}
          </span>
        </div>

        <button
          onClick={() => navigate('connect-device')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3F484C] hover:text-[#005A71] cursor-pointer"
        >
          <Bluetooth
            className={`w-4 h-4 ${ble.isConnected ? 'text-[#005A71]' : 'text-gray-400'}`}
          />
          {ble.deviceName || connectedDevice?.model_name || 'No Device'}
        </button>
      </div>

      {/* Main Responsive 2-Column Dashboard */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Gesture Pad, Intensity Slider & Session Controls */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-[#E5EEFF] shadow-sm p-6 sm:p-8 flex flex-col items-center text-center">
          <h1 className="text-2xl font-bold text-[#0B1C30]">Acupressure Intensity</h1>
          <p className="mt-1 text-sm text-[#3F484C]">
            Drag the pulse pad or adjust the slider ({pwmValue} / 255 PWM).
          </p>

          {/* Countdown Timer */}
          <div className="mt-4 h-11 flex items-center justify-center">
            {isActive ? (
              <div className="text-4xl font-bold tracking-tight text-[#005A71] tabular-nums">
                {formatTime(secondsRemaining)}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#6F787D]">
                  Duration:
                </span>
                {[10, 20, 30].map((mins) => (
                  <button
                    key={mins}
                    onClick={() => setSessionDurationMinutes(mins)}
                    className={`px-3 py-1 rounded-full text-xs font-bold transition cursor-pointer ${
                      sessionDurationMinutes === mins
                        ? 'bg-[#005A71] text-white'
                        : 'bg-[#E5EEFF] text-[#005A71] hover:bg-[#005A71]/15'
                    }`}
                  >
                    {mins}m
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Pulsing Interactive Gesture Pad */}
          <div className="relative my-6 w-64 h-64 sm:w-72 sm:h-72 flex items-center justify-center select-none">
            <div
              className="absolute w-48 h-48 rounded-full bg-[#005A71]/25 pointer-events-none animate-acupulse-ripple"
              style={{ '--pulse-duration': `${pulseDurationMs}ms` } as React.CSSProperties}
            />
            <div
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              title="Drag up/right to increase intensity, down/left to decrease"
              className="relative z-10 w-48 h-48 rounded-full bg-white border-[10px] border-[#E5EEFF] shadow-lg flex flex-col items-center justify-center cursor-grab active:cursor-grabbing touch-none transition-transform active:scale-[0.98]"
            >
              <span className="text-6xl font-light text-[#005A71] tabular-nums">
                {Math.round(intensity)}
              </span>
              <span className="mt-1 text-xs font-bold tracking-widest text-[#3F484C]">
                LEVEL
              </span>
              <span className="mt-1 text-[10px] text-[#6F787D]">Drag Pad</span>
            </div>
          </div>

          {/* Intensity Slider */}
          <div className="w-full max-w-md space-y-2">
            <div className="flex justify-between text-xs font-medium text-[#6F787D]">
              <span>Gentle (1)</span>
              <span className="text-[#005A71] font-bold">
                PWM: {pwmValue} ({Math.round((pwmValue / 255) * 100)}%)
              </span>
              <span>Cap ({preferences.intensitySafetyCap})</span>
            </div>
            <input
              type="range"
              min={1}
              max={10}
              step={0.1}
              value={intensity}
              onChange={(e) => setIntensity(parseFloat(e.target.value))}
              className="w-full accent-[#005A71] cursor-pointer h-2 bg-[#E5EEFF] rounded-lg"
            />
            {preferences.intensitySafetyCap < 10 && (
              <div className="flex items-center justify-center gap-1 text-[11px] text-amber-700 font-medium">
                <ShieldAlert className="w-3.5 h-3.5" />
                Safety cap active: max Level {preferences.intensitySafetyCap} (editable in Profile)
              </div>
            )}
          </div>

          {/* Vibration Pattern Selector */}
          <div className="mt-6 w-full max-w-md text-left">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#6F787D] mb-2">
              Vibration Pattern
            </div>
            <div className="grid grid-cols-2 gap-2">
              {VIBRATION_PATTERNS.map((pat) => {
                const selected = pattern === pat.id;
                return (
                  <button
                    key={pat.id}
                    type="button"
                    onClick={() => setPattern(pat.id)}
                    className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                      selected
                        ? 'bg-[#E5EEFF] border-[#005A71] text-[#005A71]'
                        : 'bg-[#F8F9FF] border-[#E5EEFF] text-[#3F484C] hover:border-[#BEC8CD]'
                    }`}
                  >
                    <div className="text-xs font-bold">{pat.label}</div>
                    <div className="text-[10px] opacity-80">{pat.description}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Session Action Buttons */}
          <div className="mt-8 w-full max-w-md space-y-3">
            {!isActive ? (
              <button
                onClick={() => void startTherapySession(selectedFocus)}
                disabled={isLoading || (!connectedDevice && !ble.isConnected)}
                className="w-full py-3.5 px-6 rounded-full bg-[#005A71] hover:bg-[#0E7490] disabled:opacity-50 text-white font-semibold flex items-center justify-center gap-2 shadow-sm transition cursor-pointer"
              >
                <Play className="w-5 h-5" />
                {!connectedDevice && !ble.isConnected ? 'No Device Paired' : 'Start Session'}
              </button>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() =>
                    void (isPaused ? resumeTherapySession() : pauseTherapySession())
                  }
                  disabled={isLoading}
                  className="py-3.5 px-5 rounded-full border-2 border-[#005A71] text-[#005A71] hover:bg-[#E5EEFF]/40 font-semibold flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                  {isPaused ? 'Resume' : 'Pause'}
                </button>
                <button
                  onClick={() => void endTherapySession()}
                  disabled={isLoading}
                  className="py-3.5 px-5 rounded-full bg-[#005A71] hover:bg-[#0E7490] text-white font-semibold flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <Square className="w-4 h-4" />
                  End
                </button>
              </div>
            )}

            <button
              onClick={() => void emergencyStop()}
              className="w-full py-2.5 px-4 rounded-full bg-red-50 hover:bg-[#BA1A1A] text-[#BA1A1A] hover:text-white border border-red-200 font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <OctagonAlert className="w-4 h-4" />
              Emergency Stop (Zero Motor PWM Immediately)
            </button>
          </div>

          {errorMessage && (
            <p className="mt-4 text-xs font-medium text-[#BA1A1A]">{errorMessage}</p>
          )}
        </div>

        {/* Right Column: Piezo Step Sensor, Acupressure Target, Daily Tip & BLE Console */}
        <div className="lg:col-span-5 space-y-6">
          {/* Piezo Array Step Sensor Card (GPIO 34 + GPIO 26 LED) */}
          <div
            className={`rounded-3xl p-6 border transition-all ${
              ble.isLedBlinking
                ? 'bg-emerald-50 border-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.25)]'
                : ble.isConnected
                ? 'bg-gradient-to-br from-[#F0FDF4] to-white border-[#86EFAC] shadow-sm'
                : 'bg-white border-[#E5EEFF] shadow-sm'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center transition ${
                    ble.isLedBlinking
                      ? 'bg-[#10B981] text-white shadow-[0_0_12px_rgba(16,185,129,0.8)]'
                      : ble.isConnected
                      ? 'bg-[#22C55E] text-white'
                      : 'bg-slate-300 text-white'
                  }`}
                >
                  {ble.isLedBlinking ? (
                    <Zap className="w-4 h-4" />
                  ) : (
                    <Activity className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="font-bold text-sm text-[#0B1C30] truncate">
                    Piezo Array Step Sensor
                  </div>
                  <div className="text-xs text-[#3F484C] truncate">
                    {ble.isLedBlinking
                      ? '⚡ PRESSURE DETECTED!'
                      : ble.isConnected
                      ? 'GPIO 34 Active • Real-time detection'
                      : 'Bluetooth offline • Connect to monitor'}
                  </div>
                </div>
              </div>

              <span
                className={`px-2.5 py-1 rounded-full text-[10px] font-bold shrink-0 ${
                  !ble.isConnected
                    ? 'bg-orange-100 text-orange-700'
                    : ble.isLedBlinking
                    ? 'bg-emerald-200 text-emerald-900'
                    : 'bg-sky-100 text-sky-800'
                }`}
              >
                {!ble.isConnected
                  ? 'DISCONNECTED'
                  : ble.isLedBlinking
                  ? 'STEP DETECTED'
                  : 'MONITORING'}
              </span>
            </div>

            <div className="my-5 border-t border-black/5" />

            <div className="grid grid-cols-2 divide-x divide-[#E5EEFF] text-center">
              <div>
                <div className="text-3xl font-bold text-[#0B1C30] tabular-nums">
                  {sessionFootstepCount}
                </div>
                <div className="text-xs text-[#6F787D] mt-1">Session Steps</div>
              </div>
              <div>
                <div className="text-3xl font-bold text-[#005A71] tabular-nums">
                  {totalFootstepCount}
                </div>
                <div className="text-xs text-[#6F787D] mt-1">Total Steps Taken</div>
              </div>
            </div>

            {/* Hardware Simulation Controls */}
            <div className="mt-5 pt-4 border-t border-black/5 flex flex-wrap gap-2">
              <button
                onClick={() => bleService.simulatePiezoStep()}
                className="flex-1 py-2 px-3 rounded-xl bg-[#E5EEFF] hover:bg-[#005A71] text-[#005A71] hover:text-white text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <Footprints className="w-3.5 h-3.5" />
                Simulate Piezo Step
              </button>
              {ble.isConnected && (
                <button
                  onClick={toggleAutoWalk}
                  className={`py-2 px-3 rounded-xl text-xs font-bold transition cursor-pointer ${
                    autoWalk
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 text-[#3F484C] hover:bg-slate-200'
                  }`}
                >
                  {autoWalk ? 'Stop Auto-Walk' : 'Auto-Walk'}
                </button>
              )}
            </div>
          </div>

          {/* Target Acupressure Zone Card */}
          <div className="bg-white rounded-2xl border border-[#E5EEFF] p-5 shadow-sm">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#6F787D]">
              Active Target Zone
            </div>
            <div className="mt-2 font-bold text-base text-[#005A71]">{focusInfo.targetZone}</div>
            <p className="mt-1 text-xs text-[#3F484C]">{focusInfo.subtitle}</p>
            <button
              onClick={() => navigate('select-therapy')}
              className="mt-3 text-xs font-bold text-[#005A71] hover:underline cursor-pointer"
            >
              Change Therapy Focus →
            </button>
          </div>

          {/* Per-User Custom Presets */}
          <div className="bg-white rounded-2xl border border-[#E5EEFF] p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#6F787D]">
                Saved Presets ({presets.length})
              </div>
              <button
                onClick={() => setShowPresetForm((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#005A71] hover:underline cursor-pointer"
              >
                <BookmarkPlus className="w-3.5 h-3.5" />
                Save Current
              </button>
            </div>

            {showPresetForm && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  saveCustomPreset(presetName);
                  setPresetName('');
                  setShowPresetForm(false);
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={presetName}
                  onChange={(e) => setPresetName(e.target.value)}
                  placeholder="Preset name (e.g. Post-Walk)"
                  className="flex-1 px-3 py-1.5 rounded-xl bg-[#F8F9FF] border border-[#BEC8CD] text-xs focus:outline-none focus:border-[#005A71]"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-xl bg-[#005A71] text-white text-xs font-bold cursor-pointer"
                >
                  Save
                </button>
              </form>
            )}

            <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
              {presets.length === 0 ? (
                <p className="text-xs text-[#6F787D]">No presets saved yet.</p>
              ) : (
                presets.map((preset) => (
                  <div
                    key={preset.id}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#F8F9FF] border border-[#E5EEFF]"
                  >
                    <button
                      onClick={() => applyPreset(preset)}
                      className="flex-1 text-left min-w-0 cursor-pointer"
                    >
                      <div className="text-xs font-bold text-[#0B1C30] truncate">
                        {preset.name}
                      </div>
                      <div className="text-[10px] text-[#6F787D]">
                        Lvl {preset.intensity} • {preset.durationMinutes}m • {preset.focus.replace('_', ' ')}
                      </div>
                    </button>
                    <button
                      onClick={() => deleteCustomPreset(preset.id)}
                      title="Delete Preset"
                      className="p-1.5 text-[#6F787D] hover:text-[#BA1A1A] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Daily Tip Card */}
          <div className="bg-white rounded-2xl border border-[#E5EEFF] p-5 shadow-sm flex items-start justify-between gap-4">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#6F787D]">
                DAILY TIP
              </div>
              <div className="mt-2 font-bold text-sm text-[#0B1C30]">Breathe &amp; Relax</div>
              <p className="mt-1 text-xs text-[#3F484C] leading-relaxed">
                While the AcuPulse works on your sole, try taking deep, measured breaths. This
                amplifies the calming effect on your nervous system.
              </p>
            </div>
            <Brain className="w-10 h-10 text-[#005A71]/25 shrink-0" />
          </div>

          {/* Collapsible Live BLE Packet Console */}
          <div className="bg-white rounded-2xl border border-[#E5EEFF] p-4 shadow-sm">
            <button
              onClick={() => setShowLogs(!showLogs)}
              className="w-full flex items-center justify-between text-xs font-bold text-[#3F484C] cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-[#005A71]" />
                BLE Packet &amp; Telemetry Log ({ble.logs.length})
              </span>
              <span className="text-[#005A71]">{showLogs ? 'Hide' : 'Show'}</span>
            </button>
            {showLogs && (
              <div className="mt-3 bg-[#0B1C30] text-emerald-300 font-mono text-[11px] rounded-xl p-3 max-h-44 overflow-y-auto space-y-1">
                {ble.logs.length === 0 ? (
                  <div className="text-slate-400">No BLE events logged yet.</div>
                ) : (
                  ble.logs.slice(-25).map((entry, idx) => <div key={idx}>{entry}</div>)
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
};
