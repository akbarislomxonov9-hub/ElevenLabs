/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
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

const NAV_ITEMS: { id: WorkspaceTab; label: string }[] = [
  { id: 'tts', label: 'Matn-Ovoz' },
  { id: 'voice', label: 'Ovoz Nusxa' },
  { id: 'editor', label: 'Audio Tahrir' },
  { id: 'extractor', label: 'Videodan Audio' },
  { id: 'video', label: 'Slayd Video' },
];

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
    <div className="min-h-screen studio-stage-glow text-[#E8EAED] flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 h-16 bg-[#0B0D10]/85 backdrop-blur-md border-b border-[#1E232C] px-4 sm:px-6 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand wordmark */}
        <button
          type="button"
          onClick={() => setActiveTab('tts')}
          className="text-lg font-bold tracking-tight text-[#F3F4F6] hover:text-[#FBBF24] transition-colors whitespace-nowrap shrink-0"
        >
          Sado Studio
        </button>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#8F98A6]">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative py-1 transition-colors whitespace-nowrap shrink-0 ${
                  active ? 'text-[#F3F4F6]' : 'hover:text-[#E8EAED]'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute left-0 right-0 -bottom-[19px] h-[2px] bg-[#F59E0B] shadow-[0_0_12px_rgba(245,158,11,0.8)]" />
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
            className="h-9 px-4 rounded-lg studio-btn-primary text-[#0B0D10] text-xs font-bold whitespace-nowrap shrink-0"
          >
            Eksport
          </button>
        </div>
      </header>

      {/* Mobile Workspace Switcher (hidden on desktop) */}
      <div className="lg:hidden flex items-center gap-1 overflow-x-auto px-4 py-2 bg-[#0E1116] border-b border-[#1E232C]">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveTab(item.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
              activeTab === item.id
                ? 'bg-[#F59E0B] text-[#0B0D10]'
                : 'text-[#8F98A6] hover:text-white'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Main Studio Viewport */}
      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-6">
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
      </main>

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

      {/* Non-intrusive Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm bg-[#1A1F28] border border-[#F59E0B]/40 text-[#F3F4F6] text-xs font-medium px-4 py-3 rounded-xl shadow-2xl studio-enter">
          {toast}
        </div>
      )}
    </div>
  );
}
