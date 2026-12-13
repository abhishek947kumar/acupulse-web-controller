import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Globe,
  History,
  Loader2,
  RotateCcw,
  Save,
  Wifi,
  X,
  XCircle,
} from 'lucide-react';
import { apiClient, normalizeEndpointUrl, type PingResult } from '../services/apiClient';

interface ConnectionSettingsModalProps {
  open: boolean;
  onClose: () => void;
  onSaved?: (newUrl: string) => void;
}

export const ConnectionSettingsModal: React.FC<ConnectionSettingsModalProps> = ({
  open,
  onClose,
  onSaved,
}) => {
  const [inputUrl, setInputUrl] = useState('');
  const [recentList, setRecentList] = useState<string[]>([]);
  const [pinging, setPinging] = useState(false);
  const [pingResult, setPingResult] = useState<PingResult | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setInputUrl(apiClient.getRuntimeOverride() || apiClient.getBaseUrl());
      setRecentList(apiClient.getRecentEndpoints());
      setPingResult(null);
      setSavedMsg(null);
    }
  }, [open]);

  if (!open) return null;

  const envDefault = apiClient.getEnvDefaultUrl();
  const normalizedPreview = normalizeEndpointUrl(inputUrl);

  const handlePing = async () => {
    setPinging(true);
    setPingResult(null);
    try {
      const res = await apiClient.pingEndpoint(inputUrl);
      setPingResult(res);
    } finally {
      setPinging(false);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const saved = apiClient.setRuntimeEndpoint(inputUrl);
    setRecentList(apiClient.getRecentEndpoints());
    setSavedMsg(`✓ Saved endpoint: ${saved}`);
    onSaved?.(saved);
    window.setTimeout(() => {
      onClose();
    }, 650);
  };

  const handleResetToEnv = () => {
    apiClient.clearRuntimeEndpoint();
    const fallback = apiClient.getEnvDefaultUrl();
    setInputUrl(fallback);
    setPingResult(null);
    setSavedMsg(
      fallback
        ? `✓ Reverted to .env.local default (${fallback})`
        : '✓ Cleared custom endpoint override.'
    );
    onSaved?.(fallback);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-xl border border-[#E5EEFF]">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-[#E5EEFF] text-[#005A71] flex items-center justify-center">
              <Wifi className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-lg text-[#0B1C30]">Device Connection Settings</h2>
              <p className="text-xs text-[#6F787D]">
                Stored locally in your browser — never committed to Git.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#6F787D] mb-1.5">
              Controller IP Address, mDNS Hostname, or API URL
            </label>
            <input
              type="text"
              value={inputUrl}
              onChange={(e) => {
                setInputUrl(e.target.value);
                setPingResult(null);
                setSavedMsg(null);
              }}
              placeholder="e.g. 192.168.1.105 or acupressure.local"
              className="w-full px-4 py-3 rounded-xl bg-[#F8F9FF] border border-[#BEC8CD] text-sm font-mono focus:outline-none focus:border-[#005A71]"
            />
            {normalizedPreview && (
              <div className="mt-1.5 text-[11px] text-[#6F787D] flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-[#005A71]" />
                <span>
                  Resolved endpoint: <code className="text-[#005A71]">{normalizedPreview}</code>
                </span>
              </div>
            )}
          </div>

          {/* Quick Recent History Dropdown */}
          {recentList.length > 0 && (
            <div>
              <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#6F787D] mb-1.5">
                <History className="w-3.5 h-3.5" />
                Recently Used Endpoints
              </label>
              <select
                value=""
                onChange={(e) => {
                  if (e.target.value) {
                    setInputUrl(e.target.value);
                    setPingResult(null);
                  }
                }}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F8F9FF] border border-[#BEC8CD] text-xs font-mono text-[#0B1C30] focus:outline-none focus:border-[#005A71]"
              >
                <option value="">Select a recent teammate / device IP...</option>
                {recentList.map((url) => (
                  <option key={url} value={url}>
                    {url}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Ping Result Banner */}
          {pingResult && (
            <div
              className={`p-3 rounded-xl border text-xs flex items-start gap-2.5 ${
                pingResult.ok
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-red-50 border-red-200 text-[#BA1A1A]'
              }`}
            >
              {pingResult.ok ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-4 h-4 text-[#BA1A1A] shrink-0 mt-0.5" />
              )}
              <div>
                <div className="font-bold">{pingResult.message}</div>
                {pingResult.resolvedUrl && (
                  <div className="opacity-80 font-mono mt-0.5">{pingResult.resolvedUrl}</div>
                )}
              </div>
            </div>
          )}

          {savedMsg && (
            <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
              {savedMsg}
            </div>
          )}

          {/* Layer 2 info */}
          <div className="p-3 rounded-xl bg-[#F8F9FF] border border-[#E5EEFF] text-[11px] text-[#3F484C]">
            <strong>Fallback (.env.local):</strong>{' '}
            <code className="text-[#005A71]">{envDefault || 'Not set'}</code>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <button
              type="button"
              onClick={handleResetToEnv}
              className="px-3.5 py-2.5 rounded-full border border-[#BEC8CD] hover:border-[#005A71] text-xs font-semibold text-[#3F484C] flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Use .env.local
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handlePing()}
                disabled={pinging || !inputUrl.trim()}
                className="px-4 py-2.5 rounded-full border-2 border-[#005A71] text-[#005A71] hover:bg-[#E5EEFF]/40 disabled:opacity-50 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                {pinging ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Wifi className="w-3.5 h-3.5" />
                )}
                Ping / Test
              </button>

              <button
                type="submit"
                className="px-5 py-2.5 rounded-full bg-[#005A71] hover:bg-[#0E7490] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                Save
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
