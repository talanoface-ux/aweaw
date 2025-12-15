import React from 'react';
import { VoiceName, VOICE_DESCRIPTIONS } from '../types';

interface VoiceSelectorProps {
  selectedVoice: VoiceName;
  onChange: (voice: VoiceName) => void;
  disabled?: boolean;
}

const VoiceSelector: React.FC<VoiceSelectorProps> = ({ selectedVoice, onChange, disabled }) => {
  return (
    <div className="flex flex-col space-y-2">
      <div className="relative">
        <select
          value={selectedVoice}
          onChange={(e) => onChange(e.target.value as VoiceName)}
          disabled={disabled}
          className="appearance-none w-full bg-black/40 border border-white/10 hover:border-white/30 text-white text-sm rounded-md focus:ring-1 focus:ring-google-blue focus:border-google-blue block p-2.5 disabled:opacity-50 disabled:cursor-not-allowed transition-colors backdrop-blur-sm"
        >
          {Object.values(VoiceName).map((voice) => (
            <option key={voice} value={voice} className="bg-[#1e1e1e] text-gray-200">
              {voice} — {VOICE_DESCRIPTIONS[voice] || 'Standard'}
            </option>
          ))}
        </select>
        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-400">
          <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
            <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" />
          </svg>
        </div>
      </div>
    </div>
  );
};

export default VoiceSelector;