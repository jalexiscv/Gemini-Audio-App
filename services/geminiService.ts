import { GoogleGenAI, Modality } from "@google/genai";
import { Accent, VoiceStyle } from "../types";

const API_KEY = process.env.API_KEY;

interface SpeechResult {
  audioData: string;
  isFallback: boolean;
}

export const generateSpeechWithGemini = async (
  text: string,
  apiVoiceName: string,
  accent: Accent,
  style: VoiceStyle,
  referenceAudioBase64?: string
): Promise<SpeechResult> => {
  if (!API_KEY) {
    throw new Error("La clave API no está configurada.");
  }

  const ai = new GoogleGenAI({ apiKey: API_KEY });

  // Helper function for Standard TTS
  const generateStandardTTS = async (): Promise<string> => {
    const prompt = `
        Actúa como un motor profesional de texto a voz (TTS).
        
        Instrucciones de configuración:
        - Idioma: Español.
        - Acento/Dialecto: ${accent}.
        - Estilo emocional/Tono: ${style}.
        
        Instrucciones especiales para etiquetas en el texto:
        - [pausa]: Haz una pausa silenciosa notable (aprox 2 segundos).
        - [risa]: Inserta una risa natural acorde al contexto.
        - [grito]: Lee la frase con voz enérgica, fuerte o exclamativa.
        - [llanto]: Simula un breve sollozo o voz quebrada.
        
        Por favor, genera el audio leyendo el siguiente texto, respetando las etiquetas mencionadas:
        
        "${text}"
      `;

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [
          {
            parts: [{ text: prompt }],
          },
        ],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: apiVoiceName,
              },
            },
          },
        },
      });

      const audioData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!audioData) throw new Error("No se generó audio en la respuesta TTS.");
      return audioData;
  };

  try {
    // CLONING MODE
    if (referenceAudioBase64) {
      try {
        const prompt = `
          You are a voice actor.
          Task:
          1. Listen carefully to the attached audio file to analyze the speaker's timbre, pitch, speed, and gender.
          2. Read the following text in Spanish, mimicking the voice from the audio file as closely as possible.
          
          Text to read: "${text}"
          
          Target Accent: ${accent}
          Target Emotion: ${style}
        `;

        // Switching to 'gemini-2.0-flash-exp' which typically has broader access for Audio-to-Audio features
        // compared to the specific date-stamped native preview models.
        const response = await ai.models.generateContent({
          model: "gemini-2.0-flash-exp", 
          contents: [
            {
              parts: [
                { text: prompt },
                {
                  inlineData: {
                    mimeType: "audio/wav", 
                    data: referenceAudioBase64
                  }
                }
              ]
            }
          ],
          config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
               // We provide a base config to satisfy the API schema, 
               // but the model should prioritize the audio prompt context.
               voiceConfig: { prebuiltVoiceConfig: { voiceName: "Puck" } } 
            }
          }
        });

        const audioData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

        if (!audioData) {
           console.warn("Clonación: El modelo devolvió una respuesta vacía o de texto. Usando respaldo.");
           const fallbackAudio = await generateStandardTTS();
           return { audioData: fallbackAudio, isFallback: true };
        }

        return { audioData, isFallback: false };

      } catch (cloningError: any) {
        console.warn("Error en el modelo de clonación (2.0-flash-exp), usando TTS estándar:", cloningError.message);
        const fallbackAudio = await generateStandardTTS();
        return { audioData: fallbackAudio, isFallback: true };
      }
    } 
    
    // STANDARD TTS MODE
    else {
      const audio = await generateStandardTTS();
      return { audioData: audio, isFallback: false };
    }

  } catch (error: any) {
    console.error("Error generating speech:", error);
    if (error.status === 404 || (error.message && error.message.includes("not found"))) {
       throw new Error("El modelo de IA no está disponible en este momento. Intenta cambiar de voz o recargar.");
    }
    throw error;
  }
};