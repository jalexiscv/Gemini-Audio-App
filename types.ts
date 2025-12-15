export enum Gender {
  Male = 'Hombre',
  Female = 'Mujer'
}

export interface VoiceOption {
  id: string;
  name: string;
  gender: Gender;
  apiVoiceName: string; // The actual name sent to Gemini (Puck, Kore, etc.)
}

export interface HistoryItem {
  id: string;
  text: string;
  timestamp: number;
  audioBase64: string;
  settings: {
    voice: string;
    style: string;
    accent: string;
  };
}

export enum Accent {
  SPAIN = 'España',
  MEXICO = 'México',
  ARGENTINA = 'Argentina',
  COLOMBIA = 'Colombia'
}

export enum VoiceStyle {
  HAPPY = 'Alegre',
  SAD = 'Triste',
  WHISPER = 'Susurrar',
  STORYTELLER = 'Storyteller',
  NATURAL = 'Natural'
}

export interface GenerationSettings {
  voiceId: string;
  accent: Accent;
  style: VoiceStyle;
  speed: number; // 0.5 to 2.0
  pitch: number; // -1200 to 1200 (cents) roughly mapped to slider
}