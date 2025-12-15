import React, { useState, useEffect } from 'react';
import { generateSpeechWithGemini } from './services/geminiService';
import { AudioController } from './utils/audioUtils';
import { Accent, HistoryItem, VoiceStyle } from './types';
import { VOICES } from './constants';
import VoiceSelector from './components/VoiceSelector';
import VoiceCloner from './components/VoiceCloner';
import SettingsPanel from './components/SettingsPanel';
import TextInput from './components/TextInput';
import HistoryList from './components/HistoryList';
import { Sparkles, Loader2, Volume2, AlertCircle, Mic2, Users, AlertTriangle } from 'lucide-react';

const App: React.FC = () => {
  // State
  const [text, setText] = useState<string>('');
  const [selectedVoiceId, setSelectedVoiceId] = useState<string>(VOICES[0].id);
  const [accent, setAccent] = useState<Accent>(Accent.SPAIN);
  const [style, setStyle] = useState<VoiceStyle>(VoiceStyle.NATURAL);
  const [speed, setSpeed] = useState<number>(1.0);
  const [pitch, setPitch] = useState<number>(0);
  
  // Voice Mode: 'preset' or 'clone'
  const [voiceMode, setVoiceMode] = useState<'preset' | 'clone'>('preset');
  const [clonedAudioBase64, setClonedAudioBase64] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null); // New warning state
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [lastAudio, setLastAudio] = useState<string | null>(null);

  // Audio Controller (Lazy initialization to prevent max context errors)
  const [audioController] = useState(() => new AudioController());

  // Effects
  useEffect(() => {
    audioController.setSpeed(speed);
  }, [speed, audioController]);

  useEffect(() => {
    audioController.setPitch(pitch);
  }, [pitch, audioController]);

  // Handlers
  const handleGenerate = async () => {
    if (!text.trim()) {
      setError("Por favor escribe algún texto.");
      return;
    }
    
    if (voiceMode === 'clone' && !clonedAudioBase64) {
      setError("Por favor graba o sube un audio de referencia para clonar.");
      return;
    }

    setError(null);
    setWarning(null);
    setIsLoading(true);
    audioController.stop(); // Stop current playback

    try {
      let voiceName = "Clonada";
      let apiVoiceName = "Puck"; // Fallback for logic

      if (voiceMode === 'preset') {
         const voiceOption = VOICES.find(v => v.id === selectedVoiceId);
         if (!voiceOption) throw new Error("Voz no válida");
         voiceName = voiceOption.name;
         apiVoiceName = voiceOption.apiVoiceName;
      }

      const result = await generateSpeechWithGemini(
        text,
        apiVoiceName,
        accent,
        style,
        voiceMode === 'clone' ? clonedAudioBase64! : undefined
      );

      const base64Audio = result.audioData;

      if (result.isFallback && voiceMode === 'clone') {
        setWarning("El modelo experimental de clonación no estuvo disponible. Se utilizó una voz estándar similar.");
      }

      // Save to history
      const newItem: HistoryItem = {
        id: Date.now().toString(),
        text: text,
        timestamp: Date.now(),
        audioBase64: base64Audio,
        settings: {
          voice: voiceName,
          style: style,
          accent: accent
        }
      };
      
      setHistory(prev => [newItem, ...prev].slice(0, 5)); // Keep last 5
      setLastAudio(base64Audio);

      // Prepare and Play
      await audioController.loadAudio(base64Audio);
      audioController.play();

    } catch (err: any) {
      setError(err.message || "Error generando audio.");
    } finally {
      setIsLoading(false);
    }
  };

  const playHistoryItem = async (base64: string) => {
    setLastAudio(base64);
    await audioController.loadAudio(base64);
    audioController.play();
  };

  const handleStop = () => {
    audioController.stop();
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 p-4 md:p-8">
      <div className="max-w-5xl mx-auto">
        
        {/* Header */}
        <header className="flex items-center justify-between mb-8 border-b border-slate-800 pb-6">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-gradient-to-br from-primary to-accent rounded-xl shadow-lg shadow-primary/20">
              <Volume2 className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
                VocesIA
              </h1>
              <p className="text-sm text-slate-500">Generador de Texto a Voz con Gemini</p>
            </div>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column: Controls */}
          <div className="lg:col-span-4 space-y-8">
            
            {/* Mode Tabs */}
            <div className="bg-slate-800 p-1 rounded-lg flex">
              <button
                onClick={() => setVoiceMode('preset')}
                className={`flex-1 flex items-center justify-center py-2 text-sm font-medium rounded-md transition-all
                  ${voiceMode === 'preset' ? 'bg-slate-700 text-white shadow' : 'text-slate-400 hover:text-white'}`}
              >
                <Users className="w-4 h-4 mr-2" />
                Voces Predefinidas
              </button>
              <button
                onClick={() => setVoiceMode('clone')}
                className={`flex-1 flex items-center justify-center py-2 text-sm font-medium rounded-md transition-all
                  ${voiceMode === 'clone' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
              >
                <Mic2 className="w-4 h-4 mr-2" />
                Clonar Voz
              </button>
            </div>

            {voiceMode === 'preset' ? (
              <VoiceSelector 
                selectedVoiceId={selectedVoiceId} 
                onSelect={setSelectedVoiceId} 
              />
            ) : (
              <VoiceCloner onAudioReady={setClonedAudioBase64} />
            )}

            <SettingsPanel 
              accent={accent} setAccent={setAccent}
              style={style} setStyle={setStyle}
              speed={speed} setSpeed={setSpeed}
              pitch={pitch} setPitch={setPitch}
            />
          </div>

          {/* Right Column: Input & Output */}
          <div className="lg:col-span-8 space-y-6">
            
            <TextInput text={text} setText={setText} />

            {error && (
              <div className="flex items-center p-4 bg-red-500/10 border border-red-500/20 text-red-400 rounded-lg text-sm animate-fade-in">
                <AlertCircle className="w-5 h-5 mr-2 flex-shrink-0" />
                {error}
              </div>
            )}

            {warning && (
              <div className="flex items-center p-4 bg-yellow-500/10 border border-yellow-500/20 text-yellow-300 rounded-lg text-sm animate-fade-in">
                <AlertTriangle className="w-5 h-5 mr-2 flex-shrink-0" />
                {warning}
              </div>
            )}

            <div className="flex items-center gap-4">
              <button
                onClick={handleGenerate}
                disabled={isLoading}
                className={`flex-1 flex items-center justify-center py-4 rounded-xl text-white font-bold text-lg shadow-lg transition-all transform active:scale-95
                  ${isLoading 
                    ? 'bg-slate-700 cursor-not-allowed opacity-70' 
                    : voiceMode === 'clone'
                      ? 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:shadow-indigo-500/30'
                      : 'bg-gradient-to-r from-primary to-accent hover:shadow-primary/30'
                  }`}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-6 h-6 mr-2 animate-spin" />
                    {voiceMode === 'clone' ? 'Clonando y Generando...' : 'Generando...'}
                  </>
                ) : (
                  <>
                    <Sparkles className="w-6 h-6 mr-2" />
                    {voiceMode === 'clone' ? 'Generar Voz Clonada' : 'Generar Audio'}
                  </>
                )}
              </button>

              {lastAudio && (
                 <button
                 onClick={handleStop}
                 className="px-6 py-4 rounded-xl bg-slate-800 border border-slate-700 text-slate-300 font-semibold hover:bg-slate-700 hover:text-white transition-colors"
               >
                 Detener
               </button>
              )}
            </div>

            <div className="border-t border-slate-800 pt-6">
              <HistoryList history={history} onPlay={playHistoryItem} />
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};

export default App;