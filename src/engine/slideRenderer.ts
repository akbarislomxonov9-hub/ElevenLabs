import { Muxer, ArrayBufferTarget } from 'mp4-muxer';
import { SOUND_EFFECTS } from '../data/soundEffects';
import { TEXT_ANIMATION_MAP, TEXT_ANIMATIONS } from '../data/textAnimations';
import {
  BackgroundSettings,
  DEFAULT_BG_SETTINGS,
  DspParams,
  LayerAnimationMode,
  OverlayImageLayer,
  ShapeKind,
  ShapeLayer,
  SlideItem,
  TextAnimationPreset,
  TextLayer,
  VideoAspectRatio,
} from '../types/studio';
import { buildDspChain } from './dspEngine';
import { renderSoundEffectToBuffer } from './sfxEngine';

const imageCache = new Map<string, HTMLImageElement>();

export function preloadSlideImage(url: string): Promise<HTMLImageElement | null> {
  if (!url) return Promise.resolve(null);
  const existing = imageCache.get(url);
  if (existing && existing.complete && existing.naturalWidth > 0) {
    return Promise.resolve(existing);
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    img.onload = () => {
      imageCache.set(url, img);
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function easeOutBounce(x: number): number {
  const n1 = 7.5625;
  const d1 = 2.75;
  if (x < 1 / d1) return n1 * x * x;
  if (x < 2 / d1) return n1 * (x -= 1.5 / d1) * x + 0.75;
  if (x < 2.5 / d1) return n1 * (x -= 2.25 / d1) * x + 0.9375;
  return n1 * (x -= 2.625 / d1) * x + 0.984375;
}

export function getVideoDimensions(aspect: VideoAspectRatio, quality: '720p' | '1080p'): { width: number; height: number } {
  const base = quality === '1080p' ? 1080 : 720;
  if (aspect === '9:16') return { width: Math.round((base * 9) / 16 / 2) * 2, height: base };
  if (aspect === '1:1') return { width: base, height: base };
  return { width: Math.round((base * 16) / 9 / 2) * 2, height: base };
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  w: number,
  h: number,
  progress: number,
  mode: SlideItem['kenBurns'],
  bg: BackgroundSettings
) {
  let scale = bg.zoom || 1;
  let offsetX = bg.panX * w * 0.5;
  let offsetY = bg.panY * h * 0.5;

  if (mode === 'zoom-in') scale *= 1.0 + progress * 0.14;
  else if (mode === 'zoom-out') scale *= 1.14 - progress * 0.14;
  else if (mode === 'pan-left') {
    scale *= 1.12;
    offsetX += (0.5 - progress) * w * 0.08;
  } else if (mode === 'pan-right') {
    scale *= 1.12;
    offsetX += (progress - 0.5) * w * 0.08;
  }

  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const canvasRatio = w / h;
  let drawW = w;
  let drawH = h;
  if (imgRatio > canvasRatio) {
    drawH = h * scale;
    drawW = drawH * imgRatio;
  } else {
    drawW = w * scale;
    drawH = drawW / imgRatio;
  }

  ctx.save();
  const filters = [
    bg.blur > 0.2 ? `blur(${bg.blur.toFixed(1)}px)` : '',
    `brightness(${bg.brightness}%)`,
    `contrast(${bg.contrast}%)`,
    `saturate(${bg.saturate}%)`,
  ]
    .filter(Boolean)
    .join(' ');
  if (filters) ctx.filter = filters;

  ctx.translate(w / 2 + offsetX, h / 2 + offsetY);
  if (bg.flipX) ctx.scale(-1, 1);
  ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();
}

function getLayerAnimTransform(anim: LayerAnimationMode, t: number) {
  const enter = Math.max(0, Math.min(1, t / 0.7));
  const eased = easeOutCubic(enter);
  let alpha = 1;
  let tx = 0;
  let ty = 0;
  let scale = 1;
  let rotRad = 0;

  if (anim === 'pop') {
    alpha = Math.min(1, enter * 2);
    scale = 0.25 + easeOutBack(enter) * 0.75;
  } else if (anim === 'fade-up') {
    alpha = eased;
    ty = (1 - eased) * 44;
  } else if (anim === 'slide-left') {
    alpha = eased;
    tx = (1 - eased) * 120;
  } else if (anim === 'spin') {
    alpha = eased;
    scale = 0.4 + eased * 0.6;
    rotRad = (1 - eased) * Math.PI * 1.5;
  } else if (anim === 'pulse') {
    scale = 1 + Math.sin(t * 4.5) * 0.065;
  } else if (anim === 'float') {
    ty = Math.sin(t * 2.8) * 12;
  }
  return { alpha, tx, ty, scale, rotRad };
}

function traceShapePath(ctx: CanvasRenderingContext2D, kind: ShapeKind, w: number, h: number, radius: number) {
  const hw = w / 2;
  const hh = h / 2;
  ctx.beginPath();
  switch (kind) {
    case 'rect':
      ctx.rect(-hw, -hh, w, h);
      break;
    case 'rounded':
      ctx.roundRect(-hw, -hh, w, h, Math.min(hw, hh, radius));
      break;
    case 'circle':
      ctx.ellipse(0, 0, hw, hh, 0, 0, Math.PI * 2);
      break;
    case 'triangle':
      ctx.moveTo(0, -hh);
      ctx.lineTo(hw, hh);
      ctx.lineTo(-hw, hh);
      ctx.closePath();
      break;
    case 'star': {
      const spikes = 5;
      const outer = Math.min(hw, hh);
      const inner = outer * 0.45;
      for (let i = 0; i < spikes * 2; i++) {
        const r = i % 2 === 0 ? outer : inner;
        const a = (i * Math.PI) / spikes - Math.PI / 2;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      break;
    }
    case 'heart': {
      const s = Math.min(hw, hh);
      ctx.moveTo(0, s * 0.85);
      ctx.bezierCurveTo(-s * 1.35, s * 0.1, -s * 1.05, -s * 0.95, 0, -s * 0.25);
      ctx.bezierCurveTo(s * 1.05, -s * 0.95, s * 1.35, s * 0.1, 0, s * 0.85);
      ctx.closePath();
      break;
    }
    case 'hexagon': {
      const r = Math.min(hw, hh);
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 - Math.PI / 6;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      break;
    }
    case 'arrow': {
      const head = w * 0.36;
      const shaft = hh * 0.42;
      ctx.moveTo(-hw, -shaft);
      ctx.lineTo(hw - head, -shaft);
      ctx.lineTo(hw - head, -hh);
      ctx.lineTo(hw, 0);
      ctx.lineTo(hw - head, hh);
      ctx.lineTo(hw - head, shaft);
      ctx.lineTo(-hw, shaft);
      ctx.closePath();
      break;
    }
    case 'line':
      ctx.roundRect(-hw, -Math.max(2, hh * 0.18), w, Math.max(4, hh * 0.36), 4);
      break;
    case 'frame':
      ctx.roundRect(-hw, -hh, w, h, Math.min(20, radius));
      break;
    case 'bubble': {
      const rad = Math.min(24, hh * 0.45);
      ctx.roundRect(-hw, -hh, w, h * 0.8, rad);
      ctx.moveTo(-w * 0.18, hh * 0.6);
      ctx.lineTo(-w * 0.3, hh);
      ctx.lineTo(w * 0.04, hh * 0.6);
      break;
    }
    case 'arch': {
      ctx.moveTo(-hw, hh);
      ctx.lineTo(-hw, -hh + hw * 0.9);
      ctx.quadraticCurveTo(-hw, -hh + hw * 0.25, 0, -hh);
      ctx.quadraticCurveTo(hw, -hh + hw * 0.25, hw, -hh + hw * 0.9);
      ctx.lineTo(hw, hh);
      ctx.closePath();
      break;
    }
  }
}

export function drawShapeLayer(
  ctx: CanvasRenderingContext2D,
  shape: ShapeLayer,
  cw: number,
  ch: number,
  localTime: number,
  selected: boolean
) {
  const t = localTime - (shape.startSec || 0);
  if (t < 0) return;

  const x = shape.x * cw;
  const y = shape.y * ch;
  const sw = shape.width * cw;
  const sh = shape.height * ch;
  const tr = getLayerAnimTransform(shape.animation, t);

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, shape.opacity * tr.alpha));
  ctx.translate(x + tr.tx, y + tr.ty);
  ctx.rotate((shape.rotation * Math.PI) / 180 + tr.rotRad);
  ctx.scale(tr.scale, tr.scale);

  if (shape.glowBlur > 0.5) {
    ctx.shadowColor = shape.fillColor2 || shape.strokeColor || shape.fillColor;
    ctx.shadowBlur = shape.glowBlur;
  }

  traceShapePath(ctx, shape.kind, sw, sh, shape.borderRadius);

  if (shape.kind !== 'frame') {
    if (shape.fillColor2) {
      const grad = ctx.createLinearGradient(-sw / 2, -sh / 2, sw / 2, sh / 2);
      grad.addColorStop(0, shape.fillColor);
      grad.addColorStop(1, shape.fillColor2);
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = shape.fillColor;
    }
    ctx.fill();
  }

  if (shape.strokeWidth > 0 || shape.kind === 'frame') {
    ctx.lineWidth = shape.kind === 'frame' ? Math.max(3, shape.strokeWidth) : shape.strokeWidth;
    ctx.strokeStyle = shape.strokeColor;
    ctx.stroke();
  }

  if (selected) {
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#FBBF24';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(-sw / 2 - 6, -sh / 2 - 6, sw + 12, sh + 12);
    ctx.setLineDash([]);
  }
  ctx.restore();
}

export function drawOverlayImageLayer(
  ctx: CanvasRenderingContext2D,
  layer: OverlayImageLayer,
  cw: number,
  ch: number,
  localTime: number,
  selected: boolean
) {
  const img = imageCache.get(layer.imageUrl);
  if (!img || !img.complete || img.naturalWidth === 0) return;

  const x = layer.x * cw;
  const y = layer.y * ch;
  const baseH = Math.min(cw, ch) * 0.44 * layer.scale;
  const ratio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const drawW = baseH * ratio;
  const drawH = baseH;
  const tr = getLayerAnimTransform(layer.animation, localTime);

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, layer.opacity * tr.alpha));
  ctx.translate(x + tr.tx, y + tr.ty);
  ctx.rotate((layer.rotation * Math.PI) / 180 + tr.rotRad);
  ctx.scale(tr.scale, tr.scale);

  if (layer.shadowBlur > 0) {
    ctx.shadowColor = 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = layer.shadowBlur;
    ctx.shadowOffsetY = 8;
  }

  if (layer.borderRadiusPct > 0) {
    const rad = (Math.min(drawW, drawH) * layer.borderRadiusPct) / 100;
    ctx.beginPath();
    ctx.roundRect(-drawW / 2, -drawH / 2, drawW, drawH, rad);
    ctx.clip();
  }
  ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();

  if (selected) {
    ctx.save();
    ctx.translate(x + tr.tx, y + tr.ty);
    ctx.rotate((layer.rotation * Math.PI) / 180 + tr.rotRad);
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(-drawW / 2 - 6, -drawH / 2 - 6, drawW + 12, drawH + 12);
    ctx.restore();
  }
}

function wrapTextLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];
  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push('');
      continue;
    }
    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      const candidate = `${current} ${words[i]}`;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
  }
  return lines.length > 0 ? lines : [''];
}

export function drawAnimatedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  subtitle: string,
  x: number,
  y: number,
  w: number,
  fontSize: number,
  preset: TextAnimationPreset,
  timeInSlide: number,
  slideDuration: number,
  options?: {
    rotationDeg?: number;
    opacity?: number;
    colorOverride?: string;
    selected?: boolean;
    hideWhileEditing?: boolean;
    animSpeed?: number;
  }
) {
  if (options?.hideWhileEditing) return;

  const { style, motion } = preset;
  const effSpeed = Math.max(0.35, Math.min(2.5, (preset.speedMultiplier || 1) * (options?.animSpeed || 1)));
  const enterDur = Math.min(1.15, Math.max(0.28, (slideDuration * 0.3) / effSpeed));
  const rawEnter = Math.max(0, Math.min(1, timeInSlide / enterDur));
  const enter = easeOutCubic(rawEnter);
  const exitDur = Math.min(0.4, slideDuration * 0.14);
  const exitAlpha = timeInSlide > slideDuration - exitDur ? Math.max(0, (slideDuration - timeInSlide) / exitDur) : 1;

  const displayText = style.uppercase ? text.toUpperCase() : text;
  const fontStr = `${style.fontStyle} ${style.fontWeight} ${fontSize}px ${style.fontFamily}`;

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = fontStr;

  let alpha = exitAlpha * (options?.opacity ?? 1);
  let tx = 0;
  let ty = 0;
  let scaleX = 1;
  let scaleY = 1;
  let rot = ((options?.rotationDeg || 0) * Math.PI) / 180;
  let skewX = 0;
  let blurPx = 0;
  let trackingBonus = 0;
  let visibleChars = displayText.length;

  switch (motion.mode) {
    case 'fade-up':
      alpha *= enter;
      ty = (1 - enter) * fontSize * 0.85;
      break;
    case 'fade-down':
      alpha *= enter;
      ty = -(1 - enter) * fontSize * 0.85;
      break;
    case 'slide-left':
      alpha *= enter;
      tx = -(1 - enter) * w * 0.2;
      break;
    case 'slide-right':
      alpha *= enter;
      tx = (1 - enter) * w * 0.2;
      break;
    case 'typewriter':
      visibleChars = Math.max(1, Math.floor(rawEnter * displayText.length));
      break;
    case 'zoom-punch': {
      const b = easeOutBack(rawEnter);
      alpha *= Math.min(1, rawEnter * 2.2);
      scaleX = 0.45 + b * 0.55;
      scaleY = scaleX;
      break;
    }
    case 'zoom-out-settle':
      alpha *= enter;
      scaleX = 1.65 - enter * 0.65;
      scaleY = scaleX;
      break;
    case 'elastic-pop': {
      const e = easeOutBack(rawEnter);
      alpha *= Math.min(1, rawEnter * 2.4);
      scaleX = 0.2 + e * 0.8;
      scaleY = 0.2 + e * 0.8;
      break;
    }
    case 'blur-focus':
      alpha *= enter;
      blurPx = (1 - enter) * 14;
      scaleX = 1.08 - enter * 0.08;
      scaleY = scaleX;
      break;
    case 'flip-x':
      alpha *= Math.min(1, rawEnter * 2);
      scaleY = Math.max(0.05, enter);
      break;
    case 'flip-y':
      alpha *= Math.min(1, rawEnter * 2);
      scaleX = Math.max(0.05, enter);
      break;
    case 'skew-drift':
      alpha *= enter;
      tx = (1 - enter) * w * 0.14;
      skewX = (1 - enter) * -0.45;
      break;
    case 'rotate-in':
      alpha *= enter;
      rot += (1 - enter) * -0.26;
      scaleX = 0.72 + enter * 0.28;
      scaleY = scaleX;
      break;
    case 'bounce-drop': {
      const b = easeOutBounce(rawEnter);
      alpha *= Math.min(1, rawEnter * 3);
      ty = -(1 - b) * fontSize * 1.6;
      break;
    }
    case 'tracking-expand':
      alpha *= enter;
      trackingBonus = (1 - enter) * fontSize * 0.35;
      break;
    case 'curtain-split':
      alpha *= Math.min(1, rawEnter * 1.8);
      break;
    case 'glitch-slice':
      alpha *= Math.min(1, rawEnter * 2.5);
      if (rawEnter < 0.85) {
        tx = Math.sin(timeInSlide * 65) * (1 - rawEnter) * 20;
      }
      break;
    case 'shutter-lines':
      alpha *= Math.min(1, rawEnter * 2);
      break;
    case 'spiral-in':
      alpha *= Math.min(1, rawEnter * 2.2);
      rot += (1 - enter) * Math.PI * 1.15;
      scaleX = 0.25 + enter * 0.75;
      scaleY = scaleX;
      break;
    case 'neon-flicker': {
      // Realistic ignition flicker pattern followed by steady luminous glow
      if (rawEnter < 0.92) {
        const flick = Math.sin(timeInSlide * 58) * Math.cos(timeInSlide * 37);
        alpha *= flick > -0.25 ? 0.98 : 0.18;
      } else {
        alpha *= 0.94 + Math.sin(timeInSlide * 6) * 0.06;
      }
      break;
    }
    case 'light-sweep':
      alpha *= Math.min(1, rawEnter * 1.7);
      ty = (1 - enter) * fontSize * 0.32;
      break;
    case 'domino-fall':
      alpha *= Math.min(1, rawEnter * 2.1);
      break;
    case 'heartbeat-pulse': {
      alpha *= enter;
      const cycle = (timeInSlide * 1.25) % 1;
      const beat1 = Math.exp(-Math.pow((cycle - 0.16) / 0.075, 2)) * 0.16;
      const beat2 = Math.exp(-Math.pow((cycle - 0.34) / 0.085, 2)) * 0.11;
      scaleX = 0.85 + enter * 0.15 + beat1 + beat2;
      scaleY = scaleX;
      break;
    }
    default:
      alpha *= enter;
  }

  // Continuous living ambient motion per preset (subtle after settle)
  const settleAmt = Math.min(1, rawEnter * 1.4);
  let glowBoost = 0;
  if (preset.ambientMode === 'float') {
    ty += Math.sin(timeInSlide * 2.6 + preset.index * 0.3) * fontSize * 0.1 * settleAmt;
  } else if (preset.ambientMode === 'breathe') {
    const br = Math.sin(timeInSlide * 2.3 + preset.index * 0.2) * 0.038 * settleAmt;
    scaleX *= 1 + br;
    scaleY *= 1 + br;
  } else if (preset.ambientMode === 'sway') {
    rot += Math.sin(timeInSlide * 2.1 + preset.index * 0.4) * 0.032 * settleAmt;
  } else if (preset.ambientMode === 'glow-pulse') {
    glowBoost = (0.5 + 0.5 * Math.sin(timeInSlide * 4.2 + preset.index * 0.25)) * 18;
  }

  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.translate(x + tx, y + ty);
  if (rot !== 0) ctx.rotate(rot);
  if (skewX !== 0) ctx.transform(1, 0, skewX, 1, 0, 0);
  ctx.scale(scaleX, scaleY);
  if (blurPx > 0.2) {
    ctx.filter = `blur(${blurPx.toFixed(1)}px)`;
  }

  if (motion.mode === 'curtain-split') {
    const clipW = w * enter;
    ctx.beginPath();
    ctx.rect(-clipW / 2, -fontSize * 3.5, clipW, fontSize * 7);
    ctx.clip();
  }

  if (motion.mode === 'shutter-lines') {
    const clipH = fontSize * 4.5 * enter;
    ctx.beginPath();
    ctx.rect(-w / 2, -clipH / 2, w, clipH);
    ctx.clip();
  }

  const activeText = motion.mode === 'typewriter' ? displayText.slice(0, visibleChars) : displayText;
  const maxTextW = w * 0.84;
  const lines = wrapTextLines(ctx, activeText, maxTextW);
  const lineH = fontSize * 1.18;
  const totalH = lines.length * lineH;
  const maxLineW = Math.max(...lines.map((l) => ctx.measureText(l).width), fontSize * 2.0);

  // Background highlight box
  if (style.bgFill) {
    const padX = fontSize * 0.48;
    const padY = fontSize * 0.26;
    ctx.fillStyle = style.bgFill;
    ctx.beginPath();
    ctx.roundRect(-maxLineW / 2 - padX, -totalH / 2 - padY, maxLineW + padX * 2, totalH + padY * 2, 10);
    ctx.fill();
  }

  // Accent frames/bars
  if (style.accentRule === 'frame') {
    ctx.strokeStyle = options?.colorOverride || style.secondaryColor;
    ctx.lineWidth = Math.max(1.5, fontSize * 0.045);
    ctx.strokeRect(-maxLineW / 2 - fontSize * 0.5, -totalH / 2 - fontSize * 0.32, maxLineW + fontSize * 1.0, totalH + fontSize * 0.64);
  } else if (style.accentRule === 'bracket') {
    const bw = maxLineW / 2 + fontSize * 0.45;
    const bh = totalH / 2 + fontSize * 0.3;
    ctx.strokeStyle = options?.colorOverride || style.secondaryColor;
    ctx.lineWidth = Math.max(2, fontSize * 0.05);
    ctx.beginPath();
    ctx.moveTo(-bw + 16, -bh);
    ctx.lineTo(-bw, -bh);
    ctx.lineTo(-bw, bh);
    ctx.lineTo(-bw + 16, bh);
    ctx.moveTo(bw - 16, -bh);
    ctx.lineTo(bw, -bh);
    ctx.lineTo(bw, bh);
    ctx.lineTo(bw - 16, bh);
    ctx.stroke();
  } else if (style.accentRule === 'bars') {
    ctx.fillStyle = options?.colorOverride || style.secondaryColor;
    const barW = Math.min(maxLineW * 0.55, w * 0.22);
    ctx.fillRect(-barW / 2, -totalH / 2 - fontSize * 0.4, barW, Math.max(2, fontSize * 0.06));
    ctx.fillRect(-barW / 2, totalH / 2 + fontSize * 0.34, barW, Math.max(2, fontSize * 0.06));
  } else if (style.accentRule === 'underline') {
    ctx.fillStyle = options?.colorOverride || style.secondaryColor;
    const uw = maxLineW * Math.min(1, enter * 1.15);
    ctx.fillRect(-uw / 2, totalH / 2 + fontSize * 0.14, uw, Math.max(3, fontSize * 0.07));
  }

  // Fill style
  if (options?.colorOverride) {
    ctx.fillStyle = options.colorOverride;
  } else if (style.fillType === 'gradient' || style.fillType === 'metallic') {
    const grad = ctx.createLinearGradient(0, -totalH / 2, 0, totalH / 2);
    grad.addColorStop(0, style.primaryColor);
    if (style.fillType === 'metallic') {
      grad.addColorStop(0.48, '#FFFFFF');
      grad.addColorStop(0.55, style.secondaryColor);
    }
    grad.addColorStop(1, style.secondaryColor);
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = style.primaryColor;
  }

  if (style.shadowColor && (style.shadowBlur || glowBoost > 0)) {
    ctx.shadowColor = style.fillType === 'neon' || glowBoost > 0 ? style.secondaryColor : style.shadowColor;
    ctx.shadowBlur = (style.shadowBlur || 0) + glowBoost;
    ctx.shadowOffsetY = style.fillType === 'neon' ? 0 : 4;
  }

  const useCharEngine =
    motion.mode === 'wave-chars' ||
    motion.mode === 'scatter-gather' ||
    motion.mode === 'spiral-in' ||
    motion.mode === 'domino-fall' ||
    trackingBonus > 0.5;

  lines.forEach((line, lIdx) => {
    const ly = -totalH / 2 + lineH * (lIdx + 0.5);
    if (useCharEngine) {
      const chars = [...line];
      const step = fontSize * 0.58 + style.letterSpacing + trackingBonus;
      const startX = -((chars.length - 1) * step) / 2;
      const staggerSec = (preset.staggerMs || 40) / 1000;
      chars.forEach((ch, cIdx) => {
        const charDelay = cIdx * staggerSec * 0.7;
        const cRaw = Math.max(0, Math.min(1, (timeInSlide - charDelay) / Math.max(0.2, enterDur * 0.85)));
        const cEase = easeOutCubic(cRaw);
        let cx = startX + cIdx * step;
        let cy = ly;
        let charRot = 0;

        if (motion.mode === 'wave-chars') {
          cy += Math.sin(timeInSlide * 6.2 + cIdx * 0.65) * (fontSize * 0.16) * (0.35 + 0.65 * (1 - enter));
        } else if (motion.mode === 'scatter-gather') {
          const seed = Math.sin((cIdx + 1) * 19.3 + lIdx * 7.1);
          const seed2 = Math.cos((cIdx + 1) * 13.7 + lIdx * 5.9);
          cx += seed * w * 0.2 * (1 - cEase);
          cy += seed2 * fontSize * 2.2 * (1 - cEase);
          charRot = seed * 0.8 * (1 - cEase);
        } else if (motion.mode === 'spiral-in') {
          const angle = (1 - cEase) * Math.PI * 2 + cIdx * 0.35;
          const radius = (1 - cEase) * fontSize * 1.45;
          cx += Math.cos(angle) * radius;
          cy += Math.sin(angle) * radius;
          charRot = (1 - cEase) * 1.1;
        } else if (motion.mode === 'domino-fall') {
          cy -= (1 - cEase) * fontSize * 1.2;
          charRot = (1 - cEase) * (cIdx % 2 === 0 ? -0.58 : 0.58);
        }

        ctx.save();
        ctx.translate(cx, cy);
        if (charRot !== 0) ctx.rotate(charRot);
        if (style.strokeColor && (style.fillType === 'outline' || style.fillType === 'dual')) {
          ctx.lineWidth = style.strokeWidth ?? 2;
          ctx.strokeStyle = style.strokeColor;
          ctx.strokeText(ch, 0, 0);
        }
        ctx.fillText(ch, 0, 0);
        ctx.restore();
      });
    } else {
      if (motion.mode === 'glitch-slice' && rawEnter < 0.82) {
        ctx.save();
        ctx.fillStyle = 'rgba(239,68,68,0.68)';
        ctx.fillText(line, -7 * (1 - rawEnter), ly);
        ctx.fillStyle = 'rgba(56,189,248,0.68)';
        ctx.fillText(line, 7 * (1 - rawEnter), ly);
        ctx.restore();
      }
      if (motion.mode === 'neon-flicker') {
        ctx.save();
        ctx.shadowColor = style.secondaryColor || '#F59E0B';
        ctx.shadowBlur = 22 + Math.sin(timeInSlide * 18) * 6;
        ctx.fillText(line, 0, ly);
        ctx.restore();
      }
      if (style.strokeColor && (style.fillType === 'outline' || style.fillType === 'dual')) {
        ctx.lineWidth = style.strokeWidth ?? 2;
        ctx.strokeStyle = style.strokeColor;
        ctx.strokeText(line, 0, ly);
      }
      ctx.fillText(line, 0, ly);
    }

    // Specular light-sweep sheen ribbon across text
    if ((preset.hasLightSweep || motion.mode === 'light-sweep') && rawEnter > 0.25) {
      const sweepPhase = ((timeInSlide * 0.72 + preset.index * 0.13) % 1.45) - 0.22;
      const sweepX = -maxLineW * 0.65 + sweepPhase * (maxLineW * 1.3);
      ctx.save();
      ctx.shadowBlur = 0;
      const beamGrad = ctx.createLinearGradient(sweepX - fontSize * 0.9, 0, sweepX + fontSize * 0.9, 0);
      beamGrad.addColorStop(0, 'rgba(255,255,255,0)');
      beamGrad.addColorStop(0.5, 'rgba(255,255,255,0.62)');
      beamGrad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = beamGrad;
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillRect(-maxLineW / 2 - fontSize * 0.4, ly - lineH * 0.6, maxLineW + fontSize * 0.8, lineH * 1.2);
      ctx.restore();
    }
  });

  // Subtitle
  ctx.filter = 'none';
  if (subtitle.trim()) {
    ctx.shadowBlur = 10;
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.font = `500 ${Math.max(14, Math.round(fontSize * 0.36))}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = 'rgba(241,245,249,0.92)';
    const subAlpha = Math.max(0, Math.min(1, (timeInSlide - 0.15) / 0.45)) * exitAlpha;
    ctx.globalAlpha = subAlpha * (options?.opacity ?? 1);
    const subLines = wrapTextLines(ctx, subtitle, maxTextW);
    subLines.slice(0, 2).forEach((sLine, i) => {
      ctx.fillText(sLine, 0, totalH / 2 + fontSize * 0.78 + i * fontSize * 0.48);
    });
  }

  // Interactive selection outline in studio preview
  if (options?.selected) {
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 5]);
    const boxW = Math.max(maxLineW + fontSize * 0.85, 110);
    const boxH = Math.max(totalH + fontSize * (subtitle.trim() ? 1.1 : 0.65), 60);
    ctx.strokeRect(-boxW / 2, -totalH / 2 - fontSize * 0.32, boxW, boxH);
    ctx.setLineDash([]);
    // Corner handles
    ctx.fillStyle = '#FBBF24';
    const pts = [
      [-boxW / 2, -totalH / 2 - fontSize * 0.32],
      [boxW / 2, -totalH / 2 - fontSize * 0.32],
      [-boxW / 2, -totalH / 2 - fontSize * 0.32 + boxH],
      [boxW / 2, -totalH / 2 - fontSize * 0.32 + boxH],
    ];
    pts.forEach(([px, py]) => {
      ctx.beginPath();
      ctx.arc(px, py, 5, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  ctx.restore();
}

export function getEffectiveTextLayers(slide: SlideItem): TextLayer[] {
  if (slide.textLayers && slide.textLayers.length > 0) return slide.textLayers;
  return [
    {
      id: `legacy-${slide.id}`,
      text: slide.title,
      subtitle: slide.subtitle,
      x: 0.5,
      y: slide.textPosition === 'top' ? 0.28 : slide.textPosition === 'bottom' ? 0.72 : 0.5,
      fontSizeScale: slide.fontSizeScale || 1,
      rotation: 0,
      opacity: 1,
      textAnimationId: slide.textAnimationId,
      startSec: 0,
    },
  ];
}

export interface RenderSelectionState {
  type: 'text' | 'shape' | 'image';
  id: string;
  editingTextId?: string | null;
  showGuides?: boolean;
}

export function renderSlideFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  slides: SlideItem[],
  globalTimeSec: number,
  audioLevel = 0,
  selection?: RenderSelectionState | null
) {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#0B0D10';
  ctx.fillRect(0, 0, w, h);

  if (slides.length === 0) return;

  let acc = 0;
  let activeIndex = slides.length - 1;
  let localTime = 0;

  for (let i = 0; i < slides.length; i++) {
    const dur = Math.max(1, slides[i].durationSec);
    if (globalTimeSec < acc + dur) {
      activeIndex = i;
      localTime = Math.max(0, globalTimeSec - acc);
      break;
    }
    acc += dur;
  }

  const slide = slides[activeIndex];
  const bg = slide.bgSettings || DEFAULT_BG_SETTINGS;
  const progress = Math.max(0, Math.min(1, localTime / Math.max(1, slide.durationSec)));
  const cached = imageCache.get(slide.imageUrl);

  const transDur = Math.min(0.6, slide.durationSec * 0.2);
  const transT = Math.max(0, Math.min(1, localTime / transDur));
  const transEase = easeOutCubic(transT);

  ctx.save();
  if (slide.transition === 'slide-left' && transT < 1 && activeIndex > 0) {
    ctx.translate((1 - transEase) * w * 0.35, 0);
  } else if (slide.transition === 'zoom' && transT < 1) {
    const sc = 1.08 - transEase * 0.08;
    ctx.translate(w / 2, h / 2);
    ctx.scale(sc, sc);
    ctx.translate(-w / 2, -h / 2);
  } else if (slide.transition === 'cross-blur' && transT < 1) {
    ctx.filter = `blur(${((1 - transEase) * 12).toFixed(1)}px)`;
  }

  if (slide.transition === 'wipe' && transT < 1) {
    ctx.beginPath();
    ctx.rect(0, 0, w * transEase, h);
    ctx.clip();
  }

  // Solid base background color
  ctx.fillStyle = bg.color || '#0B0D10';
  ctx.fillRect(0, 0, w, h);

  if (cached && cached.complete && cached.naturalWidth > 0) {
    drawCoverImage(ctx, cached, w, h, progress, slide.kenBurns, bg);
  } else {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#121826');
    grad.addColorStop(1, '#231D15');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  ctx.filter = 'none';

  // Color tint overlay
  if (bg.tintOpacity > 0.01) {
    ctx.save();
    ctx.globalAlpha = bg.tintOpacity;
    ctx.fillStyle = bg.tintColor || '#0B0D10';
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  // Contrast scrim
  const scrimAlpha = Math.max(0.1, Math.min(0.85, slide.scrimOpacity));
  const scrimGrad = ctx.createLinearGradient(0, 0, 0, h);
  scrimGrad.addColorStop(0, `rgba(0,0,0,${(scrimAlpha * 0.4).toFixed(2)})`);
  scrimGrad.addColorStop(0.5, `rgba(0,0,0,${(scrimAlpha * 0.55).toFixed(2)})`);
  scrimGrad.addColorStop(1, `rgba(0,0,0,${(scrimAlpha * 0.85).toFixed(2)})`);
  ctx.fillStyle = scrimGrad;
  ctx.fillRect(0, 0, w, h);

  // Shapes layer (behind text for rich motion-graphic cards!)
  (slide.shapeLayers || []).forEach((shape) => {
    const isSel = selection?.type === 'shape' && selection.id === shape.id;
    drawShapeLayer(ctx, shape, w, h, localTime, isSel);
  });

  // Cutout / overlay image layers
  (slide.overlayImages || []).forEach((imgLayer) => {
    const isSel = selection?.type === 'image' && selection.id === imgLayer.id;
    drawOverlayImageLayer(ctx, imgLayer, w, h, localTime, isSel);
  });

  // Audio-reactive bottom waveform bars
  const barCount = 36;
  const barGap = 4;
  const totalBarsW = Math.min(w * 0.48, barCount * 8);
  const startBarX = (w - totalBarsW) / 2;
  const barBaseY = h - Math.round(h * 0.055);
  ctx.fillStyle = 'rgba(245, 158, 11, 0.52)';
  for (let b = 0; b < barCount; b++) {
    const wave =
      Math.abs(Math.sin(globalTimeSec * 4.5 + b * 0.35)) * (0.28 + audioLevel * 1.15) *
      (1 - (Math.abs(b - barCount / 2) / (barCount / 2)) * 0.55);
    const bh = Math.max(3, wave * h * 0.048);
    const bw = totalBarsW / barCount - barGap;
    ctx.fillRect(startBarX + b * (bw + barGap), barBaseY - bh / 2, Math.max(2, bw), bh);
  }

  // Freeform Text Layers (all 500 animations supported per layer!)
  const layers = getEffectiveTextLayers(slide);
  layers.forEach((layer) => {
    const start = layer.startSec || 0;
    const end = layer.endSec ?? slide.durationSec;
    if (localTime < start || localTime > end) return;
    const preset = TEXT_ANIMATION_MAP.get(layer.textAnimationId) || TEXT_ANIMATIONS[0];
    const baseFont = Math.min(w, h) * 0.095 * (layer.fontSizeScale || 1);
    const isSel = selection?.type === 'text' && selection.id === layer.id;
    const isEditing = selection?.editingTextId === layer.id;
    drawAnimatedText(
      ctx,
      layer.text,
      layer.subtitle || '',
      layer.x * w,
      layer.y * h,
      w,
      Math.round(baseFont),
      preset,
      Math.max(0, localTime - start),
      Math.max(0.5, end - start),
      {
        rotationDeg: layer.rotation,
        opacity: layer.opacity,
        colorOverride: layer.colorOverride,
        selected: isSel,
        hideWhileEditing: isEditing,
        animSpeed: layer.animSpeed,
      }
    );
  });

  // Optional alignment guides when editing in studio
  if (selection?.showGuides) {
    ctx.save();
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.32)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w / 2, h);
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();
    ctx.restore();
  }

  if (slide.transition === 'fade' && transT < 1 && activeIndex > 0) {
    ctx.fillStyle = `rgba(11,13,16,${(1 - transEase).toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);
  }

  ctx.restore();
}

/**
 * Renders a crisp, isolated real-engine live preview frame for any of the 500 text animations.
 * Reuses the exact same drawAnimatedText math as the main video stage & MP4 exporter.
 */
export function renderTextAnimationPreviewFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  preset: TextAnimationPreset,
  timeSec: number,
  sampleText: string,
  animSpeed = 1
) {
  ctx.clearRect(0, 0, w, h);

  // Subtle dark studio gradient backdrop tinted softly with the preset's accent color
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.45, 6, w * 0.5, h * 0.5, w * 0.72);
  bg.addColorStop(0, 'rgba(30, 35, 48, 0.98)');
  bg.addColorStop(1, 'rgba(8, 10, 14, 1)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle moving accent glow halo matching preset secondary color
  ctx.save();
  ctx.globalAlpha = 0.14 + Math.sin(timeSec * 2.2) * 0.05;
  ctx.fillStyle = preset.style.secondaryColor || '#F59E0B';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.52, w * 0.36, h * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Faint horizontal framing grid lines
  ctx.strokeStyle = 'rgba(255,255,255,0.04)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.5);
  ctx.lineTo(w, h * 0.5);
  ctx.moveTo(w * 0.5, 0);
  ctx.lineTo(w * 0.5, h);
  ctx.stroke();

  const cycleDur = 2.8;
  const localT = timeSec % cycleDur;
  const cleanSample = (sampleText.trim() || 'Sado Studio').split('\n')[0].slice(0, 22);
  const fontSize = Math.max(18, Math.min(34, Math.round(h * 0.29 * (cleanSample.length > 14 ? 0.76 : 1))));

  drawAnimatedText(ctx, cleanSample, '', w / 2, h / 2, w, fontSize, preset, localT, cycleDur, {
    opacity: 1,
    animSpeed,
  });
}

export interface ExportVideoOptions {
  slides: SlideItem[];
  aspect: VideoAspectRatio;
  quality: '720p' | '1080p';
  fps?: number;
  voiceBuffer: AudioBuffer | null;
  dspParams: DspParams;
  onProgress: (percent: number, stage: string) => void;
}

export interface ExportVideoResult {
  blob: Blob;
  filename: string;
  mimeType: string;
  isMp4: boolean;
}

async function mixSlideAudioBuffer(
  slides: SlideItem[],
  voiceBuffer: AudioBuffer | null,
  dspParams: DspParams,
  totalDurationSec: number
): Promise<AudioBuffer> {
  const sr = 44100;
  const offline = new OfflineAudioContext(2, Math.max(sr, Math.ceil(totalDurationSec * sr)), sr);

  if (voiceBuffer) {
    const voiceSrc = offline.createBufferSource();
    voiceSrc.buffer = voiceBuffer;
    voiceSrc.playbackRate.value = Math.max(0.5, Math.min(2, dspParams.playbackRate || 1));
    const chain = buildDspChain(offline, dspParams, 1, Math.min(totalDurationSec, voiceBuffer.duration));
    voiceSrc.connect(chain.input);
    chain.output.connect(offline.destination);
    voiceSrc.start(0);
  }

  let cursor = 0;
  for (const slide of slides) {
    if (slide.sfxId) {
      const sfx = SOUND_EFFECTS.find((s) => s.id === slide.sfxId);
      if (sfx) {
        const sfxBuf = await renderSoundEffectToBuffer(sfx, slide.sfxVolume);
        const sfxSrc = offline.createBufferSource();
        sfxSrc.buffer = sfxBuf;
        const g = offline.createGain();
        g.gain.value = Math.max(0.05, Math.min(1, slide.sfxVolume));
        sfxSrc.connect(g);
        g.connect(offline.destination);
        sfxSrc.start(Math.min(totalDurationSec - 0.05, cursor + (slide.sfxOffsetSec || 0)));
      }
    }
    cursor += Math.max(1, slide.durationSec);
  }

  return offline.startRendering();
}

export async function exportSlideVideoToMp4(opts: ExportVideoOptions): Promise<ExportVideoResult> {
  const fps = opts.fps ?? 30;
  const { width, height } = getVideoDimensions(opts.aspect, opts.quality);
  const totalDurationSec = opts.slides.reduce((acc, s) => acc + Math.max(1, s.durationSec), 0);

  opts.onProgress(5, 'Rasmlar, shakllar va ovoz tayyorlanmoqda...');
  const allUrls: string[] = [];
  opts.slides.forEach((s) => {
    if (s.imageUrl) allUrls.push(s.imageUrl);
    (s.overlayImages || []).forEach((img) => allUrls.push(img.imageUrl));
  });
  await Promise.all(allUrls.map((u) => preloadSlideImage(u)));

  const mixedAudio = await mixSlideAudioBuffer(opts.slides, opts.voiceBuffer, opts.dspParams, totalDurationSec);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  const audioData = mixedAudio.getChannelData(0);
  const getLevelAt = (t: number) => {
    const idx = Math.floor(t * mixedAudio.sampleRate);
    const window = 1024;
    let sum = 0;
    for (let i = 0; i < window && idx + i < audioData.length; i++) {
      sum += Math.abs(audioData[idx + i]);
    }
    return Math.min(1, (sum / window) * 3.5);
  };

  const canUseWebCodecs = typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined';
  if (canUseWebCodecs) {
    try {
      const videoConfig: VideoEncoderConfig = {
        codec: 'avc1.42001f',
        width,
        height,
        bitrate: opts.quality === '1080p' ? 5_000_000 : 2_600_000,
        framerate: fps,
      };
      const support = await VideoEncoder.isConfigSupported(videoConfig);
      if (support.supported) {
        opts.onProgress(12, 'MP4 (H.264) kadrlar yaratilmoqda...');
        const hasAudioEncoder =
          typeof AudioEncoder !== 'undefined' && typeof AudioData !== 'undefined';
        let audioSupported = false;
        if (hasAudioEncoder) {
          const aSup = await AudioEncoder.isConfigSupported({
            codec: 'mp4a.40.2',
            numberOfChannels: 2,
            sampleRate: 44100,
            bitrate: 128_000,
          });
          audioSupported = Boolean(aSup.supported);
        }

        const muxer = new Muxer({
          target: new ArrayBufferTarget(),
          video: { codec: 'avc', width, height },
          audio: audioSupported
            ? { codec: 'aac', numberOfChannels: 2, sampleRate: 44100 }
            : undefined,
          fastStart: 'in-memory',
        });

        const videoEncoder = new VideoEncoder({
          output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
          error: (e) => {
            throw e;
          },
        });
        videoEncoder.configure(videoConfig);

        let audioEncoder: AudioEncoder | null = null;
        if (audioSupported) {
          audioEncoder = new AudioEncoder({
            output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
            error: () => {},
          });
          audioEncoder.configure({
            codec: 'mp4a.40.2',
            numberOfChannels: 2,
            sampleRate: 44100,
            bitrate: 128_000,
          });
        }

        const totalFrames = Math.ceil(totalDurationSec * fps);
        for (let frameIdx = 0; frameIdx < totalFrames; frameIdx++) {
          const timeSec = frameIdx / fps;
          renderSlideFrame(ctx, width, height, opts.slides, timeSec, getLevelAt(timeSec), null);

          const videoFrame = new VideoFrame(canvas, {
            timestamp: Math.round((frameIdx * 1_000_000) / fps),
            duration: Math.round(1_000_000 / fps),
          });
          videoEncoder.encode(videoFrame, { keyFrame: frameIdx % (fps * 2) === 0 });
          videoFrame.close();

          if (frameIdx % 4 === 0) {
            const pct = 12 + Math.round((frameIdx / totalFrames) * 72);
            opts.onProgress(pct, `MP4 kodlanmoqda (${frameIdx}/${totalFrames} kadr)...`);
            await new Promise((r) => setTimeout(r, 0));
          }
        }
        await videoEncoder.flush();

        if (audioEncoder) {
          opts.onProgress(88, 'Audio MP4 ga birlashtirilmoqda...');
          const ch0 = mixedAudio.getChannelData(0);
          const ch1 = mixedAudio.numberOfChannels > 1 ? mixedAudio.getChannelData(1) : ch0;
          const chunkSize = 4096;
          for (let pos = 0; pos < mixedAudio.length; pos += chunkSize) {
            const len = Math.min(chunkSize, mixedAudio.length - pos);
            const planar = new Float32Array(len * 2);
            planar.set(ch0.subarray(pos, pos + len), 0);
            planar.set(ch1.subarray(pos, pos + len), len);
            const audioDataChunk = new AudioData({
              format: 'f32-planar',
              sampleRate: mixedAudio.sampleRate,
              numberOfFrames: len,
              numberOfChannels: 2,
              timestamp: Math.round((pos / mixedAudio.sampleRate) * 1_000_000),
              data: planar,
            });
            audioEncoder.encode(audioDataChunk);
            audioDataChunk.close();
          }
          await audioEncoder.flush();
        }

        muxer.finalize();
        const { buffer } = muxer.target;
        opts.onProgress(100, 'MP4 tayyor!');
        return {
          blob: new Blob([buffer], { type: 'video/mp4' }),
          filename: `sado-slayd-${Date.now()}.mp4`,
          mimeType: 'video/mp4',
          isMp4: true,
        };
      }
    } catch {
      // Fall back to MediaRecorder
    }
  }

  opts.onProgress(15, 'Video real vaqtda yozilmoqda...');
  const preferredMime = ['video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(
    (m) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m)
  );
  const mimeType = preferredMime || 'video/webm';
  const isMp4 = mimeType.includes('mp4');

  const stream = canvas.captureStream(fps);
  const audioCtx = new AudioContext();
  const dest = audioCtx.createMediaStreamDestination();
  const src = audioCtx.createBufferSource();
  src.buffer = mixedAudio;
  src.connect(dest);
  dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t));

  const chunks: Blob[] = [];
  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: opts.quality === '1080p' ? 4_500_000 : 2_400_000,
  });

  return new Promise<ExportVideoResult>((resolve, reject) => {
    recorder.ondataavailable = (ev) => {
      if (ev.data.size > 0) chunks.push(ev.data);
    };
    recorder.onerror = () => {
      audioCtx.close().catch(() => {});
      reject(new Error('Videoni yozishda xatolik yuz berdi.'));
    };
    recorder.onstop = () => {
      audioCtx.close().catch(() => {});
      opts.onProgress(100, 'Video tayyor!');
      const ext = isMp4 ? 'mp4' : 'webm';
      resolve({
        blob: new Blob(chunks, { type: mimeType }),
        filename: `sado-slayd-${Date.now()}.${ext}`,
        mimeType,
        isMp4,
      });
    };

    recorder.start(250);
    src.start(0);
    const startWall = performance.now();

    const tick = () => {
      const elapsed = (performance.now() - startWall) / 1000;
      if (elapsed >= totalDurationSec) {
        renderSlideFrame(ctx, width, height, opts.slides, totalDurationSec - 0.01, 0, null);
        try {
          recorder.stop();
        } catch {
          // ignore
        }
        return;
      }
      renderSlideFrame(ctx, width, height, opts.slides, elapsed, getLevelAt(elapsed), null);
      const pct = Math.min(98, 15 + Math.round((elapsed / totalDurationSec) * 82));
      opts.onProgress(pct, `Video render qilinmoqda (${elapsed.toFixed(1)}s / ${totalDurationSec.toFixed(1)}s)...`);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}
