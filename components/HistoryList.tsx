import React from 'react';
import { HistoryItem } from '../types';
import { Download, Play, Clock } from 'lucide-react';
import { createWavBlob } from '../utils/audioUtils';

interface HistoryListProps {
  history: HistoryItem[];
  onPlay: (base64: string, speed: number, pitch: number) => void;
}

const HistoryList: React.FC<HistoryListProps> = ({ history, onPlay }) => {
  const downloadAudio = (base64: string, id: string) => {
    // Wrap raw PCM in WAV container for browser compatibility
    const blob = createWavBlob(base64);
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `vocesia-audio-${id}.wav`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (history.length === 0) {
    return (
      <div className="text-center py-10 text-slate-500 border border-dashed border-slate-700 rounded-xl">
        <Clock className="w-8 h-8 mx-auto mb-2 opacity-50" />
        <p>No hay historial de audios generado.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h3 className="text-slate-400 text-xs uppercase tracking-wider font-bold mb-4 flex items-center">
         <Clock className="w-4 h-4 mr-2" />
         6. Historial Reciente
      </h3>
      <div className="space-y-3">
        {history.map((item) => (
          <div key={item.id} className="bg-slate-800/50 border border-slate-700 rounded-lg p-4 flex items-center justify-between group hover:border-slate-600 transition-colors">
            <div className="flex-1 min-w-0 mr-4">
              <p className="text-slate-200 text-sm font-medium truncate mb-1">
                "{item.text}"
              </p>
              <div className="flex items-center text-xs text-slate-500 space-x-2">
                <span>{new Date(item.timestamp).toLocaleTimeString()}</span>
                <span className="w-1 h-1 bg-slate-600 rounded-full"></span>
                <span>{item.settings.voice}</span>
                <span className="w-1 h-1 bg-slate-600 rounded-full"></span>
                <span>{item.settings.style}</span>
              </div>
            </div>
            
            <div className="flex items-center space-x-2">
              <button
                onClick={() => onPlay(item.audioBase64, 1.0, 0)} // Play original from history
                className="p-2 bg-slate-700 text-slate-200 rounded-full hover:bg-primary hover:text-white transition-colors"
                title="Reproducir"
              >
                <Play className="w-4 h-4" />
              </button>
              <button
                onClick={() => downloadAudio(item.audioBase64, item.id)}
                className="p-2 bg-slate-700 text-slate-200 rounded-full hover:bg-green-600 hover:text-white transition-colors"
                title="Descargar"
              >
                <Download className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default HistoryList;
