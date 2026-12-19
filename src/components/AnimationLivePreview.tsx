import { useEffect, useRef, useState } from 'react';
import { Check, Heart, RotateCcw } from 'lucide-react';
import { getAmbientLabel } from '../data/textAnimations';
import { renderTextAnimationPreviewFrame } from '../engine/slideRenderer';
import { TextAnimationPreset } from '../types/studio';

interface AnimationLivePreviewProps {
  preset: TextAnimationPreset;
  sampleText: string;
  animSpeed: number;
  isApplied: boolean;
  isHovered: boolean;
  isFavorite: boolean;
  onToggleFavorite: (id: string) => void;
  onApply: (preset: TextAnimationPreset) => void;
}

/**
 * Live 60fps real-engine Canvas preview monitor pinned above the 500-animation gallery.
 * Hovering any card immediately demonstrates that exact animation with the user's text.
 */
export function AnimationLivePreview({
  preset,
  sampleText,
  animSpeed,
  isApplied,
  isHovered,
  isFavorite,
  onToggleFavorite,
  onApply,
}: AnimationLivePreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const startWallRef = useRef<number>(performance.now());
  const [replayNonce, setReplayNonce] = useState(0);

  // Restart loop whenever the previewed preset changes or user clicks Replay
  useEffect(() => {
    startWallRef.current = performance.now();
  }, [preset.id, replayNonce]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      renderTextAnimationPreviewFrame(ctx, canvas.width, canvas.height, preset, 1.35, sampleText, animSpeed);
      return;
    }

    let rafId = 0;
    const render = () => {
      const elapsed = (performance.now() - startWallRef.current) / 1000;
      renderTextAnimationPreviewFrame(ctx, canvas.width, canvas.height, preset, elapsed, sampleText, animSpeed);
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [preset, sampleText, animSpeed, replayNonce]);

  return (
    <div className="p-2.5 border-b border-white/[0.08] bg-[#0A0D13]/90">
      <div className="relative rounded-xl overflow-hidden border border-white/[0.1] shadow-inner">
        <canvas
          ref={canvasRef}
          width={380}
          height={96}
          className="w-full h-[86px] block"
        />

        {/* Corner info label */}
        <div className="absolute top-1.5 left-2 right-2 flex items-center justify-between gap-2 pointer-events-none">
          <span className="font-mono-tabular text-[10px] font-semibold text-[#FCD34D] bg-black/65 backdrop-blur-sm px-1.5 py-0.5 rounded">
            #{String(preset.index).padStart(3, '0')} · {isHovered ? 'Ko‘rish' : 'Faol'}
          </span>
          <span className="text-[10px] text-[#CBD5E1] bg-black/65 backdrop-blur-sm px-1.5 py-0.5 rounded truncate max-w-[170px]">
            {preset.motion.name}
          </span>
        </div>

        {/* Bottom subtle metadata line */}
        <div className="absolute bottom-1 left-2 right-2 flex items-center justify-between gap-2 pointer-events-none text-[9px] text-[#9BA3B0]">
          <span className="truncate bg-black/55 px-1.5 py-0.5 rounded">
            {getAmbientLabel(preset.ambientMode)} · {preset.speedMultiplier.toFixed(2)}×
          </span>
          {preset.hasLightSweep && (
            <span className="bg-black/55 text-[#FDE68A] px-1.5 py-0.5 rounded shrink-0">
              Yorug‘lik nuri
            </span>
          )}
        </div>
      </div>

      <div className="mt-2 flex items-center justify-between gap-1.5">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold text-white truncate">{preset.name}</p>
        </div>
        <button
          type="button"
          onClick={() => onToggleFavorite(preset.id)}
          className={`h-7 w-7 rounded-lg border flex items-center justify-center transition-colors shrink-0 ${
            isFavorite
              ? 'bg-[#F59E0B]/20 border-[#F59E0B]/60 text-[#FCD34D]'
              : 'bg-white/[0.04] border-white/[0.08] text-[#8F99A8] hover:text-white'
          }`}
          title="Sevimlilarga saqlash"
        >
          <Heart className={`w-3.5 h-3.5 ${isFavorite ? 'fill-current' : ''}`} />
        </button>
        <button
          type="button"
          onClick={() => setReplayNonce((n) => n + 1)}
          className="h-7 w-7 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.08] text-[#CBD5E1] flex items-center justify-center transition-colors shrink-0"
          title="Qayta o‘ynatish"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onApply(preset)}
          className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors shrink-0 whitespace-nowrap ${
            isApplied
              ? 'bg-[#10B981]/20 border border-[#10B981]/50 text-[#6EE7B7]'
              : 'studio-btn-primary text-[#090A0C]'
          }`}
        >
          {isApplied && <Check className="w-3 h-3" />}
          {isApplied ? 'Faol' : 'Qo‘llash'}
        </button>
      </div>
    </div>
  );
}
