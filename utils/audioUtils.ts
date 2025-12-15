// Declare global lamejs loaded from script tag
declare var lamejs: any;

export class AudioController {
  private audioContext: AudioContext | null = null;
  private sourceNode: AudioBufferSourceNode | null = null;
  private gainNode: GainNode | null = null;
  private startTime: number = 0;
  private pauseTime: number = 0;
  private isPlaying: boolean = false;
  private currentBuffer: AudioBuffer | null = null;

  // Parameters
  private speed: number = 1.0;
  private pitch: number = 0; // Detune in cents

  constructor() {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (AudioContextClass) {
      this.audioContext = new AudioContext({ sampleRate: 24000 });
    }
  }

  private decodeAudio(base64: string): AudioBuffer {
    if (!this.audioContext) throw new Error("AudioContext not supported");
    
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    
    // Gemini returns raw PCM 16-bit, 24kHz, Mono, Little Endian
    const sampleRate = 24000;
    const channels = 1;
    const frameCount = len / 2; // 2 bytes per sample
    
    const buffer = this.audioContext.createBuffer(channels, frameCount, sampleRate);
    const channelData = buffer.getChannelData(0);
    const view = new DataView(bytes.buffer);

    for (let i = 0; i < frameCount; i++) {
      // Read 16-bit integer (Little Endian) and normalize to float [-1.0, 1.0]
      const sample = view.getInt16(i * 2, true);
      channelData[i] = sample / 32768.0;
    }
    
    return buffer;
  }

  async loadAudio(base64: string) {
    this.currentBuffer = this.decodeAudio(base64);
  }

  play(onEnded?: () => void) {
    if (!this.audioContext || !this.currentBuffer) return;
    
    // Resume context if suspended (browser policy)
    if (this.audioContext.state === 'suspended') {
      this.audioContext.resume();
    }

    this.stop(); // Stop any previous playback

    this.sourceNode = this.audioContext.createBufferSource();
    this.sourceNode.buffer = this.currentBuffer;
    
    // Apply Speed (PlaybackRate)
    this.sourceNode.playbackRate.value = this.speed;
    this.sourceNode.detune.value = this.pitch;

    this.gainNode = this.audioContext.createGain();
    
    this.sourceNode.connect(this.gainNode);
    this.gainNode.connect(this.audioContext.destination);

    const offset = this.pauseTime % this.currentBuffer.duration;
    this.sourceNode.start(0, offset);
    this.startTime = this.audioContext.currentTime - offset;
    this.isPlaying = true;

    this.sourceNode.onended = () => {
      this.isPlaying = false;
      this.pauseTime = 0;
      if (onEnded) onEnded();
    };
  }

  stop() {
    if (this.sourceNode) {
      try {
        this.sourceNode.stop();
      } catch (e) {
        // Ignore if already stopped
      }
      this.sourceNode.disconnect();
      this.sourceNode = null;
    }
    this.isPlaying = false;
    this.pauseTime = 0;
  }

  pause() {
    if (this.sourceNode && this.isPlaying && this.audioContext) {
      this.sourceNode.stop();
      this.pauseTime = (this.audioContext.currentTime - this.startTime) * this.speed; // Adjust for speed
      this.isPlaying = false;
    }
  }

  setSpeed(value: number) {
    this.speed = value;
    if (this.isPlaying && this.sourceNode) {
      this.sourceNode.playbackRate.value = value;
    }
  }

  setPitch(value: number) {
    this.pitch = value;
    if (this.isPlaying && this.sourceNode) {
      this.sourceNode.detune.value = value;
    }
  }
}

export const createMp3Blob = (base64: string): Blob => {
  const binaryString = atob(base64);
  const len = binaryString.length;

  // 1. Extract 16-bit PCM samples from base64 string
  // Gemini data is Little Endian
  const buffer = new ArrayBuffer(len);
  const view = new DataView(buffer);
  for (let i = 0; i < len; i++) {
    view.setUint8(i, binaryString.charCodeAt(i));
  }

  // Create Int16Array of samples
  const samples = new Int16Array(len / 2);
  for (let i = 0; i < samples.length; i++) {
    samples[i] = view.getInt16(i * 2, true); // Read as Little Endian
  }

  // 2. Initialize lamejs Encoder
  // 1 channel (mono), 24000 Hz sample rate, 128 kbps bitrate
  const mp3encoder = new lamejs.Mp3Encoder(1, 24000, 128);
  
  const mp3Data: Int8Array[] = [];
  
  // 3. Encode samples
  // Encode the whole buffer (lamejs handles blocks internally, but passing chunk by chunk is safer for large files)
  const sampleBlockSize = 1152;
  for (let i = 0; i < samples.length; i += sampleBlockSize) {
    const sampleChunk = samples.subarray(i, i + sampleBlockSize);
    const mp3buf = mp3encoder.encodeBuffer(sampleChunk);
    if (mp3buf.length > 0) {
      mp3Data.push(mp3buf);
    }
  }
  
  // 4. Flush encoder
  const endBuf = mp3encoder.flush();
  if (endBuf.length > 0) {
    mp3Data.push(endBuf);
  }

  return new Blob(mp3Data, { type: 'audio/mp3' });
};

export const blobToBase64 = (blob: Blob): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      // Remove data URL prefix (e.g., "data:audio/wav;base64,")
      const base64Data = base64String.split(',')[1];
      resolve(base64Data);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};

// New Helper: Convert any audio base64 file string to PCM 16kHz Base64 for Live API
export const base64FileTo16kPCM = async (base64File: string): Promise<string> => {
  // 1. Decode base64 to ArrayBuffer
  const binaryString = atob(base64File);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  
  // 2. Decode Audio Data using an OfflineContext (to handle resampling)
  // We use 16000Hz as target sample rate
  const offlineCtx = new OfflineAudioContext(1, 48000, 16000); 
  // Note: OfflineContext length is arbitrary here since decodeAudioData handles duration. 
  // However, decodeAudioData requires a context. 
  // We can use the window AudioContext to decode, then offline to resample if needed, 
  // but usually decodeAudioData returns buffer at context's rate OR file's rate.
  
  const tempCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
  const audioBuffer = await tempCtx.decodeAudioData(bytes.buffer.slice(0));
  
  // 3. Extract data (Float32) and convert to Int16
  const pcmData = audioBuffer.getChannelData(0);
  const pcm16 = new Int16Array(pcmData.length);
  for (let i = 0; i < pcmData.length; i++) {
    // Clamp between -1 and 1
    let s = Math.max(-1, Math.min(1, pcmData[i]));
    // Scale to 16-bit integer range
    pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
  }
  
  // 4. Convert Int16Array to Base64
  let binary = '';
  const pcmBytes = new Uint8Array(pcm16.buffer);
  const pcmLen = pcmBytes.byteLength;
  
  // Process in chunks to avoid stack overflow with String.fromCharCode
  const chunk = 8192;
  for (let i = 0; i < pcmLen; i += chunk) {
    binary += String.fromCharCode.apply(null, Array.from(pcmBytes.subarray(i, i + chunk)));
  }
  
  tempCtx.close();
  return btoa(binary);
};

function writeString(view: DataView, offset: number, string: string) {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
}