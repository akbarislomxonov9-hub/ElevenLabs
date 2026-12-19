import { AmbientTextMode, MotionEngine, TextAnimationPreset, TextStyleFamily } from '../types/studio';

// 25 visually distinct typographic & color style families
export const TEXT_STYLE_FAMILIES: TextStyleFamily[] = [
  { id: 's01', name: 'Oq Minimal', fontFamily: '"Plus Jakarta Sans", sans-serif', fontWeight: '700', fontStyle: 'normal', fillType: 'solid', primaryColor: '#FFFFFF', secondaryColor: '#CBD5E1', shadowColor: 'rgba(0,0,0,0.65)', shadowBlur: 16, letterSpacing: -0.5, uppercase: false, accentRule: 'none' },
  { id: 's02', name: 'Oltin Qahrabo', fontFamily: '"Playfair Display", serif', fontWeight: '700', fontStyle: 'normal', fillType: 'gradient', primaryColor: '#FDE68A', secondaryColor: '#D97706', shadowColor: 'rgba(0,0,0,0.72)', shadowBlur: 18, letterSpacing: 0.5, uppercase: false, accentRule: 'underline' },
  { id: 's03', name: 'Kino Afshon', fontFamily: '"Oswald", sans-serif', fontWeight: '700', fontStyle: 'normal', fillType: 'solid', primaryColor: '#F8FAFC', secondaryColor: '#F59E0B', shadowColor: 'rgba(0,0,0,0.8)', shadowBlur: 20, letterSpacing: 3.5, uppercase: true, accentRule: 'bars' },
  { id: 's04', name: 'Samarkand Firuza', fontFamily: '"Cinzel", serif', fontWeight: '700', fontStyle: 'normal', fillType: 'gradient', primaryColor: '#A5F3FC', secondaryColor: '#0EA5E9', shadowColor: 'rgba(0,0,0,0.75)', shadowBlur: 18, letterSpacing: 2.5, uppercase: true, accentRule: 'frame' },
  { id: 's05', name: 'Oq Qora Kontur', fontFamily: '"Oswald", sans-serif', fontWeight: '700', fontStyle: 'normal', fillType: 'outline', primaryColor: 'rgba(255,255,255,0.06)', secondaryColor: '#FFFFFF', strokeColor: '#FFFFFF', strokeWidth: 2.5, shadowColor: 'rgba(0,0,0,0.65)', shadowBlur: 12, letterSpacing: 2, uppercase: true, accentRule: 'none' },
  { id: 's06', name: 'Sariq Subtitr', fontFamily: '"Plus Jakarta Sans", sans-serif', fontWeight: '700', fontStyle: 'normal', fillType: 'highlight', primaryColor: '#0B0D10', secondaryColor: '#F59E0B', bgFill: '#F59E0B', shadowColor: 'rgba(0,0,0,0.4)', shadowBlur: 8, letterSpacing: 0, uppercase: false, accentRule: 'none' },
  { id: 's07', name: 'Qizil Zarba', fontFamily: '"Bricolage Grotesque", sans-serif', fontWeight: '700', fontStyle: 'normal', fillType: 'gradient', primaryColor: '#FECACA', secondaryColor: '#EF4444', shadowColor: 'rgba(127,29,29,0.85)', shadowBlur: 20, letterSpacing: -1, uppercase: true, accentRule: 'underline' },
  { id: 's08', name: 'Badiiy Kursiv', fontFamily: '"Fraunces", serif', fontWeight: '600', fontStyle: 'italic', fillType: 'solid', primaryColor: '#FEF3C7', secondaryColor: '#F59E0B', shadowColor: 'rgba(0,0,0,0.75)', shadowBlur: 16, letterSpacing: 0, uppercase: false, accentRule: 'none' },
  { id: 's09', name: 'Qora Shisha', fontFamily: '"Plus Jakarta Sans", sans-serif', fontWeight: '600', fontStyle: 'normal', fillType: 'highlight', primaryColor: '#F8FAFC', secondaryColor: '#38BDF8', bgFill: 'rgba(11,13,16,0.72)', shadowColor: 'rgba(0,0,0,0.5)', shadowBlur: 12, letterSpacing: 0.4, uppercase: false, accentRule: 'bracket' },
  { id: 's10', name: 'Kumush Metall', fontFamily: '"Cinzel", serif', fontWeight: '700', fontStyle: 'normal', fillType: 'metallic', primaryColor: '#FFFFFF', secondaryColor: '#64748B', shadowColor: 'rgba(0,0,0,0.8)', shadowBlur: 18, letterSpacing: 2.2, uppercase: true, accentRule: 'bars' },
  { id: 's11', name: 'Zumrad Nur', fontFamily: '"Bricolage Grotesque", sans-serif', fontWeight: '700', fontStyle: 'normal', fillType: 'neon', primaryColor: '#ECFDF5', secondaryColor: '#10B981', shadowColor: 'rgba(16,185,129,0.75)', shadowBlur: 24, letterSpacing: 0.5, uppercase: false, accentRule: 'none' },
  { id: 's12', name: 'Quyosh Botishi', fontFamily: '"Oswald", sans-serif', fontWeight: '700', fontStyle: 'normal', fillType: 'gradient', primaryColor: '#FEF08A', secondaryColor: '#F97316', shadowColor: 'rgba(0,0,0,0.7)', shadowBlur: 16, letterSpacing: 2, uppercase: true, accentRule: 'none' },
  { id: 's13', name: 'Monospace Kod', fontFamily: '"JetBrains Mono", monospace', fontWeight: '600', fontStyle: 'normal', fillType: 'highlight', primaryColor: '#F59E0B', secondaryColor: '#FDE68A', bgFill: 'rgba(18,21,26,0.88)', shadowColor: 'rgba(0,0,0,0.6)', shadowBlur: 12, letterSpacing: 0.6, uppercase: false, accentRule: 'bracket' },
  { id: 's14', name: 'Tarixiy Qog‘oz', fontFamily: '"Lora", serif', fontWeight: '700', fontStyle: 'normal', fillType: 'solid', primaryColor: '#F5E6C8', secondaryColor: '#B45309', shadowColor: 'rgba(0,0,0,0.85)', shadowBlur: 16, letterSpacing: 0.8, uppercase: false, accentRule: 'frame' },
  { id: 's15', name: 'Muz Moviy', fontFamily: '"Plus Jakarta Sans", sans-serif', fontWeight: '700', fontStyle: 'normal', fillType: 'gradient', primaryColor: '#FFFFFF', secondaryColor: '#38BDF8', shadowColor: 'rgba(3,105,161,0.75)', shadowBlur: 20, letterSpacing: -0.4, uppercase: false, accentRule: 'none' },
  { id: 's16', name: 'Oltin Ramka', fontFamily: '"Playfair Display", serif', fontWeight: '700', fontStyle: 'italic', fillType: 'dual', primaryColor: '#FFFFFF', secondaryColor: '#F59E0B', strokeColor: '#F59E0B', strokeWidth: 1.5, shadowColor: 'rgba(0,0,0,0.8)', shadowBlur: 16, letterSpacing: 0.5, uppercase: false, accentRule: 'frame' },
  { id: 's17', name: 'Oq Quti', fontFamily: '"Oswald", sans-serif', fontWeight: '700', fontStyle: 'normal', fillType: 'highlight', primaryColor: '#0B0D10', secondaryColor: '#FFFFFF', bgFill: '#F8FAFC', shadowColor: 'rgba(0,0,0,0.45)', shadowBlur: 10, letterSpacing: 1.5, uppercase: true, accentRule: 'none' },
  { id: 's18', name: 'Bronza Zar', fontFamily: '"Fraunces", serif', fontWeight: '700', fontStyle: 'normal', fillType: 'metallic', primaryColor: '#FED7AA', secondaryColor: '#92400E', shadowColor: 'rgba(0,0,0,0.85)', shadowBlur: 18, letterSpacing: 1.2, uppercase: true, accentRule: 'underline' },
  { id: 's19', name: 'Tungi Moviy', fontFamily: '"Bricolage Grotesque", sans-serif', fontWeight: '700', fontStyle: 'normal', fillType: 'neon', primaryColor: '#E0F2FE', secondaryColor: '#0EA5E9', shadowColor: 'rgba(14,165,233,0.8)', shadowBlur: 24, letterSpacing: 0.5, uppercase: false, accentRule: 'none' },
  { id: 's20', name: 'Sokin Qalam', fontFamily: '"Lora", serif', fontWeight: '500', fontStyle: 'italic', fillType: 'solid', primaryColor: '#E2E8F0', secondaryColor: '#94A3B8', shadowColor: 'rgba(0,0,0,0.75)', shadowBlur: 14, letterSpacing: 0.3, uppercase: false, accentRule: 'bars' },
  { id: 's21', name: 'Yalqin Amber', fontFamily: '"Oswald", sans-serif', fontWeight: '700', fontStyle: 'normal', fillType: 'neon', primaryColor: '#FFFBEB', secondaryColor: '#F59E0B', shadowColor: 'rgba(245,158,11,0.8)', shadowBlur: 26, letterSpacing: 2.5, uppercase: true, accentRule: 'none' },
  { id: 's22', name: 'Gazeta Sarlavha', fontFamily: '"Playfair Display", serif', fontWeight: '700', fontStyle: 'normal', fillType: 'highlight', primaryColor: '#FFFFFF', secondaryColor: '#EF4444', bgFill: 'rgba(185,28,28,0.88)', shadowColor: 'rgba(0,0,0,0.55)', shadowBlur: 12, letterSpacing: 0.8, uppercase: true, accentRule: 'none' },
  { id: 's23', name: 'Dual Kontur', fontFamily: '"Bricolage Grotesque", sans-serif', fontWeight: '700', fontStyle: 'normal', fillType: 'outline', primaryColor: 'rgba(245,158,11,0.18)', secondaryColor: '#F59E0B', strokeColor: '#F59E0B', strokeWidth: 2.5, shadowColor: 'rgba(0,0,0,0.7)', shadowBlur: 14, letterSpacing: 1.5, uppercase: true, accentRule: 'underline' },
  { id: 's24', name: 'Nafis Marvarid', fontFamily: '"Cinzel", serif', fontWeight: '600', fontStyle: 'normal', fillType: 'gradient', primaryColor: '#FFFFFF', secondaryColor: '#E2E8F0', shadowColor: 'rgba(0,0,0,0.82)', shadowBlur: 20, letterSpacing: 4, uppercase: true, accentRule: 'bars' },
  { id: 's25', name: 'Zamonaviy Pro', fontFamily: '"Plus Jakarta Sans", sans-serif', fontWeight: '700', fontStyle: 'normal', fillType: 'dual', primaryColor: '#FFFFFF', secondaryColor: '#F59E0B', strokeColor: 'rgba(0,0,0,0.45)', strokeWidth: 1, shadowColor: 'rgba(0,0,0,0.7)', shadowBlur: 18, letterSpacing: -0.6, uppercase: false, accentRule: 'underline' },
];

// 25 truly distinct mathematical motion choreography engines (expanded from 20 -> 25!)
export const MOTION_ENGINES: MotionEngine[] = [
  { id: 'm01', name: 'Yumshoq Ko‘tarilish', category: "Paydo bo'lish", mode: 'fade-up', intensity: 1.0 },
  { id: 'm02', name: 'Yuqoridan Tushish', category: "Paydo bo'lish", mode: 'fade-down', intensity: 1.0 },
  { id: 'm03', name: 'Chapdan Kirish', category: "Paydo bo'lish", mode: 'slide-left', intensity: 1.0 },
  { id: 'm04', name: 'O‘ngdan Kirish', category: "Paydo bo'lish", mode: 'slide-right', intensity: 1.0 },
  { id: 'm05', name: 'Yozuv Mashinkasi', category: 'Kinetik', mode: 'typewriter', intensity: 1.0 },
  { id: 'm06', name: 'Zoom Zarba', category: 'Zarb', mode: 'zoom-punch', intensity: 1.1 },
  { id: 'm07', name: 'Uzoqdan Joylashish', category: 'Zarb', mode: 'zoom-out-settle', intensity: 1.0 },
  { id: 'm08', name: 'Elastik Sakrash', category: 'Zarb', mode: 'elastic-pop', intensity: 1.15 },
  { id: 'm09', name: 'Xiradan Fokusga', category: "Paydo bo'lish", mode: 'blur-focus', intensity: 1.0 },
  { id: 'm10', name: '3D Vertikal Burilish', category: '3D va Kesish', mode: 'flip-x', intensity: 1.0 },
  { id: 'm11', name: '3D Gorizontal Ochilish', category: '3D va Kesish', mode: 'flip-y', intensity: 1.0 },
  { id: 'm12', name: 'Harfma-harf To‘lqin', category: "To'lqin", mode: 'wave-chars', intensity: 1.0 },
  { id: 'm13', name: 'Tarqalib Yig‘ilish', category: "To'lqin", mode: 'scatter-gather', intensity: 1.0 },
  { id: 'm14', name: 'Parda Ochilishi', category: '3D va Kesish', mode: 'curtain-split', intensity: 1.0 },
  { id: 'm15', name: 'Glitch Kesim', category: '3D va Kesish', mode: 'glitch-slice', intensity: 1.1 },
  { id: 'm16', name: 'Qiya Sirpanish', category: 'Kinetik', mode: 'skew-drift', intensity: 1.0 },
  { id: 'm17', name: 'Aylanib Kelish', category: 'Kinetik', mode: 'rotate-in', intensity: 1.0 },
  { id: 'm18', name: 'Zatvor Chiziqlar', category: '3D va Kesish', mode: 'shutter-lines', intensity: 1.0 },
  { id: 'm19', name: 'Tushib Sakrash', category: 'Zarb', mode: 'bounce-drop', intensity: 1.1 },
  { id: 'm20', name: 'Harf Oralig‘i Kengayish', category: 'Kinetik', mode: 'tracking-expand', intensity: 1.0 },
  { id: 'm21', name: 'Spiral Kirish', category: 'Kino', mode: 'spiral-in', intensity: 1.15 },
  { id: 'm22', name: 'Neon Chaqnash', category: 'Kino', mode: 'neon-flicker', intensity: 1.1 },
  { id: 'm23', name: 'Yorug‘lik Nuri', category: 'Kino', mode: 'light-sweep', intensity: 1.05 },
  { id: 'm24', name: 'Domino Qulash', category: "To'lqin", mode: 'domino-fall', intensity: 1.1 },
  { id: 'm25', name: 'Yurak Urishi', category: 'Zarb', mode: 'heartbeat-pulse', intensity: 1.15 },
];

const AMBIENT_MODES: AmbientTextMode[] = ['float', 'breathe', 'shimmer', 'glow-pulse', 'sway', 'none'];

const AMBIENT_LABELS: Record<AmbientTextMode, string> = {
  float: 'Suzuvchi',
  breathe: 'Nafas oluvchi',
  shimmer: 'Yaltiroq',
  'glow-pulse': 'Nurli puls',
  sway: 'Mayin tebranish',
  none: 'Sokin',
};

export function getAmbientLabel(mode: AmbientTextMode): string {
  return AMBIENT_LABELS[mode];
}

// 500 genuinely unique combinations (anim-1 .. anim-500)
// Each style gets 20 curated engines rotated across ALL 25 motion engines
// PLUS unique ambient loop, speed multiplier, stagger timing, and light-sweep sheen
export const TEXT_ANIMATIONS: TextAnimationPreset[] = Array.from({ length: 500 }, (_, i) => {
  const index = i + 1;
  const sIdx = Math.floor(i / 20); // 0..24
  const slot = i % 20; // 0..19
  const style = TEXT_STYLE_FAMILIES[sIdx];
  // Rotate across all 25 motion engines so every engine appears 20 times across the 500 presets
  const mIdx = (slot + sIdx * 5) % MOTION_ENGINES.length;
  const motion = MOTION_ENGINES[mIdx];

  // Unique continuous ambient behavior & kinetic tuning per preset
  const ambientMode = AMBIENT_MODES[(sIdx + slot * 2) % AMBIENT_MODES.length];
  const speedMultiplier = Number((0.82 + ((sIdx * 3 + slot * 7) % 11) * 0.045).toFixed(2));
  const staggerMs = 24 + ((sIdx * 11 + slot * 17) % 60);
  const hasLightSweep =
    motion.mode === 'light-sweep' ||
    ambientMode === 'shimmer' ||
    style.fillType === 'metallic' ||
    (index % 7 === 0);

  const name = `${style.name} · ${motion.name}`;
  return {
    id: `anim-${index}`,
    index,
    name,
    styleId: style.id,
    motionId: motion.id,
    style,
    motion,
    ambientMode,
    speedMultiplier,
    staggerMs,
    hasLightSweep,
    searchKey: `${index} ${style.name} ${motion.name} ${motion.category} ${AMBIENT_LABELS[ambientMode]}`.toLowerCase(),
  };
});

export const TEXT_ANIMATION_MAP = new Map<string, TextAnimationPreset>(
  TEXT_ANIMATIONS.map((a) => [a.id, a])
);
