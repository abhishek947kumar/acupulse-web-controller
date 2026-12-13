import React, { useState } from 'react';
import {
  Activity,
  Bluetooth,
  BluetoothOff,
  History,
  LogOut,
  OctagonAlert,
  ShieldPlus,
  SlidersHorizontal,
  Sparkles,
  User as UserIcon,
  Wifi,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiClient } from '../services/apiClient';
import { ConnectionSettingsModal } from './ConnectionSettingsModal';
import type { AppRoute } from '../types/acupulse';

interface AppShellProps {
  children: React.ReactNode;
  title?: string;
}

export const AppShell: React.FC<AppShellProps> = ({ children, title = 'Sole Connect' }) => {
  const {
    route,
    navigate,
    ble,
    connectedDevice,
    activeSession,
    currentUser,
    isOfflineBackend,
    emergencyStop,
    logout,
  } = useApp();

  const [showConnModal, setShowConnModal] = useState(false);
  const [endpointLabel, setEndpointLabel] = useState(() => apiClient.getBaseUrl());

  const navItems: { id: AppRoute; label: string; icon: React.ReactNode }[] = [
    { id: 'therapy-control', label: 'Therapy', icon: <Activity className="w-5 h-5" /> },
    { id: 'select-therapy', label: 'Focus', icon: <Sparkles className="w-5 h-5" /> },
    { id: 'therapy-history', label: 'History', icon: <History className="w-5 h-5" /> },
    { id: 'my-devices', label: 'Devices', icon: <SlidersHorizontal className="w-5 h-5" /> },
    { id: 'patient-profile', label: 'Profile', icon: <UserIcon className="w-5 h-5" /> },
  ];

  const mobileTabs: { id: AppRoute; label: string; icon: React.ReactNode }[] = [
    { id: 'therapy-control', label: 'Therapy', icon: <Activity className="w-5 h-5" /> },
    { id: 'therapy-history', label: 'History', icon: <History className="w-5 h-5" /> },
    { id: 'my-devices', label: 'Devices', icon: <SlidersHorizontal className="w-5 h-5" /> },
    { id: 'patient-profile', label: 'Profile', icon: <UserIcon className="w-5 h-5" /> },
  ];

  return (
    <div className="min-h-screen bg-[#F8F9FF] text-[#0B1C30] flex flex-col md:flex-row">
      {/* Desktop / Tablet Sidebar */}
      <aside className="hidden md:flex md:w-64 lg:w-72 md:flex-col md:fixed md:inset-y-0 bg-white border-r border-[#E5EEFF] shadow-sm z-20">
        <div className="p-6 flex items-center gap-3 border-b border-[#E5EEFF]">
          <div className="w-10 h-10 rounded-xl bg-[#005A71] text-white flex items-center justify-center shadow-sm">
            <ShieldPlus className="w-6 h-6" />
          </div>
          <div>
            <div className="font-bold text-lg text-[#005A71] leading-tight">AcuPulse</div>
            <div className="text-xs text-[#6F787D] font-medium">Sole Connect System</div>
          </div>
        </div>

        {/* Live Hardware Status Pill */}
        <div className="px-4 pt-4 space-y-2">
          <button
            onClick={() => navigate('connect-device')}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-left transition ${
              ble.isConnected
                ? 'bg-[#F0FDF4] border-[#86EFAC] text-[#15803D]'
                : 'bg-[#FFFBEB] border-amber-300 text-amber-800 hover:bg-amber-50'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {ble.isConnected ? (
                <Bluetooth className="w-4 h-4 shrink-0 text-[#10B981]" />
              ) : (
                <BluetoothOff className="w-4 h-4 shrink-0 text-amber-600" />
              )}
              <div className="truncate">
                <div className="text-xs font-bold truncate">
                  {ble.isConnected
                    ? ble.deviceName || 'ESP32 Connected'
                    : connectedDevice?.model_name || 'No Hardware Linked'}
                </div>
                <div className="text-[10px] opacity-80">
                  {ble.isConnected
                    ? ble.isMockMode
                      ? 'Mock Device Mode'
                      : `BLE Live • ${ble.batteryLevel}%`
                    : 'Click to pair BLE'}
                </div>
              </div>
            </div>
            <span
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                ble.isConnected ? 'bg-[#10B981] animate-pulse' : 'bg-amber-500'
              }`}
            />
          </button>

          <button
            onClick={() => setShowConnModal(true)}
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-[#F8F9FF] hover:bg-[#E5EEFF]/60 border border-[#E5EEFF] text-left transition cursor-pointer"
            title="Configure Device / Backend IP"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Wifi className="w-3.5 h-3.5 text-[#005A71] shrink-0" />
              <span className="text-[11px] font-mono text-[#3F484C] truncate">
                {endpointLabel || 'No IP Configured'}
              </span>
            </div>
            <span className="text-[10px] font-bold text-[#005A71] shrink-0">Edit IP</span>
          </button>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-1.5">
          {navItems.map((item) => {
            const active = route === item.id;
            return (
              <button
                key={item.id}
                onClick={() => navigate(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition ${
                  active
                    ? 'bg-[#E5EEFF] text-[#005A71]'
                    : 'text-[#3F484C] hover:bg-[#F8F9FF] hover:text-[#005A71]'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#E5EEFF] space-y-3">
          {activeSession && (
            <button
              onClick={() => void emergencyStop()}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#BA1A1A] hover:bg-red-700 text-white text-sm font-bold shadow-sm transition cursor-pointer"
            >
              <OctagonAlert className="w-4 h-4" />
              Emergency Stop
            </button>
          )}

          {isOfflineBackend && (
            <div className="text-[11px] text-[#6F787D] bg-[#F8F9FF] border border-[#E5EEFF] rounded-lg px-3 py-2">
              Local Browser Storage Mode (Backend offline)
            </div>
          )}

          <div className="flex items-center justify-between pt-1 gap-2">
            <button
              onClick={() => navigate('patient-profile')}
              className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
            >
              <div className="w-8 h-8 rounded-full bg-[#005A71] text-white text-xs font-bold flex items-center justify-center shrink-0">
                {(currentUser?.full_name || 'G')
                  .split(' ')
                  .map((p) => p[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#0B1C30] truncate">
                  {currentUser?.full_name || 'Guest User'}
                </div>
                <div className="text-[11px] text-[#6F787D] truncate">
                  {currentUser?.email || 'Demo Session'}
                </div>
              </div>
            </button>
            <button
              onClick={logout}
              title="Log Out"
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#BA1A1A] hover:bg-red-50 flex items-center gap-1 transition cursor-pointer shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 md:pl-64 lg:pl-72 flex flex-col min-h-screen">
        {/* Mobile Top Bar */}
        <header className="md:hidden sticky top-0 z-20 bg-[#F8F9FF]/95 backdrop-blur border-b border-[#E5EEFF] px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldPlus className="w-6 h-6 text-[#005A71]" />
            <span className="font-bold text-[#005A71] text-base">{title}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowConnModal(true)}
              title="Device IP / Endpoint Settings"
              className="p-1.5 rounded-full bg-[#E5EEFF] text-[#005A71]"
            >
              <Wifi className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => navigate('connect-device')}
              className={`px-2.5 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5 ${
                ble.isConnected
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              <Bluetooth className="w-3.5 h-3.5" />
              {ble.isConnected ? (ble.isMockMode ? 'Mock' : 'BLE') : 'Pair'}
            </button>
            <button
              onClick={() => navigate('patient-profile')}
              className="w-8 h-8 rounded-full bg-[#E5EEFF] text-[#005A71] flex items-center justify-center text-xs font-bold"
              title="Profile"
            >
              {(currentUser?.full_name || 'G')
                .split(' ')
                .map((p) => p[0])
                .join('')
                .slice(0, 2)
                .toUpperCase()}
            </button>
            <button
              onClick={logout}
              title="Log Out"
              className="p-1.5 rounded-lg text-[#BA1A1A] hover:bg-red-50"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-10">
          {children}
        </main>

        {/* Mobile Bottom Navigation */}
        <nav className="md:hidden fixed bottom-0 inset-x-0 bg-white border-t border-[#E5EEFF] z-30 flex justify-around py-2 px-2">
          {mobileTabs.map((tab) => {
            const active = route === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => navigate(tab.id)}
                className={`flex flex-col items-center gap-1 px-3 py-1 rounded-lg text-xs font-medium transition ${
                  active ? 'text-[#005A71] font-bold' : 'text-[#6F787D]'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <ConnectionSettingsModal
        open={showConnModal}
        onClose={() => setShowConnModal(false)}
        onSaved={(url) => setEndpointLabel(url)}
      />
    </div>
  );
};
