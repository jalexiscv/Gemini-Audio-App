import { Gender, VoiceOption, VoiceStyle, Accent } from './types';

// Gemini currently supports: Puck, Charon, Kore, Fenrir, Zephyr
// We map these to 10 distinct UI options as requested.
export const VOICES: VoiceOption[] = [
  // Hombres
  { id: 'm1', name: 'Mateo (Grave)', gender: Gender.Male, apiVoiceName: 'Fenrir' },
  { id: 'm2', name: 'Lucas (Natural)', gender: Gender.Male, apiVoiceName: 'Puck' },
  { id: 'm3', name: 'Diego (Profundo)', gender: Gender.Male, apiVoiceName: 'Charon' },
  { id: 'm4', name: 'Alejandro (Suave)', gender: Gender.Male, apiVoiceName: 'Puck' }, // Reusing Puck
  { id: 'm5', name: 'Javier (Intenso)', gender: Gender.Male, apiVoiceName: 'Fenrir' }, // Reusing Fenrir
  // Mujeres
  { id: 'f1', name: 'Sofía (Clara)', gender: Gender.Female, apiVoiceName: 'Kore' },
  { id: 'f2', name: 'Valentina (Dulce)', gender: Gender.Female, apiVoiceName: 'Zephyr' },
  { id: 'f3', name: 'Isabella (Narradora)', gender: Gender.Female, apiVoiceName: 'Kore' }, // Reusing Kore
  { id: 'f4', name: 'Camila (Enérgica)', gender: Gender.Female, apiVoiceName: 'Zephyr' }, // Reusing Zephyr
  { id: 'f5', name: 'Lucía (Serena)', gender: Gender.Female, apiVoiceName: 'Kore' }, // Reusing Kore
];

export const STYLES = Object.values(VoiceStyle);
export const ACCENTS = Object.values(Accent);

export const TAGS = [
  { label: 'Pausa', tag: '[pausa]', icon: '⏸️' },
  { label: 'Risa', tag: '[risa]', icon: '😂' },
  { label: 'Grito', tag: '[grito]', icon: '📢' },
  { label: 'Llanto', tag: '[llanto]', icon: '😭' },
];
