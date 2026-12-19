import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Download,
  Film,
  Play,
  Search,
  Square,
  Upload,
  Wand2,
} from 'lucide-react';
import { AUDIO_FILTERS } from '../data/audioFilters';
import {
  audioBufferToWavBlob,
  buildDspChain,
  extractAudioFromVideoFile,
  getAudioContext,
  renderProcessedBuffer,
  triggerBlobDownload,
} from '../engine/dspEngine';
import { DEFAULT_DSP_PARAMS } from '../types/studio';

interface VideoExtractorStudioProps {
  onSendAudioToEditor: (buffer: AudioBuffer, name: string) => void;
  onSendAudioToVideo: (buffer: AudioBuffer, name: string) => void;
  onNotify: (msg: string) => void;
}

export function VideoExtractorStudio({
  onSendAudioToEditor,
  onSendAudioToVideo,
  onNotify,
}: VideoExtractorStudioProps) {
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoName, setVideoName] = useState('');
  const [extractedBuffer, setExtractedBuffer] = useState<AudioBuffer | null>(null);
  const [isExtracting, setIsExtracting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedFilterId, setSelectedFilterId] = useState<string>('studio-clean');
  const [filterSearch, setFilterSearch] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const waveCanvasRef = useRef<HTMLCanvasElement>(null);
  const srcRef = useRef<AudioBufferSourceNode | null>(null);
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
      try {
        srcRef.current?.stop();
      } catch {
        // ignore
      }
      cleanupRef.current?.();
    };
  }, [videoUrl]);

  useEffect(() => {
    if (!extractedBuffer || !waveCanvasRef.current) return;
    const canvas = waveCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.fillStyle = '#0D1014';
    ctx.fillRect(0, 0, w, h);
    const data = extractedBuffer.getChannelData(0);
    const step = Math.ceil(data.length / w);
    const mid = h / 2;
    ctx.fillStyle = '#F59E0B';
    for (let i = 0; i < w; i += 2) {
      let min = 1;
      let max = -1;
      for (let j = 0; j < step * 2; j += Math.max(1, Math.floor(step / 16))) {
        const v = data[i * step + j] || 0;
        if (v < min) min = v;
        if (v > max) max = v;
      }
      ctx.fillRect(i, mid + min * mid * 0.85, 1.5, Math.max(2, (max - min) * mid * 0.85));
    }
  }, [extractedBuffer]);

  const handleVideoSelected = async (file: File) => {
    setErrorMsg(null);
    setIsExtracting(true);
    stopAudition();
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    const url = URL.createObjectURL(file);
    setVideoUrl(url);
    setVideoName(file.name);

    try {
      const buf = await extractAudioFromVideoFile(file);
      setExtractedBuffer(buf);
      onNotify(`"${file.name}" dan audio ajratildi (${buf.duration.toFixed(1)}s).`);
    } catch (err) {
      setExtractedBuffer(null);
      setErrorMsg(err instanceof Error ? err.message : 'Audioni ajratishda xatolik yuz berdi.');
    } finally {
      setIsExtracting(false);
    }
  };

  const stopAudition = () => {
    try {
      srcRef.current?.stop();
    } catch {
      // ignore
    }
    cleanupRef.current?.();
    cleanupRef.current = null;
    srcRef.current = null;
    setIsPlaying(false);
  };

  const playWithSelectedFilter = () => {
    if (!extractedBuffer) return;
    if (isPlaying) {
      stopAudition();
      return;
    }
    const preset = AUDIO_FILTERS.find((f) => f.id === selectedFilterId);
    const ctx = getAudioContext();
    const src = ctx.createBufferSource();
    src.buffer = extractedBuffer;
    const chain = buildDspChain(ctx, { ...DEFAULT_DSP_PARAMS, ...(preset?.params || {}) });
    src.connect(chain.input);
    chain.output.connect(ctx.destination);
    cleanupRef.current = chain.cleanup;
    srcRef.current = src;
    src.onended = () => {
      setIsPlaying(false);
      chain.cleanup();
    };
    setIsPlaying(true);
    src.start(0);
  };

  const downloadWav = async (withFilter: boolean) => {
    if (!extractedBuffer) return;
    setIsDownloading(true);
    try {
      const preset = AUDIO_FILTERS.find((f) => f.id === selectedFilterId);
      const out = withFilter
        ? await renderProcessedBuffer(extractedBuffer, { ...DEFAULT_DSP_PARAMS, ...(preset?.params || {}) })
        : extractedBuffer;
      const baseName = videoName.replace(/\.[^.]+$/, '') || 'video-audio';
      triggerBlobDownload(audioBufferToWavBlob(out), `${baseName}${withFilter ? `-${preset?.id}` : ''}.wav`);
      onNotify(withFilter ? 'Filtrlangan WAV yuklab olindi.' : 'Asl ajratilgan WAV yuklab olindi.');
    } finally {
      setIsDownloading(false);
    }
  };

  const visibleFilters = useMemo(() => {
    const q = filterSearch.trim().toLowerCase();
    return AUDIO_FILTERS.filter(
      (f) =>
        !q ||
        f.name.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q) ||
        f.description.toLowerCase().includes(q)
    );
  }, [filterSearch]);

  const activeFilter = AUDIO_FILTERS.find((f) => f.id === selectedFilterId);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[1fr_360px] gap-6 studio-enter">
      <div className="flex flex-col gap-5 min-w-0">
        <div className="border-b border-[#222730] pb-4">
          <h1 className="text-2xl font-bold tracking-tight text-[#F3F4F6]">
            Videodan Audio Ajratish
          </h1>
          <p className="mt-1 text-sm text-[#8F98A6]">
            Istalgan video fayl yuklang — sayt ovozini alohida ajratadi, 50 ta tiniq filtr bilan eshittiradi va WAV qilib yuklab beradi.
          </p>
        </div>

        {/* Upload Zone */}
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const file = e.dataTransfer.files?.[0];
            if (file) handleVideoSelected(file);
          }}
          className="bg-[#12151A] border border-dashed border-[#343B48] hover:border-[#F59E0B] rounded-xl p-6 transition-colors text-center"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="video/*"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleVideoSelected(f);
              e.target.value = '';
            }}
            className="hidden"
          />
          <Film className="w-8 h-8 text-[#F59E0B] mx-auto mb-3" />
          <p className="text-sm font-semibold text-[#F3F4F6]">
            Video faylni bu yerga tashlang yoki tanlang
          </p>
          <p className="text-xs text-[#8F98A6] mt-1">
            MP4, MOV, WebM, MKV formatlari · Barchasi brauzer ichida tez va maxfiy qayta ishlanadi
          </p>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="mt-4 h-10 px-5 rounded-lg bg-[#F59E0B] hover:bg-[#FBBF24] text-[#0B0D10] font-semibold text-sm inline-flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <Upload className="w-4 h-4" />
            {isExtracting ? 'Audio ajratilmoqda...' : 'Video tanlash'}
          </button>
        </div>

        {errorMsg && (
          <div className="text-xs text-[#FCA5A5] bg-[#EF4444]/10 border border-[#EF4444]/30 rounded-lg px-4 py-3">
            {errorMsg}
          </div>
        )}

        {/* Video Preview & Extracted Track */}
        {(videoUrl || extractedBuffer) && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
            <div className="bg-[#12151A] border border-[#222730] rounded-xl p-4 flex flex-col">
              <div className="text-xs font-semibold text-[#C9D1DC] mb-2 truncate">
                Video manba: {videoName}
              </div>
              {videoUrl && (
                <video
                  src={videoUrl}
                  controls
                  className="w-full rounded-lg bg-black aspect-video object-contain"
                />
              )}
            </div>

            <div className="bg-[#12151A] border border-[#222730] rounded-xl p-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-[#C9D1DC]">Ajratilgan Audio To‘lqini</span>
                  {extractedBuffer && (
                    <span className="font-mono-tabular text-xs text-[#8F98A6]">
                      {extractedBuffer.duration.toFixed(2)}s · {extractedBuffer.numberOfChannels} kanal
                    </span>
                  )}
                </div>
                <canvas
                  ref={waveCanvasRef}
                  width={560}
                  height={130}
                  className="w-full h-32 rounded-lg border border-[#1E242E] block"
                />
                {activeFilter && (
                  <p className="mt-2.5 text-xs text-[#8F98A6]">
                    Faol filtr: <span className="text-[#F59E0B] font-medium">{activeFilter.name}</span> — {activeFilter.description}
                  </p>
                )}
              </div>

              {extractedBuffer && (
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={playWithSelectedFilter}
                    className="h-9 px-4 rounded-lg bg-[#F59E0B] hover:bg-[#FBBF24] text-[#0B0D10] font-semibold text-xs flex items-center gap-1.5 whitespace-nowrap"
                  >
                    {isPlaying ? <Square className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                    {isPlaying ? 'To‘xtatish' : 'Filtr bilan tinglash'}
                  </button>
                  <button
                    type="button"
                    disabled={isDownloading}
                    onClick={() => downloadWav(true)}
                    className="h-9 px-3.5 rounded-lg bg-[#191D24] hover:bg-[#222730] border border-[#2A313D] text-xs font-medium text-[#E8EAED] flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Filtrli WAV
                  </button>
                  <button
                    type="button"
                    disabled={isDownloading}
                    onClick={() => downloadWav(false)}
                    className="h-9 px-3.5 rounded-lg bg-[#191D24] hover:bg-[#222730] border border-[#2A313D] text-xs font-medium text-[#C9D1DC] whitespace-nowrap"
                  >
                    Toza WAV
                  </button>
                  <button
                    type="button"
                    onClick={() => onSendAudioToEditor(extractedBuffer, videoName.replace(/\.[^.]+$/, ''))}
                    className="h-9 px-3.5 rounded-lg bg-[#191D24] hover:bg-[#222730] border border-[#2A313D] text-xs font-medium text-[#E8EAED] flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Wand2 className="w-3.5 h-3.5 text-[#F59E0B]" />
                    Audio Tahrirga
                  </button>
                  <button
                    type="button"
                    onClick={() => onSendAudioToVideo(extractedBuffer, videoName.replace(/\.[^.]+$/, ''))}
                    className="h-9 px-3.5 rounded-lg bg-[#191D24] hover:bg-[#222730] border border-[#2A313D] text-xs font-medium text-[#E8EAED] flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <ArrowRight className="w-3.5 h-3.5 text-[#F59E0B]" />
                    Slayd Videoga
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Right: 50 Crystal Filters Picker */}
      <aside className="bg-[#12151A] border border-[#222730] rounded-xl flex flex-col max-h-[calc(100vh-120px)] xl:sticky xl:top-20">
        <div className="p-4 border-b border-[#222730]">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-[#F3F4F6]">50 ta Tiniq Filtr</h2>
            <span className="font-mono-tabular text-xs text-[#8F98A6]">{visibleFilters.length}/50</span>
          </div>
          <div className="relative">
            <Search className="w-4 h-4 text-[#6E7787] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={filterSearch}
              onChange={(e) => setFilterSearch(e.target.value)}
              placeholder="Filtr qidirish..."
              className="w-full h-9 pl-9 pr-3 bg-[#0D1014] border border-[#222730] focus:border-[#F59E0B] focus:outline-none rounded-lg text-xs text-[#E8EAED] placeholder:text-[#5F6878]"
            />
          </div>
        </div>
        <div className="overflow-y-auto divide-y divide-[#1A1F27] p-2">
          {visibleFilters.map((f) => {
            const active = f.id === selectedFilterId;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setSelectedFilterId(f.id)}
                className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors ${
                  active ? 'bg-[#F59E0B]/15 text-white' : 'hover:bg-[#191D24] text-[#E8EAED]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold">{f.name}</span>
                  <span className={`text-[11px] ${active ? 'text-[#F59E0B]' : 'text-[#6E7787]'}`}>
                    {f.category}
                  </span>
                </div>
                <p className="text-[11px] text-[#8F98A6] mt-0.5 truncate">{f.description}</p>
              </button>
            );
          })}
        </div>
      </aside>
    </div>
  );
}
