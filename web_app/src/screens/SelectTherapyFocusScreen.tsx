import React from 'react';
import { BatteryCharging, Droplets, Moon, Wind } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { useApp } from '../context/AppContext';
import { THERAPY_FOCUS_OPTIONS, type TherapyFocusCode } from '../types/acupulse';

export const SelectTherapyFocusScreen: React.FC = () => {
  const { currentUser, selectedFocus, setSelectedFocus, setIntensity, navigate } = useApp();
  const firstName = currentUser?.full_name?.split(' ')[0] || 'there';

  const getIcon = (code: TherapyFocusCode) => {
    switch (code) {
      case 'SADNESS':
        return <Droplets className="w-6 h-6 text-[#005A71]" />;
      case 'ANXIETY':
        return <Wind className="w-6 h-6 text-[#005A71]" />;
      case 'SLEEP_ISSUES':
        return <Moon className="w-6 h-6 text-[#005A71]" />;
      case 'LOW_ENERGY':
        return <BatteryCharging className="w-6 h-6 text-[#005A71]" />;
    }
  };

  const handleContinue = () => {
    const chosen = THERAPY_FOCUS_OPTIONS.find((o) => o.code === selectedFocus);
    if (chosen) {
      setIntensity(chosen.recommendedIntensity);
    }
    navigate('therapy-control');
  };

  return (
    <AppShell title="Select Therapy Focus">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-2xl sm:text-3xl font-bold text-[#0B1C30]">
          Hi {firstName}, how are you feeling?
        </h1>
        <p className="mt-2 text-sm sm:text-base text-[#3F484C]">
          Select your primary concern to calibrate the acupressure map for today&apos;s session.
        </p>

        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {THERAPY_FOCUS_OPTIONS.map((option) => {
            const isSelected = selectedFocus === option.code;
            return (
              <button
                key={option.code}
                type="button"
                onClick={() => setSelectedFocus(option.code)}
                className={`text-left p-5 rounded-2xl bg-white border-2 transition shadow-sm flex items-start gap-4 cursor-pointer ${
                  isSelected
                    ? 'border-[#005A71] ring-4 ring-[#005A71]/10'
                    : 'border-transparent hover:border-[#BEC8CD]'
                }`}
              >
                <div className="w-12 h-12 rounded-xl bg-[#E5EEFF] flex items-center justify-center shrink-0">
                  {getIcon(option.code)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-bold text-base text-[#0B1C30]">{option.title}</h2>
                    <span
                      className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                        isSelected ? 'border-[#005A71]' : 'border-[#BEC8CD]'
                      }`}
                    >
                      {isSelected && <span className="w-2.5 h-2.5 rounded-full bg-[#005A71]" />}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#3F484C] leading-relaxed">{option.subtitle}</p>
                  <div className="mt-2.5 inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#F8F9FF] text-[#005A71] border border-[#E5EEFF]">
                    {option.targetZone}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-8 flex justify-end">
          <button
            onClick={handleContinue}
            className="w-full sm:w-auto px-8 py-3.5 rounded-full bg-[#005A71] hover:bg-[#0E7490] text-white font-semibold text-base shadow-sm transition cursor-pointer"
          >
            Continue to Session
          </button>
        </div>
      </div>
    </AppShell>
  );
};
