import React from 'react';
import { ShieldPlus, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { bleService } from '../services/bleService';

export const WelcomeScreen: React.FC = () => {
  const { navigate, continueAsGuest, pairDevice } = useApp();

  const handleGuestDemo = async () => {
    continueAsGuest();
    bleService.connectMockDevice('AcuPulse Smart Shoe (Demo)');
    await pairDevice('AcuPulse Smart Shoe (Demo)');
  };

  return (
    <div className="min-h-screen bg-[#F8F9FF] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-sm border border-[#E5EEFF] p-8 sm:p-10 text-center">
        <div className="w-24 h-24 mx-auto rounded-3xl bg-[#E5EEFF] flex items-center justify-center text-[#005A71] mb-6 shadow-inner">
          <ShieldPlus className="w-12 h-12" />
        </div>

        <h1 className="text-3xl font-bold tracking-tight text-[#0B1C30]">
          Welcome to AcuPulse
        </h1>
        <p className="mt-3 text-base text-[#3F484C] leading-relaxed">
          Your personal acupressure therapy manager &amp; smart sole controller.
        </p>

        <div className="mt-10 space-y-3.5">
          <button
            onClick={() => navigate('auth', { authLoginMode: true })}
            className="w-full py-3.5 px-6 rounded-xl bg-[#005A71] hover:bg-[#0E7490] text-white font-semibold text-base shadow-sm transition cursor-pointer"
          >
            Sign In
          </button>

          <button
            onClick={() => navigate('auth', { authLoginMode: false })}
            className="w-full py-3.5 px-6 rounded-xl border-2 border-[#005A71] text-[#005A71] hover:bg-[#E5EEFF]/40 font-semibold text-base transition cursor-pointer"
          >
            Create an Account
          </button>

          <div className="pt-3 border-t border-[#E5EEFF]">
            <button
              onClick={() => void handleGuestDemo()}
              className="w-full py-3 px-4 rounded-xl bg-[#62FAE3]/25 hover:bg-[#62FAE3]/45 text-[#006B5F] font-semibold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              Continue as Guest / Demo User
            </button>
            <p className="mt-2 text-[11px] text-[#6F787D]">
              Instant access with pre-loaded demo presets and Mock BLE hardware.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
