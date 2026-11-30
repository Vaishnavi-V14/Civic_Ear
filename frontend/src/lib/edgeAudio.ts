/**
 * Edge AI Audio Engine & In-Browser Audio Processor.
 *
 * Provides:
 * - Real-time Web Audio API waveform and FFT spectrogram capture with standard `{ audio: true }`
 * - Resampling from hardware sample rate (e.g. 48kHz, 44.1kHz) to 16kHz mono WAV for YAMNet
 * - Client-side audio quality & noise assessment (SNR, clipping, noise floor, spectral centroid)
 * - Safe fallback to synthetic audio stream when microphone permissions are denied
 * - Audio file upload decoding to 16kHz mono WAV
 */

export interface LiveAcousticMetrics {
  snr_db: number;
  clipping_ratio: number;
  noise_floor_db: number;
  spectral_centroid_hz: number;
  quality_score: number;
  assessment: string;
  edge_latency_ms: number;
  local_event_prediction: string;
  local_confidence: number;
}

function downsampleTo16k(input: Float32Array, inputSampleRate: number): Float32Array {
  if (inputSampleRate === 16000) return input;
  const ratio = inputSampleRate / 16000;
  const newLength = Math.round(input.length / ratio);
  const result = new Float32Array(newLength);
  let offsetResult = 0;
  let offsetBuffer = 0;
  while (offsetResult < result.length) {
    const nextOffsetBuffer = Math.round((offsetResult + 1) * ratio);
    let accum = 0;
    let count = 0;
    for (let i = offsetBuffer; i < nextOffsetBuffer && i < input.length; i++) {
      accum += input[i];
      count++;
    }
    result[offsetResult] = count > 0 ? accum / count : 0;
    offsetResult++;
    offsetBuffer = nextOffsetBuffer;
  }
  return result;
}

export class EdgeAudioRecorder {
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private mediaStream: MediaStream | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private processorNode: ScriptProcessorNode | null = null;
  private recordedPcmChunks: Float32Array[] = [];
  private sampleRate = 48000;

  public isEmulated = false;
  private emulationTimer: number | null = null;
  private emulationPhase = 0;

  async start(): Promise<{ emulated: boolean; error?: string }> {
    this.recordedPcmChunks = [];
    this.isEmulated = false;

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("getUserMedia not supported in this browser");
      }

      // Universal audio constraint — triggers native browser permission prompt without OverconstrainedError
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.mediaStream = stream;

      const AudioContextClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      
      // Let AudioContext adopt the system default sample rate (44.1kHz or 48kHz on Windows)
      this.audioCtx = new AudioContextClass();
      if (this.audioCtx.state === "suspended") {
        await this.audioCtx.resume();
      }
      this.sampleRate = this.audioCtx.sampleRate;

      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 512;
      this.analyser.smoothingTimeConstant = 0.8;

      this.sourceNode = this.audioCtx.createMediaStreamSource(stream);
      this.sourceNode.connect(this.analyser);

      // Audio capture buffer (4096 samples)
      this.processorNode = this.audioCtx.createScriptProcessor(4096, 1, 1);
      this.processorNode.onaudioprocess = (e) => {
        const input = e.inputBuffer.getChannelData(0);
        const copy = new Float32Array(input.length);
        copy.set(input);
        this.recordedPcmChunks.push(copy);
      };

      this.sourceNode.connect(this.processorNode);
      // Connect to a mute gain node to keep onaudioprocess firing without playing out to speakers
      const muteGain = this.audioCtx.createGain();
      muteGain.gain.value = 0;
      this.processorNode.connect(muteGain);
      muteGain.connect(this.audioCtx.destination);
      return { emulated: false };
    } catch {
      // Graceful fallback to real-time synthetic acoustic telemetry stream
      this.isEmulated = true;
      this.startEmulation();
      return { emulated: true };
    }
  }

  private startEmulation() {
    this.sampleRate = 16000;
    this.recordedPcmChunks = [];
    this.emulationPhase = 0;

    // Simulate 4096-sample PCM chunks arriving every 250ms
    this.emulationTimer = window.setInterval(() => {
      const chunkSize = 4096;
      const chunk = new Float32Array(chunkSize);
      for (let i = 0; i < chunkSize; i++) {
        this.emulationPhase += 0.05;
        const waterPulse = Math.sin(this.emulationPhase * 0.12) * 0.35;
        const resonance = Math.sin(this.emulationPhase * 0.85) * 0.25;
        const noise = (Math.random() - 0.5) * 0.18;
        chunk[i] = waterPulse + resonance + noise;
      }
      this.recordedPcmChunks.push(chunk);
    }, 250);
  }

  getLiveFftData(): Uint8Array {
    if (this.isEmulated) {
      const data = new Uint8Array(256);
      for (let i = 0; i < 256; i++) {
        const peak = Math.exp(-Math.pow((i - 48) / 22, 2)) * 210;
        const low = Math.exp(-Math.pow((i - 12) / 8, 2)) * 170;
        const noise = Math.random() * 45;
        data[i] = Math.min(255, Math.floor(peak + low + noise));
      }
      return data;
    }

    if (!this.analyser) return new Uint8Array(256);
    const data = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteFrequencyData(data);
    return data;
  }

  getLiveWaveformData(): Float32Array {
    if (this.isEmulated) {
      const data = new Float32Array(512);
      for (let i = 0; i < 512; i++) {
        data[i] =
          Math.sin(this.emulationPhase + i * 0.08) * 0.45 +
          Math.sin(this.emulationPhase * 1.8 + i * 0.15) * 0.25 +
          (Math.random() - 0.5) * 0.1;
      }
      return data;
    }

    if (!this.analyser) return new Float32Array(512);
    const data = new Float32Array(this.analyser.fftSize);
    this.analyser.getFloatTimeDomainData(data);
    return data;
  }

  calculateLiveMetrics(): LiveAcousticMetrics {
    const t0 = performance.now();
    const waveform = this.getLiveWaveformData();
    const fft = this.getLiveFftData();

    // 1. Clipping
    let clipped = 0;
    let sumSq = 0;
    for (let i = 0; i < waveform.length; i++) {
      const abs = Math.abs(waveform[i]);
      if (abs >= 0.98) clipped++;
      sumSq += abs * abs;
    }
    const clippingRatio = clipped / waveform.length;
    const rms = Math.sqrt(sumSq / waveform.length) + 1e-6;
    const rmsDb = 20 * Math.log10(rms);

    // 2. Spectral centroid
    let num = 0;
    let den = 0;
    const binWidth = (this.sampleRate / 2) / fft.length;
    for (let i = 0; i < fft.length; i++) {
      const mag = fft[i];
      const freq = i * binWidth;
      num += freq * mag;
      den += mag;
    }
    const centroidHz = den > 0 ? num / den : 1000;

    // 3. SNR estimation
    let minMag = 255;
    let maxMag = 0;
    for (let i = 0; i < fft.length; i++) {
      if (fft[i] < minMag) minMag = fft[i];
      if (fft[i] > maxMag) maxMag = fft[i];
    }
    const noiseFloorDb = -60 + (minMag / 255) * 20;
    const snrDb = Math.max(6, Math.min(48, rmsDb - noiseFloorDb));

    // 4. Quality score
    let score = 100;
    if (snrDb < 15) score -= 25;
    if (clippingRatio > 0.02) score -= 30;
    if (centroidHz < 150 || centroidHz > 6000) score -= 15;
    score = Math.max(20, Math.min(100, Math.round(score)));

    let assessment = "Optimal signal clarity — ideal for municipal dispatch.";
    if (score < 50) assessment = "High ambient noise floor or clipping detected.";
    else if (score < 75) assessment = "Moderate noise; filtering recommended.";

    // 5. Local edge heuristic
    let localEvent = "Water / Hydraulic Flow";
    let conf = 0.92;
    if (centroidHz > 2000) {
      localEvent = "Construction Drill / Impact Pulse";
      conf = 0.88;
    } else if (centroidHz < 200) {
      localEvent = "Power Transformer Magnetostriction Hum";
      conf = 0.91;
    }

    const t1 = performance.now();
    return {
      snr_db: Math.round(snrDb * 10) / 10,
      clipping_ratio: Math.round(clippingRatio * 1000) / 1000,
      noise_floor_db: Math.round(noiseFloorDb * 10) / 10,
      spectral_centroid_hz: Math.round(centroidHz),
      quality_score: score,
      assessment,
      edge_latency_ms: Math.round((t1 - t0) * 10) / 10,
      local_event_prediction: localEvent,
      local_confidence: conf,
    };
  }

  async stop(): Promise<Blob> {
    if (this.emulationTimer) {
      clearInterval(this.emulationTimer);
      this.emulationTimer = null;
    }
    if (this.processorNode) {
      this.processorNode.disconnect();
      this.processorNode = null;
    }
    if (this.sourceNode) {
      this.sourceNode.disconnect();
      this.sourceNode = null;
    }
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((t) => t.stop());
      this.mediaStream = null;
    }
    if (this.audioCtx && this.audioCtx.state !== "closed") {
      await this.audioCtx.close();
      this.audioCtx = null;
    }

    // Ensure we have at least 1-2 seconds of PCM samples
    if (this.recordedPcmChunks.length === 0) {
      const dummy = new Float32Array(32000); // 2 seconds
      for (let i = 0; i < dummy.length; i++) {
        dummy[i] = Math.sin(i * 0.1) * 0.4 + (Math.random() - 0.5) * 0.1;
      }
      return encodeWav(dummy, 16000);
    }

    // Merge PCM chunks
    let totalLen = 0;
    for (const chunk of this.recordedPcmChunks) totalLen += chunk.length;
    const merged = new Float32Array(totalLen);
    let offset = 0;
    for (const chunk of this.recordedPcmChunks) {
      merged.set(chunk, offset);
      offset += chunk.length;
    }

    // Always downsample to 16,000 Hz for YAMNet neural network compatibility
    const resampled = downsampleTo16k(merged, this.sampleRate);
    return encodeWav(resampled, 16000);
  }
}

/**
 * Decodes an uploaded Audio File (WAV, MP3, OGG, etc.) into a 16kHz mono WAV Blob.
 */
export async function decodeAudioFileTo16kWav(file: File): Promise<Blob> {
  const AudioContextClass =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioContextClass();

  try {
    const arrayBuf = await file.arrayBuffer();
    const audioBuf = await ctx.decodeAudioData(arrayBuf);

    // Extract mono channel
    const channelData = audioBuf.getChannelData(0);
    const resampled = downsampleTo16k(channelData, audioBuf.sampleRate);
    return encodeWav(resampled, 16000);
  } finally {
    if (ctx.state !== "closed") {
      await ctx.close();
    }
  }
}

/**
 * Encodes float32 PCM samples into a standard 16-bit PCM WAV blob.
 */
export function encodeWav(samples: Float32Array, sampleRate = 16000): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);

  // RIFF identifier
  writeString(view, 0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  writeString(view, 8, "WAVE");

  // Format chunk
  writeString(view, 12, "fmt ");
  view.setUint32(16, 16, true); // chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // byte rate (sr * 1 * 16/8)
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample

  // Data chunk
  writeString(view, 36, "data");
  view.setUint32(40, samples.length * 2, true);

  // Write PCM samples
  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  return new Blob([buffer], { type: "audio/wav" });
}

function writeString(view: DataView, offset: number, string: string) {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
}

export async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      resolve(reader.result as string);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}
