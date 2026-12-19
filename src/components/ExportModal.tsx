import { useState } from 'react';
import { Download, Film, Music, X } from 'lucide-react';
import { audioBufferToWavBlob, renderProcessedBuffer, triggerBlobDownload } from '../engine/dspEngine';
import { exportSlideVideoToMp4 } from '../engine/slideRenderer';
import { DspParams, SlideItem, VideoAspectRatio } from '../types/studio';

interface ExportModalProps {
  open: boolean;
  onClose: () => void;
  slides: SlideItem[];
  aspect: VideoAspectRatio;
  onAspectChange: (next: VideoAspectRatio) => void;
  audioBuffer: AudioBuffer | null;
  audioName: string;
  dspParams: DspParams;
  onNotify: (msg: string) => void;
}

export function ExportModal({
  open,
  onClose,
  slides,
  aspect,
  onAspectChange,
  audioBuffer,
  audioName,
  dspParams,
  onNotify,
}: ExportModalProps) {
  const [mode, setMode] = useState<'mp4' | 'wav'>('mp4');
  const [quality, setQuality] = useState<'720p' | '1080p'>('1080p');
  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stageText, setStageText] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!open) return null;

  const totalSec = slides.reduce((acc, s) => acc + Math.max(1, s.durationSec), 0);

  const handleStartExport = async () => {
    setErrorMsg(null);
    setIsExporting(true);
    setProgress(0);

    try {
      if (mode === 'mp4') {
        const result = await exportSlideVideoToMp4({
          slides,
          aspect,
          quality,
          fps: 30,
          voiceBuffer: audioBuffer,
          dspParams,
          onProgress: (pct, stage) => {
            setProgress(pct);
            setStageText(stage);
          },
        });
        triggerBlobDownload(result.blob, result.filename);
        onNotify(
          result.isMp4
            ? `MP4 video tayyor va yuklab olindi (${result.filename})!`
            : `Video yuklab olindi (${result.filename}).`
        );
        setTimeout(() => {
          setIsExporting(false);
          onClose();
        }, 500);
      } else {
        if (!audioBuffer) {
          setErrorMsg("Eksport qilish uchun avval audio yarating yoki yuklang.");
          setIsExporting(false);
          return;
        }
        setStageText('100 ta vosita va filtrlar bilan WAV render qilinmoqda...');
        setProgress(45);
        const processed = await renderProcessedBuffer(audioBuffer, dspParams, 1);
        setProgress(90);
        triggerBlobDownload(
          audioBufferToWavBlob(processed),
          `${(audioName || 'sado-audio').replace(/\.[^.]+$/, '')}.wav`
        );
        setProgress(100);
        onNotify('WAV audio yuklab olindi!');
        setTimeout(() => {
          setIsExporting(false);
          onClose();
        }, 400);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Eksport jarayonida xatolik yuz berdi.');
      setIsExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-lg bg-[#12151A] border border-[#2A313D] rounded-2xl p-6 shadow-2xl">
        <div className="flex items-center justify-between pb-4 border-b border-[#222730]">
          <h2 className="text-lg font-bold text-[#F3F4F6]">Loyihani Eksport Qilish</h2>
          <button
            type="button"
            disabled={isExporting}
            onClick={onClose}
            className="p-1.5 text-[#8F98A6] hover:text-white rounded-md disabled:opacity-40"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode switch */}
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={isExporting}
            onClick={() => setMode('mp4')}
            className={`p-3 rounded-xl border text-left transition-colors ${
              mode === 'mp4'
                ? 'border-[#F59E0B] bg-[#F59E0B]/10'
                : 'border-[#222730] bg-[#191D24] hover:border-[#374050]'
            }`}
          >
            <Film className={`w-5 h-5 mb-2 ${mode === 'mp4' ? 'text-[#F59E0B]' : 'text-[#8F98A6]'}`} />
            <p className="text-sm font-semibold text-[#F3F4F6]">Slayd Video (MP4)</p>
            <p className="text-xs text-[#8F98A6] mt-0.5 tabular-nums">
              {slides.length} slayd · {totalSec.toFixed(1)}s
            </p>
          </button>

          <button
            type="button"
            disabled={isExporting}
            onClick={() => setMode('wav')}
            className={`p-3 rounded-xl border text-left transition-colors ${
              mode === 'wav'
                ? 'border-[#F59E0B] bg-[#F59E0B]/10'
                : 'border-[#222730] bg-[#191D24] hover:border-[#374050]'
            }`}
          >
            <Music className={`w-5 h-5 mb-2 ${mode === 'wav' ? 'text-[#F59E0B]' : 'text-[#8F98A6]'}`} />
            <p className="text-sm font-semibold text-[#F3F4F6]">Audio Trek (WAV)</p>
            <p className="text-xs text-[#8F98A6] mt-0.5 tabular-nums">
              {audioBuffer ? `${audioBuffer.duration.toFixed(1)}s · 16-bit PCM` : 'Audio ulanmagan'}
            </p>
          </button>
        </div>

        {mode === 'mp4' && (
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#8F98A6] mb-1.5">Format nisbati</label>
              <select
                disabled={isExporting}
                value={aspect}
                onChange={(e) => onAspectChange(e.target.value as VideoAspectRatio)}
                className="w-full h-10 px-3 bg-[#0D1014] border border-[#222730] rounded-lg text-xs text-[#E8EAED]"
              >
                <option value="16:9">16:9 (YouTube / Gorizontal)</option>
                <option value="9:16">9:16 (Reels / TikTok / Shorts)</option>
                <option value="1:1">1:1 (Instagram Kvadrat)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#8F98A6] mb-1.5">Video sifati</label>
              <select
                disabled={isExporting}
                value={quality}
                onChange={(e) => setQuality(e.target.value as '720p' | '1080p')}
                className="w-full h-10 px-3 bg-[#0D1014] border border-[#222730] rounded-lg text-xs text-[#E8EAED]"
              >
                <option value="1080p">1080p Full HD (30 FPS)</option>
                <option value="720p">720p HD (Tezkor render)</option>
              </select>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="mt-4 text-xs text-[#FCA5A5] bg-[#EF4444]/10 border border-[#EF4444]/30 rounded-lg px-3 py-2.5">
            {errorMsg}
          </div>
        )}

        {isExporting && (
          <div className="mt-5">
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-[#C9D1DC] truncate pr-2">{stageText || 'Tayyorlanmoqda...'}</span>
              <span className="font-mono-tabular text-[#F59E0B]">{progress}%</span>
            </div>
            <div className="h-2 w-full bg-[#1E242E] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#F59E0B] transition-all duration-150"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            disabled={isExporting}
            onClick={onClose}
            className="h-10 px-4 rounded-lg bg-[#191D24] hover:bg-[#222730] text-sm font-medium text-[#C9D1DC] disabled:opacity-40"
          >
            Bekor qilish
          </button>
          <button
            type="button"
            disabled={isExporting}
            onClick={handleStartExport}
            className="h-10 px-5 rounded-lg bg-[#F59E0B] hover:bg-[#FBBF24] text-[#0B0D10] font-semibold text-sm flex items-center gap-2 disabled:opacity-60"
          >
            <Download className="w-4 h-4" />
            {isExporting
              ? 'Render qilinmoqda...'
              : mode === 'mp4'
                ? 'MP4 Render va Yuklash'
                : 'WAV Yuklab Olish'}
          </button>
        </div>
      </div>
    </div>
  );
}
