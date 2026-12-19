import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Download,
  Play,
  Search,
  Sparkles,
  Square,
  Trash2,
  Volume2,
  Wand2,
} from 'lucide-react';
import { EMOTION_TAGS } from '../data/emotionTags';
import {
  audioBufferToWavBlob,
  triggerBlobDownload,
} from '../engine/dspEngine';
import {
  getAvailableBrowserVoices,
  parseTaggedScript,
  speakTaggedScript,
  stopSpeaking,
  synthesizeProsodyBuffer,
} from '../engine/ttsEngine';
import { EmotionTag, VoiceProfile } from '../types/studio';

interface TtsStudioProps {
  script: string;
  onScriptChange: (next: string) => void;
  voiceProfiles: VoiceProfile[];
  activeVoiceProfileId: string | null;
  onSelectVoiceProfile: (id: string | null) => void;
  onSendAudioToEditor: (buffer: AudioBuffer, name: string) => void;
  onSendAudioToVideo: (buffer: AudioBuffer, name: string) => void;
  onNotify: (msg: string) => void;
}

const DEFAULT_CATEGORIES = ['Barchasi', 'Hissiyot', 'Ohang', 'Uslub', 'Tezlik', 'Quvvat'] as const;

export function TtsStudio({
  script,
  onScriptChange,
  voiceProfiles,
  activeVoiceProfileId,
  onSelectVoiceProfile,
  onSendAudioToEditor,
  onSendAudioToVideo,
  onNotify,
}: TtsStudioProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [browserVoices, setBrowserVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>('');
  const [baseRate, setBaseRate] = useState(1.0);
  const [basePitch, setBasePitch] = useState(1.0);
  const [baseVolume, setBaseVolume] = useState(0.95);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [activeSegmentId, setActiveSegmentId] = useState<string | null>(null);
  const [isRendering, setIsRendering] = useState(false);

  // [tag] autocomplete state
  const [acOpen, setAcOpen] = useState(false);
  const [acQuery, setAcQuery] = useState('');
  const [acStartIdx, setAcStartIdx] = useState(0);
  const [acActiveIndex, setAcActiveIndex] = useState(0);

  // Right catalog filter
  const [tagCategory, setTagCategory] = useState<(typeof DEFAULT_CATEGORIES)[number]>('Barchasi');
  const [tagSearch, setTagSearch] = useState('');

  useEffect(() => {
    const loadVoices = () => {
      const list = getAvailableBrowserVoices();
      setBrowserVoices(list);
      if (list.length > 0 && !selectedVoiceURI) {
        setSelectedVoiceURI(list[0].voiceURI);
      }
    };
    loadVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
      return () => window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
    }
  }, [selectedVoiceURI]);

  useEffect(() => () => stopSpeaking(), []);

  const parsedSegments = useMemo(() => parseTaggedScript(script), [script]);

  const activeProfile = useMemo(
    () => voiceProfiles.find((p) => p.id === activeVoiceProfileId) || null,
    [voiceProfiles, activeVoiceProfileId]
  );

  // Smart matching by letters inside [ ]
  const acMatches = useMemo(() => {
    const q = acQuery.trim().toLowerCase().replace(/ʻ|ʼ|’|`/g, "'");
    if (!q) return EMOTION_TAGS.slice(0, 12);
    const starts = EMOTION_TAGS.filter((t) => t.label.toLowerCase().startsWith(q));
    const includes = EMOTION_TAGS.filter(
      (t) =>
        !t.label.toLowerCase().startsWith(q) &&
        (t.label.toLowerCase().includes(q) || t.description.toLowerCase().includes(q))
    );
    return [...starts, ...includes].slice(0, 14);
  }, [acQuery]);

  const catalogTags = useMemo(() => {
    const q = tagSearch.trim().toLowerCase();
    return EMOTION_TAGS.filter((t) => {
      const catOk = tagCategory === 'Barchasi' || t.category === tagCategory;
      const searchOk =
        !q ||
        t.label.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q);
      return catOk && searchOk;
    });
  }, [tagCategory, tagSearch]);

  const detectBracketAutocomplete = (value: string, cursorPos: number) => {
    const before = value.slice(0, cursorPos);
    const openIdx = before.lastIndexOf('[');
    const closeIdx = before.lastIndexOf(']');
    if (openIdx !== -1 && openIdx > closeIdx) {
      const query = before.slice(openIdx + 1);
      if (!query.includes('\n') && query.length <= 24) {
        setAcStartIdx(openIdx);
        setAcQuery(query);
        setAcActiveIndex(0);
        setAcOpen(true);
        return;
      }
    }
    setAcOpen(false);
  };

  const applyAutocompleteTag = (tag: EmotionTag) => {
    const el = textareaRef.current;
    const cursorPos = el ? el.selectionStart : script.length;
    const before = script.slice(0, acStartIdx);
    const after = script.slice(cursorPos);
    const insert = `[${tag.label}] `;
    const next = `${before}${insert}${after}`;
    onScriptChange(next);
    setAcOpen(false);
    setTimeout(() => {
      if (el) {
        el.focus();
        const pos = before.length + insert.length;
        el.setSelectionRange(pos, pos);
      }
    }, 0);
  };

  const insertTagAtCursor = (tag: EmotionTag) => {
    const el = textareaRef.current;
    const start = el ? el.selectionStart : script.length;
    const end = el ? el.selectionEnd : script.length;
    const insert = `[${tag.label}] `;
    const next = `${script.slice(0, start)}${insert}${script.slice(end)}`;
    onScriptChange(next);
    setTimeout(() => {
      if (el) {
        el.focus();
        const pos = start + insert.length;
        el.setSelectionRange(pos, pos);
      }
    }, 0);
  };

  const handlePlay = () => {
    if (parsedSegments.length === 0) {
      onNotify("Avval o'qish uchun matn kiriting.");
      return;
    }
    setIsSpeaking(true);
    speakTaggedScript({
      segments: parsedSegments,
      voiceURI: selectedVoiceURI,
      baseRate,
      basePitch,
      baseVolume,
      voiceProfile: activeProfile,
      onSegmentChange: (segId) => setActiveSegmentId(segId),
      onComplete: () => {
        setIsSpeaking(false);
        setActiveSegmentId(null);
      },
    });
  };

  const handleStop = () => {
    stopSpeaking();
    setIsSpeaking(false);
    setActiveSegmentId(null);
  };

  const handleExportTo = async (target: 'wav' | 'editor' | 'video') => {
    if (parsedSegments.length === 0) {
      onNotify("Avval matn kiriting.");
      return;
    }
    setIsRendering(true);
    try {
      const buf = await synthesizeProsodyBuffer(parsedSegments, activeProfile, baseRate, basePitch);
      if (target === 'wav') {
        const blob = audioBufferToWavBlob(buf);
        triggerBlobDownload(blob, `sado-matn-ovoz-${Date.now()}.wav`);
        onNotify('WAV audio yuklab olindi.');
      } else if (target === 'editor') {
        onSendAudioToEditor(buf, 'Matn-Ovoz treki');
      } else {
        onSendAudioToVideo(buf, 'Matn-Ovoz diktor');
      }
    } catch {
      onNotify("Audio yaratishda xatolik yuz berdi.");
    } finally {
      setIsRendering(false);
    }
  };

  const handleTextareaKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!acOpen || acMatches.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setAcActiveIndex((i) => (i + 1) % acMatches.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setAcActiveIndex((i) => (i - 1 + acMatches.length) % acMatches.length);
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault();
      applyAutocompleteTag(acMatches[acActiveIndex]);
    } else if (e.key === 'Escape') {
      setAcOpen(false);
    }
  };

  const usedTagCount = parsedSegments.filter((s) => s.tag !== null).length;
  const wordCount = script.trim() ? script.replace(/\[[^\]]*\]/g, '').trim().split(/\s+/).filter(Boolean).length : 0;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[1fr_360px] gap-6 studio-enter">
      {/* Main Script & Transport Column */}
      <div className="flex flex-col gap-5 min-w-0">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#222730] pb-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#F3F4F6]">
              Matndan Ovozga (AI-siz)
            </h1>
            <p className="mt-1 text-sm text-[#8F98A6]">
              Matn ichida <span className="font-mono-tabular text-[#F59E0B]">[</span> belgisini yozing — 50 ta fazilat tegi harfga qarab avtomatik chiqib keladi.
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs text-[#8F98A6] tabular-nums">
            <span>{wordCount} so‘z</span>
            <span aria-hidden="true">·</span>
            <span>{usedTagCount} teg</span>
            <span aria-hidden="true">·</span>
            <span>{parsedSegments.length} bo‘lak</span>
          </div>
        </div>

        {/* Script Editor */}
        <div className="relative studio-panel rounded-2xl p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-[#1D222B]">
            <span className="text-xs font-medium text-[#C9D1DC]">Ssenariy matni</span>
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                {
                  label: 'Hikoya',
                  text: "[sirli] Qadimiy Samarqand tuni juda sokin edi... [pichirlab] Eshik ortidan qadam tovushi eshitildi. [hayron] Kim bo'lishi mumkin? [xotirjam] Bu shunchaki tonggi shabada ekan.",
                },
                {
                  label: 'Reklama',
                  text: "[reklama] Diqqat! Faqat bugun barcha xizmatlarga maxsus imkoniyat! [xursand] Sifat, tezlik va qulay narx — barchasi bir joyda. [motivatsion] Hoziroq boshlang!",
                },
                {
                  label: 'Yangilik',
                  text: "[yangilik] Assalomu alaykum, asosiy xabarlar bilan tanishtiramiz. [rasmiy] Bugun poytaxtda yangi texnologiya studiyasi o'z faoliyatini boshladi. [ishonchli] Loyiha yoshlar uchun katta imkoniyatlar yaratadi.",
                },
                {
                  label: 'Motivatsiya',
                  text: "[chuqur] Har bir buyuk natija bitta qat'iy qarordan boshlanadi. [urg'uli] Bugun to'xtamang! [qahramonona] Siz o'ylaganingizdan ham kuchliroqsiz!",
                },
              ].map((pr) => (
                <button
                  key={pr.label}
                  type="button"
                  onClick={() => onScriptChange(pr.text)}
                  className="px-2.5 py-1.5 text-xs font-medium text-[#C9D1DC] hover:text-[#FCD34D] bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.06] rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  {pr.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => onScriptChange('')}
                className="px-2.5 py-1.5 text-xs font-medium text-[#8F98A6] hover:text-[#EF4444] bg-white/[0.04] hover:bg-white/[0.09] rounded-lg transition-colors flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Tozalash
              </button>
            </div>
          </div>

          <div className="relative">
            <textarea
              ref={textareaRef}
              value={script}
              onChange={(e) => {
                onScriptChange(e.target.value);
                detectBracketAutocomplete(e.target.value, e.target.selectionStart);
              }}
              onClick={(e) =>
                detectBracketAutocomplete(e.currentTarget.value, e.currentTarget.selectionStart)
              }
              onKeyDown={handleTextareaKeyDown}
              rows={8}
              placeholder="Masalan: [xursand] Bugun juda zo'r kun! [pichirlab] Buni hech kimga aytmang..."
              className="w-full resize-y studio-well rounded-xl focus:border-[#F59E0B] focus:outline-none p-4 text-[15px] leading-7 text-[#F3F4F6] placeholder:text-[#555E6D]"
            />

            {/* Smart [tag] Autocomplete Dropdown */}
            {acOpen && (
              <div className="absolute left-4 top-full mt-2 z-30 w-full max-w-md bg-[#161A21] border border-[#2E3542] rounded-xl shadow-2xl overflow-hidden">
                <div className="px-3 py-2 text-[11px] text-[#8F98A6] border-b border-[#222730] flex items-center justify-between">
                  <span>Fazilat tegi tanlang ({acQuery ? `"${acQuery}"` : 'barchasi'})</span>
                  <span className="font-mono-tabular">Enter / Tab</span>
                </div>
                <div className="max-h-64 overflow-y-auto divide-y divide-[#1D222B]">
                  {acMatches.length === 0 ? (
                    <div className="px-3 py-4 text-xs text-[#8F98A6]">
                      Mos teg topilmadi. Boshqa harf yozib ko‘ring.
                    </div>
                  ) : (
                    acMatches.map((tag, idx) => (
                      <button
                        key={tag.id}
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          applyAutocompleteTag(tag);
                        }}
                        onMouseEnter={() => setAcActiveIndex(idx)}
                        className={`w-full px-3 py-2.5 text-left flex items-center justify-between gap-3 transition-colors ${
                          idx === acActiveIndex ? 'bg-[#232934]' : 'hover:bg-[#1C212A]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className="font-mono-tabular text-xs font-semibold"
                              style={{ color: tag.accentHex }}
                            >
                              [{tag.label}]
                            </span>
                            <span className="text-[11px] text-[#8F98A6]">{tag.category}</span>
                          </div>
                          <p className="text-xs text-[#A3ACB9] truncate mt-0.5">{tag.description}</p>
                        </div>
                        <span className="font-mono-tabular text-[11px] text-[#7D8796] shrink-0">
                          {tag.rate.toFixed(2)}x
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Voice Settings & Transport Bar */}
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-[#1D222B]">
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-[#8F98A6] mb-1.5">
                  Brauzer ovozi (AI-siz mahalliy sintez)
                </label>
                <select
                  value={selectedVoiceURI}
                  onChange={(e) => setSelectedVoiceURI(e.target.value)}
                  className="w-full h-10 px-3 studio-well rounded-xl focus:border-[#F59E0B] focus:outline-none text-sm text-[#E8EAED]"
                >
                  {browserVoices.length === 0 ? (
                    <option value="">Tizim ovozi (Avtomatik)</option>
                  ) : (
                    browserVoices.map((v) => (
                      <option key={v.voiceURI} value={v.voiceURI}>
                        {v.name} ({v.lang})
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs text-[#8F98A6] mb-1.5">
                  Shaxsiy ovoz profili moslashuvi
                </label>
                <select
                  value={activeVoiceProfileId || ''}
                  onChange={(e) => onSelectVoiceProfile(e.target.value || null)}
                  className="w-full h-10 px-3 studio-well rounded-xl focus:border-[#F59E0B] focus:outline-none text-sm text-[#E8EAED]"
                >
                  <option value="">Standart ohang (Profilsiz)</option>
                  {voiceProfiles.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} · {p.pitchHz} Hz · {p.suggestedRate.toFixed(2)}x
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-[#8F98A6]">Asosiy tezlik</span>
                  <span className="font-mono-tabular text-[#E8EAED]">{baseRate.toFixed(2)}x</span>
                </div>
                <input
                  type="range"
                  min={0.55}
                  max={1.7}
                  step={0.05}
                  value={baseRate}
                  onChange={(e) => setBaseRate(Number(e.target.value))}
                  className="studio-slider w-full"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-[#8F98A6]">Asosiy ton (Pitch)</span>
                  <span className="font-mono-tabular text-[#E8EAED]">{basePitch.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0.6}
                  max={1.5}
                  step={0.05}
                  value={basePitch}
                  onChange={(e) => setBasePitch(Number(e.target.value))}
                  className="studio-slider w-full"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-[#8F98A6]">Ovoz balandligi</span>
                  <span className="font-mono-tabular text-[#E8EAED]">{Math.round(baseVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={1}
                  step={0.05}
                  value={baseVolume}
                  onChange={(e) => setBaseVolume(Number(e.target.value))}
                  className="studio-slider w-full"
                />
              </div>
            </div>
          </div>

          {/* Primary Actions */}
          <div className="mt-5 flex flex-wrap items-center gap-3">
            {!isSpeaking ? (
              <button
                type="button"
                onClick={handlePlay}
                className="h-10 px-5 rounded-xl studio-btn-primary text-sm font-semibold flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <Play className="w-4 h-4 fill-current" />
                Ovozda o‘qish
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStop}
                className="h-10 px-5 rounded-lg bg-[#EF4444] hover:bg-[#DC2626] text-white font-semibold text-sm flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <Square className="w-4 h-4 fill-current" />
                To‘xtatish
              </button>
            )}

            <button
              type="button"
              disabled={isRendering}
              onClick={() => handleExportTo('editor')}
              className="h-10 px-4 rounded-xl studio-btn-ghost text-sm font-medium flex items-center gap-2 whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <Wand2 className="w-4 h-4 text-[#F59E0B]" />
              Audio Tahrirga yuborish
            </button>

            <button
              type="button"
              disabled={isRendering}
              onClick={() => handleExportTo('video')}
              className="h-10 px-4 rounded-xl studio-btn-ghost text-sm font-medium flex items-center gap-2 whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <ArrowRight className="w-4 h-4 text-[#F59E0B]" />
              Slayd Videoga qo‘yish
            </button>

            <button
              type="button"
              disabled={isRendering}
              onClick={() => handleExportTo('wav')}
              className="h-10 px-4 rounded-xl studio-btn-ghost text-sm font-medium flex items-center gap-2 whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              {isRendering ? 'Yaratilmoqda...' : 'WAV Yuklash'}
            </button>
          </div>
        </div>

        {/* Parsed Segments Live Preview */}
        <div className="studio-panel rounded-2xl p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-[#E8EAED]">Bo‘lingan ovoz oqimi</h2>
            <span className="text-xs text-[#8F98A6]">
              Har bir [teg] tegishli bo‘lakning tezlik, ton va pauzasini boshqaradi
            </span>
          </div>
          {parsedSegments.length === 0 ? (
            <p className="text-sm text-[#6E7787] py-4">
              Yuqoriga matn yozsangiz, har bir fazilat tegi bilan ajratilgan bo‘laklar bu yerda ko‘rinadi.
            </p>
          ) : (
            <div className="divide-y divide-[#1D222B]">
              {parsedSegments.map((seg, i) => {
                const isActive = activeSegmentId === seg.id;
                return (
                  <div
                    key={seg.id}
                    className={`py-3 flex items-start justify-between gap-4 transition-colors ${
                      isActive ? 'bg-[#F59E0B]/10 -mx-4 px-4' : ''
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs mb-1">
                        <span className="font-mono-tabular text-[#6E7787]">
                          {String(i + 1).padStart(2, '0')}
                        </span>
                        {seg.tag ? (
                          <span
                            className="font-mono-tabular font-semibold"
                            style={{ color: seg.tag.accentHex }}
                          >
                            [{seg.tag.label}]
                          </span>
                        ) : (
                          <span className="text-[#8F98A6]">Oddiy ohang</span>
                        )}
                        {isActive && (
                          <span className="inline-flex items-center gap-1 text-[#F59E0B] font-medium">
                            <Volume2 className="w-3.5 h-3.5" />
                            O‘qilmoqda
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-[#E8EAED] leading-relaxed">{seg.text}</p>
                    </div>
                    {seg.tag && (
                      <div className="hidden sm:flex items-center gap-3 text-[11px] font-mono-tabular text-[#8F98A6] shrink-0">
                        <span>{seg.tag.rate.toFixed(2)}x</span>
                        <span>·</span>
                        <span>T:{seg.tag.pitch.toFixed(2)}</span>
                        <span>·</span>
                        <span>{seg.tag.pauseAfterMs}ms</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Right Column: 50 Fazilat Tags Catalog */}
      <aside className="bg-[#12151A] border border-[#222730] rounded-xl flex flex-col max-h-[calc(100vh-120px)] xl:sticky xl:top-20">
        <div className="p-4 border-b border-[#222730]">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-[#F3F4F6] flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#F59E0B]" />
              50 ta Fazilat Teglari
            </h2>
            <span className="text-xs font-mono-tabular text-[#8F98A6]">
              {catalogTags.length}/50
            </span>
          </div>
          <div className="relative mb-3">
            <Search className="w-4 h-4 text-[#6E7787] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={tagSearch}
              onChange={(e) => setTagSearch(e.target.value)}
              placeholder="Teg qidirish (asabiy, sirli...)"
              className="w-full h-9 pl-9 pr-3 bg-[#0D1014] border border-[#222730] focus:border-[#F59E0B] focus:outline-none rounded-lg text-xs text-[#E8EAED] placeholder:text-[#5F6878]"
            />
          </div>
          <div className="flex flex-wrap gap-1">
            {DEFAULT_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setTagCategory(cat)}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  tagCategory === cat
                    ? 'bg-[#F59E0B] text-[#0B0D10]'
                    : 'bg-[#191D24] text-[#9BA3B0] hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-y-auto divide-y divide-[#1A1F27] p-2">
          {catalogTags.map((tag) => (
            <button
              key={tag.id}
              type="button"
              onClick={() => insertTagAtCursor(tag)}
              className="w-full text-left px-3 py-2.5 rounded-lg hover:bg-[#191D24] transition-colors group"
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="font-mono-tabular text-xs font-semibold"
                  style={{ color: tag.accentHex }}
                >
                  [{tag.label}]
                </span>
                <span className="text-[11px] text-[#6E7787] group-hover:text-[#F59E0B] transition-colors">
                  + Qo‘shish
                </span>
              </div>
              <p className="text-xs text-[#8F98A6] mt-0.5 leading-snug">{tag.description}</p>
            </button>
          ))}
        </div>
      </aside>
    </div>
  );
}
