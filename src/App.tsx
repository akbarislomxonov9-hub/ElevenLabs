/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import {
  AudioLines,
  Clapperboard,
  Film,
  Mic,
  SlidersHorizontal,
  Volume2,
} from 'lucide-react';
import { AmbientStage } from './components/AmbientStage';
import { AudioEditorStudio } from './components/AudioEditorStudio';
import { ExportModal } from './components/ExportModal';
import { SlideVideoStudio } from './components/SlideVideoStudio';
import { TtsStudio } from './components/TtsStudio';
import { VideoExtractorStudio } from './components/VideoExtractorStudio';
import { VoiceCloneStudio } from './components/VoiceCloneStudio';
import {
  DEFAULT_DSP_PARAMS,
  DspParams,
  SlideItem,
  VideoAspectRatio,
  VoiceProfile,
  WorkspaceTab,
} from './types/studio';

const STARTER_SLIDES: SlideItem[] = [
  {
    id: 'starter-1',
    title: 'Samarqand Ruhi',
    subtitle: 'Qadimiy gumbazlar va abadiy sado',
    imageUrl: '/src/assets/images/slide_samarkand_dusk_1797671492750.jpg',
    fallbackGradient: 'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)',
    durationSec: 4.5,
    transition: 'fade',
    textAnimationId: 'anim-21',
    textPosition: 'center',
    fontSizeScale: 1.05,
    kenBurns: 'zoom-in',
    scrimOpacity: 0.48,
    sfxId: 'sfx-2-1',
    sfxVolume: 0.65,
    sfxOffsetSec: 0,
    shapeLayers: [
      {
        id: 'shp-s1-frame',
        kind: 'frame',
        name: 'Oltin Ramka',
        x: 0.5,
        y: 0.5,
        width: 0.84,
        height: 0.72,
        rotation: 0,
        fillColor: 'transparent',
        strokeColor: '#F59E0B',
        strokeWidth: 3,
        opacity: 0.55,
        borderRadius: 18,
        glowBlur: 18,
        animation: 'fade-up',
        startSec: 0,
      },
    ],
    textLayers: [
      {
        id: 'txt-s1-main',
        text: 'Samarqand Ruhi',
        subtitle: 'Qadimiy gumbazlar va abadiy sado',
        x: 0.5,
        y: 0.5,
        fontSizeScale: 1.08,
        rotation: 0,
        opacity: 1,
        textAnimationId: 'anim-21',
        startSec: 0,
      },
    ],
  },
  {
    id: 'starter-2',
    title: 'Tiniq Studiya Ovozi',
    subtitle: '100 ta tahrirlash vositasi va 50 ta filtr',
    imageUrl: '/src/assets/images/slide_studio_mic_1797671492618.jpg',
    fallbackGradient: 'linear-gradient(135deg, #111827 0%, #1C1917 100%)',
    durationSec: 4,
    transition: 'slide-left',
    textAnimationId: 'anim-46',
    textPosition: 'bottom',
    fontSizeScale: 0.95,
    kenBurns: 'pan-right',
    scrimOpacity: 0.5,
    sfxId: 'sfx-1-1',
    sfxVolume: 0.6,
    sfxOffsetSec: 0,
    shapeLayers: [
      {
        id: 'shp-s2-card',
        kind: 'rounded',
        name: 'Pastki Karta',
        x: 0.5,
        y: 0.7,
        width: 0.68,
        height: 0.28,
        rotation: 0,
        fillColor: '#0B0D10',
        fillColor2: '#1A1F28',
        strokeColor: '#F59E0B',
        strokeWidth: 2,
        opacity: 0.72,
        borderRadius: 20,
        glowBlur: 12,
        animation: 'pop',
        startSec: 0,
      },
    ],
    textLayers: [
      {
        id: 'txt-s2-main',
        text: 'Tiniq Studiya Ovozi',
        subtitle: '100 ta vosita va 50 ta tiniq filtr',
        x: 0.5,
        y: 0.69,
        fontSizeScale: 0.92,
        rotation: 0,
        opacity: 1,
        textAnimationId: 'anim-46',
        startSec: 0,
      },
    ],
  },
  {
    id: 'starter-3',
    title: 'Baland Cho‘qqilar',
    subtitle: 'Har bir kadrda professional harakat',
    imageUrl: '/src/assets/images/slide_mountain_dawn_1797671492890.jpg',
    fallbackGradient: 'linear-gradient(135deg, #0F172A 0%, #334155 100%)',
    durationSec: 4,
    transition: 'zoom',
    textAnimationId: 'anim-68',
    textPosition: 'center',
    fontSizeScale: 1.0,
    kenBurns: 'zoom-out',
    scrimOpacity: 0.45,
    sfxId: 'sfx-3-1',
    sfxVolume: 0.55,
    sfxOffsetSec: 0,
    shapeLayers: [],
    textLayers: [
      {
        id: 'txt-s3-main',
        text: 'Baland Cho‘qqilar',
        subtitle: 'Har bir kadrda professional harakat',
        x: 0.5,
        y: 0.5,
        fontSizeScale: 1.0,
        rotation: 0,
        opacity: 1,
        textAnimationId: 'anim-68',
        startSec: 0,
      },
    ],
  },
  {
    id: 'starter-4',
    title: 'Sado Studio',
    subtitle: 'Ovoz, matn va MP4 slayd video bir joyda',
    imageUrl: '/src/assets/images/slide_abstract_soundwave_1797671492839.jpg',
    fallbackGradient: 'linear-gradient(135deg, #090D16 0%, #1F1A12 100%)',
    durationSec: 4,
    transition: 'cross-blur',
    textAnimationId: 'anim-189',
    textPosition: 'center',
    fontSizeScale: 1.1,
    kenBurns: 'zoom-in',
    scrimOpacity: 0.48,
    sfxId: 'sfx-10-1',
    sfxVolume: 0.5,
    sfxOffsetSec: 0,
    shapeLayers: [],
    textLayers: [
      {
        id: 'txt-s4-main',
        text: 'Sado Studio',
        subtitle: 'Ovoz, matn va MP4 slayd video bir joyda',
        x: 0.5,
        y: 0.5,
        fontSizeScale: 1.12,
        rotation: 0,
        opacity: 1,
        textAnimationId: 'anim-189',
        startSec: 0,
      },
    ],
  },
];

const DEFAULT_SCRIPT =
  "[xursand] Assalomu alaykum! Sado Studio'ga xush kelibsiz. [sirli] Matn ichida qavs yozsangiz, ellikta fazilat tegidan eng mosini o'zi chiqaradi. [jiddiy] Ovozingizni tahrirlang, tiniq filtrlar qo'shing [motivatsion] va bir zumda professional MP4 slayd video yarating!";

const STORAGE_KEYS = {
  script: 'sado_script_v1',
  profiles: 'sado_voice_profiles_v1',
  activeProfile: 'sado_active_profile_v1',
};

const NAV_ITEMS: { id: WorkspaceTab; label: string; desc: string; icon: typeof Volume2; stat: string }[] = [
  { id: 'tts', label: 'Matn-Ovoz', desc: '50 fazilat tegi · AI-siz', icon: Volume2, stat: '50 teg' },
  { id: 'voice', label: 'Ovoz Nusxa', desc: 'Shaxsiy ovoz tahlili', icon: Mic, stat: '4 matn' },
  { id: 'editor', label: 'Audio Tahrir', desc: 'CapCut to‘lqin muharrir', icon: SlidersHorizontal, stat: '100 vosita' },
  { id: 'extractor', label: 'Videodan Audio', desc: 'Ajratish · 50 filtr', icon: Film, stat: '50 filtr' },
  { id: 'video', label: 'Slayd Video', desc: 'Shakllar · Kesish · MP4', icon: Clapperboard, stat: '500 anim.' },
];

const ACOUSTIC_HEIGHTS = [24, 52, 86, 40, 96, 68, 34, 88, 60, 44, 92, 58, 30, 74, 48, 82, 36, 64];

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('tts');

  const [script, setScript] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.script) || DEFAULT_SCRIPT;
    } catch {
      return DEFAULT_SCRIPT;
    }
  });

  const [voiceProfiles, setVoiceProfiles] = useState<VoiceProfile[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.profiles);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [activeVoiceProfileId, setActiveVoiceProfileId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.activeProfile) || null;
    } catch {
      return null;
    }
  });

  const [sharedAudioBuffer, setSharedAudioBuffer] = useState<AudioBuffer | null>(null);
  const [sharedAudioName, setSharedAudioName] = useState<string>('');
  const [dspParams, setDspParams] = useState<DspParams>({ ...DEFAULT_DSP_PARAMS });
  const [activeFilterId, setActiveFilterId] = useState<string | null>(null);

  const [slides, setSlides] = useState<SlideItem[]>(STARTER_SLIDES);
  const [aspect, setAspect] = useState<VideoAspectRatio>('16:9');
  const [exportOpen, setExportOpen] = useState(false);

  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.script, script);
    } catch {
      // ignore
    }
  }, [script]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.profiles, JSON.stringify(voiceProfiles));
    } catch {
      // ignore
    }
  }, [voiceProfiles]);

  useEffect(() => {
    try {
      if (activeVoiceProfileId) {
        localStorage.setItem(STORAGE_KEYS.activeProfile, activeVoiceProfileId);
      } else {
        localStorage.removeItem(STORAGE_KEYS.activeProfile);
      }
    } catch {
      // ignore
    }
  }, [activeVoiceProfileId]);

  const notify = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  const handleSendAudioToEditor = (buffer: AudioBuffer, name: string) => {
    setSharedAudioBuffer(buffer);
    setSharedAudioName(name);
    setActiveTab('editor');
    notify(`"${name}" Audio Tahrir bo‘limiga yuborildi.`);
  };

  const handleSendAudioToVideo = (buffer: AudioBuffer, name: string) => {
    setSharedAudioBuffer(buffer);
    setSharedAudioName(name);
    setActiveTab('video');
    notify(`"${name}" Slayd Video ovoz yo‘lagiga qo‘yildi.`);
  };

  const handleAddVoiceProfile = (profile: VoiceProfile, buffer: AudioBuffer) => {
    setVoiceProfiles((prev) => [profile, ...prev]);
    setActiveVoiceProfileId(profile.id);
    setSharedAudioBuffer(buffer);
    setSharedAudioName(profile.name);
    setDspParams((prev) => ({ ...prev, ...profile.eqProfile }));
  };

  const handleDeleteVoiceProfile = (id: string) => {
    setVoiceProfiles((prev) => prev.filter((p) => p.id !== id));
    if (activeVoiceProfileId === id) setActiveVoiceProfileId(null);
    notify('Ovoz profili o‘chirildi.');
  };

  return (
    <div className="min-h-screen studio-stage-glow text-[#F3F5F8] flex flex-col relative">
      {/* Living ambient aurora, particles & flowing soundwave backdrop */}
      <AmbientStage />

      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 h-16 bg-[#06080B]/78 backdrop-blur-2xl border-b border-white/[0.08] px-4 sm:px-6 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand wordmark */}
        <button
          type="button"
          onClick={() => setActiveTab('tts')}
          className="font-display text-lg font-bold tracking-tight text-white hover:text-[#FCD34D] transition-colors whitespace-nowrap shrink-0"
        >
          Sado Studio
        </button>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#8F99A8]">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative py-1 transition-colors whitespace-nowrap shrink-0 ${
                  active ? 'text-white' : 'hover:text-[#E2E8F0]'
                }`}
              >
                {item.label}
                {active && (
                  <span className="beam-active-bar absolute left-0 right-0 -bottom-[20px] h-[2px] bg-gradient-to-r from-[#F59E0B] via-[#FEF08A] to-[#F59E0B] shadow-[0_0_18px_rgba(245,158,11,0.95)]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setExportOpen(true)}
            className="h-9 px-5 rounded-lg studio-btn-primary text-xs font-bold whitespace-nowrap shrink-0"
          >
            Eksport
          </button>
        </div>
      </header>

      {/* Mobile Workspace Switcher */}
      <div className="relative z-30 lg:hidden flex items-center gap-1.5 overflow-x-auto px-4 py-2.5 bg-[#0A0D12]/90 backdrop-blur-xl border-b border-white/[0.06]">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveTab(item.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
              activeTab === item.id
                ? 'bg-[#F59E0B] text-[#090A0C] font-semibold'
                : 'text-[#8F99A8] bg-white/[0.04] hover:text-white'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Main Studio Viewport */}
      <main className="relative z-10 flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-6 flex flex-col gap-6">
        {/* Flagship Cinematic Hero Showcase Banner with Rotating Luminous Rim */}
        <section className="studio-aurora-frame">
          <div className="studio-aurora-frame-inner relative">
            {/* Background studio photography with slow cinematic Ken Burns drift */}
            <img
              src="/src/assets/images/slide_studio_mic_1797671492618.jpg"
              alt="Sado Studio mikrofon"
              referrerPolicy="no-referrer"
              className="hero-ken-burns absolute inset-0 w-full h-full object-cover object-center opacity-52"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#06080B]/95 via-[#06080B]/82 to-[#06080B]/38" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#06080B] via-transparent to-[#06080B]/35" />
            <div className="absolute inset-0 studio-grid-bg opacity-32" />

            {/* Dual flowing harmonic wave ribbons gliding smoothly across hero */}
            <div className="pointer-events-none absolute inset-x-0 bottom-16 h-24 overflow-hidden opacity-45" aria-hidden="true">
              <svg
                viewBox="0 0 1200 100"
                preserveAspectRatio="none"
                className="hero-wave-track absolute left-0 bottom-0 w-[200%] h-20"
              >
                <path
                  d="M0,55 Q75,10 150,55 T300,55 T450,55 T600,55 T750,55 T900,55 T1050,55 T1200,55"
                  fill="none"
                  stroke="url(#sadoWaveAmber)"
                  strokeWidth="2"
                />
                <defs>
                  <linearGradient id="sadoWaveAmber" x1="0" x2="1" y1="0" y2="0">
                    <stop offset="0%" stopColor="rgba(245,158,11,0.1)" />
                    <stop offset="30%" stopColor="rgba(252,211,77,0.85)" />
                    <stop offset="65%" stopColor="rgba(56,189,248,0.65)" />
                    <stop offset="100%" stopColor="rgba(245,158,11,0.1)" />
                  </linearGradient>
                </defs>
              </svg>
              <svg
                viewBox="0 0 1200 100"
                preserveAspectRatio="none"
                className="hero-wave-track-slow absolute left-0 bottom-1 w-[200%] h-16 opacity-65"
              >
                <path
                  d="M0,50 Q100,90 200,50 T400,50 T600,50 T800,50 T1000,50 T1200,50"
                  fill="none"
                  stroke="rgba(251,191,36,0.4)"
                  strokeWidth="1.4"
                />
              </svg>
            </div>

            <div className="relative z-10 px-6 py-7 sm:px-9 sm:py-9 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              <div className="max-w-2xl">
                <div className="flex items-center gap-2 text-xs font-medium text-[#FCD34D] tracking-wide mb-2.5">
                  <AudioLines className="w-4 h-4" />
                  <span>O‘zbekcha professional audio va video studiyasi</span>
                </div>
                <h1
                  className="font-display font-bold text-white tracking-tight leading-[1.06]"
                  style={{ fontSize: 'clamp(1.9rem, 3.6vw, 3.15rem)', textWrap: 'balance' }}
                >
                  Ovoz yarating, tahrirlang va{' '}
                  <span className="studio-shimmer-text">
                    kino darajasidagi
                  </span>{' '}
                  video chiqaring
                </h1>
                <p className="mt-3 text-sm sm:text-[15px] text-[#B9C1CD] max-w-xl leading-relaxed">
                  AI-siz matnni ovozga aylantirish, 50 ta fazilat tegi, shaxsiy ovoz profili, 100 ta tahrirlash vositasi, 50 ta tiniq filtr, orqa fonni kesish va 500 ta jonli matn animatsiyali MP4 slayd video.
                </p>
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveTab('video')}
                    className="h-10 px-5 rounded-xl studio-btn-primary text-xs sm:text-sm font-bold inline-flex items-center gap-2 whitespace-nowrap"
                  >
                    <Clapperboard className="w-4 h-4" />
                    Slayd Video ochish
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('editor')}
                    className="h-10 px-5 rounded-xl studio-btn-ghost text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap"
                  >
                    <SlidersHorizontal className="w-4 h-4 text-[#F59E0B]" />
                    100 ta Audio Vosita
                  </button>
                </div>
              </div>

              {/* Right Sculptural Stage: Mirrored Dancing Acoustic Equalizer + Floating Capability Readouts */}
              <div className="hidden xl:flex flex-col items-end gap-4 shrink-0 pr-2">
                <div className="flex flex-col items-center gap-0.5" aria-hidden="true">
                  <div className="flex items-end gap-1.5 h-20">
                    {ACOUSTIC_HEIGHTS.map((pct, i) => (
                      <span
                        key={`top-${i}`}
                        className="acoustic-bar w-1.5 rounded-t-full bg-gradient-to-t from-[#D97706] via-[#F59E0B] to-[#FEF3C7] shadow-[0_0_12px_rgba(245,158,11,0.4)]"
                        style={{
                          height: `${pct}%`,
                          animationDelay: `${(i * 0.11).toFixed(2)}s`,
                          animationDuration: `${(1.65 + (i % 5) * 0.22).toFixed(2)}s`,
                        }}
                      />
                    ))}
                  </div>
                  <div className="flex items-start gap-1.5 h-6 opacity-35">
                    {ACOUSTIC_HEIGHTS.map((pct, i) => (
                      <span
                        key={`bot-${i}`}
                        className="acoustic-bar-mirror w-1.5 rounded-b-full bg-gradient-to-b from-[#F59E0B] to-transparent"
                        style={{
                          height: `${Math.round(pct * 0.85)}%`,
                          animationDelay: `${(i * 0.11).toFixed(2)}s`,
                          animationDuration: `${(1.65 + (i % 5) * 0.22).toFixed(2)}s`,
                        }}
                      />
                    ))}
                  </div>
                </div>

                {/* Staggered gently floating numeric studio highlights */}
                <div className="flex items-center gap-3 text-right">
                  {[
                    { num: '50', label: 'Fazilat tegi', cls: 'studio-float-a' },
                    { num: '100', label: 'Audio vosita', cls: 'studio-float-b' },
                    { num: '50', label: 'Tiniq filtr', cls: 'studio-float-c' },
                    { num: '500', label: 'Animatsiya', cls: 'studio-float-d' },
                  ].map((m) => (
                    <div
                      key={m.label}
                      className={`${m.cls} px-3 py-2 rounded-xl bg-[#0A0D12]/72 backdrop-blur-md border border-white/[0.09] shadow-lg`}
                    >
                      <p className="font-display text-base font-bold text-[#FCD34D] tabular-nums leading-none">
                        {m.num}
                      </p>
                      <p className="text-[10px] text-[#9BA3B0] mt-1 whitespace-nowrap">
                        {m.label}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 5 Visual Module Switcher Strip */}
            <div className="relative z-10 border-t border-white/[0.08] bg-[#080B10]/78 backdrop-blur-xl grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.06]">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`group text-left px-4 py-3.5 transition-all relative ${
                      isActive
                        ? 'bg-gradient-to-b from-[#F59E0B]/18 to-transparent'
                        : 'hover:bg-white/[0.045]'
                    }`}
                  >
                    {isActive && (
                      <span className="beam-active-bar absolute top-0 left-0 right-0 h-[2px] bg-[#F59E0B]" />
                    )}
                    <div className="flex items-center justify-between gap-2">
                      <Icon
                        className={`w-4 h-4 transition-transform duration-200 group-hover:scale-110 group-hover:-translate-y-0.5 ${
                          isActive ? 'text-[#FCD34D]' : 'text-[#8F99A8] group-hover:text-white'
                        }`}
                      />
                      <span className="font-mono-tabular text-[11px] text-[#8F99A8]">
                        {item.stat}
                      </span>
                    </div>
                    <p
                      className={`mt-1.5 text-xs sm:text-sm font-semibold transition-colors ${
                        isActive ? 'text-white' : 'text-[#CFD6E0] group-hover:text-white'
                      }`}
                    >
                      {item.label}
                    </p>
                    <p className="text-[11px] text-[#7E8796] truncate">{item.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Active Studio Workspace with Smooth Animated Transition */}
        <div key={activeTab} className="studio-enter">
        {activeTab === 'tts' && (
          <TtsStudio
            script={script}
            onScriptChange={setScript}
            voiceProfiles={voiceProfiles}
            activeVoiceProfileId={activeVoiceProfileId}
            onSelectVoiceProfile={setActiveVoiceProfileId}
            onSendAudioToEditor={handleSendAudioToEditor}
            onSendAudioToVideo={handleSendAudioToVideo}
            onNotify={notify}
          />
        )}

        {activeTab === 'voice' && (
          <VoiceCloneStudio
            voiceProfiles={voiceProfiles}
            activeVoiceProfileId={activeVoiceProfileId}
            onAddVoiceProfile={handleAddVoiceProfile}
            onSelectVoiceProfile={setActiveVoiceProfileId}
            onDeleteVoiceProfile={handleDeleteVoiceProfile}
            onSendAudioToEditor={handleSendAudioToEditor}
            onSendAudioToVideo={handleSendAudioToVideo}
            onNotify={notify}
          />
        )}

        {activeTab === 'editor' && (
          <AudioEditorStudio
            audioBuffer={sharedAudioBuffer}
            audioName={sharedAudioName}
            dspParams={dspParams}
            activeFilterId={activeFilterId}
            onAudioChange={(buf, name) => {
              setSharedAudioBuffer(buf);
              setSharedAudioName(name);
            }}
            onDspChange={setDspParams}
            onFilterChange={setActiveFilterId}
            onSendAudioToVideo={handleSendAudioToVideo}
            onNotify={notify}
          />
        )}

        {activeTab === 'extractor' && (
          <VideoExtractorStudio
            onSendAudioToEditor={handleSendAudioToEditor}
            onSendAudioToVideo={handleSendAudioToVideo}
            onNotify={notify}
          />
        )}

        {activeTab === 'video' && (
          <SlideVideoStudio
            slides={slides}
            onSlidesChange={setSlides}
            aspect={aspect}
            onAspectChange={setAspect}
            voiceBuffer={sharedAudioBuffer}
            voiceName={sharedAudioName}
            onVoiceChange={(buf, name) => {
              setSharedAudioBuffer(buf);
              setSharedAudioName(name);
            }}
            onOpenExport={() => setExportOpen(true)}
            onNotify={notify}
          />
        )}
        </div>
        {/* Visual Cinema Starters Showcase Strip */}
        <section className="pt-2">
          <div className="flex items-end justify-between gap-4 mb-3.5">
            <div>
              <h2 className="font-display text-lg font-bold text-white">Tayyor kino sahnalar</h2>
              <p className="text-xs text-[#8F99A8] mt-0.5">
                Istalgan sahnani bosing — Slayd Video studiyasida tahrirlash va MP4 chiqarish uchun darhol ochiladi
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('video')}
              className="text-xs font-semibold text-[#FCD34D] hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Barchasini ochish
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {slides.slice(0, 4).map((slide, idx) => (
              <button
                key={slide.id}
                type="button"
                onClick={() => {
                  setActiveTab('video');
                  notify(`"${slide.title}" sahnasi Slayd Videoda ochildi.`);
                }}
                className={`group studio-panel studio-card-hover studio-sheen rounded-2xl overflow-hidden text-left ${
                  idx === 0 ? 'studio-float-a' : idx === 1 ? 'studio-float-b' : idx === 2 ? 'studio-float-c' : 'studio-float-d'
                }`}
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-[#0D1014]">
                  <img
                    src={slide.imageUrl}
                    alt={slide.title}
                    referrerPolicy="no-referrer"
                    className="card-ken-burns w-full h-full object-cover"
                    style={{
                      animationDelay: `${idx * -3.5}s`,
                      animationDuration: `${17 + idx * 2}s`,
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#07090C]/92 via-[#07090C]/25 to-transparent" />
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                    <span className="w-11 h-11 rounded-full bg-[#F59E0B]/92 text-[#090A0C] flex items-center justify-center shadow-[0_0_24px_rgba(245,158,11,0.75)] scale-90 group-hover:scale-100 transition-transform duration-200">
                      <Clapperboard className="w-5 h-5" />
                    </span>
                  </div>
                  <div className="absolute bottom-3 left-3.5 right-3.5">
                    <p className="font-mono-tabular text-[11px] text-[#FCD34D]">
                      0{idx + 1} · {slide.durationSec}s
                    </p>
                    <p className="font-display text-sm font-bold text-white truncate mt-0.5">
                      {slide.title}
                    </p>
                    <p className="text-[11px] text-[#C9D1DC]/85 truncate">{slide.subtitle}</p>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      </main>

      {/* Quiet Minimal Footer */}
      <footer className="relative z-10 border-t border-white/[0.06] bg-[#06080B]/78 backdrop-blur-lg mt-8">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-[#7E8796]">
          <span className="font-display font-bold text-[#CFD6E0]">Sado Studio</span>
          <span>50 fazilat tegi · 100 audio vosita · 50 tiniq filtr · 100 ovoz effekti · 500 matn animatsiyasi</span>
          <button
            type="button"
            onClick={() => setExportOpen(true)}
            className="text-[#FCD34D] hover:text-white font-medium transition-colors"
          >
            MP4 / WAV Eksport
          </button>
        </div>
      </footer>

      {/* Unified Export Modal */}
      <ExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        slides={slides}
        aspect={aspect}
        onAspectChange={setAspect}
        audioBuffer={sharedAudioBuffer}
        audioName={sharedAudioName}
        dspParams={dspParams}
        onNotify={notify}
      />

      {/* Refined Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm bg-[#12161F]/95 backdrop-blur-lg border border-[#F59E0B]/45 text-[#F3F5F8] text-xs font-medium px-4 py-3 rounded-xl shadow-[0_20px_50px_-10px_rgba(0,0,0,0.8)] studio-modal-in">
          {toast}
        </div>
      )}
    </div>
  );
}
