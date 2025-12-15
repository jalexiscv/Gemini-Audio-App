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

function writeString(view: DataView, offset: number, string: string) {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
}