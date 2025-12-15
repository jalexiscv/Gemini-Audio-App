import React from 'react';
import { VOICES } from '../constants';
import { Gender, VoiceOption } from '../types';
import { User, UserCheck } from 'lucide-react';

interface VoiceSelectorProps {
  selectedVoiceId: string;
  onSelect: (voiceId: string) => void;
}

const VoiceSelector: React.FC<VoiceSelectorProps> = ({ selectedVoiceId, onSelect }) => {
  const males = VOICES.filter(v => v.gender === Gender.Male);
  const females = VOICES.filter(v => v.gender === Gender.Female);

  const renderOption = (voice: VoiceOption) => (
    <button
      key={voice.id}
      onClick={() => onSelect(voice.id)}
      className={`flex items-center p-3 rounded-lg border transition-all duration-200 text-sm w-full mb-2
        ${selectedVoiceId === voice.id 
          ? 'bg-primary/20 border-primary text-primary shadow-[0_0_10px_rgba(99,102,241,0.3)]' 
          : 'bg-slate-800 border-slate-700 text-slate-300 hover:border-slate-500 hover:bg-slate-750'
        }`}
    >
      {selectedVoiceId === voice.id ? <UserCheck className="w-4 h-4 mr-2" /> : <User className="w-4 h-4 mr-2" />}
      <span className="font-medium">{voice.name}</span>
    </button>
  );

  return (
    <div className="space-y-4">
      <h3 className="text-slate-400 text-xs uppercase tracking-wider font-bold mb-2">1. Seleccionar Voz</h3>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <h4 className="text-slate-500 text-xs mb-2">Masculinas</h4>
          {males.map(renderOption)}
        </div>
        <div>
          <h4 className="text-slate-500 text-xs mb-2">Femeninas</h4>
          {females.map(renderOption)}
        </div>
      </div>
    </div>
  );
};

export default VoiceSelector;
