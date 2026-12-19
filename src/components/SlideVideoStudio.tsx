import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Crosshair,
  Download,
  Heart,
  ImagePlus,
  Music,
  Play,
  Plus,
  Scissors,
  Search,
  Shapes,
  Square,
  Trash2,
  Type,
  Volume2,
  X,
} from 'lucide-react';
import { SOUND_EFFECTS } from '../data/soundEffects';
import {
  MOTION_ENGINES,
  TEXT_ANIMATION_MAP,
  TEXT_ANIMATIONS,
  TEXT_STYLE_FAMILIES,
} from '../data/textAnimations';
import { decodeAudioFile, getAudioContext } from '../engine/dspEngine';
import { playSoundEffect } from '../engine/sfxEngine';
import {
  getEffectiveTextLayers,
  preloadSlideImage,
  renderSlideFrame,
} from '../engine/slideRenderer';
import {
  DEFAULT_BG_SETTINGS,
  LayerAnimationMode,
  OverlayImageLayer,
  ShapeKind,
  ShapeLayer,
  SlideItem,
  SlideTransition,
  TextLayer,
  VideoAspectRatio,
} from '../types/studio';
import { AnimationLivePreview } from './AnimationLivePreview';
import { BackgroundCutoutModal } from './BackgroundCutoutModal';

interface SlideVideoStudioProps {
  slides: SlideItem[];
  onSlidesChange: (next: SlideItem[]) => void;
  aspect: VideoAspectRatio;
  onAspectChange: (next: VideoAspectRatio) => void;
  voiceBuffer: AudioBuffer | null;
  voiceName: string;
  onVoiceChange: (buffer: AudioBuffer | null, name: string) => void;
  onOpenExport: () => void;
  onNotify: (msg: string) => void;
}

const SFX_CATEGORIES = [
  'Barchasi',
  "O'tish",
  'Zarba',
  "Qo'ng'iroq",
  'Glitch',
  'Interfeys',
  'Tabiat',
  'Retro',
  "Ko'tarilish",
  'Ritmik',
  'Atmosfera',
] as const;

const SHAPE_GALLERY: { kind: ShapeKind; label: string; defaultW: number; defaultH: number; radius: number }[] = [
  { kind: 'rounded', label: 'Karta', defaultW: 0.42, defaultH: 0.24, radius: 24 },
  { kind: 'rect', label: 'To‘rtburchak', defaultW: 0.36, defaultH: 0.22, radius: 0 },
  { kind: 'circle', label: 'Doira', defaultW: 0.24, defaultH: 0.42, radius: 100 },
  { kind: 'arch', label: 'Gumbaz', defaultW: 0.28, defaultH: 0.56, radius: 0 },
  { kind: 'star', label: 'Yulduz', defaultW: 0.2, defaultH: 0.35, radius: 0 },
  { kind: 'heart', label: 'Yurak', defaultW: 0.2, defaultH: 0.35, radius: 0 },
  { kind: 'triangle', label: 'Uchburchak', defaultW: 0.24, defaultH: 0.38, radius: 0 },
  { kind: 'hexagon', label: '6-burchak', defaultW: 0.24, defaultH: 0.4, radius: 0 },
  { kind: 'arrow', label: 'Strelka', defaultW: 0.3, defaultH: 0.16, radius: 0 },
  { kind: 'line', label: 'Chiziq', defaultW: 0.42, defaultH: 0.04, radius: 6 },
  { kind: 'frame', label: 'Ramka', defaultW: 0.72, defaultH: 0.62, radius: 18 },
  { kind: 'bubble', label: 'Dialog', defaultW: 0.34, defaultH: 0.26, radius: 20 },
];

const LAYER_ANIM_OPTIONS: { value: LayerAnimationMode; label: string }[] = [
  { value: 'pop', label: 'Pop sakrash' },
  { value: 'fade-up', label: 'Ko‘tarilish' },
  { value: 'slide-left', label: 'Yon kirish' },
  { value: 'spin', label: 'Aylanib kelish' },
  { value: 'pulse', label: 'Pulsatsiya' },
  { value: 'float', label: 'Suzish' },
  { value: 'none', label: 'Harakatsiz' },
];

type SelectedLayerRef = { type: 'text' | 'shape' | 'image'; id: string } | null;

export function SlideVideoStudio({
  slides,
  onSlidesChange,
  aspect,
  onAspectChange,
  voiceBuffer,
  voiceName,
  onVoiceChange,
  onOpenExport,
  onNotify,
}: SlideVideoStudioProps) {
  const [selectedSlideIdx, setSelectedSlideIdx] = useState(0);
  const [rightTab, setRightTab] = useState<'text' | 'shape' | 'bg' | 'sfx'>('text');
  const [isPlaying, setIsPlaying] = useState(false);
  const [liveMotion, setLiveMotion] = useState(true);
  const [playTimeSec, setPlayTimeSec] = useState(0.85);
  const [showGuides, setShowGuides] = useState(false);

  // Selected canvas layer + inline double-click editing
  const [selectedLayer, setSelectedLayer] = useState<SelectedLayerRef>(null);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [editingDraft, setEditingDraft] = useState('');

  // Background cutout modal
  const [cutoutOpen, setCutoutOpen] = useState(false);
  const [cutoutMode, setCutoutMode] = useState<'background' | 'overlay'>('background');
  const [cutoutSeedUrl, setCutoutSeedUrl] = useState('');

  // Filters & live preview state for 500 text animations
  const [animSearch, setAnimSearch] = useState('');
  const [selectedStyleId, setSelectedStyleId] = useState<string>('all');
  const [selectedMotionId, setSelectedMotionId] = useState<string>('all');
  const [motionCategory, setMotionCategory] = useState<string>('Barchasi');
  const [hoveredAnimId, setHoveredAnimId] = useState<string | null>(null);
  const [visibleAnimCount, setVisibleAnimCount] = useState(60);
  const [favoriteAnimIds, setFavoriteAnimIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('sado_fav_anims_v1');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  // Filters for 100 SFX
  const [sfxSearch, setSfxSearch] = useState('');
  const [sfxCategory, setSfxCategory] = useState<string>('Barchasi');

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageContainerRef = useRef<HTMLDivElement>(null);
  const inlineInputRef = useRef<HTMLTextAreaElement>(null);
  const slideImageInputRef = useRef<HTMLInputElement>(null);
  const multiImageInputRef = useRef<HTMLInputElement>(null);
  const voiceInputRef = useRef<HTMLInputElement>(null);
  const rafRef = useRef<number | null>(null);
  const voiceSrcRef = useRef<AudioBufferSourceNode | null>(null);
  const triggeredSfxRef = useRef<Set<string>>(new Set());

  const dragStateRef = useRef<{
    type: 'text' | 'shape' | 'image';
    id: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const totalDurationSec = useMemo(
    () => slides.reduce((acc, s) => acc + Math.max(1, s.durationSec), 0),
    [slides]
  );

  const safeIdx = Math.min(selectedSlideIdx, Math.max(0, slides.length - 1));
  const activeSlide = slides[safeIdx];
  const textLayers = useMemo(() => (activeSlide ? getEffectiveTextLayers(activeSlide) : []), [activeSlide]);
  const shapeLayers = activeSlide?.shapeLayers || [];
  const overlayImages = activeSlide?.overlayImages || [];
  const bgSettings = activeSlide?.bgSettings || DEFAULT_BG_SETTINGS;

  const activeTextLayer = useMemo(() => {
    if (selectedLayer?.type === 'text') {
      return textLayers.find((t) => t.id === selectedLayer.id) || textLayers[0] || null;
    }
    return textLayers[0] || null;
  }, [selectedLayer, textLayers]);

  const activeShapeLayer = useMemo(() => {
    if (selectedLayer?.type === 'shape') {
      return shapeLayers.find((s) => s.id === selectedLayer.id) || null;
    }
    return null;
  }, [selectedLayer, shapeLayers]);

  const activeImageLayer = useMemo(() => {
    if (selectedLayer?.type === 'image') {
      return overlayImages.find((i) => i.id === selectedLayer.id) || null;
    }
    return null;
  }, [selectedLayer, overlayImages]);

  const slideStartSec = useMemo(() => {
    let acc = 0;
    for (let i = 0; i < safeIdx; i++) acc += Math.max(1, slides[i].durationSec);
    return acc;
  }, [slides, safeIdx]);

  // Preload slide + overlay images
  useEffect(() => {
    const urls: string[] = [];
    slides.forEach((s) => {
      if (s.imageUrl) urls.push(s.imageUrl);
      (s.overlayImages || []).forEach((img) => urls.push(img.imageUrl));
    });
    Promise.all(urls.map((u) => preloadSlideImage(u))).then(() => {
      const c = canvasRef.current;
      if (c && !isPlaying) {
        const ctx = c.getContext('2d');
        if (ctx) {
          renderSlideFrame(ctx, c.width, c.height, slides, playTimeSec, 0.28, {
            type: selectedLayer?.type || 'text',
            id: selectedLayer?.id || '',
            editingTextId,
            showGuides,
          });
        }
      }
    });
  }, [slides, isPlaying, playTimeSec, selectedLayer, editingTextId, showGuides]);

  // Re-render current preview frame
  useEffect(() => {
    const c = canvasRef.current;
    if (!c || isPlaying) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    renderSlideFrame(
      ctx,
      c.width,
      c.height,
      slides,
      playTimeSec,
      0.28,
      selectedLayer || showGuides || editingTextId
        ? {
            type: selectedLayer?.type || 'text',
            id: selectedLayer?.id || '',
            editingTextId,
            showGuides,
          }
        : null
    );
  }, [slides, playTimeSec, aspect, isPlaying, selectedLayer, editingTextId, showGuides]);

  // Live auto-looping ambient stage motion so the slide video feels continuously alive
  useEffect(() => {
    if (!liveMotion || isPlaying || editingTextId || dragStateRef.current) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const slideDur = Math.max(2, activeSlide?.durationSec || 4);
    let animId = 0;
    const startWall = performance.now();

    const loopFrame = () => {
      if (dragStateRef.current) return;
      const c = canvasRef.current;
      if (!c) return;
      const ctx = c.getContext('2d');
      if (!ctx) return;

      const tLoop = ((performance.now() - startWall) / 1000) % slideDur;
      const simTime = slideStartSec + Math.min(slideDur - 0.05, tLoop);
      const level = 0.25 + Math.abs(Math.sin(tLoop * 5.2)) * 0.55;

      renderSlideFrame(
        ctx,
        c.width,
        c.height,
        slides,
        simTime,
        level,
        selectedLayer || showGuides
          ? {
              type: selectedLayer?.type || 'text',
              id: selectedLayer?.id || '',
              editingTextId: null,
              showGuides,
            }
          : null
      );
      animId = requestAnimationFrame(loopFrame);
    };

    animId = requestAnimationFrame(loopFrame);
    return () => cancelAnimationFrame(animId);
  }, [liveMotion, isPlaying, editingTextId, slides, slideStartSec, activeSlide?.durationSec, selectedLayer, showGuides, aspect]);

  useEffect(() => {
    if (editingTextId && inlineInputRef.current) {
      inlineInputRef.current.focus();
      inlineInputRef.current.select();
    }
  }, [editingTextId]);

  const stopPreview = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    try {
      voiceSrcRef.current?.stop();
    } catch {
      // ignore
    }
    voiceSrcRef.current = null;
    triggeredSfxRef.current.clear();
    setIsPlaying(false);
  };

  useEffect(() => () => stopPreview(), []);

  const updateActiveSlide = (patch: Partial<SlideItem>) => {
    if (!activeSlide) return;
    const next = slides.map((s, idx) => (idx === safeIdx ? { ...s, ...patch } : s));
    onSlidesChange(next);
  };

  const ensureExplicitTextLayers = (): TextLayer[] => {
    if (!activeSlide) return [];
    if (activeSlide.textLayers && activeSlide.textLayers.length > 0) {
      return activeSlide.textLayers;
    }
    return getEffectiveTextLayers(activeSlide).map((l) => ({
      ...l,
      id: `txt-${Date.now()}-base`,
    }));
  };

  const updateTextLayer = (id: string, patch: Partial<TextLayer>) => {
    const base = ensureExplicitTextLayers();
    const updated = base.map((l) => (l.id === id ? { ...l, ...patch } : l));
    const first = updated[0];
    updateActiveSlide({
      textLayers: updated,
      title: first?.text ?? activeSlide.title,
      subtitle: first?.subtitle ?? activeSlide.subtitle,
    });
  };

  const addTextLayerAt = (x = 0.5, y = 0.5, initialText = 'Yangi matn', openEditor = true) => {
    const base = ensureExplicitTextLayers();
    const anim = TEXT_ANIMATIONS[(base.length * 37) % TEXT_ANIMATIONS.length];
    const newLayer: TextLayer = {
      id: `txt-${Date.now()}`,
      text: initialText,
      subtitle: '',
      x: Math.max(0.1, Math.min(0.9, x)),
      y: Math.max(0.1, Math.min(0.9, y)),
      fontSizeScale: 0.85,
      rotation: 0,
      opacity: 1,
      textAnimationId: anim.id,
      startSec: 0,
    };
    updateActiveSlide({ textLayers: [...base, newLayer] });
    setSelectedLayer({ type: 'text', id: newLayer.id });
    setRightTab('text');
    if (openEditor) {
      setEditingTextId(newLayer.id);
      setEditingDraft(newLayer.text);
    }
  };

  const duplicateTextLayer = (id: string) => {
    const base = ensureExplicitTextLayers();
    const target = base.find((l) => l.id === id);
    if (!target) return;
    const copy: TextLayer = {
      ...target,
      id: `txt-${Date.now()}`,
      x: Math.min(0.88, target.x + 0.05),
      y: Math.min(0.88, target.y + 0.08),
    };
    updateActiveSlide({ textLayers: [...base, copy] });
    setSelectedLayer({ type: 'text', id: copy.id });
  };

  const deleteTextLayer = (id: string) => {
    const base = ensureExplicitTextLayers();
    const next = base.filter((l) => l.id !== id);
    updateActiveSlide({ textLayers: next });
    if (selectedLayer?.id === id) setSelectedLayer(null);
    if (editingTextId === id) setEditingTextId(null);
  };

  const addShape = (spec: (typeof SHAPE_GALLERY)[number]) => {
    const existing = activeSlide?.shapeLayers || [];
    const colors = [
      ['#F59E0B', '#D97706'],
      ['#0EA5E9', '#2563EB'],
      ['#10B981', '#059669'],
      ['#EF4444', '#B91C1C'],
      ['#F8FAFC', '#CBD5E1'],
    ];
    const [c1, c2] = colors[existing.length % colors.length];
    const newShape: ShapeLayer = {
      id: `shp-${Date.now()}`,
      kind: spec.kind,
      name: spec.label,
      x: 0.5,
      y: 0.5,
      width: spec.defaultW,
      height: spec.defaultH,
      rotation: 0,
      fillColor: c1,
      fillColor2: spec.kind === 'line' ? undefined : c2,
      strokeColor: '#FFFFFF',
      strokeWidth: spec.kind === 'frame' ? 4 : 0,
      opacity: spec.kind === 'rounded' || spec.kind === 'rect' ? 0.85 : 0.95,
      borderRadius: spec.radius,
      glowBlur: 18,
      animation: 'pop',
      startSec: 0,
    };
    updateActiveSlide({ shapeLayers: [...existing, newShape] });
    setSelectedLayer({ type: 'shape', id: newShape.id });
    setRightTab('shape');
    onNotify(`"${spec.label}" shakli qo‘shildi. Video ustida sudrab joylashtiring!`);
  };

  const updateShapeLayer = (id: string, patch: Partial<ShapeLayer>) => {
    const next = shapeLayers.map((s) => (s.id === id ? { ...s, ...patch } : s));
    updateActiveSlide({ shapeLayers: next });
  };

  const deleteShapeLayer = (id: string) => {
    updateActiveSlide({ shapeLayers: shapeLayers.filter((s) => s.id !== id) });
    if (selectedLayer?.id === id) setSelectedLayer(null);
  };

  const updateOverlayImage = (id: string, patch: Partial<OverlayImageLayer>) => {
    const next = overlayImages.map((img) => (img.id === id ? { ...img, ...patch } : img));
    updateActiveSlide({ overlayImages: next });
  };

  const deleteOverlayImage = (id: string) => {
    updateActiveSlide({ overlayImages: overlayImages.filter((img) => img.id !== id) });
    if (selectedLayer?.id === id) setSelectedLayer(null);
  };

  // Hit-testing helper on normalized 0..1 coordinates
  const findLayerAtNormalized = (nx: number, ny: number): SelectedLayerRef => {
    // 1. Check text layers (topmost priority)
    for (let i = textLayers.length - 1; i >= 0; i--) {
      const t = textLayers[i];
      const hitW = 0.24 * Math.max(0.7, t.fontSizeScale);
      const hitH = 0.12 * Math.max(0.7, t.fontSizeScale);
      if (Math.abs(nx - t.x) <= hitW && Math.abs(ny - t.y) <= hitH) {
        return { type: 'text', id: t.id };
      }
    }
    // 2. Check overlay images
    for (let i = overlayImages.length - 1; i >= 0; i--) {
      const img = overlayImages[i];
      const r = 0.18 * img.scale;
      if (Math.abs(nx - img.x) <= r && Math.abs(ny - img.y) <= r) {
        return { type: 'image', id: img.id };
      }
    }
    // 3. Check shape layers
    for (let i = shapeLayers.length - 1; i >= 0; i--) {
      const s = shapeLayers[i];
      if (Math.abs(nx - s.x) <= s.width * 0.55 && Math.abs(ny - s.y) <= s.height * 0.55) {
        return { type: 'shape', id: s.id };
      }
    }
    return null;
  };

  const getNormCoords = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      nx: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      ny: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    };
  };

  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (isPlaying || editingTextId) return;
    const { nx, ny } = getNormCoords(e);
    const hit = findLayerAtNormalized(nx, ny);
    setSelectedLayer(hit);
    if (!hit) return;
    setLiveMotion(false);

    let origX = 0.5;
    let origY = 0.5;
    if (hit.type === 'text') {
      const l = textLayers.find((x) => x.id === hit.id);
      if (l) {
        origX = l.x;
        origY = l.y;
      }
      setRightTab('text');
    } else if (hit.type === 'shape') {
      const s = shapeLayers.find((x) => x.id === hit.id);
      if (s) {
        origX = s.x;
        origY = s.y;
      }
      setRightTab('shape');
    } else {
      const im = overlayImages.find((x) => x.id === hit.id);
      if (im) {
        origX = im.x;
        origY = im.y;
      }
      setRightTab('bg');
    }

    dragStateRef.current = {
      type: hit.type,
      id: hit.id,
      startX: nx,
      startY: ny,
      origX,
      origY,
    };
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const drag = dragStateRef.current;
    if (!drag) return;
    const { nx, ny } = getNormCoords(e);
    let nextX = Math.max(0.05, Math.min(0.95, drag.origX + (nx - drag.startX)));
    let nextY = Math.max(0.05, Math.min(0.95, drag.origY + (ny - drag.startY)));
    // Soft center snap
    if (Math.abs(nextX - 0.5) < 0.02) nextX = 0.5;
    if (Math.abs(nextY - 0.5) < 0.02) nextY = 0.5;

    if (drag.type === 'text') {
      updateTextLayer(drag.id, { x: nextX, y: nextY });
    } else if (drag.type === 'shape') {
      updateShapeLayer(drag.id, { x: nextX, y: nextY });
    } else {
      updateOverlayImage(drag.id, { x: nextX, y: nextY });
    }
  };

  const handleCanvasMouseUp = () => {
    dragStateRef.current = null;
  };

  // DOUBLE-CLICK ANYWHERE ON VIDEO TO EDIT OR ADD TEXT!
  const handleCanvasDoubleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    stopPreview();
    const { nx, ny } = getNormCoords(e);
    const hit = findLayerAtNormalized(nx, ny);
    if (hit?.type === 'text') {
      const explicit = ensureExplicitTextLayers();
      const target = explicit.find((t) => t.x === textLayers.find((x) => x.id === hit.id)?.x && t.y === textLayers.find((x) => x.id === hit.id)?.y) || explicit[0];
      updateActiveSlide({ textLayers: explicit });
      setSelectedLayer({ type: 'text', id: target.id });
      setEditingTextId(target.id);
      setEditingDraft(target.text);
      setRightTab('text');
    } else {
      addTextLayerAt(nx, ny, 'Matn yozing', true);
    }
  };

  const commitInlineEdit = () => {
    if (!editingTextId) return;
    const cleaned = editingDraft.trim();
    if (cleaned.length > 0) {
      updateTextLayer(editingTextId, { text: cleaned });
    }
    setEditingTextId(null);
  };

  const jumpToSlideStart = (idx: number) => {
    setSelectedSlideIdx(idx);
    setSelectedLayer(null);
    setEditingTextId(null);
    let acc = 0;
    for (let i = 0; i < idx; i++) acc += Math.max(1, slides[i].durationSec);
    setPlayTimeSec(acc + 0.85);
  };

  const startPreview = () => {
    if (slides.length === 0) return;
    stopPreview();
    setSelectedLayer(null);
    setEditingTextId(null);
    setIsPlaying(true);
    triggeredSfxRef.current.clear();

    const startFrom = playTimeSec >= totalDurationSec - 0.15 ? 0 : playTimeSec;
    const wallStart = performance.now();

    if (voiceBuffer) {
      const ctx = getAudioContext();
      const src = ctx.createBufferSource();
      src.buffer = voiceBuffer;
      src.connect(ctx.destination);
      if (startFrom < voiceBuffer.duration) {
        src.start(0, startFrom);
        voiceSrcRef.current = src;
      }
    }

    const tick = () => {
      const elapsed = startFrom + (performance.now() - wallStart) / 1000;
      if (elapsed >= totalDurationSec) {
        setPlayTimeSec(0);
        stopPreview();
        return;
      }
      setPlayTimeSec(elapsed);

      let acc = 0;
      for (const s of slides) {
        const fireAt = acc + (s.sfxOffsetSec || 0);
        if (s.sfxId && elapsed >= fireAt && elapsed - fireAt < 0.2 && !triggeredSfxRef.current.has(s.id)) {
          triggeredSfxRef.current.add(s.id);
          const sfx = SOUND_EFFECTS.find((x) => x.id === s.sfxId);
          if (sfx) playSoundEffect(sfx, s.sfxVolume);
        }
        acc += Math.max(1, s.durationSec);
      }

      const c = canvasRef.current;
      if (c) {
        const ctx = c.getContext('2d');
        if (ctx) {
          const level = 0.25 + Math.abs(Math.sin(elapsed * 7.2)) * 0.6;
          renderSlideFrame(ctx, c.width, c.height, slides, elapsed, level, null);
        }
      }

      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  const handleAddSlidesFromFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const newSlides: SlideItem[] = Array.from(files).map((file, i) => {
      const url = URL.createObjectURL(file);
      const randomAnim = TEXT_ANIMATIONS[((slides.length + i) * 19) % TEXT_ANIMATIONS.length];
      const title = file.name.replace(/\.[^.]+$/, '').slice(0, 32) || 'Yangi slayd';
      return {
        id: `sl-${Date.now()}-${i}`,
        title,
        subtitle: 'Sado Studio bilan yaratilgan',
        imageUrl: url,
        fallbackGradient: 'linear-gradient(135deg, #161C26 0%, #261E14 100%)',
        durationSec: 4,
        transition: 'fade',
        textAnimationId: randomAnim.id,
        textPosition: 'center',
        fontSizeScale: 1,
        kenBurns: i % 2 === 0 ? 'zoom-in' : 'pan-right',
        scrimOpacity: 0.52,
        sfxId: SOUND_EFFECTS[(slides.length + i) % SOUND_EFFECTS.length].id,
        sfxVolume: 0.65,
        sfxOffsetSec: 0,
        textLayers: [
          {
            id: `txt-${Date.now()}-${i}`,
            text: title,
            subtitle: 'Ikki marta bosing va tahrirlang',
            x: 0.5,
            y: 0.5,
            fontSizeScale: 1,
            rotation: 0,
            opacity: 1,
            textAnimationId: randomAnim.id,
            startSec: 0,
          },
        ],
        shapeLayers: [],
        overlayImages: [],
        bgSettings: { ...DEFAULT_BG_SETTINGS },
      };
    });
    onSlidesChange([...slides, ...newSlides]);
    onNotify(`${newSlides.length} ta yangi slayd qo‘shildi.`);
  };

  const handleAddBlankSlide = () => {
    const template = slides[slides.length - 1];
    const anim = TEXT_ANIMATIONS[(slides.length * 23) % TEXT_ANIMATIONS.length];
    const nextSlide: SlideItem = {
      id: `sl-${Date.now()}`,
      title: 'Yangi sarlavha',
      subtitle: 'Ikki marta bosing va matn yozing',
      imageUrl: template?.imageUrl || '/src/assets/images/slide_abstract_soundwave_1797671492839.jpg',
      fallbackGradient: 'linear-gradient(135deg, #131820 0%, #231D15 100%)',
      durationSec: 4,
      transition: 'zoom',
      textAnimationId: anim.id,
      textPosition: 'center',
      fontSizeScale: 1,
      kenBurns: 'zoom-in',
      scrimOpacity: 0.52,
      sfxId: 'sfx-1-1',
      sfxVolume: 0.6,
      sfxOffsetSec: 0,
      textLayers: [
        {
          id: `txt-${Date.now()}`,
          text: 'Yangi sarlavha',
          subtitle: 'Ikki marta bosing va matn yozing',
          x: 0.5,
          y: 0.5,
          fontSizeScale: 1,
          rotation: 0,
          opacity: 1,
          textAnimationId: anim.id,
          startSec: 0,
        },
      ],
      shapeLayers: [],
      overlayImages: [],
      bgSettings: { ...DEFAULT_BG_SETTINGS },
    };
    onSlidesChange([...slides, nextSlide]);
    setSelectedSlideIdx(slides.length);
  };

  const moveSlide = (from: number, dir: -1 | 1) => {
    const to = from + dir;
    if (to < 0 || to >= slides.length) return;
    const copy = [...slides];
    const [moved] = copy.splice(from, 1);
    copy.splice(to, 0, moved);
    onSlidesChange(copy);
    setSelectedSlideIdx(to);
  };

  const deleteSlide = (idx: number) => {
    if (slides.length <= 1) {
      onNotify('Kamida 1 ta slayd qolishi kerak.');
      return;
    }
    const next = slides.filter((_, i) => i !== idx);
    onSlidesChange(next);
    setSelectedSlideIdx(Math.max(0, idx - 1));
    setSelectedLayer(null);
  };

  const handleUploadVoice = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buf = await decodeAudioFile(file);
      onVoiceChange(buf, file.name);
      onNotify(`"${file.name}" slayd videoga ovoz sifatida ulandi.`);
    } catch {
      onNotify("Audio faylni o‘qib bo‘lmadi.");
    }
    e.target.value = '';
  };

  const handleCutoutApplied = (dataUrl: string, target: 'background' | 'overlay', name: string) => {
    if (target === 'background') {
      updateActiveSlide({ imageUrl: dataUrl });
      preloadSlideImage(dataUrl);
      onNotify('Orqa fon yangilandi!');
    } else {
      const newImg: OverlayImageLayer = {
        id: `img-${Date.now()}`,
        name: name || 'Kesilgan rasm',
        imageUrl: dataUrl,
        x: 0.5,
        y: 0.5,
        scale: 0.85,
        rotation: 0,
        opacity: 1,
        shadowBlur: 18,
        animation: 'pop',
        borderRadiusPct: 0,
      };
      updateActiveSlide({ overlayImages: [...overlayImages, newImg] });
      preloadSlideImage(dataUrl);
      setSelectedLayer({ type: 'image', id: newImg.id });
      setRightTab('bg');
      onNotify('Kesilgan rasm stiker qatlami sifatida videoga qo‘shildi!');
    }
  };

  const toggleFavoriteAnim = (id: string) => {
    setFavoriteAnimIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev];
      try {
        localStorage.setItem('sado_fav_anims_v1', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const applyAnimationPreset = (preset: (typeof TEXT_ANIMATIONS)[number]) => {
    if (activeTextLayer) {
      updateTextLayer(activeTextLayer.id, { textAnimationId: preset.id });
    } else {
      updateActiveSlide({ textAnimationId: preset.id });
    }
    setPlayTimeSec(slideStartSec + 0.15);
    setLiveMotion(true);
  };

  const filteredAnimations = useMemo(() => {
    const q = animSearch.trim().toLowerCase();
    return TEXT_ANIMATIONS.filter((a) => {
      const favOk = motionCategory !== 'Sevimlilar' || favoriteAnimIds.includes(a.id);
      const catOk =
        motionCategory === 'Barchasi' ||
        motionCategory === 'Sevimlilar' ||
        a.motion.category === motionCategory;
      const sOk = selectedStyleId === 'all' || a.styleId === selectedStyleId;
      const mOk = selectedMotionId === 'all' || a.motionId === selectedMotionId;
      const qOk = !q || a.searchKey.includes(q);
      return favOk && catOk && sOk && mOk && qOk;
    });
  }, [animSearch, selectedStyleId, selectedMotionId, motionCategory, favoriteAnimIds]);

  const filteredSfx = useMemo(() => {
    const q = sfxSearch.trim().toLowerCase();
    return SOUND_EFFECTS.filter((s) => {
      const cOk = sfxCategory === 'Barchasi' || s.category === sfxCategory;
      const qOk =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        String(s.number).includes(q);
      return cOk && qOk;
    });
  }, [sfxSearch, sfxCategory]);

  const stageDim =
    aspect === '9:16'
      ? { w: 540, h: 960, cls: 'max-h-[440px] aspect-[9/16]' }
      : aspect === '1:1'
        ? { w: 720, h: 720, cls: 'max-h-[440px] aspect-square' }
        : { w: 960, h: 540, cls: 'w-full max-w-[820px] aspect-video' };

  const activePreset = activeTextLayer
    ? TEXT_ANIMATION_MAP.get(activeTextLayer.textAnimationId) || TEXT_ANIMATIONS[0]
    : TEXT_ANIMATIONS[0];

  const editingLayerObj = editingTextId
    ? textLayers.find((t) => t.id === editingTextId)
    : null;

  const activeSfx = activeSlide?.sfxId
    ? SOUND_EFFECTS.find((s) => s.id === activeSlide.sfxId)
    : undefined;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[1fr_410px] gap-6 studio-enter">
      {/* Left: Interactive Cinema Stage & Slide Strip */}
      <div className="flex flex-col gap-4 min-w-0">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#222730] pb-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#F3F4F6]">
              Slayd Video Studiyasi
            </h1>
            <p className="mt-1 text-sm text-[#8F98A6]">
              Video ustiga <span className="text-[#F59E0B] font-medium">ikki marta bosing</span> — istalgan joyga matn yozing, shakllar yasang va orqa fonni kesib MP4 chiqaring.
            </p>
          </div>
          <div className="flex items-center gap-1.5 bg-[#12151A] border border-[#222730] p-1 rounded-lg">
            {(['16:9', '9:16', '1:1'] as VideoAspectRatio[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => onAspectChange(r)}
                className={`px-3 py-1 text-xs font-medium font-mono-tabular rounded transition-colors ${
                  aspect === r ? 'bg-[#F59E0B] text-[#0B0D10]' : 'text-[#9BA3B0] hover:text-white'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        {/* Interactive Stage + Floating Tool Strip */}
        <div className="studio-panel rounded-2xl p-4 shadow-2xl">
          {/* Quick Canvas Action Bar */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#1A1F28]">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => addTextLayerAt(0.5, 0.5, 'Yangi matn', true)}
                className="h-8 px-3 rounded-lg bg-[#191D24] hover:bg-[#F59E0B] hover:text-[#0B0D10] border border-[#2A313D] text-xs font-medium text-[#E8EAED] flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Type className="w-3.5 h-3.5" />
                Matn qo‘shish
              </button>
              <button
                type="button"
                onClick={() => setRightTab('shape')}
                className="h-8 px-3 rounded-lg bg-[#191D24] hover:bg-[#222730] border border-[#2A313D] text-xs font-medium text-[#E8EAED] flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Shapes className="w-3.5 h-3.5 text-[#38BDF8]" />
                Shakl qo‘shish
              </button>
              <button
                type="button"
                onClick={() => {
                  setCutoutMode('background');
                  setCutoutSeedUrl(activeSlide?.imageUrl || '');
                  setCutoutOpen(true);
                }}
                className="h-8 px-3 rounded-lg bg-[#191D24] hover:bg-[#222730] border border-[#2A313D] text-xs font-medium text-[#E8EAED] flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Scissors className="w-3.5 h-3.5 text-[#F59E0B]" />
                Fonni kesish
              </button>
              <button
                type="button"
                onClick={() => {
                  setCutoutMode('overlay');
                  setCutoutSeedUrl('');
                  setCutoutOpen(true);
                }}
                className="h-8 px-3 rounded-lg bg-[#191D24] hover:bg-[#222730] border border-[#2A313D] text-xs font-medium text-[#E8EAED] flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <ImagePlus className="w-3.5 h-3.5 text-[#10B981]" />
                Rasm stiker
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setLiveMotion((m) => !m)}
                className={`h-8 px-2.5 rounded-lg text-[11px] font-medium border transition-colors whitespace-nowrap ${
                  liveMotion
                    ? 'bg-[#F59E0B]/18 border-[#F59E0B]/55 text-[#FCD34D]'
                    : 'bg-[#191D24] border-[#2A313D] text-[#8F98A6] hover:text-white'
                }`}
                title="Jonli avtomatik harakat"
              >
                {liveMotion ? 'Jonli harakat: Yoqilgan' : 'Jonli harakat'}
              </button>
              <button
                type="button"
                onClick={() => setShowGuides((g) => !g)}
                className={`h-8 px-2.5 rounded-lg text-xs flex items-center gap-1 border transition-colors ${
                  showGuides
                    ? 'bg-[#F59E0B]/15 border-[#F59E0B]/50 text-[#FBBF24]'
                    : 'bg-[#191D24] border-[#2A313D] text-[#8F98A6] hover:text-white'
                }`}
                title="Markaz chiziqlari"
              >
                <Crosshair className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Canvas Wrapper with Inline Double-Click Text Editor Overlay & Breathing Aura */}
          <div className="flex items-center justify-center relative py-1">
            <div ref={stageContainerRef} className="relative inline-block max-w-full rounded-xl studio-stage-aura">
              <canvas
                ref={canvasRef}
                width={stageDim.w}
                height={stageDim.h}
                onMouseDown={handleCanvasMouseDown}
                onMouseMove={handleCanvasMouseMove}
                onMouseUp={handleCanvasMouseUp}
                onMouseLeave={handleCanvasMouseUp}
                onDoubleClick={handleCanvasDoubleClick}
                className={`${stageDim.cls} rounded-xl bg-black block cursor-move select-none`}
              />

              {/* Direct Inline Double-Click Text Input right over the Video! */}
              {editingTextId && editingLayerObj && (
                <div
                  className="absolute z-30 -translate-x-1/2 -translate-y-1/2"
                  style={{
                    left: `${editingLayerObj.x * 100}%`,
                    top: `${editingLayerObj.y * 100}%`,
                    width: '62%',
                  }}
                >
                  <textarea
                    ref={inlineInputRef}
                    value={editingDraft}
                    onChange={(e) => setEditingDraft(e.target.value)}
                    onBlur={commitInlineEdit}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        commitInlineEdit();
                      } else if (e.key === 'Escape') {
                        setEditingTextId(null);
                      }
                    }}
                    rows={2}
                    placeholder="Matnni yozing..."
                    className="w-full text-center font-bold text-xl sm:text-2xl text-white bg-black/75 border-2 border-[#F59E0B] rounded-xl px-4 py-2 shadow-2xl focus:outline-none backdrop-blur-sm resize-none"
                  />
                  <div className="mt-1 text-center text-[11px] text-[#FBBF24] font-medium bg-black/70 rounded px-2 py-0.5 inline-block mx-auto">
                    Enter — saqlash · Shift+Enter — yangi qator
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Transport Bar */}
          <div className="w-full mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {!isPlaying ? (
                <button
                  type="button"
                  onClick={startPreview}
                  className="h-9 px-4 rounded-lg studio-btn-primary text-[#0B0D10] font-semibold text-xs flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  Ijro etish
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopPreview}
                  className="h-9 px-4 rounded-lg bg-[#EF4444] hover:bg-[#DC2626] text-white font-semibold text-xs flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  To‘xtatish
                </button>
              )}
              <span className="font-mono-tabular text-xs text-[#E8EAED]">
                {playTimeSec.toFixed(1)}s / {totalDurationSec.toFixed(1)}s
              </span>
            </div>

            <div className="flex-1 min-w-[150px] max-w-sm">
              <input
                type="range"
                min={0}
                max={Math.max(1, totalDurationSec)}
                step={0.05}
                value={playTimeSec}
                onChange={(e) => {
                  stopPreview();
                  setLiveMotion(false);
                  setPlayTimeSec(Number(e.target.value));
                }}
                className="studio-slider w-full"
              />
            </div>

            <button
              type="button"
              onClick={onOpenExport}
              className="h-9 px-4 rounded-lg bg-[#191D24] hover:bg-[#222730] border border-[#F59E0B]/50 text-[#FBBF24] font-semibold text-xs flex items-center gap-1.5 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              MP4 Yuklash
            </button>
          </div>
        </div>

        {/* Attached Voiceover Strip */}
        <div className="studio-panel rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs min-w-0">
            <Music className="w-4 h-4 text-[#F59E0B] shrink-0" />
            <span className="font-medium text-[#E8EAED] truncate">
              {voiceBuffer
                ? `Ovoz yo‘lagi: ${voiceName} (${voiceBuffer.duration.toFixed(1)}s)`
                : 'Ovoz yo‘lagi ulanmagan (Ixtiyoriy — o‘z ovozingiz yoki audio yuklang)'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <input ref={voiceInputRef} type="file" accept="audio/*" onChange={handleUploadVoice} className="hidden" />
            <button
              type="button"
              onClick={() => voiceInputRef.current?.click()}
              className="h-8 px-3 rounded-md bg-[#191D24] hover:bg-[#222730] text-xs font-medium text-[#E8EAED] whitespace-nowrap"
            >
              Audio yuklash
            </button>
            {voiceBuffer && (
              <button
                type="button"
                onClick={() => onVoiceChange(null, '')}
                className="h-8 w-8 rounded-md bg-[#191D24] hover:bg-[#222730] text-[#8F98A6] hover:text-[#EF4444] flex items-center justify-center"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Slide Strip Timeline */}
        <div className="studio-panel rounded-2xl p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <span className="text-xs font-semibold text-[#C9D1DC]">
              Slaydlar ({slides.length} ta · {totalDurationSec.toFixed(1)}s)
            </span>
            <div className="flex items-center gap-2">
              <input
                ref={multiImageInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => {
                  handleAddSlidesFromFiles(e.target.files);
                  e.target.value = '';
                }}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => multiImageInputRef.current?.click()}
                className="h-8 px-3 rounded-md bg-[#191D24] hover:bg-[#222730] text-xs font-medium text-[#E8EAED] flex items-center gap-1.5 whitespace-nowrap"
              >
                <ImagePlus className="w-3.5 h-3.5 text-[#F59E0B]" />
                Rasm yuklash
              </button>
              <button
                type="button"
                onClick={handleAddBlankSlide}
                className="h-8 px-3 rounded-md bg-[#191D24] hover:bg-[#222730] text-xs font-medium text-[#E8EAED] flex items-center gap-1 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Slayd qo‘shish
              </button>
            </div>
          </div>

          <div className="flex gap-3 overflow-x-auto pb-2">
            {slides.map((s, idx) => {
              const isSelected = idx === safeIdx;
              const layerCount = getEffectiveTextLayers(s).length + (s.shapeLayers?.length || 0);
              return (
                <div
                  key={s.id}
                  onClick={() => jumpToSlideStart(idx)}
                  className={`relative w-44 shrink-0 rounded-lg overflow-hidden border cursor-pointer transition-all ${
                    isSelected
                      ? 'border-[#F59E0B] ring-1 ring-[#F59E0B]/40'
                      : 'border-[#222730] hover:border-[#3A4352]'
                  }`}
                >
                  <div className="h-24 bg-[#191D24] relative overflow-hidden">
                    <img
                      src={s.imageUrl}
                      alt={s.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                    <span className="absolute top-1.5 left-1.5 font-mono-tabular text-[10px] font-semibold text-white bg-black/65 px-1.5 py-0.5 rounded">
                      {idx + 1} · {s.durationSec}s
                    </span>
                    <span className="absolute top-1.5 right-1.5 font-mono-tabular text-[10px] text-[#FBBF24] bg-black/65 px-1.5 py-0.5 rounded">
                      {layerCount} qatlam
                    </span>
                    <div className="absolute bottom-1.5 left-2 right-2 text-[11px] font-semibold text-white truncate">
                      {s.title}
                    </div>
                  </div>
                  <div className="px-2 py-1.5 bg-[#0F1216] flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          moveSlide(idx, -1);
                        }}
                        disabled={idx === 0}
                        className="p-1 text-[#8F98A6] hover:text-white disabled:opacity-25"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          moveSlide(idx, 1);
                        }}
                        disabled={idx === slides.length - 1}
                        className="p-1 text-[#8F98A6] hover:text-white disabled:opacity-25"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteSlide(idx);
                      }}
                      className="p-1 text-[#8F98A6] hover:text-[#EF4444]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right Column: 4 Pro Studio Tabs (Matn 500 | Shakl 12 | Fon & Kesish | SFX 100) */}
      <aside className="studio-panel rounded-2xl flex flex-col max-h-[calc(100vh-110px)] xl:sticky xl:top-20 overflow-hidden shadow-xl">
        <div className="p-2 border-b border-[#222730] grid grid-cols-4 gap-1 bg-[#0F1216]">
          <button
            type="button"
            onClick={() => setRightTab('text')}
            className={`h-9 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
              rightTab === 'text' ? 'bg-[#F59E0B] text-[#0B0D10]' : 'text-[#9BA3B0] hover:text-white'
            }`}
          >
            <Type className="w-3.5 h-3.5" />
            Matn
          </button>
          <button
            type="button"
            onClick={() => setRightTab('shape')}
            className={`h-9 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
              rightTab === 'shape' ? 'bg-[#F59E0B] text-[#0B0D10]' : 'text-[#9BA3B0] hover:text-white'
            }`}
          >
            <Shapes className="w-3.5 h-3.5" />
            Shakl
          </button>
          <button
            type="button"
            onClick={() => setRightTab('bg')}
            className={`h-9 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
              rightTab === 'bg' ? 'bg-[#F59E0B] text-[#0B0D10]' : 'text-[#9BA3B0] hover:text-white'
            }`}
          >
            <Scissors className="w-3.5 h-3.5" />
            Fon
          </button>
          <button
            type="button"
            onClick={() => setRightTab('sfx')}
            className={`h-9 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
              rightTab === 'sfx' ? 'bg-[#F59E0B] text-[#0B0D10]' : 'text-[#9BA3B0] hover:text-white'
            }`}
          >
            <Volume2 className="w-3.5 h-3.5" />
            SFX
          </button>
        </div>

        {/* MATN (FREEFORM LAYERS + 500 ANIMATIONS) */}
        {rightTab === 'text' && activeSlide && (
          <div className="flex flex-col min-h-0 flex-1">
            <div className="p-3 border-b border-[#222730] space-y-2 overflow-y-auto max-h-[42%] shrink-0">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-[#C9D1DC]">
                  Matn qatlamlari ({textLayers.length})
                </span>
                <button
                  type="button"
                  onClick={() => addTextLayerAt(0.5, 0.36, 'Yangi matn', true)}
                  className="text-[11px] font-semibold text-[#F59E0B] hover:text-[#FBBF24] flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" />
                  Qo‘shish
                </button>
              </div>

              <div className="space-y-1 max-h-24 overflow-y-auto">
                {textLayers.map((tl) => {
                  const isSel = activeTextLayer?.id === tl.id;
                  return (
                    <div
                      key={tl.id}
                      onClick={() => setSelectedLayer({ type: 'text', id: tl.id })}
                      className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg cursor-pointer text-xs ${
                        isSel ? 'bg-[#F59E0B]/15 text-[#FBBF24]' : 'bg-[#191D24] text-[#C9D1DC]'
                      }`}
                    >
                      <span className="truncate flex-1">{tl.text || 'Bo‘sh matn'}</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          duplicateTextLayer(tl.id);
                        }}
                        className="p-0.5 text-[#8F98A6] hover:text-white"
                        title="Nusxalash"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteTextLayer(tl.id);
                        }}
                        className="p-0.5 text-[#8F98A6] hover:text-[#EF4444]"
                        title="O‘chirish"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
              </div>

              {activeTextLayer && (
                <>
                  <textarea
                    rows={2}
                    value={activeTextLayer.text}
                    onChange={(e) => updateTextLayer(activeTextLayer.id, { text: e.target.value })}
                    placeholder="Sarlavha matni..."
                    className="w-full px-3 py-2 bg-[#0D1014] border border-[#222730] focus:border-[#F59E0B] focus:outline-none rounded-lg text-xs text-[#E8EAED] resize-none"
                  />
                  <input
                    type="text"
                    value={activeTextLayer.subtitle || ''}
                    onChange={(e) => updateTextLayer(activeTextLayer.id, { subtitle: e.target.value })}
                    placeholder="Pastki kichik izoh (ixtiyoriy)"
                    className="w-full h-8 px-3 bg-[#0D1014] border border-[#222730] focus:border-[#F59E0B] focus:outline-none rounded-lg text-xs text-[#E8EAED]"
                  />

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <div className="flex justify-between text-[11px] text-[#8F98A6] mb-1">
                        <span>O‘lcham</span>
                        <span className="font-mono-tabular">{Math.round(activeTextLayer.fontSizeScale * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min={0.45}
                        max={2.0}
                        step={0.05}
                        value={activeTextLayer.fontSizeScale}
                        onChange={(e) =>
                          updateTextLayer(activeTextLayer.id, { fontSizeScale: Number(e.target.value) })
                        }
                        className="studio-slider w-full"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-[11px] text-[#8F98A6] mb-1">
                        <span>Burish</span>
                        <span className="font-mono-tabular">{activeTextLayer.rotation}°</span>
                      </div>
                      <input
                        type="range"
                        min={-45}
                        max={45}
                        value={activeTextLayer.rotation}
                        onChange={(e) =>
                          updateTextLayer(activeTextLayer.id, { rotation: Number(e.target.value) })
                        }
                        className="studio-slider w-full"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-[1fr_auto] gap-2.5 items-center">
                    <div>
                      <div className="flex justify-between text-[11px] text-[#8F98A6] mb-1">
                        <span>Animatsiya tezligi</span>
                        <span className="font-mono-tabular">{(activeTextLayer.animSpeed || 1).toFixed(2)}×</span>
                      </div>
                      <input
                        type="range"
                        min={0.5}
                        max={2.0}
                        step={0.05}
                        value={activeTextLayer.animSpeed || 1}
                        onChange={(e) =>
                          updateTextLayer(activeTextLayer.id, { animSpeed: Number(e.target.value) })
                        }
                        className="studio-slider w-full"
                      />
                    </div>
                    <div className="flex items-center gap-1.5 pt-3">
                      <input
                        type="color"
                        value={activeTextLayer.colorOverride || '#FFFFFF'}
                        onChange={(e) =>
                          updateTextLayer(activeTextLayer.id, { colorOverride: e.target.value })
                        }
                        title="Maxsus matn rangi"
                        className="w-7 h-7 rounded bg-transparent border border-[#2A313D] cursor-pointer"
                      />
                      {activeTextLayer.colorOverride && (
                        <button
                          type="button"
                          onClick={() => updateTextLayer(activeTextLayer.id, { colorOverride: undefined })}
                          className="text-[10px] text-[#8F98A6] hover:text-white"
                        >
                          Asl
                        </button>
                      )}
                    </div>
                  </div>
                </>
              )}

              <div className="grid grid-cols-2 gap-1.5 pt-1">
                <select
                  value={selectedStyleId}
                  onChange={(e) => {
                    setSelectedStyleId(e.target.value);
                    setVisibleAnimCount(60);
                  }}
                  className="h-8 px-2 bg-[#0D1014] border border-[#222730] rounded text-[11px] text-[#E8EAED]"
                >
                  <option value="all">25 matn turi</option>
                  {TEXT_STYLE_FAMILIES.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.name}
                    </option>
                  ))}
                </select>
                <select
                  value={selectedMotionId}
                  onChange={(e) => {
                    setSelectedMotionId(e.target.value);
                    setVisibleAnimCount(60);
                  }}
                  className="h-8 px-2 bg-[#0D1014] border border-[#222730] rounded text-[11px] text-[#E8EAED]"
                >
                  <option value="all">25 harakat</option>
                  {MOTION_ENGINES.map((mt) => (
                    <option key={mt.id} value={mt.id}>
                      {mt.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex gap-1 overflow-x-auto pb-0.5">
                {['Barchasi', 'Kino', "Paydo bo'lish", 'Zarb', "To'lqin", '3D va Kesish', 'Kinetik', 'Sevimlilar'].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setMotionCategory(cat);
                      setVisibleAnimCount(60);
                    }}
                    className={`px-2 py-1 text-[10px] font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                      motionCategory === cat
                        ? 'bg-[#F59E0B] text-[#090A0C]'
                        : 'bg-white/[0.04] text-[#9BA3B0] hover:text-white'
                    }`}
                  >
                    {cat === 'Sevimlilar' ? `Sevimli (${favoriteAnimIds.length})` : cat}
                  </button>
                ))}
              </div>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#6E7787] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={animSearch}
                  onChange={(e) => setAnimSearch(e.target.value)}
                  placeholder="500 animatsiyadan qidirish..."
                  className="w-full h-8 pl-8 pr-3 bg-[#0D1014] border border-[#222730] focus:border-[#F59E0B] focus:outline-none rounded-lg text-[11px] text-[#E8EAED]"
                />
              </div>
            </div>

            {/* Pinned Real-Engine Live Preview Monitor */}
            <AnimationLivePreview
              preset={(hoveredAnimId ? TEXT_ANIMATION_MAP.get(hoveredAnimId) : null) || activePreset}
              sampleText={activeTextLayer?.text || activeSlide?.title || 'Sado Studio'}
              animSpeed={activeTextLayer?.animSpeed || 1}
              isApplied={((hoveredAnimId || activePreset.id) === activeTextLayer?.textAnimationId)}
              isHovered={Boolean(hoveredAnimId)}
              isFavorite={favoriteAnimIds.includes(hoveredAnimId || activePreset.id)}
              onToggleFavorite={toggleFavoriteAnim}
              onApply={applyAnimationPreset}
            />

            {/* 500 Animations Visual Gallery */}
            <div className="overflow-y-auto p-2.5 flex-1">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <span className="text-[10px] font-medium text-[#8F98A6] tabular-nums">
                  {filteredAnimations.length} ta topildi
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const pool = filteredAnimations.length > 0 ? filteredAnimations : TEXT_ANIMATIONS;
                    const pick = pool[Math.floor(Math.random() * pool.length)];
                    applyAnimationPreset(pick);
                    onNotify(`#${pick.index} ${pick.name} qo‘llandi!`);
                  }}
                  className="h-7 px-3 rounded-lg bg-white/[0.05] hover:bg-[#F59E0B]/20 border border-white/[0.08] hover:border-[#F59E0B]/50 text-[10px] font-semibold text-[#FCD34D] transition-all whitespace-nowrap"
                >
                  Tasodifiy tanlash
                </button>
              </div>

              {filteredAnimations.length === 0 ? (
                <div className="py-10 text-center text-xs text-[#7E8796]">
                  Mos animatsiya topilmadi. Filtrni tozalab ko‘ring.
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {filteredAnimations.slice(0, visibleAnimCount).map((preset) => {
                    const selected = activeTextLayer?.textAnimationId === preset.id;
                    const isFav = favoriteAnimIds.includes(preset.id);
                    const st = preset.style;
                    const isGrad = st.fillType === 'gradient' || st.fillType === 'metallic';
                    const isOutline = st.fillType === 'outline';
                    const isHighlight = st.fillType === 'highlight';
                    const isNeon = st.fillType === 'neon';

                    return (
                      <div
                        key={preset.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => applyAnimationPreset(preset)}
                        onMouseEnter={() => setHoveredAnimId(preset.id)}
                        onMouseLeave={() => setHoveredAnimId(null)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            applyAnimationPreset(preset);
                          }
                        }}
                        className={`studio-anim-card relative rounded-xl p-2.5 text-left border flex flex-col justify-between min-h-[78px] cursor-pointer ${
                          selected
                            ? 'bg-[#F59E0B]/14 border-[#F59E0B] shadow-[0_0_18px_-6px_rgba(245,158,11,0.65)]'
                            : 'bg-[#0B0E14]/90 border-white/[0.07]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleFavoriteAnim(preset.id);
                          }}
                          className={`absolute top-1.5 right-1.5 p-0.5 rounded transition-colors ${
                            isFav ? 'text-[#FCD34D]' : 'text-[#5F6878] hover:text-white'
                          }`}
                          title="Sevimlilarga qo‘shish"
                        >
                          <Heart className={`w-3 h-3 ${isFav ? 'fill-current' : ''}`} />
                        </button>

                        <div className="flex items-center justify-center h-9 w-full overflow-hidden">
                          <span
                            className={`inline-block text-sm leading-none truncate px-1.5 py-0.5 rounded anim-mode-${preset.motion.mode}`}
                            style={{
                              animationDelay: `${((preset.index % 10) * -0.24).toFixed(2)}s`,
                              fontFamily: st.fontFamily,
                              fontWeight: st.fontWeight,
                              fontStyle: st.fontStyle,
                              textTransform: st.uppercase ? 'uppercase' : 'none',
                              background: isHighlight
                                ? st.bgFill
                                : isGrad
                                  ? `linear-gradient(180deg, ${st.primaryColor}, ${st.secondaryColor})`
                                  : undefined,
                              WebkitBackgroundClip: isGrad ? 'text' : undefined,
                              backgroundClip: isGrad ? 'text' : undefined,
                              color: isGrad
                                ? 'transparent'
                                : isOutline
                                  ? 'rgba(255,255,255,0.08)'
                                  : st.primaryColor,
                              WebkitTextStroke:
                                isOutline && st.strokeColor ? `1px ${st.strokeColor}` : undefined,
                              textShadow: isNeon ? `0 0 10px ${st.secondaryColor}` : undefined,
                            }}
                          >
                            Sado
                          </span>
                        </div>
                        <div className="mt-1 pt-1 border-t border-white/[0.05]">
                          <p className="text-[10px] font-semibold text-[#E2E8F0] truncate">
                            {st.name}
                          </p>
                          <div className="flex items-center justify-between gap-1 text-[10px] text-[#7E8796]">
                            <span className="truncate">{preset.motion.name}</span>
                            <span className="font-mono-tabular shrink-0">
                              {String(preset.index).padStart(3, '0')}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {filteredAnimations.length > visibleAnimCount && (
                <button
                  type="button"
                  onClick={() => setVisibleAnimCount((c) => c + 100)}
                  className="w-full mt-2.5 py-2.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-xs font-medium text-[#FCD34D] transition-colors"
                >
                  Yana yuklash ({filteredAnimations.length - visibleAnimCount} ta qoldi)
                </button>
              )}
            </div>
          </div>
        )}

        {/* SHAKL (12 VECTOR SHAPES + FULL STYLING & ANIMATIONS) */}
        {rightTab === 'shape' && activeSlide && (
          <div className="p-3.5 space-y-4 overflow-y-auto flex-1">
            <div>
              <h3 className="text-xs font-semibold text-[#C9D1DC] mb-2">Shakl qo‘shish</h3>
              <div className="grid grid-cols-3 gap-1.5">
                {SHAPE_GALLERY.map((sp) => (
                  <button
                    key={sp.kind}
                    type="button"
                    onClick={() => addShape(sp)}
                    className="h-11 rounded-lg bg-[#191D24] hover:bg-[#232934] border border-[#252C38] hover:border-[#F59E0B]/60 text-[11px] font-medium text-[#E8EAED] transition-all flex items-center justify-center"
                  >
                    {sp.label}
                  </button>
                ))}
              </div>
            </div>

            {shapeLayers.length > 0 && (
              <div className="space-y-1.5 pt-2 border-t border-[#222730]">
                <span className="text-[11px] font-semibold text-[#C9D1DC]">
                  Slayddagi shakllar ({shapeLayers.length})
                </span>
                {shapeLayers.map((s) => (
                  <div
                    key={s.id}
                    onClick={() => setSelectedLayer({ type: 'shape', id: s.id })}
                    className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg cursor-pointer text-xs ${
                      activeShapeLayer?.id === s.id
                        ? 'bg-[#F59E0B]/15 text-[#FBBF24]'
                        : 'bg-[#191D24] text-[#C9D1DC]'
                    }`}
                  >
                    <span className="truncate">{s.name}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteShapeLayer(s.id);
                      }}
                      className="text-[#8F98A6] hover:text-[#EF4444]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {activeShapeLayer && (
              <div className="space-y-3 pt-3 border-t border-[#222730]">
                <div className="grid grid-cols-3 gap-2 text-[11px]">
                  <div>
                    <span className="block text-[#8F98A6] mb-1">Rang 1</span>
                    <input
                      type="color"
                      value={activeShapeLayer.fillColor}
                      onChange={(e) => updateShapeLayer(activeShapeLayer.id, { fillColor: e.target.value })}
                      className="w-full h-8 rounded bg-transparent border border-[#2A313D] cursor-pointer"
                    />
                  </div>
                  <div>
                    <span className="block text-[#8F98A6] mb-1">Rang 2</span>
                    <input
                      type="color"
                      value={activeShapeLayer.fillColor2 || activeShapeLayer.fillColor}
                      onChange={(e) => updateShapeLayer(activeShapeLayer.id, { fillColor2: e.target.value })}
                      className="w-full h-8 rounded bg-transparent border border-[#2A313D] cursor-pointer"
                    />
                  </div>
                  <div>
                    <span className="block text-[#8F98A6] mb-1">Chegara</span>
                    <input
                      type="color"
                      value={activeShapeLayer.strokeColor}
                      onChange={(e) => updateShapeLayer(activeShapeLayer.id, { strokeColor: e.target.value })}
                      className="w-full h-8 rounded bg-transparent border border-[#2A313D] cursor-pointer"
                    />
                  </div>
                </div>

                <div>
                  <span className="block text-[11px] text-[#8F98A6] mb-1">Shakl animatsiyasi</span>
                  <select
                    value={activeShapeLayer.animation}
                    onChange={(e) =>
                      updateShapeLayer(activeShapeLayer.id, {
                        animation: e.target.value as LayerAnimationMode,
                      })
                    }
                    className="w-full h-9 px-3 bg-[#0D1014] border border-[#222730] rounded-lg text-xs text-[#E8EAED]"
                  >
                    {LAYER_ANIM_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <div className="flex justify-between text-[11px] text-[#8F98A6] mb-1">
                      <span>Kenglik</span>
                      <span className="font-mono-tabular">{Math.round(activeShapeLayer.width * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.05}
                      max={0.95}
                      step={0.02}
                      value={activeShapeLayer.width}
                      onChange={(e) => updateShapeLayer(activeShapeLayer.id, { width: Number(e.target.value) })}
                      className="studio-slider w-full"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] text-[#8F98A6] mb-1">
                      <span>Balandlik</span>
                      <span className="font-mono-tabular">{Math.round(activeShapeLayer.height * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.03}
                      max={0.95}
                      step={0.02}
                      value={activeShapeLayer.height}
                      onChange={(e) => updateShapeLayer(activeShapeLayer.id, { height: Number(e.target.value) })}
                      className="studio-slider w-full"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <div className="flex justify-between text-[11px] text-[#8F98A6] mb-1">
                      <span>Shaffoflik</span>
                      <span className="font-mono-tabular">{Math.round(activeShapeLayer.opacity * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.1}
                      max={1}
                      step={0.05}
                      value={activeShapeLayer.opacity}
                      onChange={(e) => updateShapeLayer(activeShapeLayer.id, { opacity: Number(e.target.value) })}
                      className="studio-slider w-full"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] text-[#8F98A6] mb-1">
                      <span>Burish</span>
                      <span className="font-mono-tabular">{activeShapeLayer.rotation}°</span>
                    </div>
                    <input
                      type="range"
                      min={-180}
                      max={180}
                      value={activeShapeLayer.rotation}
                      onChange={(e) => updateShapeLayer(activeShapeLayer.id, { rotation: Number(e.target.value) })}
                      className="studio-slider w-full"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <div className="flex justify-between text-[11px] text-[#8F98A6] mb-1">
                      <span>Chegara qalinligi</span>
                      <span className="font-mono-tabular">{activeShapeLayer.strokeWidth}px</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={16}
                      value={activeShapeLayer.strokeWidth}
                      onChange={(e) => updateShapeLayer(activeShapeLayer.id, { strokeWidth: Number(e.target.value) })}
                      className="studio-slider w-full"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] text-[#8F98A6] mb-1">
                      <span>Nur / Soya</span>
                      <span className="font-mono-tabular">{activeShapeLayer.glowBlur}</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={45}
                      value={activeShapeLayer.glowBlur}
                      onChange={(e) => updateShapeLayer(activeShapeLayer.id, { glowBlur: Number(e.target.value) })}
                      className="studio-slider w-full"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* FON (BACKGROUND UPLOAD, CUTOUT, CROP, BLUR, FILTERS & OVERLAYS) */}
        {rightTab === 'bg' && activeSlide && (
          <div className="p-3.5 space-y-4 overflow-y-auto flex-1">
            <div className="grid grid-cols-2 gap-2">
              <input
                ref={slideImageInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    const url = URL.createObjectURL(f);
                    updateActiveSlide({ imageUrl: url });
                    onNotify('Orqa fon rasmi yuklandi!');
                  }
                  e.target.value = '';
                }}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => slideImageInputRef.current?.click()}
                className="h-10 rounded-lg bg-[#191D24] hover:bg-[#222730] border border-[#2A313D] text-xs font-medium text-[#E8EAED] flex items-center justify-center gap-1.5"
              >
                <ImagePlus className="w-4 h-4 text-[#F59E0B]" />
                Fon yuklash
              </button>
              <button
                type="button"
                onClick={() => {
                  setCutoutMode('background');
                  setCutoutSeedUrl(activeSlide.imageUrl);
                  setCutoutOpen(true);
                }}
                className="h-10 rounded-lg studio-btn-primary text-[#0B0D10] text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <Scissors className="w-4 h-4" />
                Fonni kesish
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setCutoutMode('overlay');
                setCutoutSeedUrl('');
                setCutoutOpen(true);
              }}
              className="w-full h-9 rounded-lg bg-[#191D24] hover:bg-[#222730] border border-[#10B981]/40 text-xs font-medium text-[#6EE7B7] flex items-center justify-center gap-1.5"
            >
              <ImagePlus className="w-3.5 h-3.5" />
              Kesilgan stiker / rasm qo‘shish
            </button>

            {overlayImages.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-[#222730]">
                <span className="text-[11px] font-semibold text-[#C9D1DC]">
                  Ustki kesilgan rasmlar ({overlayImages.length})
                </span>
                {overlayImages.map((im) => (
                  <div
                    key={im.id}
                    onClick={() => setSelectedLayer({ type: 'image', id: im.id })}
                    className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg cursor-pointer text-xs ${
                      activeImageLayer?.id === im.id
                        ? 'bg-[#38BDF8]/15 text-[#7DD3FC]'
                        : 'bg-[#191D24] text-[#C9D1DC]'
                    }`}
                  >
                    <span className="truncate">{im.name}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteOverlayImage(im.id);
                      }}
                      className="text-[#8F98A6] hover:text-[#EF4444]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                {activeImageLayer && (
                  <div className="space-y-2.5 pt-2">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <span className="text-[11px] text-[#8F98A6]">O‘lcham</span>
                        <input
                          type="range"
                          min={0.2}
                          max={2.0}
                          step={0.05}
                          value={activeImageLayer.scale}
                          onChange={(e) => updateOverlayImage(activeImageLayer.id, { scale: Number(e.target.value) })}
                          className="studio-slider w-full mt-1"
                        />
                      </div>
                      <div>
                        <span className="text-[11px] text-[#8F98A6]">Burish</span>
                        <input
                          type="range"
                          min={-180}
                          max={180}
                          value={activeImageLayer.rotation}
                          onChange={(e) => updateOverlayImage(activeImageLayer.id, { rotation: Number(e.target.value) })}
                          className="studio-slider w-full mt-1"
                        />
                      </div>
                    </div>
                    <select
                      value={activeImageLayer.animation}
                      onChange={(e) =>
                        updateOverlayImage(activeImageLayer.id, {
                          animation: e.target.value as LayerAnimationMode,
                        })
                      }
                      className="w-full h-8 px-2 bg-[#0D1014] border border-[#222730] rounded text-xs text-[#E8EAED]"
                    >
                      {LAYER_ANIM_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            )}

            <div className="space-y-3 pt-2 border-t border-[#222730]">
              <h3 className="text-[11px] font-semibold text-[#C9D1DC]">Orqa fon sozlamalari</h3>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <div className="flex justify-between text-[11px] text-[#8F98A6] mb-1">
                    <span>Zoom</span>
                    <span className="font-mono-tabular">{Math.round(bgSettings.zoom * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={2.2}
                    step={0.05}
                    value={bgSettings.zoom}
                    onChange={(e) => updateActiveSlide({ bgSettings: { ...bgSettings, zoom: Number(e.target.value) } })}
                    className="studio-slider w-full"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] text-[#8F98A6] mb-1">
                    <span>Xiralashtirish</span>
                    <span className="font-mono-tabular">{bgSettings.blur}px</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={22}
                    value={bgSettings.blur}
                    onChange={(e) => updateActiveSlide({ bgSettings: { ...bgSettings, blur: Number(e.target.value) } })}
                    className="studio-slider w-full"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <div className="flex justify-between text-[11px] text-[#8F98A6] mb-1">
                    <span>Yorug‘lik</span>
                    <span className="font-mono-tabular">{bgSettings.brightness}%</span>
                  </div>
                  <input
                    type="range"
                    min={40}
                    max={150}
                    value={bgSettings.brightness}
                    onChange={(e) => updateActiveSlide({ bgSettings: { ...bgSettings, brightness: Number(e.target.value) } })}
                    className="studio-slider w-full"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] text-[#8F98A6] mb-1">
                    <span>Kontrast</span>
                    <span className="font-mono-tabular">{bgSettings.contrast}%</span>
                  </div>
                  <input
                    type="range"
                    min={60}
                    max={170}
                    value={bgSettings.contrast}
                    onChange={(e) => updateActiveSlide({ bgSettings: { ...bgSettings, contrast: Number(e.target.value) } })}
                    className="studio-slider w-full"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-[#8F98A6] mb-1">
                  <span>Qorong‘ilik (Matn o‘qilishi)</span>
                  <span className="font-mono-tabular">{Math.round(activeSlide.scrimOpacity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.15}
                  max={0.85}
                  step={0.05}
                  value={activeSlide.scrimOpacity}
                  onChange={(e) => updateActiveSlide({ scrimOpacity: Number(e.target.value) })}
                  className="studio-slider w-full"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-[#8F98A6] mb-1">
                  <span>Slayd davomiyligi</span>
                  <span className="font-mono-tabular">{activeSlide.durationSec}s</span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={12}
                  step={0.5}
                  value={activeSlide.durationSec}
                  onChange={(e) => updateActiveSlide({ durationSec: Number(e.target.value) })}
                  className="studio-slider w-full"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <select
                  value={activeSlide.transition}
                  onChange={(e) => updateActiveSlide({ transition: e.target.value as SlideTransition })}
                  className="h-8 px-2 bg-[#0D1014] border border-[#222730] rounded text-[11px] text-[#E8EAED]"
                >
                  <option value="fade">Fade o‘tish</option>
                  <option value="slide-left">Chapga surish</option>
                  <option value="zoom">Zoom o‘tish</option>
                  <option value="wipe">Parda ochish</option>
                  <option value="cross-blur">Blur fokus</option>
                </select>
                <select
                  value={activeSlide.kenBurns}
                  onChange={(e) => updateActiveSlide({ kenBurns: e.target.value as SlideItem['kenBurns'] })}
                  className="h-8 px-2 bg-[#0D1014] border border-[#222730] rounded text-[11px] text-[#E8EAED]"
                >
                  <option value="zoom-in">Sekin yaqinlash</option>
                  <option value="zoom-out">Sekin uzoqlash</option>
                  <option value="pan-left">Chapga pan</option>
                  <option value="pan-right">O‘ngga pan</option>
                  <option value="static">Harakatsiz</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* SFX (100 PROCEDURAL EFFECTS) */}
        {rightTab === 'sfx' && activeSlide && (
          <div className="flex flex-col min-h-0 flex-1">
            <div className="p-3 border-b border-[#222730] space-y-2.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#6E7787] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={sfxSearch}
                  onChange={(e) => setSfxSearch(e.target.value)}
                  placeholder="100 ovoz effektidan qidirish..."
                  className="w-full h-9 pl-8 pr-3 bg-[#0D1014] border border-[#222730] focus:border-[#F59E0B] focus:outline-none rounded-lg text-xs text-[#E8EAED]"
                />
              </div>
              <div className="flex gap-1 overflow-x-auto pb-1">
                {SFX_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSfxCategory(cat)}
                    className={`px-2 py-1 text-[11px] rounded transition-colors whitespace-nowrap shrink-0 ${
                      sfxCategory === cat ? 'bg-[#262C36] text-[#F59E0B]' : 'text-[#8F98A6] hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              {activeSfx && (
                <div className="pt-1 text-[11px] text-[#8F98A6] flex items-center justify-between gap-2">
                  <span className="truncate">
                    Biriktirilgan: <span className="text-[#F59E0B] font-medium">{activeSfx.name}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => updateActiveSlide({ sfxId: undefined })}
                    className="text-[#EF4444] hover:underline shrink-0"
                  >
                    Olish
                  </button>
                </div>
              )}
              <div className="flex items-center gap-2 text-[11px] text-[#8F98A6]">
                <span>SFX balandligi</span>
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={activeSlide.sfxVolume}
                  onChange={(e) => updateActiveSlide({ sfxVolume: Number(e.target.value) })}
                  className="studio-slider flex-1"
                />
                <span className="font-mono-tabular w-9 text-right">{Math.round(activeSlide.sfxVolume * 100)}%</span>
              </div>
            </div>

            <div className="overflow-y-auto p-2 divide-y divide-[#1A1F27] flex-1">
              {filteredSfx.map((sfx) => {
                const isAttached = activeSlide.sfxId === sfx.id;
                return (
                  <div
                    key={sfx.id}
                    className={`px-2.5 py-2 rounded-lg flex items-center justify-between gap-2 ${
                      isAttached ? 'bg-[#F59E0B]/12' : 'hover:bg-[#191D24]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => playSoundEffect(sfx, activeSlide.sfxVolume)}
                      className="flex items-center gap-2.5 min-w-0 text-left flex-1"
                    >
                      <span className="w-7 h-7 rounded-md bg-[#1F2530] hover:bg-[#F59E0B] hover:text-[#0B0D10] flex items-center justify-center shrink-0 transition-colors">
                        <Play className="w-3 h-3 fill-current" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#E8EAED] truncate">
                          {sfx.number}. {sfx.name}
                        </p>
                        <p className="text-[11px] text-[#8F98A6]">
                          {sfx.category} · {sfx.durationSec.toFixed(2)}s
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        updateActiveSlide({ sfxId: sfx.id });
                        playSoundEffect(sfx, activeSlide.sfxVolume);
                        onNotify(`"${sfx.name}" ${safeIdx + 1}-slaydga qo‘shildi.`);
                      }}
                      className={`px-2.5 py-1 text-[11px] font-medium rounded shrink-0 whitespace-nowrap ${
                        isAttached
                          ? 'bg-[#F59E0B] text-[#0B0D10]'
                          : 'bg-[#1F2530] hover:bg-[#2B3342] text-[#E8EAED]'
                      }`}
                    >
                      {isAttached ? 'Tanlangan' : 'Qo‘yish'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </aside>

      {/* Background Cutout & Crop Modal */}
      <BackgroundCutoutModal
        open={cutoutOpen}
        initialImageUrl={cutoutSeedUrl}
        initialMode={cutoutMode}
        onClose={() => setCutoutOpen(false)}
        onApply={handleCutoutApplied}
        onNotify={onNotify}
      />
    </div>
  );
}
