import React from 'react';
import { Bluetooth, CheckCircle2, PlusCircle, Trash2 } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useApp } from '../context/AppContext';

export const MyDevicesScreen: React.FC = () => {
  const {
    devices,
    connectedDevice,
    calibrateDevice,
    disconnectDevice,
    deleteDevice,
    navigate,
    isLoading,
    errorMessage,
  } = useApp();

  return (
    <AppShell title="My Devices">
      <div className="max-w-3xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#0B1C30]">Device Management</h1>
            <p className="mt-1 text-sm text-[#3F484C]">
              Manage your AcuPulse Smart Shoes connection and sensor health.
            </p>
          </div>
          <button
            onClick={() => navigate('connect-device')}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full border-2 border-[#005A71] text-[#005A71] hover:bg-[#E5EEFF]/40 font-semibold text-sm transition cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            Pair New Device
          </button>
        </div>

        <div className="mt-8 space-y-4">
          {devices.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E5EEFF] p-10 text-center text-sm text-[#6F787D]">
              No devices paired yet. Click &quot;Pair New Device&quot; to get started.
            </div>
          ) : (
            devices.map((device) => {
              const isConnected = connectedDevice?.id === device.id && device.status !== 'disconnected';
              return (
                <div
                  key={device.id}
                  className={`bg-white rounded-2xl p-6 shadow-sm border-2 transition ${
                    isConnected ? 'border-[#005A71]' : 'border-[#E5EEFF]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-11 h-11 rounded-full bg-[#E5EEFF] text-[#005A71] flex items-center justify-center shrink-0">
                        <Bluetooth className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <h2 className="font-bold text-base text-[#0B1C30] truncate">
                          {device.model_name || 'AcuPulse Device'}
                        </h2>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span
                            className={`w-2 h-2 rounded-full ${
                              isConnected ? 'bg-emerald-500' : 'bg-gray-400'
                            }`}
                          />
                          <span
                            className={`text-[11px] font-bold uppercase ${
                              isConnected ? 'text-emerald-700' : 'text-gray-500'
                            }`}
                          >
                            {device.status || 'unknown'}
                          </span>
                        </div>
                        <div className="mt-1 text-xs text-[#3F484C] font-medium">
                          Steps Tracked: {device.footstep_count ?? 0}
                          {device.last_calibrated_at && (
                            <span className="ml-3 inline-flex items-center gap-1 text-[#006B5F]">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Calibrated
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => void deleteDevice(device.id)}
                      title="Unpair Device"
                      className="p-2 rounded-lg text-[#BA1A1A] hover:bg-red-50 transition cursor-pointer"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <button
                      onClick={() => void calibrateDevice(device.id)}
                      disabled={isLoading}
                      className="py-2.5 px-4 rounded-full bg-[#005A71] hover:bg-[#0E7490] text-white text-sm font-semibold transition cursor-pointer"
                    >
                      Calibrate
                    </button>
                    <button
                      onClick={() => void disconnectDevice(device.id)}
                      disabled={isLoading}
                      className="py-2.5 px-4 rounded-full border-2 border-[#005A71] text-[#005A71] hover:bg-[#E5EEFF]/40 text-sm font-semibold transition cursor-pointer"
                    >
                      Disconnect
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {errorMessage && (
          <p className="mt-4 text-sm text-[#BA1A1A]">{errorMessage}</p>
        )}
      </div>
    </AppShell>
  );
};
