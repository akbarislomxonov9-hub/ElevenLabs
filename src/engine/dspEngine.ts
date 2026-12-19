import { DEFAULT_DSP_PARAMS, DspParams, VoiceProfile } from '../types/studio';

let sharedAudioCtx: AudioContext | null = null;

export function getAudioContext(): AudioContext {
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    sharedAudioCtx = new AudioCtor();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function makeImpulseResponse(ctx: BaseAudioContext, decaySec: number): AudioBuffer {
  const safeDecay = Math.max(0.25, Math.min(4.5, decaySec));
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * safeDecay);
  const impulse = ctx.createBuffer(2, length, sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      const env = Math.pow(1 - i / length, 2.4);
      data[i] = (Math.random() * 2 - 1) * env * 0.65;
    }
  }
  return impulse;
}

function makeDistortionCurve(driveAmount: number, bitCrushAmount: number): Float32Array<ArrayBuffer> {
  const samples = 1024;
  const buffer = new ArrayBuffer(samples * 4);
  const curve = new Float32Array(buffer);
  const k = Math.max(0, driveAmount) * 0.85;
  const levels = bitCrushAmount > 0.01 ? Math.max(3, Math.round(64 * (1 - bitCrushAmount * 0.9))) : 0;

  for (let i = 0; i < samples; i++) {
    let x = (i * 2) / samples - 1;
    if (k > 0) {
      x = ((3 + k) * x * 20 * (Math.PI / 180)) / (Math.PI + k * Math.abs(x));
    }
    if (levels > 0) {
      x = Math.round(x * levels) / levels;
    }
    curve[i] = Math.max(-1, Math.min(1, x));
  }
  return curve;
}

export function blendDspWithIntensity(base: DspParams, intensity = 1): DspParams {
  if (intensity >= 0.999) return base;
  const t = Math.max(0, Math.min(1, intensity));
  const lerp = (a: number, b: number) => a + (b - a) * t;
  return {
    gain: lerp(DEFAULT_DSP_PARAMS.gain, base.gain),
    pan: lerp(0, base.pan),
    playbackRate: lerp(1, base.playbackRate),
    eqLow: lerp(0, base.eqLow),
    eqLowMid: lerp(0, base.eqLowMid),
    eqMid: lerp(0, base.eqMid),
    eqHighMid: lerp(0, base.eqHighMid),
    eqHigh: lerp(0, base.eqHigh),
    highPassHz: lerp(20, base.highPassHz),
    lowPassHz: lerp(20000, base.lowPassHz),
    notchHz: t > 0.2 ? base.notchHz : 0,
    compThreshold: lerp(0, base.compThreshold),
    compRatio: lerp(1, base.compRatio),
    compAttack: base.compAttack,
    compRelease: base.compRelease,
    noiseGateThreshold: base.noiseGateThreshold,
    deEsser: lerp(0, base.deEsser),
    drive: lerp(0, base.drive),
    bitCrush: lerp(0, base.bitCrush),
    reverbMix: lerp(0, base.reverbMix),
    reverbDecay: base.reverbDecay,
    delayMix: lerp(0, base.delayMix),
    delayTime: base.delayTime,
    delayFeedback: lerp(0, base.delayFeedback),
    chorusMix: lerp(0, base.chorusMix),
    tremoloDepth: lerp(0, base.tremoloDepth),
    tremoloRate: base.tremoloRate,
    fadeInSec: base.fadeInSec,
    fadeOutSec: base.fadeOutSec,
    stereoWidth: lerp(1, base.stereoWidth),
    subBass: lerp(0, base.subBass),
    airShelf: lerp(0, base.airShelf),
    warmth: lerp(0, base.warmth),
    brightness: lerp(0, base.brightness),
    vocalPresence: lerp(0, base.vocalPresence),
    limiterCeiling: base.limiterCeiling,
  };
}

export interface DspChainHandle {
  input: AudioNode;
  output: AudioNode;
  cleanup: () => void;
}

export function buildDspChain(
  ctx: BaseAudioContext,
  rawParams: DspParams,
  intensity = 1,
  clipDurationSec = 0
): DspChainHandle {
  const p = blendDspWithIntensity(rawParams, intensity);
  const cleanupNodes: AudioNode[] = [];
  const lfos: OscillatorNode[] = [];

  const hpf = ctx.createBiquadFilter();
  hpf.type = 'highpass';
  hpf.frequency.value = Math.max(20, Math.min(2000, p.highPassHz));
  hpf.Q.value = 0.707;

  const lpf = ctx.createBiquadFilter();
  lpf.type = 'lowpass';
  lpf.frequency.value = Math.max(500, Math.min(20000, p.lowPassHz));
  lpf.Q.value = 0.707;

  const notch = ctx.createBiquadFilter();
  notch.type = 'notch';
  notch.frequency.value = p.notchHz > 20 ? p.notchHz : 50;
  notch.Q.value = p.notchHz > 20 ? 14 : 0.0001;

  const subBass = ctx.createBiquadFilter();
  subBass.type = 'lowshelf';
  subBass.frequency.value = 65;
  subBass.gain.value = p.subBass + p.warmth * 2.5;

  const eqLow = ctx.createBiquadFilter();
  eqLow.type = 'lowshelf';
  eqLow.frequency.value = 110;
  eqLow.gain.value = p.eqLow;

  const eqLowMid = ctx.createBiquadFilter();
  eqLowMid.type = 'peaking';
  eqLowMid.frequency.value = 320;
  eqLowMid.Q.value = 1.1;
  eqLowMid.gain.value = p.eqLowMid;

  const eqMid = ctx.createBiquadFilter();
  eqMid.type = 'peaking';
  eqMid.frequency.value = 1000;
  eqMid.Q.value = 1.0;
  eqMid.gain.value = p.eqMid;

  const eqHighMid = ctx.createBiquadFilter();
  eqHighMid.type = 'peaking';
  eqHighMid.frequency.value = 3500;
  eqHighMid.Q.value = 1.2;
  eqHighMid.gain.value = p.eqHighMid + p.vocalPresence * 0.65;

  const deEsser = ctx.createBiquadFilter();
  deEsser.type = 'peaking';
  deEsser.frequency.value = 6400;
  deEsser.Q.value = 3.2;
  deEsser.gain.value = -p.deEsser * 10;

  const eqHigh = ctx.createBiquadFilter();
  eqHigh.type = 'highshelf';
  eqHigh.frequency.value = 9000;
  eqHigh.gain.value = p.eqHigh + p.airShelf * 0.55 + p.brightness;

  const shaper = ctx.createWaveShaper();
  const effectiveDrive = p.drive + p.warmth * 12;
  if (effectiveDrive > 0.5 || p.bitCrush > 0.01) {
    shaper.curve = makeDistortionCurve(effectiveDrive, p.bitCrush);
    shaper.oversample = '2x';
  }

  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = Math.max(-60, Math.min(0, p.compThreshold));
  comp.ratio.value = Math.max(1, Math.min(20, p.compRatio));
  comp.attack.value = Math.max(0.001, Math.min(0.25, p.compAttack));
  comp.release.value = Math.max(0.04, Math.min(1, p.compRelease));
  comp.knee.value = 12;

  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = Math.max(-18, Math.min(0, p.limiterCeiling));
  limiter.ratio.value = 20;
  limiter.attack.value = 0.002;
  limiter.release.value = 0.08;

  // Main dry/wet summing bus
  const dryBus = ctx.createGain();
  dryBus.gain.value = 1;

  const wetSum = ctx.createGain();
  wetSum.gain.value = 1;

  // Reverb send
  if (p.reverbMix > 0.005) {
    const convolver = ctx.createConvolver();
    convolver.buffer = makeImpulseResponse(ctx, p.reverbDecay);
    const revGain = ctx.createGain();
    revGain.gain.value = Math.min(1, p.reverbMix * 1.15);
    dryBus.connect(convolver);
    convolver.connect(revGain);
    revGain.connect(wetSum);
    cleanupNodes.push(convolver, revGain);
  }

  // Delay echo send
  if (p.delayMix > 0.005) {
    const delay = ctx.createDelay(1.2);
    delay.delayTime.value = Math.max(0.03, Math.min(1.0, p.delayTime));
    const feedback = ctx.createGain();
    feedback.gain.value = Math.min(0.8, p.delayFeedback);
    const delayWet = ctx.createGain();
    delayWet.gain.value = Math.min(1, p.delayMix);
    dryBus.connect(delay);
    delay.connect(feedback);
    feedback.connect(delay);
    delay.connect(delayWet);
    delayWet.connect(wetSum);
    cleanupNodes.push(delay, feedback, delayWet);
  }

  // Chorus send
  if (p.chorusMix > 0.005) {
    const chorusDelay = ctx.createDelay(0.1);
    chorusDelay.delayTime.value = 0.018;
    const chorusOsc = ctx.createOscillator();
    chorusOsc.frequency.value = 1.6;
    const chorusDepth = ctx.createGain();
    chorusDepth.gain.value = 0.006 * (p.stereoWidth > 1 ? 1.35 : 1);
    const chorusWet = ctx.createGain();
    chorusWet.gain.value = p.chorusMix * 0.7;
    chorusOsc.connect(chorusDepth);
    chorusDepth.connect(chorusDelay.delayTime);
    dryBus.connect(chorusDelay);
    chorusDelay.connect(chorusWet);
    chorusWet.connect(wetSum);
    chorusOsc.start(0);
    lfos.push(chorusOsc);
    cleanupNodes.push(chorusDelay, chorusDepth, chorusWet);
  }

  // Tremolo
  const tremoloGain = ctx.createGain();
  tremoloGain.gain.value = 1;
  if (p.tremoloDepth > 0.01) {
    const lfo = ctx.createOscillator();
    lfo.frequency.value = Math.max(0.3, Math.min(16, p.tremoloRate));
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = p.tremoloDepth * 0.48;
    tremoloGain.gain.value = 1 - p.tremoloDepth * 0.45;
    lfo.connect(lfoGain);
    lfoGain.connect(tremoloGain.gain);
    lfo.start(0);
    lfos.push(lfo);
    cleanupNodes.push(lfoGain);
  }

  const panner = ctx.createStereoPanner();
  panner.pan.value = Math.max(-1, Math.min(1, p.pan));

  const masterGain = ctx.createGain();
  masterGain.gain.value = Math.max(0, Math.min(2.8, p.gain));

  if (clipDurationSec > 0 && (p.fadeInSec > 0.01 || p.fadeOutSec > 0.01)) {
    const now = ctx.currentTime;
    const fi = Math.min(p.fadeInSec, clipDurationSec * 0.45);
    const fo = Math.min(p.fadeOutSec, clipDurationSec * 0.45);
    if (fi > 0.01) {
      masterGain.gain.setValueAtTime(0.0001, now);
      masterGain.gain.linearRampToValueAtTime(Math.max(0.01, p.gain), now + fi);
    }
    if (fo > 0.01) {
      const startFade = Math.max(now + fi, now + clipDurationSec - fo);
      masterGain.gain.setValueAtTime(Math.max(0.01, p.gain), startFade);
      masterGain.gain.linearRampToValueAtTime(0.0001, now + clipDurationSec);
    }
  }

  // Serial chain
  hpf.connect(lpf);
  lpf.connect(notch);
  notch.connect(subBass);
  subBass.connect(eqLow);
  eqLow.connect(eqLowMid);
  eqLowMid.connect(eqMid);
  eqMid.connect(eqHighMid);
  eqHighMid.connect(deEsser);
  deEsser.connect(eqHigh);
  eqHigh.connect(shaper);
  shaper.connect(comp);
  comp.connect(limiter);
  limiter.connect(dryBus);

  dryBus.connect(wetSum);
  wetSum.connect(tremoloGain);
  tremoloGain.connect(panner);
  panner.connect(masterGain);

  return {
    input: hpf,
    output: masterGain,
    cleanup: () => {
      lfos.forEach((osc) => {
        try {
          osc.stop();
          osc.disconnect();
        } catch {
          // ignore
        }
      });
      cleanupNodes.forEach((node) => {
        try {
          node.disconnect();
        } catch {
          // ignore
        }
      });
    },
  };
}

export async function renderProcessedBuffer(
  sourceBuffer: AudioBuffer,
  params: DspParams,
  intensity = 1
): Promise<AudioBuffer> {
  const rate = Math.max(0.5, Math.min(2, params.playbackRate || 1));
  const tailSec = params.reverbMix > 0.02 ? Math.min(2.2, params.reverbDecay * 0.7) : params.delayMix > 0.02 ? 0.8 : 0.05;
  const durationSec = sourceBuffer.duration / rate + tailSec;
  const frameCount = Math.max(1, Math.ceil(durationSec * sourceBuffer.sampleRate));
  const offline = new OfflineAudioContext(
    Math.min(2, Math.max(1, sourceBuffer.numberOfChannels)),
    frameCount,
    sourceBuffer.sampleRate
  );

  const src = offline.createBufferSource();
  src.buffer = sourceBuffer;
  src.playbackRate.value = rate;

  const chain = buildDspChain(offline, params, intensity, sourceBuffer.duration / rate);
  src.connect(chain.input);
  chain.output.connect(offline.destination);
  src.start(0);

  const rendered = await offline.startRendering();
  chain.cleanup();
  return rendered;
}

export function audioBufferToWavBlob(buffer: AudioBuffer): Blob {
  const numChannels = Math.min(2, buffer.numberOfChannels);
  const sampleRate = buffer.sampleRate;
  const format = 1; // PCM
  const bitDepth = 16;
  const bytesPerSample = bitDepth / 8;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = buffer.length * blockAlign;
  const arrayBuffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(arrayBuffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, format, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitDepth, true);
  writeString(36, 'data');
  view.setUint32(40, dataSize, true);

  const channels: Float32Array[] = [];
  for (let ch = 0; ch < numChannels; ch++) {
    channels.push(buffer.getChannelData(ch));
  }

  let offset = 44;
  for (let i = 0; i < buffer.length; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, channels[ch][i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

export function cloneBuffer(ctx: BaseAudioContext, src: AudioBuffer): AudioBuffer {
  const out = ctx.createBuffer(src.numberOfChannels, src.length, src.sampleRate);
  for (let ch = 0; ch < src.numberOfChannels; ch++) {
    out.getChannelData(ch).set(src.getChannelData(ch));
  }
  return out;
}

export function reverseAudioBuffer(ctx: BaseAudioContext, src: AudioBuffer): AudioBuffer {
  const out = cloneBuffer(ctx, src);
  for (let ch = 0; ch < out.numberOfChannels; ch++) {
    out.getChannelData(ch).reverse();
  }
  return out;
}

export function normalizeAudioBuffer(ctx: BaseAudioContext, src: AudioBuffer, targetPeak = 0.89): AudioBuffer {
  const out = cloneBuffer(ctx, src);
  let maxAbs = 0;
  for (let ch = 0; ch < out.numberOfChannels; ch++) {
    const data = out.getChannelData(ch);
    for (let i = 0; i < data.length; i++) {
      const v = Math.abs(data[i]);
      if (v > maxAbs) maxAbs = v;
    }
  }
  if (maxAbs < 0.0001) return out;
  const scale = targetPeak / maxAbs;
  for (let ch = 0; ch < out.numberOfChannels; ch++) {
    const data = out.getChannelData(ch);
    for (let i = 0; i < data.length; i++) {
      data[i] = Math.max(-1, Math.min(1, data[i] * scale));
    }
  }
  return out;
}

export function trimAudioBuffer(
  ctx: BaseAudioContext,
  src: AudioBuffer,
  startSec: number,
  endSec: number
): AudioBuffer {
  const s = Math.max(0, Math.floor(Math.min(startSec, endSec) * src.sampleRate));
  const e = Math.min(src.length, Math.ceil(Math.max(startSec, endSec) * src.sampleRate));
  const len = Math.max(128, e - s);
  const out = ctx.createBuffer(src.numberOfChannels, len, src.sampleRate);
  for (let ch = 0; ch < src.numberOfChannels; ch++) {
    out.getChannelData(ch).set(src.getChannelData(ch).subarray(s, Math.min(src.length, s + len)));
  }
  return out;
}

export function deleteSelectionFromBuffer(
  ctx: BaseAudioContext,
  src: AudioBuffer,
  startSec: number,
  endSec: number
): AudioBuffer {
  const s = Math.max(0, Math.floor(Math.min(startSec, endSec) * src.sampleRate));
  const e = Math.min(src.length, Math.ceil(Math.max(startSec, endSec) * src.sampleRate));
  const removed = e - s;
  if (removed <= 0 || src.length - removed < 256) return src;
  const out = ctx.createBuffer(src.numberOfChannels, src.length - removed, src.sampleRate);
  for (let ch = 0; ch < src.numberOfChannels; ch++) {
    const input = src.getChannelData(ch);
    const dest = out.getChannelData(ch);
    dest.set(input.subarray(0, s), 0);
    dest.set(input.subarray(e), s);
  }
  return out;
}

export function duplicateAudioBuffer(ctx: BaseAudioContext, src: AudioBuffer): AudioBuffer {
  const out = ctx.createBuffer(src.numberOfChannels, src.length * 2, src.sampleRate);
  for (let ch = 0; ch < src.numberOfChannels; ch++) {
    const data = src.getChannelData(ch);
    const dest = out.getChannelData(ch);
    dest.set(data, 0);
    dest.set(data, src.length);
  }
  return out;
}

export function removeSilenceFromBuffer(ctx: BaseAudioContext, src: AudioBuffer, threshold = 0.015): AudioBuffer {
  const sr = src.sampleRate;
  const windowSize = Math.floor(sr * 0.04); // 40ms chunks
  const mono = src.getChannelData(0);
  const keptRanges: [number, number][] = [];
  let inSound = false;
  let start = 0;

  for (let i = 0; i < mono.length; i += windowSize) {
    const end = Math.min(mono.length, i + windowSize);
    let peak = 0;
    for (let j = i; j < end; j++) {
      const v = Math.abs(mono[j]);
      if (v > peak) peak = v;
    }
    if (peak >= threshold) {
      if (!inSound) {
        start = Math.max(0, i - Math.floor(sr * 0.02));
        inSound = true;
      }
    } else if (inSound) {
      keptRanges.push([start, Math.min(mono.length, end + Math.floor(sr * 0.04))]);
      inSound = false;
    }
  }
  if (inSound) keptRanges.push([start, mono.length]);
  if (keptRanges.length === 0) return src;

  const totalLen = keptRanges.reduce((acc, [a, b]) => acc + (b - a), 0);
  if (totalLen < 256) return src;

  const out = ctx.createBuffer(src.numberOfChannels, totalLen, sr);
  for (let ch = 0; ch < src.numberOfChannels; ch++) {
    const inp = src.getChannelData(ch);
    const dest = out.getChannelData(ch);
    let pos = 0;
    for (const [a, b] of keptRanges) {
      dest.set(inp.subarray(a, b), pos);
      pos += b - a;
    }
  }
  return out;
}

export function monoDownmixBuffer(ctx: BaseAudioContext, src: AudioBuffer): AudioBuffer {
  const out = ctx.createBuffer(1, src.length, src.sampleRate);
  const dest = out.getChannelData(0);
  const chCount = src.numberOfChannels;
  for (let i = 0; i < src.length; i++) {
    let sum = 0;
    for (let ch = 0; ch < chCount; ch++) sum += src.getChannelData(ch)[i];
    dest[i] = sum / chCount;
  }
  return out;
}

export function swapChannelsBuffer(ctx: BaseAudioContext, src: AudioBuffer): AudioBuffer {
  if (src.numberOfChannels < 2) return src;
  const out = ctx.createBuffer(2, src.length, src.sampleRate);
  out.getChannelData(0).set(src.getChannelData(1));
  out.getChannelData(1).set(src.getChannelData(0));
  return out;
}

export function invertPhaseBuffer(ctx: BaseAudioContext, src: AudioBuffer): AudioBuffer {
  const out = cloneBuffer(ctx, src);
  for (let ch = 0; ch < out.numberOfChannels; ch++) {
    const data = out.getChannelData(ch);
    for (let i = 0; i < data.length; i++) data[i] = -data[i];
  }
  return out;
}

export async function decodeAudioFile(file: File | Blob): Promise<AudioBuffer> {
  const ctx = getAudioContext();
  const arrayBuffer = await file.arrayBuffer();
  return ctx.decodeAudioData(arrayBuffer.slice(0));
}

export async function extractAudioFromVideoFile(file: File): Promise<AudioBuffer> {
  const ctx = getAudioContext();
  const arrayBuffer = await file.arrayBuffer();
  try {
    return await ctx.decodeAudioData(arrayBuffer.slice(0));
  } catch {
    // Secondary decode attempt via HTMLVideoElement capture isn't instant-offline; throw helpful Uzbek error
    throw new Error("Ushbu video formatining audio oqimini brauzer o'qiy olmadi. MP4 (AAC) yoki WebM video yuklab ko'ring.");
  }
}

/**
 * Local spectral & F0 autocorrelation analyzer to profile a user's recorded voice
 * completely offline with zero AI APIs.
 */
export function analyzeVoiceBuffer(buffer: AudioBuffer, name: string, scriptsRead: number): VoiceProfile {
  const data = buffer.getChannelData(0);
  const sr = buffer.sampleRate;

  // Compute RMS & peak
  let sumSq = 0;
  let zeroCrossings = 0;
  for (let i = 1; i < data.length; i++) {
    sumSq += data[i] * data[i];
    if ((data[i] >= 0 && data[i - 1] < 0) || (data[i] < 0 && data[i - 1] >= 0)) {
      zeroCrossings++;
    }
  }
  const rms = Math.sqrt(sumSq / Math.max(1, data.length));
  const rmsDb = Math.max(-60, Math.round(20 * Math.log10(Math.max(1e-5, rms)) * 10) / 10);
  const zcrFreq = Math.round(((zeroCrossings / Math.max(1, buffer.duration)) / 2));

  // Autocorrelation F0 estimate on the loudest 0.35s voiced window
  const frameLen = Math.min(data.length, Math.floor(sr * 0.08));
  let bestStart = 0;
  let bestEnergy = 0;
  for (let start = 0; start + frameLen < data.length; start += Math.floor(frameLen * 0.5)) {
    let e = 0;
    for (let i = 0; i < frameLen; i++) e += data[start + i] * data[start + i];
    if (e > bestEnergy) {
      bestEnergy = e;
      bestStart = start;
    }
  }

  const minLag = Math.floor(sr / 360); // 360 Hz max speech F0
  const maxLag = Math.floor(sr / 75);  // 75 Hz min speech F0
  let bestLag = Math.floor(sr / 145);
  let bestCorr = -Infinity;
  const searchLen = Math.min(frameLen, 2048);

  for (let lag = minLag; lag < maxLag && lag + searchLen < data.length - bestStart; lag++) {
    let corr = 0;
    for (let i = 0; i < searchLen; i++) {
      corr += data[bestStart + i] * data[bestStart + i + lag];
    }
    if (corr > bestCorr) {
      bestCorr = corr;
      bestLag = lag;
    }
  }

  const pitchHz = Math.round(Math.max(75, Math.min(340, sr / bestLag)));
  const warmthRatio = Math.max(0.2, Math.min(0.95, 1 - Math.min(1, zcrFreq / 3200)));
  const suggestedPitch = Math.max(0.7, Math.min(1.45, Math.round((pitchHz / 155) * 100) / 100));
  const suggestedRate = rmsDb > -18 ? 1.02 : 0.96;

  return {
    id: `vp-${Date.now()}`,
    name: name.trim() || 'Mening ovozim',
    createdAt: new Date().toLocaleDateString('uz-UZ'),
    pitchHz,
    brightnessHz: Math.max(600, Math.min(6800, zcrFreq * 2.1)),
    rmsDb,
    warmthRatio: Math.round(warmthRatio * 100) / 100,
    suggestedPitch,
    suggestedRate,
    eqProfile: {
      eqLow: pitchHz < 140 ? 3 : 0.5,
      eqLowMid: warmthRatio > 0.65 ? -1 : 1,
      eqMid: 0.5,
      eqHighMid: zcrFreq < 1200 ? 3 : 1.5,
      eqHigh: zcrFreq < 1400 ? 2.5 : 1,
    },
    sampleDurationSec: Math.round(buffer.duration * 10) / 10,
    scriptsRead,
    notes:
      pitchHz < 135
        ? 'Chuqur bariton tusli ovoz profili'
        : pitchHz < 195
          ? 'Muvozanatli tabiiy o‘rta ovoz profili'
          : 'Yorqin va tiniq yuqori ovoz profili',
  };
}

export function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
