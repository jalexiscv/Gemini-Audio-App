import React from 'react';
import { ACCENTS, STYLES } from '../constants';
import { Accent, VoiceStyle } from '../types';
import { Gauge, Sliders, MapPin, Smile } from 'lucide-react';

interface SettingsPanelProps {
  accent: Accent;
  setAccent: (a: Accent) => void;
  style: VoiceStyle;
  setStyle: (s: VoiceStyle) => void;
  speed: number;
  setSpeed: (s: number) => void;
  pitch: number;
  setPitch: (p: number) => void;
}

const SettingsPanel: React.FC<SettingsPanelProps> = ({
  accent, setAccent,
  style, setStyle,
  speed, setSpeed,
  pitch, setPitch
}) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-800/50 p-4 rounded-xl border border-slate-700">
      
      {/* Accent */}
      <div>
        <div className="flex items-center mb-2">
          <MapPin className="w-4 h-4 text-accent mr-2" />
          <h3 className="text-slate-400 text-xs uppercase tracking-wider font-bold">2. Acento</h3>
        </div>
        <select 
          value={accent} 
          onChange={(e) => setAccent(e.target.value as Accent)}
          className="w-full bg-slate-900 border border-slate-700 text-slate-100 rounded-md p-2 text-sm focus:ring-2 focus:ring-primary focus:outline-none"
        >
          {ACCENTS.map(a => <option key={a} value={a}>{a}</option>)}
        </select>
      </div>

      {/* Style */}
      <div>
        <div className="flex items-center mb-2">
          <Smile className="w-4 h-4 text-accent mr-2" />
          <h3 className="text-slate-400 text-xs uppercase tracking-wider font-bold">3. Estilo</h3>
        </div>
        <select 
          value={style} 
          onChange={(e) => setStyle(e.target.value as VoiceStyle)}
          className="w-full bg-slate-900 border border-slate-700 text-slate-100 rounded-md p-2 text-sm focus:ring-2 focus:ring-primary focus:outline-none"
        >
          {STYLES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {/* Speed */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center">
            <Gauge className="w-4 h-4 text-blue-400 mr-2" />
            <h3 className="text-slate-400 text-xs uppercase tracking-wider font-bold">4. Velocidad</h3>
          </div>
          <span className="text-xs text-slate-500 font-mono">x{speed.toFixed(1)}</span>
        </div>
        <input
          type="range"
          min="0.5"
          max="2.0"
          step="0.1"
          value={speed}
          onChange={(e) => setSpeed(parseFloat(e.target.value))}
          className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
        />
        <div className="flex justify-between text-[10px] text-slate-600 mt-1">
          <span>Lento</span>
          <span>Rápido</span>
        </div>
      </div>

      {/* Pitch */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center">
            <Sliders className="w-4 h-4 text-pink-400 mr-2" />
            <h3 className="text-slate-400 text-xs uppercase tracking-wider font-bold">5. Tono</h3>
          </div>
          <span className="text-xs text-slate-500 font-mono">{pitch > 0 ? `+${pitch}` : pitch}</span>
        </div>
        <input
          type="range"
          min="-1200"
          max="1200"
          step="50"
          value={pitch}
          onChange={(e) => setPitch(parseInt(e.target.value))}
          className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-pink-500"
        />
        <div className="flex justify-between text-[10px] text-slate-600 mt-1">
          <span>Grave</span>
          <span>Agudo</span>
        </div>
      </div>

    </div>
  );
};

export default SettingsPanel;
