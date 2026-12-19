import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Crop,
  Eraser,
  FlipHorizontal,
  ImagePlus,
  Pipette,
  RotateCcw,
  Scissors,
  Sparkles,
  Undo2,
  X,
} from 'lucide-react';

interface BackgroundCutoutModalProps {
  open: boolean;
  initialImageUrl: string;
  initialMode?: 'background' | 'overlay';
  onClose: () => void;
  onApply: (dataUrl: string, target: 'background' | 'overlay', name: string) => void;
  onNotify: (msg: string) => void;
}

type MaskShape = 'none' | 'rounded' | 'circle' | 'arch' | 'star' | 'heart';

function traceMaskPath(ctx: CanvasRenderingContext2D, w: number, h: number, mask: MaskShape) {
  const cx = w / 2;
  const cy = h / 2;
  const r = Math.min(w, h) * 0.46;
  ctx.beginPath();
  if (mask === 'rounded') {
    const rad = Math.min(w, h) * 0.14;
    ctx.roundRect(w * 0.04, h * 0.04, w * 0.92, h * 0.92, rad);
  } else if (mask === 'circle') {
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
  } else if (mask === 'arch') {
    const aw = w * 0.72;
    const ah = h * 0.92;
    const left = cx - aw / 2;
    const top = h * 0.04;
    ctx.moveTo(left, top + ah);
    ctx.lineTo(left, top + aw * 0.55);
    ctx.quadraticCurveTo(left, top + aw * 0.15, cx, top);
    ctx.quadraticCurveTo(left + aw, top + aw * 0.15, left + aw, top + aw * 0.55);
    ctx.lineTo(left + aw, top + ah);
    ctx.closePath();
  } else if (mask === 'star') {
    const spikes = 5;
    for (let i = 0; i < spikes * 2; i++) {
      const rad = i % 2 === 0 ? r : r * 0.46;
      const angle = (i * Math.PI) / spikes - Math.PI / 2;
      const px = cx + Math.cos(angle) * rad;
      const py = cy + Math.sin(angle) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  } else if (mask === 'heart') {
    const s = r * 0.9;
    ctx.moveTo(cx, cy + s * 0.85);
    ctx.bezierCurveTo(cx - s * 1.4, cy + s * 0.1, cx - s * 1.1, cy - s * 0.95, cx, cy - s * 0.25);
    ctx.bezierCurveTo(cx + s * 1.1, cy - s * 0.95, cx + s * 1.4, cy + s * 0.1, cx, cy + s * 0.85);
    ctx.closePath();
  } else {
    ctx.rect(0, 0, w, h);
  }
}

function colorDist(r1: number, g1: number, b1: number, r2: number, g2: number, b2: number) {
  return Math.sqrt((r1 - r2) ** 2 + (g1 - g2) ** 2 + (b1 - b2) ** 2);
}

export function BackgroundCutoutModal({
  open,
  initialImageUrl,
  initialMode = 'background',
  onClose,
  onApply,
  onNotify,
}: BackgroundCutoutModalProps) {
  const [tab, setTab] = useState<'cutout' | 'crop'>('cutout');
  const [target, setTarget] = useState<'background' | 'overlay'>(initialMode);
  const [imageName, setImageName] = useState('Kesilgan rasm');
  const [tool, setTool] = useState<'eyedropper' | 'erase' | 'restore'>('eyedropper');
  const [tolerance, setTolerance] = useState(42);
  const [feather, setFeather] = useState(18);
  const [brushSize, setBrushSize] = useState(28);
  const [pickedColor, setPickedColor] = useState<[number, number, number] | null>(null);

  // Crop & adjustment settings
  const [maskShape, setMaskShape] = useState<MaskShape>('none');
  const [cropZoom, setCropZoom] = useState(1);
  const [cropPanX, setCropPanX] = useState(0);
  const [cropPanY, setCropPanY] = useState(0);
  const [flipX, setFlipX] = useState(false);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturate, setSaturate] = useState(100);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const originalDataRef = useRef<ImageData | null>(null);
  const workingDataRef = useRef<ImageData | null>(null);
  const imgElementRef = useRef<HTMLImageElement | null>(null);
  const drawingRef = useRef(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const renderToCanvas = () => {
    const c = canvasRef.current;
    const work = workingDataRef.current;
    if (!c || !work) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    const w = c.width;
    const h = c.height;
    ctx.clearRect(0, 0, w, h);

    // Put working ImageData into temp canvas so crop/filter/mask can layer cleanly
    const temp = document.createElement('canvas');
    temp.width = work.width;
    temp.height = work.height;
    temp.getContext('2d')!.putImageData(work, 0, 0);

    ctx.save();
    if (maskShape !== 'none') {
      traceMaskPath(ctx, w, h, maskShape);
      ctx.clip();
    }
    ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturate}%)`;
    ctx.translate(w / 2 + cropPanX * w * 0.5, h / 2 + cropPanY * h * 0.5);
    if (flipX) ctx.scale(-1, 1);
    ctx.scale(cropZoom, cropZoom);
    ctx.drawImage(temp, -w / 2, -h / 2, w, h);
    ctx.restore();
  };

  const loadImageSource = (url: string, name?: string) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imgElementRef.current = img;
      const maxDim = 680;
      const ratio = img.naturalWidth / Math.max(1, img.naturalHeight);
      const cw = ratio >= 1 ? maxDim : Math.round(maxDim * ratio);
      const ch = ratio >= 1 ? Math.round(maxDim / ratio) : maxDim;

      const c = canvasRef.current;
      if (!c) return;
      c.width = cw;
      c.height = ch;
      const ctx = c.getContext('2d')!;
      ctx.clearRect(0, 0, cw, ch);
      ctx.drawImage(img, 0, 0, cw, ch);
      const snap = ctx.getImageData(0, 0, cw, ch);
      originalDataRef.current = new ImageData(new Uint8ClampedArray(snap.data), cw, ch);
      workingDataRef.current = new ImageData(new Uint8ClampedArray(snap.data), cw, ch);
      setPickedColor(null);
      if (name) setImageName(name);
    };
    img.onerror = () => {
      onNotify("Rasmni yuklab bo‘lmadi. Boshqa fayl tanlang.");
    };
    img.src = url;
  };

  useEffect(() => {
    if (open) {
      setTarget(initialMode);
      setCropZoom(1);
      setCropPanX(0);
      setCropPanY(0);
      setMaskShape('none');
      setFlipX(false);
      setBrightness(100);
      setContrast(100);
      setSaturate(100);
      if (initialImageUrl) {
        loadImageSource(initialImageUrl, 'Slayd foni');
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialImageUrl]);

  useEffect(() => {
    if (open && workingDataRef.current) {
      renderToCanvas();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [maskShape, cropZoom, cropPanX, cropPanY, flipX, brightness, contrast, saturate]);

  if (!open) return null;

  const applyColorKey = (rgb: [number, number, number], tol: number, soft: number) => {
    const orig = originalDataRef.current;
    const work = workingDataRef.current;
    if (!orig || !work) return;
    const od = orig.data;
    const wd = work.data;
    const [tr, tg, tb] = rgb;
    const maxDist = Math.max(4, tol * 2.2);
    const softRange = Math.max(2, soft * 2.0);

    for (let i = 0; i < od.length; i += 4) {
      const d = colorDist(od[i], od[i + 1], od[i + 2], tr, tg, tb);
      if (d <= maxDist) {
        wd[i + 3] = 0;
      } else if (d < maxDist + softRange) {
        const factor = (d - maxDist) / softRange;
        wd[i + 3] = Math.round(od[i + 3] * factor);
      } else {
        wd[i + 3] = od[i + 3];
      }
    }
    renderToCanvas();
  };

  const handleAutoCutCorners = () => {
    const orig = originalDataRef.current;
    const work = workingDataRef.current;
    if (!orig || !work) return;
    const w = orig.width;
    const h = orig.height;
    const od = orig.data;
    const samplePx = (x: number, y: number): [number, number, number] => {
      const idx = (Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))) * 4;
      return [od[idx], od[idx + 1], od[idx + 2]];
    };
    const samples = [
      samplePx(4, 4),
      samplePx(w - 5, 4),
      samplePx(4, h - 5),
      samplePx(w - 5, h - 5),
      samplePx(Math.floor(w / 2), 4),
    ];
    const avg: [number, number, number] = [
      Math.round(samples.reduce((a, s) => a + s[0], 0) / samples.length),
      Math.round(samples.reduce((a, s) => a + s[1], 0) / samples.length),
      Math.round(samples.reduce((a, s) => a + s[2], 0) / samples.length),
    ];
    setPickedColor(avg);
    applyColorKey(avg, tolerance, feather);
    onNotify('Burchak ranglariga qarab orqa fon kesildi!');
  };

  const getCanvasPoint = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current!;
    const rect = c.getBoundingClientRect();
    return {
      x: Math.floor(((e.clientX - rect.left) / rect.width) * c.width),
      y: Math.floor(((e.clientY - rect.top) / rect.height) * c.height),
    };
  };

  const paintBrush = (cx: number, cy: number, restore: boolean) => {
    const orig = originalDataRef.current;
    const work = workingDataRef.current;
    if (!orig || !work) return;
    const w = work.width;
    const h = work.height;
    const wd = work.data;
    const od = orig.data;
    const r = Math.max(4, brushSize);
    const rSq = r * r;

    const minY = Math.max(0, cy - r);
    const maxY = Math.min(h - 1, cy + r);
    const minX = Math.max(0, cx - r);
    const maxX = Math.min(w - 1, cx + r);

    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const dSq = (x - cx) ** 2 + (y - cy) ** 2;
        if (dSq > rSq) continue;
        const idx = (y * w + x) * 4;
        const edgeFade = 1 - Math.sqrt(dSq) / r;
        if (restore) {
          wd[idx] = od[idx];
          wd[idx + 1] = od[idx + 1];
          wd[idx + 2] = od[idx + 2];
          wd[idx + 3] = Math.min(od[idx + 3], wd[idx + 3] + Math.round(edgeFade * 255));
        } else {
          wd[idx + 3] = Math.max(0, wd[idx + 3] - Math.round(edgeFade * 255));
        }
      }
    }
    renderToCanvas();
  };

  const handleCanvasDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const work = workingDataRef.current;
    if (!work) return;
    const { x, y } = getCanvasPoint(e);
    if (tool === 'eyedropper' && tab === 'cutout') {
      const idx = (Math.min(work.height - 1, Math.max(0, y)) * work.width + Math.min(work.width - 1, Math.max(0, x))) * 4;
      const rgb: [number, number, number] = [work.data[idx], work.data[idx + 1], work.data[idx + 2]];
      setPickedColor(rgb);
      applyColorKey(rgb, tolerance, feather);
    } else if (tab === 'cutout') {
      drawingRef.current = true;
      paintBrush(x, y, tool === 'restore');
    }
  };

  const handleCanvasMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || tab !== 'cutout') return;
    const { x, y } = getCanvasPoint(e);
    paintBrush(x, y, tool === 'restore');
  };

  const handleReset = () => {
    if (!originalDataRef.current) return;
    workingDataRef.current = new ImageData(
      new Uint8ClampedArray(originalDataRef.current.data),
      originalDataRef.current.width,
      originalDataRef.current.height
    );
    setPickedColor(null);
    setMaskShape('none');
    setCropZoom(1);
    setCropPanX(0);
    setCropPanY(0);
    setFlipX(false);
    setBrightness(100);
    setContrast(100);
    setSaturate(100);
    renderToCanvas();
  };

  const handleSave = () => {
    const c = canvasRef.current;
    if (!c) return;
    renderToCanvas();
    const pngUrl = c.toDataURL('image/png');
    onApply(pngUrl, target, imageName);
    onClose();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const url = URL.createObjectURL(f);
    loadImageSource(url, f.name.replace(/\.[^.]+$/, ''));
    e.target.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-5">
      <div className="w-full max-w-5xl max-h-[92vh] bg-[#12151A] border border-[#2A313D] rounded-2xl shadow-2xl flex flex-col overflow-hidden studio-modal-in">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[#222730] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Scissors className="w-5 h-5 text-[#F59E0B]" />
            <div>
              <h2 className="text-base font-bold text-[#F3F4F6]">
                Orqa Fonni Kesish va Kadrlash Studiyasi
              </h2>
              <p className="text-xs text-[#8F98A6]">
                Rangni pipetka bilan tanlang, cho‘tka bilan o‘chiring yoki shakl maskasiga soling
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input ref={fileRef} type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="h-8 px-3 rounded-lg bg-[#191D24] hover:bg-[#222730] border border-[#2E3643] text-xs font-medium text-[#E8EAED] flex items-center gap-1.5"
            >
              <ImagePlus className="w-3.5 h-3.5 text-[#F59E0B]" />
              Yangi rasm yuklash
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-[#8F98A6] hover:text-white rounded-md"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] flex-1 min-h-0 overflow-hidden">
          {/* Canvas Preview Area */}
          <div className="p-5 flex items-center justify-center overflow-auto bg-[#0D1014]">
            <div className="studio-checkerboard rounded-xl overflow-hidden border border-[#2A313D] shadow-2xl">
              <canvas
                ref={canvasRef}
                onMouseDown={handleCanvasDown}
                onMouseMove={handleCanvasMove}
                onMouseUp={() => {
                  drawingRef.current = false;
                }}
                onMouseLeave={() => {
                  drawingRef.current = false;
                }}
                className={`max-h-[58vh] max-w-full block ${
                  tab === 'cutout'
                    ? tool === 'eyedropper'
                      ? 'cursor-crosshair'
                      : 'cursor-cell'
                    : 'cursor-default'
                }`}
              />
            </div>
          </div>

          {/* Controls */}
          <div className="border-t lg:border-t-0 lg:border-l border-[#222730] flex flex-col overflow-y-auto">
            <div className="p-2.5 border-b border-[#222730] grid grid-cols-2 gap-1.5 bg-[#0F1216]">
              <button
                type="button"
                onClick={() => setTab('cutout')}
                className={`h-9 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                  tab === 'cutout' ? 'bg-[#F59E0B] text-[#0B0D10]' : 'text-[#9BA3B0] hover:text-white'
                }`}
              >
                <Scissors className="w-3.5 h-3.5" />
                Fonni o‘chirish
              </button>
              <button
                type="button"
                onClick={() => setTab('crop')}
                className={`h-9 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                  tab === 'crop' ? 'bg-[#F59E0B] text-[#0B0D10]' : 'text-[#9BA3B0] hover:text-white'
                }`}
              >
                <Crop className="w-3.5 h-3.5" />
                Kadrlash va shakl
              </button>
            </div>

            {tab === 'cutout' ? (
              <div className="p-4 space-y-4">
                <button
                  type="button"
                  onClick={handleAutoCutCorners}
                  className="w-full h-10 rounded-lg bg-[#1E242E] hover:bg-[#28303E] border border-[#F59E0B]/40 text-xs font-semibold text-[#FBBF24] flex items-center justify-center gap-2 transition-colors"
                >
                  <Sparkles className="w-4 h-4" />
                  Burchakdan avto-kesish
                </button>

                <div>
                  <span className="block text-[11px] text-[#8F98A6] mb-1.5">Kesish asbobi</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setTool('eyedropper')}
                      className={`h-9 rounded-lg text-[11px] font-medium flex items-center justify-center gap-1 ${
                        tool === 'eyedropper' ? 'bg-[#F59E0B] text-[#0B0D10]' : 'bg-[#191D24] text-[#C9D1DC]'
                      }`}
                    >
                      <Pipette className="w-3.5 h-3.5" />
                      Rang
                    </button>
                    <button
                      type="button"
                      onClick={() => setTool('erase')}
                      className={`h-9 rounded-lg text-[11px] font-medium flex items-center justify-center gap-1 ${
                        tool === 'erase' ? 'bg-[#F59E0B] text-[#0B0D10]' : 'bg-[#191D24] text-[#C9D1DC]'
                      }`}
                    >
                      <Eraser className="w-3.5 h-3.5" />
                      O‘chirish
                    </button>
                    <button
                      type="button"
                      onClick={() => setTool('restore')}
                      className={`h-9 rounded-lg text-[11px] font-medium flex items-center justify-center gap-1 ${
                        tool === 'restore' ? 'bg-[#F59E0B] text-[#0B0D10]' : 'bg-[#191D24] text-[#C9D1DC]'
                      }`}
                    >
                      <Undo2 className="w-3.5 h-3.5" />
                      Tiklash
                    </button>
                  </div>
                </div>

                {pickedColor && (
                  <div className="flex items-center gap-2 text-xs text-[#C9D1DC]">
                    <span
                      className="w-5 h-5 rounded border border-white/20 shrink-0"
                      style={{ backgroundColor: `rgb(${pickedColor.join(',')})` }}
                    />
                    <span className="font-mono-tabular">
                      RGB({pickedColor.join(', ')}) kesilmoqda
                    </span>
                  </div>
                )}

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#8F98A6]">Rang sezgirligi</span>
                    <span className="font-mono-tabular text-[#E8EAED]">{tolerance}</span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={110}
                    value={tolerance}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setTolerance(val);
                      if (pickedColor) applyColorKey(pickedColor, val, feather);
                    }}
                    className="studio-slider w-full"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#8F98A6]">Qirra yumshatish</span>
                    <span className="font-mono-tabular text-[#E8EAED]">{feather}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={60}
                    value={feather}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setFeather(val);
                      if (pickedColor) applyColorKey(pickedColor, tolerance, val);
                    }}
                    className="studio-slider w-full"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#8F98A6]">Cho‘tka o‘lchami</span>
                    <span className="font-mono-tabular text-[#E8EAED]">{brushSize}px</span>
                  </div>
                  <input
                    type="range"
                    min={8}
                    max={90}
                    value={brushSize}
                    onChange={(e) => setBrushSize(Number(e.target.value))}
                    className="studio-slider w-full"
                  />
                </div>
              </div>
            ) : (
              <div className="p-4 space-y-4">
                <div>
                  <span className="block text-[11px] text-[#8F98A6] mb-1.5">Shakl maskasi</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        ['none', 'To‘liq'],
                        ['rounded', 'Karta'],
                        ['circle', 'Doira'],
                        ['arch', 'Gumbaz'],
                        ['star', 'Yulduz'],
                        ['heart', 'Yurak'],
                      ] as const
                    ).map(([m, label]) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setMaskShape(m)}
                        className={`h-8 rounded-md text-[11px] font-medium ${
                          maskShape === m ? 'bg-[#F59E0B] text-[#0B0D10]' : 'bg-[#191D24] text-[#C9D1DC]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#8F98A6]">Zoom (Yaqinlashtirish)</span>
                    <span className="font-mono-tabular">{Math.round(cropZoom * 100)}%</span>
                  </div>
                  <input type="range" min={0.7} max={2.4} step={0.05} value={cropZoom} onChange={(e) => setCropZoom(Number(e.target.value))} className="studio-slider w-full" />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-[11px] text-[#8F98A6]">Gorizontal</span>
                    <input type="range" min={-0.6} max={0.6} step={0.02} value={cropPanX} onChange={(e) => setCropPanX(Number(e.target.value))} className="studio-slider w-full mt-1" />
                  </div>
                  <div>
                    <span className="text-[11px] text-[#8F98A6]">Vertikal</span>
                    <input type="range" min={-0.6} max={0.6} step={0.02} value={cropPanY} onChange={(e) => setCropPanY(Number(e.target.value))} className="studio-slider w-full mt-1" />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setFlipX((v) => !v)}
                  className={`w-full h-9 rounded-lg text-xs font-medium flex items-center justify-center gap-2 border ${
                    flipX ? 'bg-[#F59E0B]/15 border-[#F59E0B] text-[#FBBF24]' : 'bg-[#191D24] border-[#2A313D] text-[#E8EAED]'
                  }`}
                >
                  <FlipHorizontal className="w-4 h-4" />
                  Oynasimon aylantirish
                </button>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#8F98A6]">Yorug‘lik</span>
                    <span className="font-mono-tabular">{brightness}%</span>
                  </div>
                  <input type="range" min={40} max={160} value={brightness} onChange={(e) => setBrightness(Number(e.target.value))} className="studio-slider w-full" />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#8F98A6]">Kontrast</span>
                    <span className="font-mono-tabular">{contrast}%</span>
                  </div>
                  <input type="range" min={50} max={180} value={contrast} onChange={(e) => setContrast(Number(e.target.value))} className="studio-slider w-full" />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#8F98A6]">Rang to‘yinganligi</span>
                    <span className="font-mono-tabular">{saturate}%</span>
                  </div>
                  <input type="range" min={0} max={200} value={saturate} onChange={(e) => setSaturate(Number(e.target.value))} className="studio-slider w-full" />
                </div>
              </div>
            )}

            {/* Target placement & reset */}
            <div className="mt-auto p-4 border-t border-[#222730] space-y-3 bg-[#0F1216]">
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setTarget('background')}
                  className={`h-8 rounded-md text-[11px] font-medium ${
                    target === 'background' ? 'bg-[#262C36] text-[#F59E0B] border border-[#F59E0B]/40' : 'text-[#8F98A6] hover:text-white'
                  }`}
                >
                  Slayd orqa foni
                </button>
                <button
                  type="button"
                  onClick={() => setTarget('overlay')}
                  className={`h-8 rounded-md text-[11px] font-medium ${
                    target === 'overlay' ? 'bg-[#262C36] text-[#F59E0B] border border-[#F59E0B]/40' : 'text-[#8F98A6] hover:text-white'
                  }`}
                >
                  Ustki stiker/rasm
                </button>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleReset}
                  className="h-9 px-3 rounded-lg bg-[#191D24] hover:bg-[#222730] text-xs font-medium text-[#C9D1DC] flex items-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Asl
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  className="flex-1 h-9 rounded-lg studio-btn-primary text-[#0B0D10] text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  Videoga qo‘llash
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
