import { SoundEffectItem } from '../types/studio';
import { getAudioContext } from './dspEngine';

function createNoiseBuffer(ctx: BaseAudioContext, durationSec: number): AudioBuffer {
  const len = Math.max(128, Math.ceil(ctx.sampleRate * durationSec));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buf;
}

function scheduleSfxOnContext(
  ctx: BaseAudioContext,
  dest: AudioNode,
  sfx: SoundEffectItem,
  startTime: number,
  volume = 0.75
) {
  const dur = Math.max(0.08, sfx.durationSec);
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, startTime);
  master.gain.linearRampToValueAtTime(Math.max(0.01, volume * 0.55), startTime + Math.min(sfx.attack, dur * 0.85));
  master.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

  const filter = ctx.createBiquadFilter();
  filter.type = sfx.filterType;
  filter.frequency.setValueAtTime(Math.max(60, sfx.filterFreq * 0.65), startTime);
  filter.frequency.exponentialRampToValueAtTime(
    Math.max(80, Math.min(18000, sfx.filterFreq * 1.4)),
    startTime + dur * 0.65
  );
  filter.Q.value = Math.max(0.3, Math.min(18, sfx.q));

  if (sfx.waveType === 'noise' || sfx.noiseMix > 0.05) {
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = createNoiseBuffer(ctx, dur + 0.05);
    const noiseGain = ctx.createGain();
    noiseGain.gain.value = sfx.waveType === 'noise' ? 0.9 : sfx.noiseMix * 0.45;
    noiseSrc.connect(noiseGain);
    noiseGain.connect(filter);
    noiseSrc.start(startTime);
    noiseSrc.stop(startTime + dur + 0.02);
  }

  if (sfx.waveType !== 'noise') {
    const osc = ctx.createOscillator();
    osc.type = sfx.waveType;
    osc.frequency.setValueAtTime(Math.max(24, sfx.freqStart), startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, sfx.freqEnd), startTime + dur);

    if (sfx.modulationRate > 0 && sfx.modulationDepth > 0) {
      const lfo = ctx.createOscillator();
      lfo.frequency.value = sfx.modulationRate;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = sfx.modulationDepth;
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      lfo.start(startTime);
      lfo.stop(startTime + dur + 0.02);
    }

    osc.connect(filter);
    osc.start(startTime);
    osc.stop(startTime + dur + 0.02);

    // Extra harmonic overtones for chime / metallic richness
    if (sfx.harmonics > 1) {
      for (let h = 2; h <= sfx.harmonics; h++) {
        const over = ctx.createOscillator();
        over.type = 'sine';
        over.frequency.setValueAtTime(Math.max(40, sfx.freqStart * (h === 2 ? 1.5 : 2.01)), startTime);
        const og = ctx.createGain();
        og.gain.value = 0.35 / h;
        over.connect(og);
        og.connect(filter);
        over.start(startTime);
        over.stop(startTime + dur + 0.02);
      }
    }
  }

  filter.connect(master);
  master.connect(dest);

  if (sfx.delayEcho) {
    const delay = ctx.createDelay(0.6);
    delay.delayTime.value = 0.16;
    const fb = ctx.createGain();
    fb.gain.value = 0.32;
    const dw = ctx.createGain();
    dw.gain.value = 0.35;
    master.connect(delay);
    delay.connect(fb);
    fb.connect(delay);
    delay.connect(dw);
    dw.connect(dest);
  }
}

export function playSoundEffect(sfx: SoundEffectItem, volume = 0.8) {
  const ctx = getAudioContext();
  scheduleSfxOnContext(ctx, ctx.destination, sfx, ctx.currentTime + 0.01, volume);
}

export async function renderSoundEffectToBuffer(sfx: SoundEffectItem, volume = 0.8): Promise<AudioBuffer> {
  const sr = 44100;
  const tail = sfx.delayEcho ? 0.5 : 0.1;
  const offline = new OfflineAudioContext(2, Math.ceil((sfx.durationSec + tail) * sr), sr);
  scheduleSfxOnContext(offline, offline.destination, sfx, 0, volume);
  return offline.startRendering();
}
