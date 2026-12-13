import React, { useState } from 'react';
import {
  AlertTriangle,
  Bluetooth,
  BluetoothSearching,
  CheckCircle2,
  Cpu,
  Loader2,
  Sparkles,
  Wifi,
} from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { ConnectionSettingsModal } from '../components/ConnectionSettingsModal';
import { useApp } from '../context/AppContext';
import { apiClient } from '../services/apiClient';
import { bleService } from '../services/bleService';
import { BLE_CONFIG } from '../types/acupulse';

export const ConnectDeviceScreen: React.FC = () => {
  const { ble, pairDevice, navigate, isLoading } = useApp();
  const [manualModel, setManualModel] = useState('');
  const [pairing, setPairing] = useState(false);
  const [showNetworkModal, setShowNetworkModal] = useState(false);
  const [currentEndpoint, setCurrentEndpoint] = useState(() => apiClient.getBaseUrl());

  const handleRealScan = async () => {
    setPairing(true);
    try {
      const selected = await bleService.connectRealDevice();
      if (selected) {
        await pairDevice(selected.name);
        navigate('therapy-control');
      }
    } finally {
      setPairing(false);
    }
  };

  const handleMockConnect = async () => {
    setPairing(true);
    try {
      const mock = bleService.connectMockDevice('AcuPulse Smart Shoe (Demo)');
      await pairDevice(mock.name);
      navigate('therapy-control');
    } finally {
      setPairing(false);
    }
  };

  const handleManualPair = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualModel.trim()) return;
    setPairing(true);
    try {
      await pairDevice(manualModel.trim());
      navigate('therapy-control');
    } finally {
      setPairing(false);
    }
  };

  return (
    <AppShell title="Sole Connect">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Hero Scanner Card */}
        <div className="bg-white rounded-3xl border border-[#E5EEFF] shadow-sm p-8 text-center">
          <div
            className={`w-24 h-24 mx-auto rounded-full border-4 border-[#E5EEFF] flex items-center justify-center transition-all ${
              ble.isScanning
                ? 'bg-[#62FAE3]/20 shadow-[0_0_35px_rgba(98,250,227,0.6)]'
                : 'bg-white shadow-sm'
            }`}
          >
            {ble.isScanning ? (
              <BluetoothSearching className="w-10 h-10 text-[#005A71] animate-pulse" />
            ) : (
              <Bluetooth className="w-10 h-10 text-[#005A71]" />
            )}
          </div>

          <h1 className="mt-5 text-2xl font-bold text-[#005A71]">
            {ble.isScanning
              ? 'Waiting for Web Bluetooth Selection...'
              : ble.isConnected
              ? `Connected: ${ble.deviceName}`
              : 'Pair Your AcuPulse Smart Shoes'}
          </h1>
          <p className="mt-2 text-sm text-[#3F484C] max-w-lg mx-auto">
            Connect directly to your ESP32 controller via the browser&apos;s Web Bluetooth API
            (Service UUID <code className="text-xs bg-[#E5EEFF] px-1.5 py-0.5 rounded">{BLE_CONFIG.serviceUuid}</code>) or use Demo Mode without physical hardware.
          </p>

          {!ble.isSupported && (
            <div className="mt-5 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-left flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-xs text-amber-900 leading-relaxed">
                <strong>Web Bluetooth not detected in this browser.</strong> Physical ESP32 BLE
                pairing requires <strong>Google Chrome</strong>, <strong>Microsoft Edge</strong>, or
                another Chromium-based browser over HTTPS/localhost. You can still test all
                controls using <strong>Mock Device Mode</strong> below.
              </div>
            </div>
          )}

          {ble.lastError && (
            <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-[#BA1A1A]">
              {ble.lastError}
            </div>
          )}

          <div className="mt-7 flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={() => void handleRealScan()}
              disabled={!ble.isSupported || pairing || isLoading}
              className="px-6 py-3.5 rounded-full bg-[#005A71] hover:bg-[#0E7490] disabled:opacity-50 text-white font-semibold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
            >
              {pairing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Bluetooth className="w-4 h-4" />
              )}
              Scan &amp; Pair ESP32 (Web Bluetooth)
            </button>

            <button
              onClick={() => void handleMockConnect()}
              disabled={pairing || isLoading}
              className="px-6 py-3.5 rounded-full bg-[#62FAE3]/30 hover:bg-[#62FAE3]/50 border border-[#006B5F]/30 text-[#006B5F] font-semibold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              Connect Mock / Demo Device
            </button>
          </div>

          {ble.isConnected && (
            <div className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              Active: {ble.deviceName} ({ble.isMockMode ? 'Simulated Hardware' : 'Physical BLE'})
            </div>
          )}
        </div>

        {/* Manual Model Fallback + Connection Guide */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <form
            onSubmit={handleManualPair}
            className="bg-white rounded-2xl border border-[#E5EEFF] p-6 shadow-sm flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center gap-2 text-sm font-bold text-[#0B1C30]">
                <Cpu className="w-4 h-4 text-[#005A71]" />
                Pair Manually by Model Name
              </div>
              <p className="mt-1 text-xs text-[#6F787D]">
                Register a device profile in your account without an immediate BLE handshake.
              </p>
              <input
                type="text"
                value={manualModel}
                onChange={(e) => setManualModel(e.target.value)}
                placeholder="e.g. AcuPulse AP-V2"
                className="mt-4 w-full px-4 py-2.5 rounded-xl bg-[#F8F9FF] border border-[#BEC8CD] text-sm focus:outline-none focus:border-[#005A71]"
              />
            </div>
            <button
              type="submit"
              disabled={!manualModel.trim() || pairing || isLoading}
              className="mt-4 w-full py-2.5 rounded-xl bg-[#E5EEFF] hover:bg-[#005A71] text-[#005A71] hover:text-white disabled:opacity-50 font-semibold text-sm transition cursor-pointer"
            >
              Pair Device
            </button>
          </form>

          <div className="bg-white rounded-2xl border border-[#E5EEFF] p-6 shadow-sm space-y-4">
            <h2 className="text-sm font-bold text-[#0B1C30]">Connection Guide</h2>
            {[
              {
                step: 1,
                title: 'Power On',
                desc: 'Power on the ESP32 AcuPulse sole controller; GPIO 26 LED will self-test.',
              },
              {
                step: 2,
                title: 'Enable Bluetooth',
                desc: 'Ensure Bluetooth is active on your computer and use Chrome or Edge.',
              },
              {
                step: 3,
                title: 'Pair & Connect',
                desc: 'Select "esp32_vibration_control" in the browser prompt, or use Mock Mode.',
              },
            ].map((item) => (
              <div key={item.step} className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-[#E5EEFF] text-[#005A71] text-xs font-bold flex items-center justify-center shrink-0">
                  {item.step}
                </div>
                <div>
                  <div className="text-xs font-bold text-[#0B1C30]">{item.title}</div>
                  <div className="text-xs text-[#6F787D] mt-0.5">{item.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Network / Backend IP Configuration Card */}
        <div className="bg-white rounded-2xl border border-[#E5EEFF] p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#E5EEFF] text-[#005A71] flex items-center justify-center shrink-0">
              <Wifi className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-[#0B1C30]">
                Wi-Fi / Backend Endpoint Override
              </div>
              <div className="text-xs text-[#6F787D] truncate font-mono mt-0.5">
                {currentEndpoint || 'Not configured (using local browser mode)'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowNetworkModal(true)}
            className="px-4 py-2 rounded-full border-2 border-[#005A71] text-[#005A71] hover:bg-[#E5EEFF]/40 text-xs font-bold shrink-0 cursor-pointer"
          >
            Configure &amp; Ping IP
          </button>
        </div>
      </div>

      <ConnectionSettingsModal
        open={showNetworkModal}
        onClose={() => setShowNetworkModal(false)}
        onSaved={(url) => setCurrentEndpoint(url)}
      />
    </AppShell>
  );
};
