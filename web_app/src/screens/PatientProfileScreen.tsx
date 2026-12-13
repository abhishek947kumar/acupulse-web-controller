import React, { useEffect, useState } from 'react';
import {
  Bluetooth,
  Check,
  Copy,
  HeartPulse,
  KeyRound,
  LogOut,
  Save,
  ShieldAlert,
  SlidersHorizontal,
  UserCog,
  Wifi,
  X,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { ConnectionSettingsModal } from '../components/ConnectionSettingsModal';
import { useApp } from '../context/AppContext';
import { apiClient } from '../services/apiClient';
import { bleService } from '../services/bleService';
import {
  RELIEF_AREA_OPTIONS,
  type ReliefArea,
  type User,
} from '../types/acupulse';

export const PatientProfileScreen: React.FC = () => {
  const {
    currentUser,
    preferences,
    devices,
    updateProfile,
    changePassword,
    navigate,
    logout,
    isLoading,
  } = useApp();

  // Personal Info Form
  const [fullName, setFullName] = useState(currentUser?.full_name || '');
  const [age, setAge] = useState(currentUser?.age?.toString() || '');
  const [gender, setGender] = useState<User['gender']>(currentUser?.gender || '');

  // Therapy & Health Preferences Form
  const [safetyCap, setSafetyCap] = useState(preferences.intensitySafetyCap);
  const [preferredDuration, setPreferredDuration] = useState(
    preferences.preferredDurationMinutes
  );
  const [reliefAreas, setReliefAreas] = useState<ReliefArea[]>(
    preferences.targetReliefAreas
  );
  const [healthNotes, setHealthNotes] = useState(preferences.healthNotes);

  const [saveBanner, setSaveBanner] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [showConnModal, setShowConnModal] = useState(false);
  const [endpointLabel, setEndpointLabel] = useState(() => apiClient.getBaseUrl());

  // Password Manager Modal
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [currentPass, setCurrentPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [passMsg, setPassMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [submittingPass, setSubmittingPass] = useState(false);

  useEffect(() => {
    setFullName(currentUser?.full_name || '');
    setAge(currentUser?.age?.toString() || '');
    setGender(currentUser?.gender || '');
    setSafetyCap(preferences.intensitySafetyCap);
    setPreferredDuration(preferences.preferredDurationMinutes);
    setReliefAreas(preferences.targetReliefAreas);
    setHealthNotes(preferences.healthNotes);
  }, [currentUser, preferences]);

  const email = currentUser?.email || '';
  const rawId = currentUser?.id?.toString() || '-';
  const patientCode =
    currentUser?.patient_code || `AP-${rawId.length > 8 ? rawId.slice(0, 8) : rawId}`;
  const initials = (fullName || 'G')
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const toggleReliefArea = (area: ReliefArea) => {
    setReliefAreas((prev) =>
      prev.includes(area) ? prev.filter((a) => a !== area) : [...prev, area]
    );
  };

  const handleSaveAll = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveBanner(null);
    const parsedAge = age.trim() ? parseInt(age, 10) : null;
    await updateProfile(
      {
        full_name: fullName.trim() || currentUser?.full_name || 'AcuPulse User',
        age: Number.isFinite(parsedAge) ? parsedAge : null,
        gender,
      },
      {
        intensitySafetyCap: safetyCap,
        preferredDurationMinutes: preferredDuration,
        targetReliefAreas: reliefAreas,
        healthNotes: healthNotes.trim(),
      }
    );
    setSaveBanner('✓ Profile & therapy preferences saved.');
    window.setTimeout(() => setSaveBanner(null), 3000);
  };

  const handleCopyId = () => {
    void navigator.clipboard?.writeText(patientCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassMsg(null);
    if (!currentPass || !newPass || !confirmPass) {
      setPassMsg({ type: 'err', text: 'Please fill in all password fields' });
      return;
    }
    if (newPass.length < 6) {
      setPassMsg({ type: 'err', text: 'New password must be at least 6 characters' });
      return;
    }
    if (newPass !== confirmPass) {
      setPassMsg({ type: 'err', text: 'New passwords do not match' });
      return;
    }
    setSubmittingPass(true);
    try {
      await changePassword(currentPass, newPass);
      setPassMsg({ type: 'ok', text: '✓ Password changed successfully!' });
      setCurrentPass('');
      setNewPass('');
      setConfirmPass('');
    } catch (err) {
      setPassMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to update password',
      });
    } finally {
      setSubmittingPass(false);
    }
  };

  return (
    <AppShell title="Profile & Preferences">
      <form onSubmit={handleSaveAll} className="max-w-4xl mx-auto space-y-6">
        {/* Profile Header */}
        <div className="bg-white rounded-3xl border border-[#E5EEFF] p-6 sm:p-8 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-center gap-5 min-w-0">
            <div className="w-16 h-16 rounded-full bg-[#005A71] text-white text-xl font-bold flex items-center justify-center shrink-0 shadow-sm">
              {initials}
            </div>
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-bold text-[#0B1C30] truncate">
                {fullName || 'AcuPulse User'}
              </h1>
              <p className="text-sm text-[#6F787D] truncate">{email}</p>
              <button
                type="button"
                onClick={handleCopyId}
                className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#E5EEFF] text-[#005A71] text-xs font-bold cursor-pointer"
              >
                <Copy className="w-3 h-3" />
                ID: {patientCode} {copied ? '• Copied' : ''}
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {!currentUser?.is_guest && (
              <button
                type="button"
                onClick={() => setShowPasswordModal(true)}
                className="px-4 py-2.5 rounded-full border border-[#BEC8CD] hover:border-[#005A71] text-xs font-semibold text-[#0B1C30] flex items-center gap-1.5 cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5 text-[#005A71]" />
                Password
              </button>
            )}
            <button
              type="button"
              onClick={logout}
              className="px-4 py-2.5 rounded-full border border-[#BA1A1A] text-xs font-semibold text-[#BA1A1A] hover:bg-red-50 flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Log Out
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Personal Info */}
          <div className="bg-white rounded-3xl border border-[#E5EEFF] p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-[#005A71]">
              <UserCog className="w-4 h-4" />
              Personal Information
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#6F787D] mb-1">
                Full Name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-[#F8F9FF] border border-[#BEC8CD] text-sm focus:outline-none focus:border-[#005A71]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#6F787D] mb-1">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                disabled
                className="w-full px-4 py-2.5 rounded-xl bg-slate-100 border border-[#E5EEFF] text-sm text-[#6F787D]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#6F787D] mb-1">
                  Age
                </label>
                <input
                  type="number"
                  min={10}
                  max={120}
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  placeholder="Optional"
                  className="w-full px-4 py-2.5 rounded-xl bg-[#F8F9FF] border border-[#BEC8CD] text-sm focus:outline-none focus:border-[#005A71]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#6F787D] mb-1">
                  Gender
                </label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as User['gender'])}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#F8F9FF] border border-[#BEC8CD] text-sm focus:outline-none focus:border-[#005A71]"
                >
                  <option value="">Prefer not to say</option>
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                  <option value="non-binary">Non-binary</option>
                </select>
              </div>
            </div>
          </div>

          {/* Acupressure & Health Preferences */}
          <div className="bg-white rounded-3xl border border-[#E5EEFF] p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-[#005A71]">
              <HeartPulse className="w-4 h-4" />
              Acupressure &amp; Health Preferences
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-bold text-[#6F787D] mb-1">
                <span className="flex items-center gap-1 uppercase tracking-wider">
                  <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
                  Intensity Safety Cap
                </span>
                <span className="text-[#005A71]">Max Level {safetyCap} / 10</span>
              </div>
              <input
                type="range"
                min={2}
                max={10}
                step={1}
                value={safetyCap}
                onChange={(e) => setSafetyCap(parseInt(e.target.value, 10))}
                className="w-full accent-[#005A71] cursor-pointer"
              />
              <p className="text-[11px] text-[#6F787D]">
                Prevents therapy intensity from exceeding Level {safetyCap} on the controller.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#6F787D] mb-1.5">
                Preferred Session Duration
              </label>
              <div className="flex flex-wrap gap-2">
                {[10, 15, 20, 30, 45].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setPreferredDuration(mins)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                      preferredDuration === mins
                        ? 'bg-[#005A71] text-white'
                        : 'bg-[#E5EEFF] text-[#005A71] hover:bg-[#005A71]/15'
                    }`}
                  >
                    {mins} min
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#6F787D] mb-1.5">
                Target Relief Areas
              </label>
              <div className="flex flex-wrap gap-2">
                {RELIEF_AREA_OPTIONS.map((area) => {
                  const active = reliefAreas.includes(area.id);
                  return (
                    <button
                      key={area.id}
                      type="button"
                      onClick={() => toggleReliefArea(area.id)}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition flex items-center gap-1 cursor-pointer ${
                        active
                          ? 'bg-[#62FAE3]/30 border-[#006B5F] text-[#006B5F]'
                          : 'bg-[#F8F9FF] border-[#BEC8CD] text-[#3F484C]'
                      }`}
                    >
                      {active && <Check className="w-3 h-3" />}
                      {area.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#6F787D] mb-1">
                Health Notes / Sensitive Areas to Avoid
              </label>
              <textarea
                rows={2}
                value={healthNotes}
                onChange={(e) => setHealthNotes(e.target.value)}
                placeholder="e.g., Avoid high pressure near left heel..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F9FF] border border-[#BEC8CD] text-sm focus:outline-none focus:border-[#005A71]"
              />
            </div>
          </div>
        </div>

        {/* Saved Devices Quick Reconnect */}
        <div className="bg-white rounded-3xl border border-[#E5EEFF] p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2 text-sm font-bold text-[#005A71]">
              <SlidersHorizontal className="w-4 h-4" />
              Saved Devices ({devices.length})
            </div>
            <button
              type="button"
              onClick={() => navigate('my-devices')}
              className="text-xs font-bold text-[#005A71] hover:underline cursor-pointer"
            >
              Manage Devices →
            </button>
          </div>

          {devices.length === 0 ? (
            <div className="text-xs text-[#6F787D]">
              No saved devices yet for this account.{' '}
              <button
                type="button"
                onClick={() => navigate('connect-device')}
                className="text-[#005A71] font-bold hover:underline cursor-pointer"
              >
                Pair a device
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {devices.map((d) => (
                <div
                  key={d.id}
                  className="p-3.5 rounded-2xl bg-[#F8F9FF] border border-[#E5EEFF] flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Bluetooth className="w-4 h-4 text-[#005A71] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#0B1C30] truncate">
                        {d.model_name}
                      </div>
                      <div className="text-[11px] text-[#6F787D]">
                        {d.footstep_count ?? 0} steps • {d.status}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      bleService.connectMockDevice(d.model_name);
                      navigate('therapy-control');
                    }}
                    className="px-3 py-1 rounded-full bg-[#E5EEFF] hover:bg-[#005A71] text-[#005A71] hover:text-white text-[11px] font-bold transition cursor-pointer shrink-0"
                  >
                    Reconnect
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Network Endpoint Configuration */}
        <div className="bg-white rounded-3xl border border-[#E5EEFF] p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#E5EEFF] text-[#005A71] flex items-center justify-center shrink-0">
              <Wifi className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-[#0B1C30]">
                Controller / Backend Network Endpoint
              </div>
              <div className="text-xs text-[#6F787D] font-mono truncate">
                {endpointLabel || 'Not set (local browser mode)'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowConnModal(true)}
            className="px-4 py-2 rounded-full border border-[#005A71] text-[#005A71] hover:bg-[#E5EEFF]/40 text-xs font-bold cursor-pointer shrink-0"
          >
            Change / Ping IP
          </button>
        </div>

        {/* Save Button & Banner */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            {saveBanner && (
              <span className="text-sm font-semibold text-emerald-700">{saveBanner}</span>
            )}
          </div>
          <button
            type="submit"
            disabled={isLoading}
            className="px-8 py-3.5 rounded-full bg-[#005A71] hover:bg-[#0E7490] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition cursor-pointer"
          >
            <Save className="w-4 h-4" />
            Save Profile &amp; Preferences
          </button>
        </div>
      </form>

      {/* Password Manager Modal */}
      {showPasswordModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-[#E5EEFF] text-[#005A71] flex items-center justify-center">
                  <KeyRound className="w-4 h-4" />
                </div>
                <h2 className="font-bold text-lg text-[#0B1C30]">Password Manager</h2>
              </div>
              <button
                onClick={() => setShowPasswordModal(false)}
                className="p-1.5 rounded-full hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-[#6F787D] mb-5">Update your account password securely.</p>

            <form onSubmit={handlePasswordUpdate} className="space-y-3.5">
              <input
                type="password"
                value={currentPass}
                onChange={(e) => setCurrentPass(e.target.value)}
                placeholder="Current Password"
                className="w-full px-4 py-2.5 rounded-xl border border-[#BEC8CD] text-sm"
              />
              <input
                type="password"
                value={newPass}
                onChange={(e) => setNewPass(e.target.value)}
                placeholder="New Password"
                className="w-full px-4 py-2.5 rounded-xl border border-[#BEC8CD] text-sm"
              />
              <input
                type="password"
                value={confirmPass}
                onChange={(e) => setConfirmPass(e.target.value)}
                placeholder="Confirm New Password"
                className="w-full px-4 py-2.5 rounded-xl border border-[#BEC8CD] text-sm"
              />
              {passMsg && (
                <div
                  className={`p-2.5 rounded-xl text-xs font-medium ${
                    passMsg.type === 'ok'
                      ? 'bg-emerald-50 text-emerald-800'
                      : 'bg-red-50 text-[#BA1A1A]'
                  }`}
                >
                  {passMsg.text}
                </div>
              )}
              <button
                type="submit"
                disabled={submittingPass}
                className="w-full py-3 rounded-full bg-[#005A71] hover:bg-[#0E7490] text-white font-bold text-sm cursor-pointer"
              >
                {submittingPass ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          </div>
        </div>
      )}
      <ConnectionSettingsModal
        open={showConnModal}
        onClose={() => setShowConnModal(false)}
        onSaved={(url) => setEndpointLabel(url)}
      />
    </AppShell>
  );
};
