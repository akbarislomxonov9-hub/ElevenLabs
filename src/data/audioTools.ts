import { AudioToolItem } from '../types/studio';

const rawTools: Omit<AudioToolItem, 'number'>[] = [
  // 1. Asosiy kesish (10)
  { id: 't-split', name: 'Bo‘lish (Split)', category: 'Asosiy kesish', description: 'Kursor turgan nuqtadan marker/qism ajratish', actionType: 'split' },
  { id: 't-trim', name: 'Tanlanganni kesish', category: 'Asosiy kesish', description: 'Faqat belgilangan diapazonni qoldirish', actionType: 'trimSelection' },
  { id: 't-delete-sel', name: 'Bo‘lakni o‘chirish', category: 'Asosiy kesish', description: 'Belgilangan audio qismini olib tashlash', actionType: 'deleteSelection' },
  { id: 't-duplicate', name: 'Nusxalab ulash', category: 'Asosiy kesish', description: 'Audioni oxiriga takror qo‘shish', actionType: 'duplicateClip' },
  { id: 't-reverse', name: 'Teskari aylantirish', category: 'Asosiy kesish', description: 'Audioni orqadan oldinga o‘qish', actionType: 'reverse' },
  { id: 't-remove-silence', name: 'Sukunatni qirqish', category: 'Asosiy kesish', description: 'Jim turgan bo‘shliqlarni avtomatik qisqartirish', actionType: 'removeSilence' },
  { id: 't-fade-in-auto', name: 'Tez kirish (Fade In)', category: 'Asosiy kesish', description: 'Boshlanishiga 1.2s yumshoq kirish qo‘shish', actionType: 'fadeInAuto' },
  { id: 't-fade-out-auto', name: 'Tez tugash (Fade Out)', category: 'Asosiy kesish', description: 'Oxiriga 1.5s yumshoq pasayish qo‘shish', actionType: 'fadeOutAuto' },
  { id: 't-fade-in-slide', name: 'Kirish davomiyligi', category: 'Asosiy kesish', description: 'Fade In uzunligini sozlash', actionType: 'param', paramKey: 'fadeInSec', paramMin: 0, paramMax: 5, paramStep: 0.1, paramUnit: 's' },
  { id: 't-fade-out-slide', name: 'Tugash davomiyligi', category: 'Asosiy kesish', description: 'Fade Out uzunligini sozlash', actionType: 'param', paramKey: 'fadeOutSec', paramMin: 0, paramMax: 5, paramStep: 0.1, paramUnit: 's' },

  // 2. EQ va chastota (10)
  { id: 't-eq-low', name: 'Past chastota (100Hz)', category: 'EQ va chastota', description: 'Bas va chuqur ohangni rostlash', actionType: 'param', paramKey: 'eqLow', paramMin: -12, paramMax: 12, paramStep: 0.5, paramUnit: 'dB' },
  { id: 't-eq-lowmid', name: 'Quyi o‘rta (320Hz)', category: 'EQ va chastota', description: 'Bo‘g‘iqlik yoki to‘qlikni boshqarish', actionType: 'param', paramKey: 'eqLowMid', paramMin: -12, paramMax: 12, paramStep: 0.5, paramUnit: 'dB' },
  { id: 't-eq-mid', name: 'O‘rta chastota (1kHz)', category: 'EQ va chastota', description: 'Asosiy nutq tanasini muvozanatlash', actionType: 'param', paramKey: 'eqMid', paramMin: -12, paramMax: 12, paramStep: 0.5, paramUnit: 'dB' },
  { id: 't-eq-highmid', name: 'Yuqori o‘rta (3.5kHz)', category: 'EQ va chastota', description: 'Tiniqlik va diksiya aniqligi', actionType: 'param', paramKey: 'eqHighMid', paramMin: -12, paramMax: 12, paramStep: 0.5, paramUnit: 'dB' },
  { id: 't-eq-high', name: 'Yuqori chastota (9kHz)', category: 'EQ va chastota', description: 'Yorqinlik va nafas detallari', actionType: 'param', paramKey: 'eqHigh', paramMin: -12, paramMax: 12, paramStep: 0.5, paramUnit: 'dB' },
  { id: 't-sub-bass', name: 'Sub-Bas kuchaytirish', category: 'EQ va chastota', description: 'Kino darajasidagi chuqur tebranish', actionType: 'param', paramKey: 'subBass', paramMin: 0, paramMax: 12, paramStep: 0.5, paramUnit: 'dB' },
  { id: 't-air-shelf', name: 'Havo qatlami (Air)', category: 'EQ va chastota', description: '12kHz usti shaffof kenglik', actionType: 'param', paramKey: 'airShelf', paramMin: -6, paramMax: 12, paramStep: 0.5, paramUnit: 'dB' },
  { id: 't-highpass', name: 'Quyi kesish (HPF)', category: 'EQ va chastota', description: 'Past shovqin va g‘uvillashni olish', actionType: 'param', paramKey: 'highPassHz', paramMin: 20, paramMax: 1200, paramStep: 10, paramUnit: 'Hz' },
  { id: 't-lowpass', name: 'Yuqori kesish (LPF)', category: 'EQ va chastota', description: 'O‘tkir va chiyillash tovushlarini yumshatish', actionType: 'param', paramKey: 'lowPassHz', paramMin: 1000, paramMax: 20000, paramStep: 100, paramUnit: 'Hz' },
  { id: 't-eq-reset', name: 'EQ ni nollash', category: 'EQ va chastota', description: 'Barcha chastota polosalarini tiklash', actionType: 'resetEq' },

  // 3. Dinamika (10)
  { id: 't-gain', name: 'Asosiy ovoz balandligi', category: 'Dinamika', description: 'Chiqish quvvatini boshqarish', actionType: 'param', paramKey: 'gain', paramMin: 0, paramMax: 2.5, paramStep: 0.05, paramUnit: 'x' },
  { id: 't-normalize', name: 'Normallashtirish (-1dB)', category: 'Dinamika', description: 'Eng baland nuqtani optimal darajaga chiqarish', actionType: 'normalize' },
  { id: 't-autolevel', name: 'Avto-balans', category: 'Dinamika', description: 'Past va baland joylarni tenglashtirish', actionType: 'autoLevel' },
  { id: 't-comp-thresh', name: 'Kompressor chegarasi', category: 'Dinamika', description: 'Qaysi balandlikdan boshlab siqish', actionType: 'param', paramKey: 'compThreshold', paramMin: -60, paramMax: 0, paramStep: 1, paramUnit: 'dB' },
  { id: 't-comp-ratio', name: 'Kompressor nisbati', category: 'Dinamika', description: 'Siqish kuchi (1:1 dan 20:1 gacha)', actionType: 'param', paramKey: 'compRatio', paramMin: 1, paramMax: 20, paramStep: 0.5, paramUnit: ':1' },
  { id: 't-comp-attack', name: 'Kompressor hujumi', category: 'Dinamika', description: 'Siqish tezligini sozlash', actionType: 'param', paramKey: 'compAttack', paramMin: 0.001, paramMax: 0.2, paramStep: 0.005, paramUnit: 's' },
  { id: 't-comp-release', name: 'Kompressor bo‘shatish', category: 'Dinamika', description: 'Qayta ochilish vaqti', actionType: 'param', paramKey: 'compRelease', paramMin: 0.05, paramMax: 1, paramStep: 0.05, paramUnit: 's' },
  { id: 't-limiter', name: 'Limiter shifti', category: 'Dinamika', description: 'Ovoz yirtilib ketishini oldini olish', actionType: 'param', paramKey: 'limiterCeiling', paramMin: -12, paramMax: 0, paramStep: 0.5, paramUnit: 'dB' },
  { id: 't-punch-preset', name: 'Zarbli kompressor', category: 'Dinamika', description: 'Radio va reklama uchun zich dinamika', actionType: 'param', presetPatch: { compThreshold: -24, compRatio: 5.5, compAttack: 0.01, gain: 1.25 } },
  { id: 't-soft-dyn', name: 'Yumshoq dinamika', category: 'Dinamika', description: 'Tabiiy audiokitob siqish darajasi', actionType: 'param', presetPatch: { compThreshold: -18, compRatio: 2.2, compAttack: 0.03, compRelease: 0.28 } },

  // 4. Shovqin tozalash (10)
  { id: 't-gate', name: 'Shovqin darvozasi (Gate)', category: 'Shovqin tozalash', description: 'Past fon shovqinini avtomatik bosish', actionType: 'param', paramKey: 'noiseGateThreshold', paramMin: -90, paramMax: -10, paramStep: 2, paramUnit: 'dB' },
  { id: 't-deesser', name: 'De-Esser (S/Sh kesish)', category: 'Shovqin tozalash', description: 'O‘tkir sibilant harflarni yumshatish', actionType: 'param', paramKey: 'deEsser', paramMin: 0, paramMax: 1, paramStep: 0.05, paramUnit: '' },
  { id: 't-notch', name: 'Notch filtr (Chastota)', category: 'Shovqin tozalash', description: 'Aniq g‘uvillash chastotasini o‘chirish', actionType: 'param', paramKey: 'notchHz', paramMin: 0, paramMax: 8000, paramStep: 50, paramUnit: 'Hz' },
  { id: 't-dehum-50', name: '50Hz tarmoq shovqini', category: 'Shovqin tozalash', description: 'Elektr rozetka g‘uvillashini tozalash', actionType: 'param', presetPatch: { notchHz: 50, highPassHz: 75 } },
  { id: 't-dehum-60', name: '60Hz tarmoq shovqini', category: 'Shovqin tozalash', description: '60Hz chastotali fonni kesish', actionType: 'param', presetPatch: { notchHz: 60, highPassHz: 85 } },
  { id: 't-dewind', name: 'Shamolni kamaytirish', category: 'Shovqin tozalash', description: 'Mikrofonga urilgan shamolni bosish', actionType: 'param', presetPatch: { highPassHz: 180, eqLow: -4 } },
  { id: 't-derumble', name: 'Titrashni tozalash', category: 'Shovqin tozalash', description: 'Stol va qadam tovushlarini olish', actionType: 'param', presetPatch: { highPassHz: 120, eqLow: -2 } },
  { id: 't-dehiss', name: 'Shivir-shovqin (Hiss)', category: 'Shovqin tozalash', description: 'Yuqori chastotadagi shitirlashni pasaytirish', actionType: 'param', presetPatch: { lowPassHz: 11500, eqHigh: -3 } },
  { id: 't-voice-iso', name: 'Nutqni ajratish', category: 'Shovqin tozalash', description: 'Ovoz polosasini ajratib tozalash', actionType: 'param', presetPatch: { highPassHz: 140, lowPassHz: 9500, vocalPresence: 4 } },
  { id: 't-clean-room', name: 'Xona aksini bosish', category: 'Shovqin tozalash', description: 'Quruq vokal uchun past-o‘rta tozalash', actionType: 'param', presetPatch: { eqLowMid: -3.5, highPassHz: 100, reverbMix: 0 } },

  // 5. Vokal shakllash (10)
  { id: 't-presence', name: 'Vokal mavjudligi', category: 'Vokal shakllash', description: 'Ovozni oldingi planga olib chiqish', actionType: 'param', paramKey: 'vocalPresence', paramMin: 0, paramMax: 12, paramStep: 0.5, paramUnit: 'dB' },
  { id: 't-warmth', name: 'Ovoz iliqligi', category: 'Vokal shakllash', description: 'Yumshoq analog garmonik rang berish', actionType: 'param', paramKey: 'warmth', paramMin: 0, paramMax: 1, paramStep: 0.05, paramUnit: '' },
  { id: 't-brightness', name: 'Ovoz yorqinligi', category: 'Vokal shakllash', description: 'Umumiy tiniqlik balansini o‘zgartirish', actionType: 'param', paramKey: 'brightness', paramMin: -6, paramMax: 6, paramStep: 0.5, paramUnit: 'dB' },
  { id: 't-drive', name: 'Analog to‘yinish', category: 'Vokal shakllash', description: 'Zich va boy xarakter beruvchi saturatsiya', actionType: 'param', paramKey: 'drive', paramMin: 0, paramMax: 100, paramStep: 2, paramUnit: '%' },
  { id: 't-bitcrush', name: 'Lo-Fi raqamli tekstura', category: 'Vokal shakllash', description: 'Retro o‘yin va vintage dona effekti', actionType: 'param', paramKey: 'bitCrush', paramMin: 0, paramMax: 1, paramStep: 0.05, paramUnit: '' },
  { id: 't-radio-voice', name: 'Efir diktori', category: 'Vokal shakllash', description: 'Bir klikda chuqur radio ovozi', actionType: 'param', presetPatch: { highPassHz: 75, eqLow: 4, eqHighMid: 3.5, compThreshold: -22, compRatio: 4.5 } },
  { id: 't-whisper-boost', name: 'Pichirlashni kuchaytirish', category: 'Vokal shakllash', description: 'Past ovoz detallarini ochib berish', actionType: 'param', presetPatch: { eqHighMid: 4.5, eqHigh: 5, compThreshold: -30, compRatio: 5 } },
  { id: 't-chest-tone', name: 'Ko‘krak rezonansi', category: 'Vokal shakllash', description: 'Salobatli va keng past ohang', actionType: 'param', presetPatch: { eqLow: 4.5, eqLowMid: 2.5, subBass: 2 } },
  { id: 't-clarity-pro', name: 'Diktor tiniqligi', category: 'Vokal shakllash', description: 'Har bir bo‘g‘inni ajratib eshittirish', actionType: 'param', presetPatch: { eqLowMid: -2, eqHighMid: 4, eqHigh: 3, deEsser: 0.25 } },
  { id: 't-cinema-nar', name: 'Kino hikoyachisi', category: 'Vokal shakllash', description: 'Iliq, chuqur va keng hikoya ohangi', actionType: 'param', presetPatch: { eqLow: 3.5, vocalPresence: 3, reverbMix: 0.14, reverbDecay: 1.5 } },

  // 6. Makon va revo (10)
  { id: 't-reverb-mix', name: 'Reverberatsiya (Miqdor)', category: 'Makon va revo', description: 'Xona va zal aks-sadosini aralashtirish', actionType: 'param', paramKey: 'reverbMix', paramMin: 0, paramMax: 1, paramStep: 0.02, paramUnit: '' },
  { id: 't-reverb-decay', name: 'Revo davomiyligi', category: 'Makon va revo', description: 'Aks-sadoning cho‘zilish vaqti', actionType: 'param', paramKey: 'reverbDecay', paramMin: 0.2, paramMax: 4.5, paramStep: 0.1, paramUnit: 's' },
  { id: 't-delay-mix', name: 'Echo / Kechikish', category: 'Makon va revo', description: 'Takrorlanuvchi ovoz miqdori', actionType: 'param', paramKey: 'delayMix', paramMin: 0, paramMax: 1, paramStep: 0.02, paramUnit: '' },
  { id: 't-delay-time', name: 'Echo oralig‘i', category: 'Makon va revo', description: 'Takrorlanishlar orasidagi sekund', actionType: 'param', paramKey: 'delayTime', paramMin: 0.04, paramMax: 0.9, paramStep: 0.02, paramUnit: 's' },
  { id: 't-delay-fb', name: 'Echo takror soni', category: 'Makon va revo', description: 'Qayta-qayta eshitilish kuchlanishi', actionType: 'param', paramKey: 'delayFeedback', paramMin: 0, paramMax: 0.78, paramStep: 0.02, paramUnit: '' },
  { id: 't-room-small', name: 'Kichik studiya revo', category: 'Makon va revo', description: 'Tabiiy qisqa xona muhiti', actionType: 'param', presetPatch: { reverbMix: 0.14, reverbDecay: 0.7 } },
  { id: 't-hall-big', name: 'Katta zal revo', category: 'Makon va revo', description: 'Keng konsert zali fazosi', actionType: 'param', presetPatch: { reverbMix: 0.35, reverbDecay: 2.8 } },
  { id: 't-dome-echo', name: 'Gumbaz effekti', category: 'Makon va revo', description: 'Chuqur tarixiy gumbaz sadosi', actionType: 'param', presetPatch: { reverbMix: 0.45, reverbDecay: 3.9, delayMix: 0.14 } },
  { id: 't-slapback', name: 'Slapback zarba', category: 'Makon va revo', description: 'Qisqa 100ms sahna qaytishi', actionType: 'param', presetPatch: { delayMix: 0.28, delayTime: 0.1, delayFeedback: 0.15 } },
  { id: 't-dry-kill', name: 'Quruq signal (Dry)', category: 'Makon va revo', description: 'Barcha echo va revoni o‘chirish', actionType: 'param', presetPatch: { reverbMix: 0, delayMix: 0 } },

  // 7. Modulyatsiya (10)
  { id: 't-chorus', name: 'Xor (Chorus)', category: 'Modulyatsiya', description: 'Ovozni ikkilantirib kengaytirish', actionType: 'param', paramKey: 'chorusMix', paramMin: 0, paramMax: 1, paramStep: 0.02, paramUnit: '' },
  { id: 't-trem-depth', name: 'Tremolo chuqurligi', category: 'Modulyatsiya', description: 'Ritmik ovoz tebranish kuchi', actionType: 'param', paramKey: 'tremoloDepth', paramMin: 0, paramMax: 1, paramStep: 0.02, paramUnit: '' },
  { id: 't-trem-rate', name: 'Tremolo tezligi', category: 'Modulyatsiya', description: 'Sekundiga nechta tebranish', actionType: 'param', paramKey: 'tremoloRate', paramMin: 0.5, paramMax: 12, paramStep: 0.5, paramUnit: 'Hz' },
  { id: 't-double-v', name: 'Ikki ovoz qatlami', category: 'Modulyatsiya', description: 'Boy stereo dubl effekti', actionType: 'param', presetPatch: { chorusMix: 0.48, stereoWidth: 1.5 } },
  { id: 't-shimmer', name: 'Yaltiroq tebranish', category: 'Modulyatsiya', description: 'Mayin kinematik suzish', actionType: 'param', presetPatch: { chorusMix: 0.3, reverbMix: 0.32, reverbDecay: 2.4 } },
  { id: 't-pulse-slow', name: 'Sekin pulsatsiya', category: 'Modulyatsiya', description: 'Yumshoq nafasdek tebranish', actionType: 'param', presetPatch: { tremoloDepth: 0.45, tremoloRate: 2 } },
  { id: 't-pulse-fast', name: 'Tez vibrato', category: 'Modulyatsiya', description: 'Elektron effektli tez tebranish', actionType: 'param', presetPatch: { tremoloDepth: 0.65, tremoloRate: 9.5 } },
  { id: 't-robot-mod', name: 'Robot ohangi', category: 'Modulyatsiya', description: 'Mexanik raqamli ovoz sintezi', actionType: 'param', presetPatch: { tremoloDepth: 0.85, tremoloRate: 12, bitCrush: 0.4 } },
  { id: 't-vinyl-wobble', name: 'Eski lenta effekti', category: 'Modulyatsiya', description: 'Nostaljik tebranuvchi plastinka', actionType: 'param', presetPatch: { chorusMix: 0.25, drive: 18, lowPassHz: 7500 } },
  { id: 't-mod-off', name: 'Modulyatsiyani o‘chirish', category: 'Modulyatsiya', description: 'Chorus va tremoloni tozalash', actionType: 'param', presetPatch: { chorusMix: 0, tremoloDepth: 0 } },

  // 8. Stereo va fazo (10)
  { id: 't-pan', name: 'Balans (Chap / O‘ng)', category: 'Stereo va fazo', description: 'Ovozni chap yoki o‘ng quloqqa surish', actionType: 'param', paramKey: 'pan', paramMin: -1, paramMax: 1, paramStep: 0.05, paramUnit: '' },
  { id: 't-stereo-w', name: 'Stereo kenglik', category: 'Stereo va fazo', description: 'Maydon kengligini boshqarish', actionType: 'param', paramKey: 'stereoWidth', paramMin: 0, paramMax: 2, paramStep: 0.05, paramUnit: 'x' },
  { id: 't-pan-left', name: 'Chapga joylash', category: 'Stereo va fazo', description: 'Balansni chapga (-60%) surish', actionType: 'param', presetPatch: { pan: -0.6 } },
  { id: 't-pan-right', name: 'O‘ngga joylash', category: 'Stereo va fazo', description: 'Balansni o‘ngga (+60%) surish', actionType: 'param', presetPatch: { pan: 0.6 } },
  { id: 't-pan-center', name: 'Markazga qaytarish', category: 'Stereo va fazo', description: 'Balansni 0 markazga qo‘yish', actionType: 'param', presetPatch: { pan: 0 } },
  { id: 't-mono', name: 'Mono formatga o‘tish', category: 'Stereo va fazo', description: 'Ikkala kanalni bir tekis birlashtirish', actionType: 'monoDownmix' },
  { id: 't-swap-lr', name: 'Kanallarni almashtirish', category: 'Stereo va fazo', description: 'Chap va o‘ng kanallarni o‘rnini almashtirish', actionType: 'swapChannels' },
  { id: 't-invert-phase', name: 'Fazani teskarilash', category: 'Stereo va fazo', description: '180° faza inversiyasini qo‘llash', actionType: 'invertPhase' },
  { id: 't-wide-150', name: 'Keng kino stereo', category: 'Stereo va fazo', description: 'Stereo kenglikni 1.5x ga oshirish', actionType: 'param', presetPatch: { stereoWidth: 1.5 } },
  { id: 't-focus-center', name: 'Mono markaz fokus', category: 'Stereo va fazo', description: 'Diktorni aniq markazga jamlash', actionType: 'param', presetPatch: { stereoWidth: 0.4, pan: 0 } },

  // 9. Tezlik va ton (10)
  { id: 't-speed', name: 'Ijro tezligi', category: 'Tezlik va ton', description: 'Audioni sekinlatish yoki tezlashtirish', actionType: 'param', paramKey: 'playbackRate', paramMin: 0.5, paramMax: 2.0, paramStep: 0.05, paramUnit: 'x' },
  { id: 't-speed-075', name: '0.75x sekin', category: 'Tezlik va ton', description: 'Tushunarli sekin o‘qish rejimi', actionType: 'param', presetPatch: { playbackRate: 0.75 } },
  { id: 't-speed-085', name: '0.85x kino ohangi', category: 'Tezlik va ton', description: 'Chuqurroq dramatik sekinlashuv', actionType: 'param', presetPatch: { playbackRate: 0.85 } },
  { id: 't-speed-100', name: '1.0x asl tezlik', category: 'Tezlik va ton', description: 'Standart asl tempni tiklash', actionType: 'param', presetPatch: { playbackRate: 1.0 } },
  { id: 't-speed-125', name: '1.25x tezroq', category: 'Tezlik va ton', description: 'Reels va Shorts uchun dinamik temp', actionType: 'param', presetPatch: { playbackRate: 1.25 } },
  { id: 't-speed-150', name: '1.5x juda tez', category: 'Tezlik va ton', description: 'Qisqa tahlil va tezkor ko‘rib chiqish', actionType: 'param', presetPatch: { playbackRate: 1.5 } },
  { id: 't-deep-shift', name: 'Yo‘g‘onroq ton', category: 'Tezlik va ton', description: 'Pastroq va salobatli obraz', actionType: 'param', presetPatch: { playbackRate: 0.82, eqLow: 4 } },
  { id: 't-high-shift', name: 'Ingichkaroq ton', category: 'Tezlik va ton', description: 'Balandroq va yengilroq obraz', actionType: 'param', presetPatch: { playbackRate: 1.28, highPassHz: 150 } },
  { id: 't-slow-reverb', name: 'Slowed + Reverb', category: 'Tezlik va ton', description: 'Mashhur atmosferali trend effekti', actionType: 'param', presetPatch: { playbackRate: 0.84, reverbMix: 0.38, reverbDecay: 2.8, lowPassHz: 10500 } },
  { id: 't-nightcore', name: 'Tez + Yorqin', category: 'Tezlik va ton', description: 'Energiyali yuqori temp effekti', actionType: 'param', presetPatch: { playbackRate: 1.22, eqHigh: 3, brightness: 2 } },

  // 10. Tezkor tahrir (10)
  { id: 't-undo', name: 'Bekor qilish (Undo)', category: 'Tezkor tahrir', description: 'Oxirgi o‘zgarishni ortga qaytarish', actionType: 'undo' },
  { id: 't-redo', name: 'Qayta bajarish (Redo)', category: 'Tezkor tahrir', description: 'Bekor qilingan amalni qaytarish', actionType: 'redo' },
  { id: 't-marker-add', name: 'Marker qo‘yish', category: 'Tezkor tahrir', description: 'Kursor nuqtasini belgilab qo‘yish', actionType: 'addMarker' },
  { id: 't-marker-clear', name: 'Markerlarni tozalash', category: 'Tezkor tahrir', description: 'Barcha belgilarni o‘chirish', actionType: 'clearMarkers' },
  { id: 't-zoom-in', name: 'Yaqinlashtirish (+)', category: 'Tezkor tahrir', description: 'To‘lqin shaklini kattalashtirish', actionType: 'zoomIn' },
  { id: 't-zoom-out', name: 'Uzoqlashtirish (-)', category: 'Tezkor tahrir', description: 'Ko‘proq vaqtni ekranga sig‘dirish', actionType: 'zoomOut' },
  { id: 't-zoom-fit', name: 'To‘liq sig‘dirish', category: 'Tezkor tahrir', description: 'Butun audioni bir ekranda ko‘rsatish', actionType: 'zoomFit' },
  { id: 't-select-all', name: 'Hammasini tanlash', category: 'Tezkor tahrir', description: 'Boshidan oxirigacha diapazon tanlash', actionType: 'selectAll' },
  { id: 't-loop', name: 'Takror ijro (Loop)', category: 'Tezkor tahrir', description: 'Tanlangan joyni uzluksiz aylantirish', actionType: 'loopToggle' },
  { id: 't-reset-all', name: 'Hammasini tiklash', category: 'Tezkor tahrir', description: 'Barcha 100 ta vosita sozlamasini nollash', actionType: 'resetAll' },
];

export const AUDIO_TOOLS: AudioToolItem[] = rawTools.map((tool, index) => ({
  ...tool,
  number: index + 1,
}));
