import { GoogleGenAI, Modality } from "@google/genai";
import { Accent, VoiceStyle } from "../types";

const API_KEY = process.env.API_KEY;

export const generateSpeechWithGemini = async (
  text: string,
  apiVoiceName: string,
  accent: Accent,
  style: VoiceStyle
): Promise<string> => {
  if (!API_KEY) {
    throw new Error("La clave API no está configurada.");
  }

  const ai = new GoogleGenAI({ apiKey: API_KEY });

  // Construct a prompt that guides the model to act the speech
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

  try {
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

    if (!audioData) {
      throw new Error("No se generó audio en la respuesta.");
    }

    return audioData;
  } catch (error) {
    console.error("Error generating speech:", error);
    throw error;
  }
};
