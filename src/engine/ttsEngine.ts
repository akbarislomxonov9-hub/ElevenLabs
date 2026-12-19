import { EMOTION_TAG_MAP } from '../data/emotionTags';
import { EmotionTag, VoiceProfile } from '../types/studio';
import { getAudioContext } from './dspEngine';

export interface ParsedScriptSegment {
  id: string;
  text: string;
  tag: EmotionTag | null;
  rawTag?: string;
}

/**
 * Parses script text containing [tag] tokens into ordered speech segments.
 * Example: "[asabiy] Nima bo'ldi? [xotirjam] Hammasi joyida."
 */
export function parseTaggedScript(input: string): ParsedScriptSegment[] {
  const regex = /\[([^\]]+)\]/g;
  const segments: ParsedScriptSegment[] = [];
  let activeTag: EmotionTag | null = null;
  let activeRawTag: string | undefined;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let segIndex = 0;

  while ((match = regex.exec(input)) !== null) {
    const chunk = input.slice(lastIndex, match.index).trim();
    if (chunk.length > 0) {
      segments.push({
        id: `seg-${segIndex++}`,
        text: chunk,
        tag: activeTag,
        rawTag: activeRawTag,
      });
    }
    const raw = match[1].trim().toLowerCase().replace(/ʻ|ʼ|’|`/g, "'");
    const found = EMOTION_TAG_MAP.get(raw) || null;
    activeTag = found;
    activeRawTag = match[1].trim();
    lastIndex = regex.lastIndex;
  }

  const tail = input.slice(lastIndex).trim();
  if (tail.length > 0) {
    segments.push({
      id: `seg-${segIndex++}`,
      text: tail,
      tag: activeTag,
      rawTag: activeRawTag,
    });
  }

  return segments;
}

export interface SpeakOptions {
  segments: ParsedScriptSegment[];
  voiceURI?: string;
  baseRate: number;
  basePitch: number;
  baseVolume: number;
  voiceProfile?: VoiceProfile | null;
  onSegmentChange?: (segmentId: string | null, index: number) => void;
  onComplete?: () => void;
}

let speechCancelled = false;

export function stopSpeaking() {
  speechCancelled = true;
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export function getAvailableBrowserVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const voices = window.speechSynthesis.getVoices();
  // Prioritize Uzbek, Turkish (closest phonetic cousin), Russian, English
  const score = (v: SpeechSynthesisVoice) => {
    const lang = v.lang.toLowerCase();
    if (lang.startsWith('uz')) return 0;
    if (lang.startsWith('tr')) return 1;
    if (lang.startsWith('ru')) return 2;
    if (lang.startsWith('en')) return 3;
    return 4;
  };
  return [...voices].sort((a, b) => score(a) - score(b) || a.name.localeCompare(b.name));
}

export function speakTaggedScript(opts: SpeakOptions) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    opts.onComplete?.();
    return;
  }

  stopSpeaking();
  speechCancelled = false;

  const voices = getAvailableBrowserVoices();
  const chosenVoice = opts.voiceURI ? voices.find((v) => v.voiceURI === opts.voiceURI) : voices[0];
  const profilePitchScale = opts.voiceProfile ? opts.voiceProfile.suggestedPitch : 1.0;
  const profileRateScale = opts.voiceProfile ? opts.voiceProfile.suggestedRate : 1.0;

  let index = 0;

  const playNext = () => {
    if (speechCancelled || index >= opts.segments.length) {
      opts.onSegmentChange?.(null, -1);
      opts.onComplete?.();
      return;
    }

    const seg = opts.segments[index];
    opts.onSegmentChange?.(seg.id, index);

    const tag = seg.tag;
    const beforeMs = tag ? tag.pauseBeforeMs : 60;
    const afterMs = tag ? tag.pauseAfterMs : 120;

    setTimeout(() => {
      if (speechCancelled) return;
      const utter = new SpeechSynthesisUtterance(seg.text);
      if (chosenVoice) {
        utter.voice = chosenVoice;
        utter.lang = chosenVoice.lang;
      } else {
        utter.lang = 'uz-UZ';
      }

      const rate = opts.baseRate * profileRateScale * (tag ? tag.rate : 1);
      const pitch = opts.basePitch * profilePitchScale * (tag ? tag.pitch : 1);
      const volume = opts.baseVolume * (tag ? tag.volume : 1);

      utter.rate = Math.max(0.45, Math.min(2.0, rate));
      utter.pitch = Math.max(0.4, Math.min(2.0, pitch));
      utter.volume = Math.max(0.1, Math.min(1.0, volume));

      utter.onend = () => {
        if (speechCancelled) return;
        index++;
        setTimeout(playNext, afterMs);
      };
      utter.onerror = () => {
        if (speechCancelled) return;
        index++;
        setTimeout(playNext, 80);
      };

      window.speechSynthesis.speak(utter);
    }, beforeMs);
  };

  playNext();
}

/**
 * Generates an offline formant-based voice prosody AudioBuffer directly in Web Audio
 * so users can always send a tagged script straight into the waveform editor or MP4 export
 * with zero AI APIs.
 */
export async function synthesizeProsodyBuffer(
  segments: ParsedScriptSegment[],
  voiceProfile?: VoiceProfile | null,
  baseRate = 1,
  basePitch = 1
): Promise<AudioBuffer> {
  const ctx = getAudioContext();
  const sampleRate = ctx.sampleRate || 44100;
  const f0Base = (voiceProfile ? voiceProfile.pitchHz : 155) * basePitch;

  // Estimate duration from syllable/character density
  let totalSec = 0.2;
  const schedule: { start: number; dur: number; seg: ParsedScriptSegment }[] = [];
  for (const seg of segments) {
    const rate = Math.max(0.55, Math.min(1.8, (seg.tag?.rate ?? 1) * baseRate));
    const words = seg.text.split(/\s+/).filter(Boolean).length;
    const before = (seg.tag?.pauseBeforeMs ?? 80) / 1000;
    const after = (seg.tag?.pauseAfterMs ?? 140) / 1000;
    const dur = Math.max(0.45, (words * 0.34) / rate);
    totalSec += before;
    schedule.push({ start: totalSec, dur, seg });
    totalSec += dur + after;
  }

  const safeTotal = Math.max(0.8, Math.min(60, totalSec));
  const offline = new OfflineAudioContext(1, Math.ceil(safeTotal * sampleRate), sampleRate);

  for (const item of schedule) {
    const { start, dur, seg } = item;
    const tag = seg.tag;
    const pitchMul = tag?.pitch ?? 1;
    const vol = Math.min(0.65, (tag?.volume ?? 0.9) * 0.42);
    const words = seg.text.split(/\s+/).filter(Boolean);
    const wordDur = dur / Math.max(1, words.length);

    words.forEach((word, wIdx) => {
      const wStart = start + wIdx * wordDur;
      const wLen = wordDur * 0.86;
      const osc = offline.createOscillator();
      const osc2 = offline.createOscillator();
      const formant1 = offline.createBiquadFilter();
      const formant2 = offline.createBiquadFilter();
      const env = offline.createGain();

      // Subtle intonation contour per word + vowel brightness
      const charCodeSum = [...word].reduce((a, c) => a + c.charCodeAt(0), 0);
      const isVowelBright = /[iey]/i.test(word);
      const f0 = f0Base * pitchMul * (0.94 + ((charCodeSum % 15) / 100) + (wIdx === words.length - 1 ? -0.04 : 0.02));

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f0, wStart);
      osc.frequency.linearRampToValueAtTime(f0 * (word.includes('?') ? 1.18 : 0.93), wStart + wLen);

      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(f0 * 2.005, wStart);

      formant1.type = 'bandpass';
      formant1.frequency.setValueAtTime(isVowelBright ? 420 : 620, wStart);
      formant1.Q.value = 3.2;

      formant2.type = 'bandpass';
      formant2.frequency.setValueAtTime(isVowelBright ? 1950 : 1280, wStart);
      formant2.Q.value = 4.2;

      env.gain.setValueAtTime(0.0001, wStart);
      env.gain.linearRampToValueAtTime(vol, wStart + Math.min(0.04, wLen * 0.25));
      env.gain.setValueAtTime(vol * 0.82, wStart + wLen * 0.65);
      env.gain.exponentialRampToValueAtTime(0.0001, wStart + wLen);

      osc.connect(formant1);
      osc2.connect(formant2);
      formant1.connect(env);
      formant2.connect(env);
      env.connect(offline.destination);

      osc.start(wStart);
      osc2.start(wStart);
      osc.stop(wStart + wLen + 0.02);
      osc2.stop(wStart + wLen + 0.02);
    });
  }

  return offline.startRendering();
}
