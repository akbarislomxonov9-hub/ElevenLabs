export type WorkspaceTab = 'tts' | 'voice' | 'editor' | 'extractor' | 'video';

export interface EmotionTag {
  id: string;
  label: string;
  category: 'Hissiyot' | 'Ohang' | 'Uslub' | 'Tezlik' | 'Quvvat';
  description: string;
  rate: number;
  pitch: number;
  volume: number;
  pauseBeforeMs: number;
  pauseAfterMs: number;
  warmthDb: number;
  clarityDb: number;
  accentHex: string;
  samplePhrase: string;
}

export interface DspParams {
  gain: number; // 0..2.5 linear
  pan: number; // -1..1
  playbackRate: number; // 0.5..2.0
  eqLow: number; // -12..12 dB (100Hz shelf)
  eqLowMid: number; // -12..12 dB (320Hz peaking)
  eqMid: number; // -12..12 dB (1000Hz peaking)
  eqHighMid: number; // -12..12 dB (3500Hz peaking)
  eqHigh: number; // -12..12 dB (9000Hz shelf)
  highPassHz: number; // 20..1200 Hz
  lowPassHz: number; // 1000..20000 Hz
  notchHz: number; // 0 = off, else 50..8000 Hz
  compThreshold: number; // -60..0 dB
  compRatio: number; // 1..20
  compAttack: number; // 0.001..0.2 s
  compRelease: number; // 0.05..1 s
  noiseGateThreshold: number; // -90..-10 dB
  deEsser: number; // 0..1
  drive: number; // 0..100 saturation
  bitCrush: number; // 0..1 lo-fi quantize
  reverbMix: number; // 0..1
  reverbDecay: number; // 0.2..4.5 s
  delayMix: number; // 0..1
  delayTime: number; // 0.04..0.9 s
  delayFeedback: number; // 0..0.78
  chorusMix: number; // 0..1
  tremoloDepth: number; // 0..1
  tremoloRate: number; // 0.5..12 Hz
  fadeInSec: number; // 0..5 s
  fadeOutSec: number; // 0..5 s
  stereoWidth: number; // 0..2
  subBass: number; // 0..12 dB
  airShelf: number; // -6..12 dB
  warmth: number; // 0..1
  brightness: number; // -6..6 dB
  vocalPresence: number; // 0..12 dB
  limiterCeiling: number; // -12..0 dB
}

export interface AudioFilterPreset {
  id: string;
  name: string;
  category:
    | 'Studiya'
    | 'Radio'
    | 'Kino'
    | 'Vokal'
    | 'Iliq'
    | 'Tiniq'
    | 'Akustika'
    | 'Makon'
    | 'Retro'
    | 'Effekt';
  description: string;
  params: Partial<DspParams>;
}

export type AudioToolActionType =
  | 'param'
  | 'split'
  | 'trimSelection'
  | 'deleteSelection'
  | 'duplicateClip'
  | 'reverse'
  | 'normalize'
  | 'removeSilence'
  | 'fadeInAuto'
  | 'fadeOutAuto'
  | 'resetEq'
  | 'resetAll'
  | 'addMarker'
  | 'clearMarkers'
  | 'monoDownmix'
  | 'swapChannels'
  | 'invertPhase'
  | 'autoLevel'
  | 'zoomIn'
  | 'zoomOut'
  | 'zoomFit'
  | 'selectAll'
  | 'loopToggle'
  | 'undo'
  | 'redo';

export interface AudioToolItem {
  id: string;
  number: number;
  name: string;
  category:
    | 'Asosiy kesish'
    | 'EQ va chastota'
    | 'Dinamika'
    | 'Shovqin tozalash'
    | 'Vokal shakllash'
    | 'Makon va revo'
    | 'Modulyatsiya'
    | 'Stereo va fazo'
    | 'Tezlik va ton'
    | 'Tezkor tahrir';
  description: string;
  actionType: AudioToolActionType;
  paramKey?: keyof DspParams;
  paramMin?: number;
  paramMax?: number;
  paramStep?: number;
  paramUnit?: string;
  presetPatch?: Partial<DspParams>;
}

export interface VoiceProfile {
  id: string;
  name: string;
  createdAt: string;
  pitchHz: number;
  brightnessHz: number;
  rmsDb: number;
  warmthRatio: number;
  suggestedPitch: number; // for SpeechSynthesis (0.5..2)
  suggestedRate: number; // for SpeechSynthesis (0.5..2)
  eqProfile: {
    eqLow: number;
    eqLowMid: number;
    eqMid: number;
    eqHighMid: number;
    eqHigh: number;
  };
  sampleDurationSec: number;
  scriptsRead: number;
  notes: string;
}

export interface SoundEffectItem {
  id: string;
  number: number;
  name: string;
  category:
    | 'O\'tish'
    | 'Zarba'
    | 'Qo\'ng\'iroq'
    | 'Glitch'
    | 'Interfeys'
    | 'Tabiat'
    | 'Retro'
    | 'Ko\'tarilish'
    | 'Ritmik'
    | 'Atmosfera';
  durationSec: number;
  waveType: OscillatorType | 'noise';
  freqStart: number;
  freqEnd: number;
  filterType: BiquadFilterType;
  filterFreq: number;
  q: number;
  attack: number;
  decay: number;
  harmonics: number;
  modulationRate: number;
  modulationDepth: number;
  delayEcho: boolean;
  reverbTail: number;
  noiseMix: number;
}

export interface TextStyleFamily {
  id: string;
  name: string;
  fontFamily: string;
  fontWeight: string;
  fontStyle: 'normal' | 'italic';
  fillType: 'solid' | 'gradient' | 'outline' | 'neon' | 'metallic' | 'highlight' | 'dual';
  primaryColor: string;
  secondaryColor: string;
  strokeColor?: string;
  strokeWidth?: number;
  shadowColor?: string;
  shadowBlur?: number;
  bgFill?: string;
  letterSpacing: number;
  uppercase: boolean;
  accentRule?: 'none' | 'underline' | 'frame' | 'bracket' | 'bars';
}

export type MotionMode =
  | 'fade-up'
  | 'fade-down'
  | 'slide-left'
  | 'slide-right'
  | 'typewriter'
  | 'zoom-punch'
  | 'zoom-out-settle'
  | 'elastic-pop'
  | 'blur-focus'
  | 'flip-x'
  | 'flip-y'
  | 'wave-chars'
  | 'scatter-gather'
  | 'curtain-split'
  | 'glitch-slice'
  | 'skew-drift'
  | 'rotate-in'
  | 'shutter-lines'
  | 'bounce-drop'
  | 'tracking-expand'
  | 'spiral-in'
  | 'neon-flicker'
  | 'light-sweep'
  | 'domino-fall'
  | 'heartbeat-pulse';

export type AmbientTextMode =
  | 'none'
  | 'float'
  | 'breathe'
  | 'shimmer'
  | 'glow-pulse'
  | 'sway';

export interface MotionEngine {
  id: string;
  name: string;
  category: "Paydo bo'lish" | 'Zarb' | "To'lqin" | '3D va Kesish' | 'Kinetik' | 'Kino';
  mode: MotionMode;
  intensity: number;
}

export interface TextAnimationPreset {
  id: string;
  index: number;
  name: string;
  styleId: string;
  motionId: string;
  style: TextStyleFamily;
  motion: MotionEngine;
  ambientMode: AmbientTextMode;
  speedMultiplier: number;
  staggerMs: number;
  hasLightSweep: boolean;
  searchKey: string;
}

export type SlideTransition = 'fade' | 'slide-left' | 'zoom' | 'wipe' | 'cross-blur';
export type VideoAspectRatio = '16:9' | '9:16' | '1:1';

export type ShapeKind =
  | 'rect'
  | 'rounded'
  | 'circle'
  | 'triangle'
  | 'star'
  | 'heart'
  | 'hexagon'
  | 'arrow'
  | 'line'
  | 'frame'
  | 'bubble'
  | 'arch';

export type LayerAnimationMode =
  | 'none'
  | 'pop'
  | 'fade-up'
  | 'slide-left'
  | 'spin'
  | 'pulse'
  | 'float';

export interface TextLayer {
  id: string;
  text: string;
  subtitle?: string;
  x: number; // 0..1 normalized center X
  y: number; // 0..1 normalized center Y
  fontSizeScale: number; // 0.4..2.4
  rotation: number; // degrees -180..180
  opacity: number; // 0..1
  colorOverride?: string;
  textAnimationId: string;
  animSpeed?: number; // 0.4..2.2 multiplier
  startSec: number; // 0..duration
  endSec?: number; // undefined = till end of slide
  textAlign?: 'left' | 'center' | 'right';
}

export interface ShapeLayer {
  id: string;
  kind: ShapeKind;
  name: string;
  x: number; // 0..1 normalized center X
  y: number; // 0..1 normalized center Y
  width: number; // 0.05..0.95 of min(w,h) or w
  height: number; // 0.02..0.95
  rotation: number; // degrees
  fillColor: string;
  fillColor2?: string;
  strokeColor: string;
  strokeWidth: number;
  opacity: number; // 0..1
  borderRadius: number; // 0..100 px relative
  glowBlur: number; // 0..45
  animation: LayerAnimationMode;
  startSec: number;
}

export interface OverlayImageLayer {
  id: string;
  name: string;
  imageUrl: string;
  x: number; // 0..1 normalized
  y: number; // 0..1 normalized
  scale: number; // 0.1..2.0
  rotation: number; // degrees
  opacity: number; // 0..1
  shadowBlur: number;
  animation: LayerAnimationMode;
  borderRadiusPct: number; // 0..50
}

export interface BackgroundSettings {
  color: string;
  zoom: number; // 1..2.4
  panX: number; // -0.5..0.5
  panY: number; // -0.5..0.5
  blur: number; // 0..24 px
  brightness: number; // 40..160 %
  contrast: number; // 50..180 %
  saturate: number; // 0..200 %
  flipX: boolean;
  tintColor: string;
  tintOpacity: number; // 0..0.85
}

export const DEFAULT_BG_SETTINGS: BackgroundSettings = {
  color: '#0B0D10',
  zoom: 1,
  panX: 0,
  panY: 0,
  blur: 0,
  brightness: 100,
  contrast: 105,
  saturate: 105,
  flipX: false,
  tintColor: '#0B0D10',
  tintOpacity: 0.1,
};

export interface SlideItem {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  fallbackGradient: string;
  durationSec: number;
  transition: SlideTransition;
  textAnimationId: string;
  textPosition: 'center' | 'bottom' | 'top';
  fontSizeScale: number;
  kenBurns: 'zoom-in' | 'zoom-out' | 'pan-left' | 'pan-right' | 'static';
  scrimOpacity: number;
  sfxId?: string;
  sfxVolume: number;
  sfxOffsetSec: number;
  textLayers?: TextLayer[];
  shapeLayers?: ShapeLayer[];
  overlayImages?: OverlayImageLayer[];
  bgSettings?: BackgroundSettings;
}

export interface AudioClipData {
  id: string;
  name: string;
  sourceType: 'recorded' | 'extracted' | 'uploaded' | 'tts-synth';
  durationSec: number;
  sampleRate: number;
  channels: number;
  buffer: AudioBuffer | null;
  markers: number[];
}

export const DEFAULT_DSP_PARAMS: DspParams = {
  gain: 1,
  pan: 0,
  playbackRate: 1,
  eqLow: 0,
  eqLowMid: 0,
  eqMid: 0,
  eqHighMid: 0,
  eqHigh: 0,
  highPassHz: 20,
  lowPassHz: 20000,
  notchHz: 0,
  compThreshold: -18,
  compRatio: 2.5,
  compAttack: 0.015,
  compRelease: 0.2,
  noiseGateThreshold: -90,
  deEsser: 0,
  drive: 0,
  bitCrush: 0,
  reverbMix: 0,
  reverbDecay: 1.4,
  delayMix: 0,
  delayTime: 0.28,
  delayFeedback: 0.35,
  chorusMix: 0,
  tremoloDepth: 0,
  tremoloRate: 4,
  fadeInSec: 0,
  fadeOutSec: 0,
  stereoWidth: 1,
  subBass: 0,
  airShelf: 0,
  warmth: 0,
  brightness: 0,
  vocalPresence: 0,
  limiterCeiling: -0.5,
};
