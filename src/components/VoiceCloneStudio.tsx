import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Download,
  Mic,
  Play,
  Square,
  Trash2,
  Upload,
  Wand2,
} from 'lucide-react';
import { CALIBRATION_SCRIPTS } from '../data/calibrationScripts';
import {
  analyzeVoiceBuffer,
  audioBufferToWavBlob,
  buildDspChain,
  decodeAudioFile,
  getAudioContext,
  triggerBlobDownload,
} from '../engine/dspEngine';
import { DEFAULT_DSP_PARAMS, VoiceProfile } from '../types/studio';

interface VoiceCloneStudioProps {
  voiceProfiles: VoiceProfile[];
  activeVoiceProfileId: string | null;
  onAddVoiceProfile: (profile: VoiceProfile, buffer: AudioBuffer) => void;
  onSelectVoiceProfile: (id: string | null) => void;
  onDeleteVoiceProfile: (id: string) => void;
  onSendAudioToEditor: (buffer: AudioBuffer, name: string) => void;
  onSendAudioToVideo: (buffer: AudioBuffer, name: string) => void;
  onNotify: (msg: string) => void;
}

export function VoiceCloneStudio({
  voiceProfiles,
  activeVoiceProfileId,
  onAddVoiceProfile,
  onSelectVoiceProfile,
  onDeleteVoiceProfile,
  onSendAudioToEditor,
  onSendAudioToVideo,
  onNotify,
}: VoiceCloneStudioProps) {
  const [selectedScriptIdx, setSelectedScriptIdx] = useState(0);
  const [completedScripts, setCompletedScripts] = useState<string[]>([]);
  const [profileName, setProfileName] = useState('Mening ovozim');
  const [isRecording, setIsRecording] = useState(false);
  const [recordSec, setRecordSec] = useState(0);
  const [recordedBuffer, setRecordedBuffer] = useState<AudioBuffer | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [lastAnalysis, setLastAnalysis] = useState<VoiceProfile | null>(null);
  const [micError, setMicError] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (timerRef.current) window.clearInterval(timerRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      try {
        sourceRef.current?.stop();
      } catch {
        // ignore
      }
    };
  }, []);

  const drawWaveformMonitor = (analyser: AnalyserNode) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const draw = () => {
      rafRef.current = requestAnimationFrame(draw);
      analyser.getByteTimeDomainData(dataArray);
      ctx.fillStyle = '#0D1014';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.strokeStyle = '#1E242E';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, canvas.height / 2);
      ctx.lineTo(canvas.width, canvas.height / 2);
      ctx.stroke();

      ctx.lineWidth = 2.2;
      ctx.strokeStyle = '#F59E0B';
      ctx.beginPath();
      const sliceW = canvas.width / bufferLength;
      let x = 0;
      for (let i = 0; i < bufferLength; i++) {
        const v = dataArray[i] / 128.0;
        const y = (v * canvas.height) / 2;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
        x += sliceW;
      }
      ctx.lineTo(canvas.width, canvas.height / 2);
      ctx.stroke();
    };
    draw();
  };

  const drawStaticBuffer = (buffer: AudioBuffer) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const data = buffer.getChannelData(0);
    ctx.fillStyle = '#0D1014';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const step = Math.ceil(data.length / canvas.width);
    const amp = canvas.height / 2;
    ctx.fillStyle = '#F59E0B';
    for (let i = 0; i < canvas.width; i++) {
      let min = 1;
      let max = -1;
      for (let j = 0; j < step; j++) {
        const v = data[i * step + j] || 0;
        if (v < min) min = v;
        if (v > max) max = v;
      }
      ctx.fillRect(i, (1 + min) * amp, 1, Math.max(2, (max - min) * amp));
    }
  };

  const startRecording = async () => {
    setMicError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const audioCtx = getAudioContext();
      const src = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 1024;
      src.connect(analyser);
      drawWaveformMonitor(analyser);

      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        try {
          const decoded = await decodeAudioFile(blob);
          setRecordedBuffer(decoded);
          drawStaticBuffer(decoded);
          const scriptId = CALIBRATION_SCRIPTS[selectedScriptIdx].id;
          const nextDone = completedScripts.includes(scriptId)
            ? completedScripts
            : [...completedScripts, scriptId];
          setCompletedScripts(nextDone);

          const analysis = analyzeVoiceBuffer(decoded, profileName, nextDone.length);
          setLastAnalysis(analysis);
          onNotify('Ovoz tahlil qilindi! Profilni saqlashingiz yoki tahrirga yuborishingiz mumkin.');
        } catch {
          setMicError("Yozilgan audioni dekodlashda xatolik yuz berdi.");
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      setRecordSec(0);
      timerRef.current = window.setInterval(() => setRecordSec((s) => s + 1), 1000);
    } catch {
      setMicError(
        "Mikrofonga ruxsat berilmadi. Brauzer sozlamasidan ruxsat bering yoki tayyor audio fayl yuklang."
      );
    }
  };

  const stopRecording = () => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    setIsRecording(false);
    try {
      mediaRecorderRef.current?.stop();
    } catch {
      // ignore
    }
  };

  const handleUploadVoice = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setMicError(null);
    try {
      const decoded = await decodeAudioFile(file);
      setRecordedBuffer(decoded);
      drawStaticBuffer(decoded);
      const analysis = analyzeVoiceBuffer(decoded, profileName || file.name.replace(/\.[^.]+$/, ''), Math.max(1, completedScripts.length));
      setLastAnalysis(analysis);
      onNotify(`${file.name} yuklandi va ovoz spektri tahlil qilindi.`);
    } catch {
      setMicError("Audio faylni o'qib bo'lmadi. WAV, MP3 yoki M4A formatini tanlang.");
    }
    e.target.value = '';
  };

  const handlePlayRecorded = () => {
    if (!recordedBuffer) return;
    if (isPlaying) {
      try {
        sourceRef.current?.stop();
      } catch {
        // ignore
      }
      setIsPlaying(false);
      return;
    }
    const ctx = getAudioContext();
    const src = ctx.createBufferSource();
    src.buffer = recordedBuffer;
    const eqPatch = lastAnalysis?.eqProfile || {};
    const chain = buildDspChain(ctx, { ...DEFAULT_DSP_PARAMS, ...eqPatch });
    src.connect(chain.input);
    chain.output.connect(ctx.destination);
    src.onended = () => {
      setIsPlaying(false);
      chain.cleanup();
    };
    sourceRef.current = src;
    setIsPlaying(true);
    src.start(0);
  };

  const handleSaveProfile = () => {
    if (!lastAnalysis || !recordedBuffer) {
      onNotify("Avval ovozingizni yozing yoki audio fayl yuklang.");
      return;
    }
    const profile: VoiceProfile = {
      ...lastAnalysis,
      name: profileName.trim() || lastAnalysis.name,
    };
    onAddVoiceProfile(profile, recordedBuffer);
    onNotify(`"${profile.name}" ovoz profili saqlandi va faollashtirildi.`);
  };

  const activeScript = CALIBRATION_SCRIPTS[selectedScriptIdx];

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[1fr_360px] gap-6 studio-enter">
      {/* Main Recorder & Calibration Area */}
      <div className="flex flex-col gap-5 min-w-0">
        <div className="border-b border-[#222730] pb-4">
          <h1 className="text-2xl font-bold tracking-tight text-[#F3F4F6]">
            Shaxsiy Ovoz Profili va Yozish Studiyasi
          </h1>
          <p className="mt-1 text-sm text-[#8F98A6]">
            Quyidagi aniq va tiniq matnlarni o‘qib ovozingizni yozing. Sayt ovozingiz chastotasi (Hz), iliqligi va dinamikasini lokal tahlil qilib shaxsiy profil yaratadi.
          </p>
        </div>

        {/* Script Tabs */}
        <div className="bg-[#12151A] border border-[#222730] rounded-xl p-5">
          <div className="flex flex-wrap gap-1.5 mb-4">
            {CALIBRATION_SCRIPTS.map((sc, idx) => {
              const done = completedScripts.includes(sc.id);
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setSelectedScriptIdx(idx)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                    selectedScriptIdx === idx
                      ? 'bg-[#F59E0B] text-[#0B0D10]'
                      : 'bg-[#191D24] text-[#9BA3B0] hover:text-white'
                  }`}
                >
                  {done && <Check className="w-3.5 h-3.5" />}
                  {idx + 1}-matn
                </button>
              );
            })}
          </div>

          <h2 className="text-base font-semibold text-[#F3F4F6]">{activeScript.title}</h2>
          <p className="text-xs text-[#8F98A6] mt-1">
            {activeScript.purpose} · {activeScript.durationHint}
          </p>

          <div className="mt-4 p-5 bg-[#0D1014] border border-[#222730] rounded-lg">
            <p className="text-lg leading-9 text-[#F3F4F6] font-medium tracking-wide">
              “{activeScript.text}”
            </p>
          </div>

          {/* Live Waveform Canvas */}
          <div className="mt-4 rounded-lg overflow-hidden border border-[#222730] bg-[#0D1014]">
            <canvas ref={canvasRef} width={860} height={116} className="w-full h-28 block" />
          </div>

          {micError && (
            <p className="mt-3 text-xs text-[#F87171] bg-[#EF4444]/10 border border-[#EF4444]/30 rounded-lg px-3 py-2">
              {micError}
            </p>
          )}

          {/* Recorder Controls */}
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {!isRecording ? (
              <button
                type="button"
                onClick={startRecording}
                className="h-10 px-5 rounded-lg bg-[#EF4444] hover:bg-[#DC2626] text-white font-semibold text-sm flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <Mic className="w-4 h-4" />
                Yozishni boshlash
              </button>
            ) : (
              <button
                type="button"
                onClick={stopRecording}
                className="h-10 px-5 rounded-lg bg-[#F59E0B] hover:bg-[#FBBF24] text-[#0B0D10] font-semibold text-sm flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <Square className="w-4 h-4 fill-current" />
                To‘xtatish ({recordSec}s)
              </button>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*"
              onChange={handleUploadVoice}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="h-10 px-4 rounded-lg bg-[#191D24] hover:bg-[#222730] border border-[#2A313D] text-sm font-medium text-[#E8EAED] flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <Upload className="w-4 h-4" />
              Ovoz fayli yuklash
            </button>

            {recordedBuffer && (
              <>
                <button
                  type="button"
                  onClick={handlePlayRecorded}
                  className="h-10 px-4 rounded-lg bg-[#191D24] hover:bg-[#222730] border border-[#2A313D] text-sm font-medium text-[#E8EAED] flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                >
                  {isPlaying ? <Square className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                  {isPlaying ? 'To‘xtatish' : 'Tinglash'}
                </button>
                <button
                  type="button"
                  onClick={() => triggerBlobDownload(audioBufferToWavBlob(recordedBuffer), `${profileName || 'ovoz'}.wav`)}
                  className="h-10 px-4 rounded-lg bg-[#191D24] hover:bg-[#222730] border border-[#2A313D] text-sm font-medium text-[#E8EAED] flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                >
                  <Download className="w-4 h-4" />
                  WAV
                </button>
              </>
            )}
          </div>
        </div>

        {/* Measured Acoustic Analysis & Save */}
        {lastAnalysis && (
          <div className="bg-[#12151A] border border-[#222730] rounded-xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
              <div>
                <h3 className="text-base font-semibold text-[#F3F4F6]">O‘lchangan Ovoz Ko‘rsatkichlari</h3>
                <p className="text-xs text-[#8F98A6] mt-0.5">{lastAnalysis.notes}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  placeholder="Profil nomi"
                  className="h-9 px-3 bg-[#0D1014] border border-[#222730] focus:border-[#F59E0B] focus:outline-none rounded-lg text-sm text-[#E8EAED] w-48"
                />
                <button
                  type="button"
                  onClick={handleSaveProfile}
                  className="h-9 px-4 rounded-lg bg-[#F59E0B] hover:bg-[#FBBF24] text-[#0B0D10] font-semibold text-xs transition-colors whitespace-nowrap shrink-0"
                >
                  Profilni saqlash
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-3 border-t border-[#1D222B]">
              <div>
                <span className="text-xs text-[#8F98A6]">Asosiy chastota</span>
                <p className="text-xl font-bold font-mono-tabular text-[#F3F4F6] mt-1">
                  {lastAnalysis.pitchHz} Hz
                </p>
              </div>
              <div>
                <span className="text-xs text-[#8F98A6]">Yorqinlik</span>
                <p className="text-xl font-bold font-mono-tabular text-[#F3F4F6] mt-1">
                  {Math.round(lastAnalysis.brightnessHz)} Hz
                </p>
              </div>
              <div>
                <span className="text-xs text-[#8F98A6]">Dinamik daraja</span>
                <p className="text-xl font-bold font-mono-tabular text-[#F3F4F6] mt-1">
                  {lastAnalysis.rmsDb} dB
                </p>
              </div>
              <div>
                <span className="text-xs text-[#8F98A6]">Davomiylik</span>
                <p className="text-xl font-bold font-mono-tabular text-[#F3F4F6] mt-1">
                  {lastAnalysis.sampleDurationSec} s
                </p>
              </div>
            </div>

            {recordedBuffer && (
              <div className="mt-5 flex flex-wrap gap-3 pt-4 border-t border-[#1D222B]">
                <button
                  type="button"
                  onClick={() => onSendAudioToEditor(recordedBuffer, profileName || 'Yozilgan ovoz')}
                  className="h-9 px-4 rounded-lg bg-[#191D24] hover:bg-[#222730] border border-[#2A313D] text-xs font-medium text-[#E8EAED] flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                >
                  <Wand2 className="w-3.5 h-3.5 text-[#F59E0B]" />
                  Audio Tahrirda ochish
                </button>
                <button
                  type="button"
                  onClick={() => onSendAudioToVideo(recordedBuffer, profileName || 'Shaxsiy diktor')}
                  className="h-9 px-4 rounded-lg bg-[#191D24] hover:bg-[#222730] border border-[#2A313D] text-xs font-medium text-[#E8EAED] flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                >
                  <ArrowRight className="w-3.5 h-3.5 text-[#F59E0B]" />
                  Slayd Videoga biriktirish
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right Column: Saved Voice Profiles */}
      <aside className="bg-[#12151A] border border-[#222730] rounded-xl p-4 h-fit">
        <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#222730]">
          <h2 className="text-sm font-semibold text-[#F3F4F6]">Saqlangan Profillar</h2>
          <span className="text-xs font-mono-tabular text-[#8F98A6]">{voiceProfiles.length} ta</span>
        </div>

        {voiceProfiles.length === 0 ? (
          <p className="text-xs text-[#6E7787] leading-relaxed py-4">
            Hali shaxsiy ovoz profili saqlanmagan. Chapdagi matnlardan birini mikrofonga o‘qib saqlang — u Matn-Ovoz bo‘limida avtomatik qo‘llanadi.
          </p>
        ) : (
          <div className="divide-y divide-[#1D222B]">
            {voiceProfiles.map((p) => {
              const isActive = p.id === activeVoiceProfileId;
              return (
                <div key={p.id} className="py-3 first:pt-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#F3F4F6] truncate">{p.name}</p>
                      <p className="text-xs text-[#8F98A6] font-mono-tabular mt-0.5">
                        {p.pitchHz} Hz · {p.rmsDb} dB · {p.sampleDurationSec}s
                      </p>
                      <p className="text-xs text-[#6E7787] mt-1">{p.notes}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteVoiceProfile(p.id)}
                      className="p-1.5 text-[#6E7787] hover:text-[#EF4444] transition-colors shrink-0"
                      title="O‘chirish"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectVoiceProfile(isActive ? null : p.id)}
                    className={`mt-2.5 w-full h-8 rounded-md text-xs font-medium transition-colors ${
                      isActive
                        ? 'bg-[#F59E0B] text-[#0B0D10]'
                        : 'bg-[#191D24] hover:bg-[#222730] text-[#E8EAED]'
                    }`}
                  >
                    {isActive ? 'Faol profil (Bekor qilish)' : 'Matn-Ovozda ishlatish'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </aside>
    </div>
  );
}
