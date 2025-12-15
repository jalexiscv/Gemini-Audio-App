import React, { useState, useRef } from 'react';
import { Mic, Square, Upload, Play, X, UserCog } from 'lucide-react';
import { blobToBase64 } from '../utils/audioUtils';

interface VoiceClonerProps {
  onAudioReady: (base64: string | null) => void;
}

const VoiceCloner: React.FC<VoiceClonerProps> = ({ onAudioReady }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      
      mediaRecorderRef.current.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorderRef.current.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/wav' }); // Usually webm/ogg but we treat as generic
        chunksRef.current = [];
        handleAudioBlob(blob, "Grabación de voz");
        
        // Stop all tracks
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorderRef.current.start();
      setIsRecording(true);
    } catch (err) {
      console.error("Error accessing microphone:", err);
      alert("No se pudo acceder al micrófono.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        alert("El archivo es demasiado grande. Máximo 5MB.");
        return;
      }
      handleAudioBlob(file, file.name);
    }
  };

  const handleAudioBlob = async (blob: Blob, name: string) => {
    const url = URL.createObjectURL(blob);
    setAudioUrl(url);
    setFileName(name);
    
    // Convert to base64 for parent
    try {
      const base64 = await blobToBase64(blob);
      onAudioReady(base64);
    } catch (e) {
      console.error("Error converting blob", e);
    }
  };

  const clearAudio = () => {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl(null);
    setFileName(null);
    onAudioReady(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="bg-slate-800/50 p-6 rounded-xl border border-slate-700">
       <div className="flex items-center mb-4">
          <UserCog className="w-5 h-5 text-accent mr-2" />
          <h3 className="text-slate-400 text-xs uppercase tracking-wider font-bold">Clonación de Voz (Experimental)</h3>
        </div>
        
        <p className="text-sm text-slate-400 mb-4">
          Sube un archivo de audio (MP3/WAV) o graba tu voz para que la IA intente imitarla. 
          <span className="block mt-1 text-xs text-slate-500 italic">Nota: Funciona mejor con audios claros de 10-20 segundos.</span>
        </p>

        {!audioUrl ? (
          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={isRecording ? stopRecording : startRecording}
              className={`flex flex-col items-center justify-center p-6 rounded-lg border-2 border-dashed transition-all
                ${isRecording 
                  ? 'border-red-500 bg-red-500/10 text-red-400 animate-pulse' 
                  : 'border-slate-600 bg-slate-800 hover:bg-slate-700 hover:border-slate-500 text-slate-300'
                }`}
            >
              {isRecording ? <Square className="w-8 h-8 mb-2" /> : <Mic className="w-8 h-8 mb-2" />}
              <span className="font-medium">{isRecording ? "Detener" : "Grabar Voz"}</span>
            </button>

            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex flex-col items-center justify-center p-6 rounded-lg border-2 border-dashed border-slate-600 bg-slate-800 hover:bg-slate-700 hover:border-slate-500 text-slate-300 transition-all"
            >
              <Upload className="w-8 h-8 mb-2" />
              <span className="font-medium">Subir Archivo</span>
            </button>
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileUpload} 
              accept="audio/*" 
              className="hidden" 
            />
          </div>
        ) : (
          <div className="bg-slate-900 rounded-lg p-4 border border-slate-700 flex items-center justify-between">
            <div className="flex items-center space-x-3 overflow-hidden">
              <div className="w-10 h-10 rounded-full bg-indigo-500/20 flex items-center justify-center text-indigo-400">
                <Play className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-200 truncate max-w-[150px]">{fileName}</p>
                <p className="text-xs text-green-400">Audio listo para clonar</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-2">
                <audio src={audioUrl} controls className="h-8 w-32 md:w-48 hidden md:block" />
                <button 
                  onClick={clearAudio}
                  className="p-2 hover:bg-slate-700 rounded-full text-slate-400 hover:text-red-400 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
            </div>
          </div>
        )}
    </div>
  );
};

export default VoiceCloner;