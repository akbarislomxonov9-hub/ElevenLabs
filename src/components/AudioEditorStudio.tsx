import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Download,
  Play,
  Redo2,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Square,
  Undo2,
  Upload,
} from 'lucide-react';
import { AUDIO_FILTERS } from '../data/audioFilters';
import { AUDIO_TOOLS } from '../data/audioTools';
import {
  audioBufferToWavBlob,
  buildDspChain,
  decodeAudioFile,
  deleteSelectionFromBuffer,
  duplicateAudioBuffer,
  getAudioContext,
  invertPhaseBuffer,
  monoDownmixBuffer,
  normalizeAudioBuffer,
  removeSilenceFromBuffer,
  renderProcessedBuffer,
  reverseAudioBuffer,
  swapChannelsBuffer,
  triggerBlobDownload,
  trimAudioBuffer,
} from '../engine/dspEngine';
import { AudioFilterPreset, AudioToolItem, DEFAULT_DSP_PARAMS, DspParams } from '../types/studio';

interface AudioEditorStudioProps {
  audioBuffer: AudioBuffer | null;
  audioName: string;
  dspParams: DspParams;
  activeFilterId: string | null;
  onAudioChange: (buffer: AudioBuffer | null, name: string) => void;
  onDspChange: (next: DspParams) => void;
  onFilterChange: (id: string | null) => void;
  onSendAudioToVideo: (buffer: AudioBuffer, name: string) => void;
  onNotify: (msg: string) => void;
}

const TOOL_CATEGORIES = [
  'Barchasi',
  'Asosiy kesish',
  'EQ va chastota',
  'Dinamika',
  'Shovqin tozalash',
  'Vokal shakllash',
  'Makon va revo',
  'Modulyatsiya',
  'Stereo va fazo',
  'Tezlik va ton',
  'Tezkor tahrir',
] as const;

const FILTER_CATEGORIES = [
  'Barchasi',
  'Studiya',
  'Radio',
  'Kino',
  'Vokal',
  'Iliq',
  'Tiniq',
  'Akustika',
  'Makon',
  'Retro',
  'Effekt',
] as const;

function formatTime(sec: number): string {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${rem.toFixed(2).padStart(5, '0')}`;
}

export function AudioEditorStudio({
  audioBuffer,
  audioName,
  dspParams,
  activeFilterId,
  onAudioChange,
  onDspChange,
  onFilterChange,
  onSendAudioToVideo,
  onNotify,
}: AudioEditorStudioProps) {
  const [rightTab, setRightTab] = useState<'tools' | 'filters'>('tools');
  const [toolSearch, setToolSearch] = useState('');
  const [toolCategory, setToolCategory] = useState<string>('Barchasi');
  const [filterSearch, setFilterSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('Barchasi');
  const [filterIntensity, setFilterIntensity] = useState(1.0);
  const [bypassFx, setBypassFx] = useState(false);

  // Playback & timeline state
  const [isPlaying, setIsPlaying] = useState(false);
  const [playheadSec, setPlayheadSec] = useState(0);
  const [selStartSec, setSelStartSec] = useState(0);
  const [selEndSec, setSelEndSec] = useState(0);
  const [markers, setMarkers] = useState<number[]>([]);
  const [zoom, setZoom] = useState(1);
  const [loopEnabled, setLoopEnabled] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // Undo / Redo stacks
  const [history, setHistory] = useState<{ buffer: AudioBuffer | null; params: DspParams }[]>([]);
  const [future, setFuture] = useState<{ buffer: AudioBuffer | null; params: DspParams }[]>([]);

  const waveformCanvasRef = useRef<HTMLCanvasElement>(null);
  const spectrumCanvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const chainCleanupRef = useRef<(() => void) | null>(null);
  const rafRef = useRef<number | null>(null);
  const playStartWallRef = useRef(0);
  const playStartOffsetRef = useRef(0);
  const draggingRef = useRef(false);

  const pushHistory = () => {
    setHistory((h) => [...h.slice(-19), { buffer: audioBuffer, params: { ...dspParams } }]);
    setFuture([]);
  };

  useEffect(() => {
    if (audioBuffer) {
      setSelStartSec(0);
      setSelEndSec(audioBuffer.duration);
      setPlayheadSec(0);
    }
  }, [audioBuffer]);

  const stopPlayback = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    try {
      sourceNodeRef.current?.stop();
    } catch {
      // ignore
    }
    chainCleanupRef.current?.();
    chainCleanupRef.current = null;
    sourceNodeRef.current = null;
    setIsPlaying(false);
  };

  useEffect(() => () => stopPlayback(), []);

  // Draw waveform timeline
  useEffect(() => {
    const canvas = waveformCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;

    ctx.fillStyle = '#0D1014';
    ctx.fillRect(0, 0, w, h);

    // Center rule
    ctx.strokeStyle = '#1E242E';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();

    if (!audioBuffer) {
      ctx.fillStyle = '#5F6878';
      ctx.font = '500 14px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Audio fayl yuklang yoki Matn-Ovoz / Ovoz Nusxa bo‘limidan yuboring', w / 2, h / 2 + 4);
      return;
    }

    const dur = audioBuffer.duration;
    // Selection highlight
    const sX = (Math.min(selStartSec, selEndSec) / dur) * w;
    const eX = (Math.max(selStartSec, selEndSec) / dur) * w;
    if (eX - sX > 3) {
      ctx.fillStyle = 'rgba(245, 158, 11, 0.12)';
      ctx.fillRect(sX, 0, eX - sX, h);
    }

    // Time grid ticks
    const stepSec = dur > 30 ? 5 : dur > 10 ? 2 : 1;
    ctx.fillStyle = '#5E6877';
    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    for (let t = 0; t < dur; t += stepSec) {
      const tx = (t / dur) * w;
      ctx.fillRect(tx, 0, 1, 10);
      ctx.fillText(`${t}s`, tx + 3, 12);
    }

    // Draw waveform bars
    const data = audioBuffer.getChannelData(0);
    const barCount = Math.min(w, Math.floor(w / 2));
    const samplesPerBar = Math.max(1, Math.floor(data.length / barCount));
    const mid = h / 2;

    for (let i = 0; i < barCount; i++) {
      let min = 1;
      let max = -1;
      const start = i * samplesPerBar;
      for (let j = 0; j < samplesPerBar; j += Math.max(1, Math.floor(samplesPerBar / 32))) {
        const v = data[start + j] || 0;
        if (v < min) min = v;
        if (v > max) max = v;
      }
      const x = (i / barCount) * w;
      const inPlay = (i / barCount) * dur <= playheadSec;
      ctx.fillStyle = inPlay ? '#F59E0B' : '#4E5B6E';
      const top = mid + min * mid * 0.84;
      const barH = Math.max(2, (max - min) * mid * 0.84);
      ctx.fillRect(x, top, 1.5, barH);
    }

    // Markers
    markers.forEach((mSec) => {
      const mx = (mSec / dur) * w;
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(mx - 1, 0, 2, h);
    });

    // Playhead
    const px = (playheadSec / dur) * w;
    ctx.fillStyle = '#FBBF24';
    ctx.fillRect(px - 1, 0, 2, h);
  }, [audioBuffer, playheadSec, selStartSec, selEndSec, markers, zoom]);

  const startPlayback = (fromSec = playheadSec) => {
    if (!audioBuffer) {
      onNotify("Avval audio fayl yuklang.");
      return;
    }
    stopPlayback();

    const ctx = getAudioContext();
    const src = ctx.createBufferSource();
    src.buffer = audioBuffer;
    const rate = bypassFx ? 1 : Math.max(0.5, Math.min(2, dspParams.playbackRate || 1));
    src.playbackRate.value = rate;
    src.loop = loopEnabled;

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;

    const activeParams = bypassFx ? DEFAULT_DSP_PARAMS : dspParams;
    const chain = buildDspChain(ctx, activeParams, bypassFx ? 0 : filterIntensity, audioBuffer.duration / rate);
    src.connect(chain.input);
    chain.output.connect(analyser);
    analyser.connect(ctx.destination);

    chainCleanupRef.current = chain.cleanup;
    sourceNodeRef.current = src;

    const startOffset = fromSec >= audioBuffer.duration - 0.1 ? 0 : Math.max(0, fromSec);
    playStartOffsetRef.current = startOffset;
    playStartWallRef.current = ctx.currentTime;
    setIsPlaying(true);

    src.onended = () => {
      if (!loopEnabled) {
        stopPlayback();
        setPlayheadSec(0);
      }
    };
    src.start(0, startOffset);

    const freqData = new Uint8Array(analyser.frequencyBinCount);
    const animate = () => {
      const elapsed = (ctx.currentTime - playStartWallRef.current) * rate;
      const cur = loopEnabled
        ? (playStartOffsetRef.current + elapsed) % audioBuffer.duration
        : Math.min(audioBuffer.duration, playStartOffsetRef.current + elapsed);
      setPlayheadSec(cur);

      // Spectrum bar visualizer
      const sc = spectrumCanvasRef.current;
      if (sc) {
        const sctx = sc.getContext('2d');
        if (sctx) {
          analyser.getByteFrequencyData(freqData);
          sctx.fillStyle = '#0D1014';
          sctx.fillRect(0, 0, sc.width, sc.height);
          const bins = 48;
          const bw = sc.width / bins;
          for (let i = 0; i < bins; i++) {
            const val = freqData[i] / 255;
            const bh = val * sc.height;
            sctx.fillStyle = val > 0.72 ? '#F59E0B' : '#38BDF8';
            sctx.fillRect(i * bw + 1, sc.height - bh, bw - 2, bh);
          }
        }
      }

      rafRef.current = requestAnimationFrame(animate);
    };
    rafRef.current = requestAnimationFrame(animate);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buf = await decodeAudioFile(file);
      pushHistory();
      onAudioChange(buf, file.name);
      onNotify(`${file.name} muharrirga yuklandi (${buf.duration.toFixed(1)}s).`);
    } catch {
      onNotify("Audio faylni ochib bo‘lmadi. WAV, MP3, OGG yoki M4A yuklang.");
    }
    e.target.value = '';
  };

  const loadSampleAudio = async () => {
    const ctx = getAudioContext();
    const sr = ctx.sampleRate || 44100;
    const dur = 4.5;
    const offline = new OfflineAudioContext(2, Math.ceil(sr * dur), sr);
    const notes = [220, 277.18, 329.63, 440, 329.63, 277.18];
    notes.forEach((freq, i) => {
      const osc = offline.createOscillator();
      const g = offline.createGain();
      osc.type = i % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, i * 0.7);
      g.gain.setValueAtTime(0.001, i * 0.7);
      g.gain.linearRampToValueAtTime(0.28, i * 0.7 + 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, i * 0.7 + 0.65);
      osc.connect(g);
      g.connect(offline.destination);
      osc.start(i * 0.7);
      osc.stop(i * 0.7 + 0.68);
    });
    const rendered = await offline.startRendering();
    onAudioChange(rendered, 'Studiya namunasi');
    onNotify("4.5 soniyalik studiya namunasi yuklandi. 100 vosita va 50 filtrni sinab ko‘ring!");
  };

  const executeToolAction = (tool: AudioToolItem) => {
    if (tool.actionType === 'param' && tool.presetPatch) {
      pushHistory();
      onDspChange({ ...dspParams, ...tool.presetPatch });
      onNotify(`"${tool.name}" qo‘llandi.`);
      return;
    }

    if (tool.actionType === 'resetEq') {
      pushHistory();
      onDspChange({
        ...dspParams,
        eqLow: 0,
        eqLowMid: 0,
        eqMid: 0,
        eqHighMid: 0,
        eqHigh: 0,
        subBass: 0,
        airShelf: 0,
      });
      onNotify('EQ polosalari nollandi.');
      return;
    }
    if (tool.actionType === 'resetAll') {
      pushHistory();
      onDspChange({ ...DEFAULT_DSP_PARAMS });
      onFilterChange(null);
      onNotify('Barcha vositalar asl holatiga qaytarildi.');
      return;
    }
    if (tool.actionType === 'undo') {
      if (history.length === 0) return;
      const prev = history[history.length - 1];
      setFuture((f) => [{ buffer: audioBuffer, params: { ...dspParams } }, ...f]);
      setHistory((h) => h.slice(0, -1));
      onAudioChange(prev.buffer, audioName);
      onDspChange(prev.params);
      onNotify('Amal bekor qilindi.');
      return;
    }
    if (tool.actionType === 'redo') {
      if (future.length === 0) return;
      const next = future[0];
      setHistory((h) => [...h, { buffer: audioBuffer, params: { ...dspParams } }]);
      setFuture((f) => f.slice(1));
      onAudioChange(next.buffer, audioName);
      onDspChange(next.params);
      onNotify('Amal qayta bajarildi.');
      return;
    }
    if (tool.actionType === 'zoomIn') {
      setZoom((z) => Math.min(4, z + 0.5));
      return;
    }
    if (tool.actionType === 'zoomOut') {
      setZoom((z) => Math.max(1, z - 0.5));
      return;
    }
    if (tool.actionType === 'zoomFit') {
      setZoom(1);
      return;
    }
    if (tool.actionType === 'loopToggle') {
      setLoopEnabled((v) => !v);
      onNotify(!loopEnabled ? 'Takror ijro (Loop) yoqildi.' : 'Takror ijro o‘chirildi.');
      return;
    }
    if (tool.actionType === 'fadeInAuto') {
      pushHistory();
      onDspChange({ ...dspParams, fadeInSec: 1.2 });
      onNotify('1.2s Fade In qo‘shildi.');
      return;
    }
    if (tool.actionType === 'fadeOutAuto') {
      pushHistory();
      onDspChange({ ...dspParams, fadeOutSec: 1.5 });
      onNotify('1.5s Fade Out qo‘shildi.');
      return;
    }
    if (tool.actionType === 'autoLevel') {
      pushHistory();
      onDspChange({ ...dspParams, compThreshold: -22, compRatio: 4, gain: 1.15 });
      onNotify('Avto-balans qo‘llandi.');
      return;
    }

    if (!audioBuffer) {
      onNotify("Avval audio fayl yuklang.");
      return;
    }
    const ctx = getAudioContext();

    if (tool.actionType === 'split' || tool.actionType === 'addMarker') {
      setMarkers((m) => [...m, playheadSec].sort((a, b) => a - b));
      onNotify(`${playheadSec.toFixed(2)}s nuqtasiga bo‘lish markeri qo‘yildi.`);
      return;
    }
    if (tool.actionType === 'clearMarkers') {
      setMarkers([]);
      onNotify('Barcha markerlar tozalandi.');
      return;
    }
    if (tool.actionType === 'selectAll') {
      setSelStartSec(0);
      setSelEndSec(audioBuffer.duration);
      onNotify('To‘liq audio diapazon tanlandi.');
      return;
    }

    pushHistory();
    let updated = audioBuffer;
    if (tool.actionType === 'reverse') {
      updated = reverseAudioBuffer(ctx, audioBuffer);
    } else if (tool.actionType === 'normalize') {
      updated = normalizeAudioBuffer(ctx, audioBuffer);
    } else if (tool.actionType === 'trimSelection') {
      updated = trimAudioBuffer(ctx, audioBuffer, selStartSec, selEndSec);
    } else if (tool.actionType === 'deleteSelection') {
      updated = deleteSelectionFromBuffer(ctx, audioBuffer, selStartSec, selEndSec);
    } else if (tool.actionType === 'duplicateClip') {
      updated = duplicateAudioBuffer(ctx, audioBuffer);
    } else if (tool.actionType === 'removeSilence') {
      updated = removeSilenceFromBuffer(ctx, audioBuffer);
    } else if (tool.actionType === 'monoDownmix') {
      updated = monoDownmixBuffer(ctx, audioBuffer);
    } else if (tool.actionType === 'swapChannels') {
      updated = swapChannelsBuffer(ctx, audioBuffer);
    } else if (tool.actionType === 'invertPhase') {
      updated = invertPhaseBuffer(ctx, audioBuffer);
    }
    onAudioChange(updated, audioName);
    onNotify(`"${tool.name}" muvaffaqiyatli bajarildi.`);
  };

  const applyFilter = (preset: AudioFilterPreset) => {
    pushHistory();
    onFilterChange(preset.id);
    onDspChange({ ...DEFAULT_DSP_PARAMS, ...preset.params });
    setBypassFx(false);
    onNotify(`"${preset.name}" tiniq filtri yoqildi.`);
  };

  const handleExportWav = async () => {
    if (!audioBuffer) {
      onNotify("Eksport uchun avval audio yuklang.");
      return;
    }
    setIsExporting(true);
    try {
      const processed = await renderProcessedBuffer(
        audioBuffer,
        bypassFx ? DEFAULT_DSP_PARAMS : dspParams,
        bypassFx ? 0 : filterIntensity
      );
      const blob = audioBufferToWavBlob(processed);
      triggerBlobDownload(blob, `${audioName.replace(/\.[^.]+$/, '')}-tahrir.wav`);
      onNotify('Tahrirlangan WAV fayl yuklab olindi.');
    } catch {
      onNotify('WAV yaratishda xatolik yuz berdi.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleSendToVideo = async () => {
    if (!audioBuffer) return;
    setIsExporting(true);
    try {
      const processed = await renderProcessedBuffer(
        audioBuffer,
        bypassFx ? DEFAULT_DSP_PARAMS : dspParams,
        bypassFx ? 0 : filterIntensity
      );
      onSendAudioToVideo(processed, audioName);
    } finally {
      setIsExporting(false);
    }
  };

  const filteredTools = useMemo(() => {
    const q = toolSearch.trim().toLowerCase();
    return AUDIO_TOOLS.filter((t) => {
      const catOk = toolCategory === 'Barchasi' || t.category === toolCategory;
      const searchOk =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        String(t.number).includes(q);
      return catOk && searchOk;
    });
  }, [toolSearch, toolCategory]);

  const filteredFilters = useMemo(() => {
    const q = filterSearch.trim().toLowerCase();
    return AUDIO_FILTERS.filter((f) => {
      const catOk = filterCategory === 'Barchasi' || f.category === filterCategory;
      const searchOk =
        !q ||
        f.name.toLowerCase().includes(q) ||
        f.description.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q);
      return catOk && searchOk;
    });
  }, [filterSearch, filterCategory]);

  const handleCanvasPointer = (e: React.MouseEvent<HTMLCanvasElement>, isDown: boolean) => {
    if (!audioBuffer) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const t = ratio * audioBuffer.duration;
    if (isDown) {
      draggingRef.current = true;
      setPlayheadSec(t);
      setSelStartSec(t);
      setSelEndSec(t);
    } else if (draggingRef.current) {
      setSelEndSec(t);
    }
  };

  const activeFilterName = AUDIO_FILTERS.find((f) => f.id === activeFilterId)?.name;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[1fr_400px] gap-6 studio-enter">
      {/* Left: CapCut-style Timeline & Transport */}
      <div className="flex flex-col gap-5 min-w-0">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#222730] pb-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#F3F4F6]">
              Audio Tahrir Studiyasi
            </h1>
            <p className="mt-1 text-sm text-[#8F98A6]">
              CapCut uslubidagi to‘lqin muharriri, 100 ta professional vosita va 50 ta tiniq filtr.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="h-9 px-3.5 rounded-lg bg-[#191D24] hover:bg-[#222730] border border-[#2A313D] text-xs font-medium text-[#E8EAED] flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Upload className="w-3.5 h-3.5" />
              Audio yuklash
            </button>
            <button
              type="button"
              onClick={loadSampleAudio}
              className="h-9 px-3.5 rounded-lg bg-[#191D24] hover:bg-[#222730] border border-[#2A313D] text-xs font-medium text-[#C9D1DC] whitespace-nowrap shrink-0"
            >
              Namuna yuklash
            </button>
          </div>
        </div>

        {/* Timeline Box */}
        <div className="studio-panel rounded-2xl p-4">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold text-[#F3F4F6] truncate max-w-[200px]">
                {audioBuffer ? audioName : 'Trek yuklanmagan'}
              </span>
              {audioBuffer && (
                <>
                  <span aria-hidden="true" className="text-[#5F6878]">·</span>
                  <span className="font-mono-tabular text-[#8F98A6]">
                    {audioBuffer.duration.toFixed(2)}s
                  </span>
                  <span aria-hidden="true" className="text-[#5F6878]">·</span>
                  <span className="font-mono-tabular text-[#8F98A6]">
                    {audioBuffer.sampleRate} Hz
                  </span>
                </>
              )}
              {activeFilterName && !bypassFx && (
                <>
                  <span aria-hidden="true" className="text-[#5F6878]">·</span>
                  <span className="text-[#F59E0B]">{activeFilterName}</span>
                </>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setBypassFx((b) => !b)}
                className={`h-8 px-3 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  bypassFx
                    ? 'bg-[#EF4444]/20 text-[#FCA5A5] border border-[#EF4444]/40'
                    : 'bg-[#191D24] text-[#C9D1DC] hover:text-white border border-[#2A313D]'
                }`}
              >
                {bypassFx ? 'Effektsiz (Asl)' : 'A/B Solishtirish'}
              </button>
              <button
                type="button"
                disabled={history.length === 0}
                onClick={() => executeToolAction(AUDIO_TOOLS.find((t) => t.id === 't-undo')!)}
                className="h-8 w-8 rounded-md bg-[#191D24] hover:bg-[#222730] flex items-center justify-center text-[#C9D1DC] disabled:opacity-35"
                title="Undo"
              >
                <Undo2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={future.length === 0}
                onClick={() => executeToolAction(AUDIO_TOOLS.find((t) => t.id === 't-redo')!)}
                className="h-8 w-8 rounded-md bg-[#191D24] hover:bg-[#222730] flex items-center justify-center text-[#C9D1DC] disabled:opacity-35"
                title="Redo"
              >
                <Redo2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-lg border border-[#222730] bg-[#0D1014]">
            <canvas
              ref={waveformCanvasRef}
              width={Math.round(900 * zoom)}
              height={190}
              onMouseDown={(e) => handleCanvasPointer(e, true)}
              onMouseMove={(e) => handleCanvasPointer(e, false)}
              onMouseUp={() => {
                draggingRef.current = false;
              }}
              onMouseLeave={() => {
                draggingRef.current = false;
              }}
              className="h-48 block cursor-crosshair"
              style={{ minWidth: '100%' }}
            />
          </div>

          {/* Transport Bar */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {!isPlaying ? (
                <button
                  type="button"
                  onClick={() => startPlayback(playheadSec)}
                  className="h-10 px-5 rounded-xl studio-btn-primary font-semibold text-sm flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Ijro etish
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopPlayback}
                  className="h-10 px-5 rounded-lg bg-[#EF4444] hover:bg-[#DC2626] text-white font-semibold text-sm flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <Square className="w-4 h-4 fill-current" />
                  To‘xtatish
                </button>
              )}

              <span className="font-mono-tabular text-sm text-[#E8EAED]">
                {formatTime(playheadSec)}
                <span className="text-[#5F6878] mx-1">/</span>
                <span className="text-[#8F98A6]">{formatTime(audioBuffer?.duration || 0)}</span>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!audioBuffer || isExporting}
                onClick={handleSendToVideo}
                className="h-9 px-3.5 rounded-lg bg-[#191D24] hover:bg-[#222730] border border-[#2A313D] text-xs font-medium text-[#E8EAED] flex items-center gap-1.5 disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                <ArrowRight className="w-3.5 h-3.5 text-[#F59E0B]" />
                Slayd Videoga
              </button>
              <button
                type="button"
                disabled={!audioBuffer || isExporting}
                onClick={handleExportWav}
                className="h-9 px-4 rounded-lg bg-[#191D24] hover:bg-[#222730] border border-[#2A313D] text-xs font-medium text-[#E8EAED] flex items-center gap-1.5 disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                {isExporting ? 'Saqlanmoqda...' : 'WAV Yuklash'}
              </button>
            </div>
          </div>

          {/* Selection info + quick intensity */}
          <div className="mt-4 pt-3 border-t border-[#1D222B] grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center justify-between text-xs text-[#8F98A6] font-mono-tabular">
              <span>Tanlov: {formatTime(Math.min(selStartSec, selEndSec))} – {formatTime(Math.max(selStartSec, selEndSec))}</span>
              <span>Markerlar: {markers.length}</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-[#8F98A6] whitespace-nowrap">Filtr kuchi</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={filterIntensity}
                onChange={(e) => setFilterIntensity(Number(e.target.value))}
                className="studio-slider flex-1"
              />
              <span className="text-xs font-mono-tabular text-[#E8EAED] w-10 text-right">
                {Math.round(filterIntensity * 100)}%
              </span>
            </div>
          </div>
        </div>

        {/* Live Frequency Spectrum Analyzer + Quick Master Strip */}
        <div className="studio-panel rounded-2xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-semibold text-[#C9D1DC]">Tezkor Master Filtrlar</h2>
            <button
              type="button"
              onClick={() => executeToolAction(AUDIO_TOOLS.find((t) => t.id === 't-reset-all')!)}
              className="text-xs text-[#8F98A6] hover:text-white flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              Nollash
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {[
              'radio-fm',
              'radio-podcast',
              'cinema-trailer',
              'vocal-crystal',
              'warm-tube',
              'acoustic-hall',
            ].map((id) => {
              const preset = AUDIO_FILTERS.find((f) => f.id === id);
              if (!preset) return null;
              const isAct = activeFilterId === preset.id && !bypassFx;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyFilter(preset)}
                  className={`studio-sheen h-10 px-3 rounded-xl text-xs font-semibold border transition-all truncate ${
                    isAct
                      ? 'bg-[#F59E0B]/18 border-[#F59E0B]/70 text-[#FCD34D] shadow-[0_0_20px_-6px_rgba(245,158,11,0.7)]'
                      : 'bg-white/[0.035] border-white/[0.08] text-[#CFD6E0] hover:border-white/20 hover:text-white'
                  }`}
                >
                  {preset.name}
                </button>
              );
            })}
          </div>
          <canvas
            ref={spectrumCanvasRef}
            width={860}
            height={76}
            className="w-full h-[76px] rounded-xl border border-white/[0.07] block"
          />
        </div>
      </div>

      {/* Right Column: 100 Tools & 50 Crystal Filters */}
      <aside className="studio-panel rounded-2xl flex flex-col max-h-[calc(100vh-116px)] xl:sticky xl:top-20">
        {/* Segmented Switcher */}
        <div className="p-3 border-b border-[#222730] grid grid-cols-2 gap-1.5 bg-[#0F1216] rounded-t-xl">
          <button
            type="button"
            onClick={() => setRightTab('tools')}
            className={`h-9 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
              rightTab === 'tools'
                ? 'bg-[#F59E0B] text-[#0B0D10]'
                : 'text-[#9BA3B0] hover:text-white hover:bg-[#191D24]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            100 ta Vosita
          </button>
          <button
            type="button"
            onClick={() => setRightTab('filters')}
            className={`h-9 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
              rightTab === 'filters'
                ? 'bg-[#F59E0B] text-[#0B0D10]'
                : 'text-[#9BA3B0] hover:text-white hover:bg-[#191D24]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            50 ta Filtr
          </button>
        </div>

        {rightTab === 'tools' ? (
          <>
            <div className="p-3 border-b border-[#222730] space-y-2.5">
              <div className="relative">
                <Search className="w-4 h-4 text-[#6E7787] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={toolSearch}
                  onChange={(e) => setToolSearch(e.target.value)}
                  placeholder="Vosita qidirish (EQ, Echo, Split...)"
                  className="w-full h-9 pl-9 pr-3 studio-well rounded-xl focus:border-[#F59E0B] focus:outline-none text-xs text-[#E8EAED] placeholder:text-[#5F6878]"
                />
              </div>
              <div className="flex gap-1 overflow-x-auto pb-1">
                {TOOL_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setToolCategory(cat)}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      toolCategory === cat
                        ? 'bg-[#262C36] text-[#F59E0B]'
                        : 'text-[#8F98A6] hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-y-auto divide-y divide-[#1A1F27] p-2">
              {filteredTools.map((tool) => {
                const isSlider = tool.actionType === 'param' && tool.paramKey;
                const currentVal = isSlider ? dspParams[tool.paramKey!] : 0;
                return (
                  <div key={tool.id} className="px-2.5 py-2.5 hover:bg-[#171B22] rounded-lg transition-colors">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono-tabular text-[10px] text-[#6E7787]">
                            {String(tool.number).padStart(3, '0')}
                          </span>
                          <span className="text-xs font-medium text-[#E8EAED] truncate">
                            {tool.name}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#7F8897] mt-0.5 leading-snug">
                          {tool.description}
                        </p>
                      </div>
                      {isSlider ? (
                        <span className="font-mono-tabular text-[11px] text-[#F59E0B] shrink-0">
                          {typeof currentVal === 'number' ? currentVal.toFixed(currentVal % 1 === 0 ? 0 : 2) : currentVal}
                          {tool.paramUnit}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => executeToolAction(tool)}
                          className="px-2.5 py-1 text-[11px] font-medium rounded bg-[#1E242E] hover:bg-[#F59E0B] hover:text-[#0B0D10] text-[#E8EAED] transition-colors shrink-0 whitespace-nowrap"
                        >
                          Qo‘llash
                        </button>
                      )}
                    </div>
                    {isSlider && (
                      <input
                        type="range"
                        min={tool.paramMin}
                        max={tool.paramMax}
                        step={tool.paramStep}
                        value={currentVal}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          onDspChange({ ...dspParams, [tool.paramKey!]: v });
                        }}
                        className="studio-slider w-full mt-2"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <>
            <div className="p-3 border-b border-[#222730] space-y-2.5">
              <div className="relative">
                <Search className="w-4 h-4 text-[#6E7787] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={filterSearch}
                  onChange={(e) => setFilterSearch(e.target.value)}
                  placeholder="Filtr qidirish (FM, Kino, Vokal...)"
                  className="w-full h-9 pl-9 pr-3 studio-well rounded-xl focus:border-[#F59E0B] focus:outline-none text-xs text-[#E8EAED] placeholder:text-[#5F6878]"
                />
              </div>
              <div className="flex gap-1 overflow-x-auto pb-1">
                {FILTER_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setFilterCategory(cat)}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      filterCategory === cat
                        ? 'bg-[#262C36] text-[#F59E0B]'
                        : 'text-[#8F98A6] hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-y-auto divide-y divide-[#1A1F27] p-2">
              {filteredFilters.map((preset) => {
                const isActive = preset.id === activeFilterId && !bypassFx;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyFilter(preset)}
                    className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors flex items-center justify-between gap-3 ${
                      isActive
                        ? 'bg-[#F59E0B]/15 text-white'
                        : 'hover:bg-[#191D24] text-[#E8EAED]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">{preset.name}</p>
                      <p className="text-[11px] text-[#8F98A6] mt-0.5 truncate">
                        {preset.category} · {preset.description}
                      </p>
                    </div>
                    <span
                      className={`text-[11px] font-medium shrink-0 ${
                        isActive ? 'text-[#F59E0B]' : 'text-[#6E7787]'
                      }`}
                    >
                      {isActive ? 'Faol' : 'Tanlash'}
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
