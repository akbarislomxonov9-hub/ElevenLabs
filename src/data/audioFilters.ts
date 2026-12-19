import { AudioFilterPreset } from '../types/studio';

export const AUDIO_FILTERS: AudioFilterPreset[] = [
  // 1. Studiya (5)
  { id: 'studio-clean', name: 'Studiya Tiniq', category: 'Studiya', description: 'Shaffof balans va toza diksiya', params: { highPassHz: 85, eqLow: 1, eqMid: 0, eqHighMid: 2.5, eqHigh: 2, compThreshold: -18, compRatio: 3, vocalPresence: 2 } },
  { id: 'studio-condenser', name: 'Kondensator U87', category: 'Studiya', description: 'Iliq past va ipakdek yuqori chastota', params: { highPassHz: 75, eqLow: 2, eqLowMid: -1.5, eqHighMid: 3, eqHigh: 3.5, airShelf: 3, compThreshold: -20, compRatio: 3.2 } },
  { id: 'studio-master', name: 'Master Balans', category: 'Studiya', description: 'Yakuniy nashr uchun tekis va kuchli', params: { highPassHz: 60, eqLow: 1.5, eqMid: 0.5, eqHigh: 2.5, compThreshold: -15, compRatio: 3.8, limiterCeiling: -0.3, gain: 1.15 } },
  { id: 'studio-flat-ref', name: 'Referens Neytral', category: 'Studiya', description: 'Barcha bo‘yashsiz sof signal', params: { highPassHz: 30, lowPassHz: 20000, eqLow: 0, eqLowMid: 0, eqMid: 0, eqHighMid: 0, eqHigh: 0, reverbMix: 0, drive: 0 } },
  { id: 'studio-booth', name: 'Akustik Kabina', category: 'Studiya', description: 'Quruq va yaqin studiya ovozi', params: { highPassHz: 100, eqLowMid: -2.5, eqHighMid: 3, compThreshold: -22, compRatio: 4, reverbMix: 0.04, reverbDecay: 0.4 } },

  // 2. Radio (5)
  { id: 'radio-fm', name: 'FM Diktori', category: 'Radio', description: 'Kuchli past va zich efir ovozi', params: { highPassHz: 70, eqLow: 4.5, eqLowMid: -1, eqHighMid: 3.5, eqHigh: 2, compThreshold: -24, compRatio: 5.5, drive: 6, gain: 1.2 } },
  { id: 'radio-podcast', name: 'Podkast Pro', category: 'Radio', description: 'Quloqni charchatmaydigan tiniq suhbat', params: { highPassHz: 85, eqLow: 3, eqLowMid: -2, eqHighMid: 2.5, eqHigh: 1.5, compThreshold: -21, compRatio: 4, deEsser: 0.35 } },
  { id: 'radio-news', name: 'Yangiliklar Efiri', category: 'Radio', description: 'Aniq konsonantlar va yuqori aniqlik', params: { highPassHz: 110, eqLow: 1, eqLowMid: -2, eqMid: 2, eqHighMid: 4.5, compThreshold: -20, compRatio: 4.5 } },
  { id: 'radio-am', name: 'AM Translyatsiya', category: 'Radio', description: 'Klassik tor diapazonli radio', params: { highPassHz: 380, lowPassHz: 3400, eqMid: 4, drive: 18, compThreshold: -22, compRatio: 6 } },
  { id: 'radio-walkie', name: 'Ratsiya Aloqa', category: 'Radio', description: 'Qisqa to‘lqinli aloqa effekti', params: { highPassHz: 520, lowPassHz: 2600, eqMid: 6.5, drive: 34, compRatio: 8, compThreshold: -26 } },

  // 3. Kino (5)
  { id: 'cinema-trailer', name: 'Treyler Bas', category: 'Kino', description: 'Zilzila darajasidagi chuqur kino ovozi', params: { highPassHz: 45, eqLow: 6.5, subBass: 5, eqHighMid: 3, eqHigh: 2, compThreshold: -22, compRatio: 5, reverbMix: 0.22, reverbDecay: 2.2 } },
  { id: 'cinema-imax', name: 'IMAX Zal', category: 'Kino', description: 'Keng hajmli zal va ravshan markaz', params: { eqLow: 4, eqMid: 1, eqHigh: 3.5, stereoWidth: 1.6, reverbMix: 0.28, reverbDecay: 2.6, airShelf: 3 } },
  { id: 'cinema-doc', name: 'Hujjatli Film', category: 'Kino', description: 'Vazmin, iliq va hikoya qiluvchi', params: { highPassHz: 75, eqLow: 2.8, eqLowMid: 0.8, eqHighMid: 1.8, compThreshold: -19, compRatio: 3, reverbMix: 0.08, reverbDecay: 1.1 } },
  { id: 'cinema-noir', name: 'Kino Nuar', category: 'Kino', description: 'Sirli qorong‘u detektiv muhiti', params: { highPassHz: 110, lowPassHz: 7500, eqLowMid: 2.5, eqMid: 1.5, reverbMix: 0.26, reverbDecay: 1.9, drive: 8 } },
  { id: 'cinema-action', name: 'Jangari Sahna', category: 'Kino', description: 'Zarbli va maksimal dinamik kuch', params: { eqLow: 5, eqHighMid: 4, eqHigh: 2.5, compThreshold: -24, compRatio: 6, drive: 14, gain: 1.2 } },

  // 4. Vokal (5)
  { id: 'vocal-crystal', name: 'Vokal Billur', category: 'Vokal', description: 'Har bir nafas va bo‘g‘in kristal tiniq', params: { highPassHz: 95, eqLowMid: -2, eqHighMid: 4, eqHigh: 4.5, airShelf: 4, deEsser: 0.3, compThreshold: -20, compRatio: 3.5 } },
  { id: 'vocal-baritone', name: 'Bariton Kuchi', category: 'Vokal', description: 'Erkak ovoziga chuqurlik va vazminlik', params: { highPassHz: 60, eqLow: 5, eqLowMid: 2, eqHighMid: 2, compThreshold: -20, compRatio: 3.8 } },
  { id: 'vocal-soprano', name: 'Nafis Soprano', category: 'Vokal', description: 'Ayol ovoziga yorqinlik va havo', params: { highPassHz: 130, eqLowMid: -2, eqHighMid: 3.5, eqHigh: 4.5, airShelf: 5, reverbMix: 0.14, reverbDecay: 1.5 } },
  { id: 'vocal-asmr', name: 'Yaqin ASMR', category: 'Vokal', description: 'Pichirlash va mayin detallarni ochadi', params: { highPassHz: 120, eqHighMid: 5, eqHigh: 6, airShelf: 6, compThreshold: -30, compRatio: 5, gain: 1.25 } },
  { id: 'vocal-audiobook', name: 'Audiokitob', category: 'Vokal', description: 'Uzoq tinglash uchun tabiiy yumshoqlik', params: { highPassHz: 80, eqLow: 1.5, eqLowMid: -1, eqHighMid: 1.5, eqHigh: 1, compThreshold: -18, compRatio: 2.8, deEsser: 0.4 } },

  // 5. Iliq (5)
  { id: 'warm-tube', name: 'Lampa Iliqligi', category: 'Iliq', description: 'Analog lampali kuchaytirgich hidi', params: { eqLow: 3.5, eqLowMid: 1.5, eqHigh: -1, drive: 16, warmth: 0.65, compRatio: 3 } },
  { id: 'warm-velvet', name: 'Baxmal Ovoz', category: 'Iliq', description: 'Yumshoq, silliq va o‘tkirliksiz', params: { eqLow: 3, eqMid: 0.5, eqHighMid: -2, eqHigh: -2.5, lowPassHz: 11500, warmth: 0.7 } },
  { id: 'warm-tape', name: 'Magnit Lenta', category: 'Iliq', description: 'Qalin o‘rta va mayin yuqori qirqim', params: { eqLow: 2.5, eqLowMid: 2, eqHigh: -2, lowPassHz: 10500, drive: 22, compRatio: 3.5 } },
  { id: 'warm-autumn', name: 'Oltin Kuz', category: 'Iliq', description: 'Sokkin, samimiy va chuqur rang', params: { eqLow: 3, eqLowMid: 1.8, eqHighMid: 0.5, reverbMix: 0.12, reverbDecay: 1.3 } },
  { id: 'warm-cafe', name: 'Qahvaxona', category: 'Iliq', description: 'Yaqin va iliq xona akustikasi', params: { eqLow: 2, eqHigh: -1.5, reverbMix: 0.18, reverbDecay: 0.9, lowPassHz: 12000 } },

  // 6. Tiniq (5)
  { id: 'bright-hd', name: 'HD Aniqlik', category: 'Tiniq', description: 'Eng kichik detallargacha ravshan', params: { highPassHz: 90, eqLowMid: -1.8, eqHighMid: 4, eqHigh: 5, airShelf: 5, brightness: 3 } },
  { id: 'bright-air', name: 'Sof Havo', category: 'Tiniq', description: 'Ochiq va keng yuqori spektr', params: { eqHighMid: 2.5, eqHigh: 6, airShelf: 7, stereoWidth: 1.3 } },
  { id: 'bright-crisp', name: 'Keskin Diksiya', category: 'Tiniq', description: 'Tushunarli talaffuz uchun urg‘uli', params: { highPassHz: 110, eqLowMid: -3, eqMid: 2.5, eqHighMid: 5, compThreshold: -19, compRatio: 3.5 } },
  { id: 'bright-glass', name: 'Shisha Yaltirash', category: 'Tiniq', description: 'Yengil va porloq yuqori ohanglar', params: { eqLow: -2, eqHighMid: 4.5, eqHigh: 5.5, reverbMix: 0.15, reverbDecay: 1.2 } },
  { id: 'bright-youtube', name: 'YouTube Bloger', category: 'Tiniq', description: 'Smartfon va noutbukda zo‘r chiqadi', params: { highPassHz: 95, eqLow: 2, eqLowMid: -2, eqHighMid: 3.8, eqHigh: 3, compThreshold: -20, compRatio: 4.2, gain: 1.18 } },

  // 7. Akustika (5)
  { id: 'acoustic-room', name: 'Kichik Xona', category: 'Akustika', description: 'Tabiiy uy xonasi aks-sadosi', params: { reverbMix: 0.16, reverbDecay: 0.75, eqLow: 1, eqHigh: -1 } },
  { id: 'acoustic-hall', name: 'Konsert Zali', category: 'Akustika', description: 'Boy va muhtasham zal reverberatsiyasi', params: { reverbMix: 0.34, reverbDecay: 2.8, stereoWidth: 1.45, eqHigh: 1.5 } },
  { id: 'acoustic-mosque', name: 'Gumbaz Aks-sadosi', category: 'Akustika', description: 'Uzoq cho‘ziladigan salobatli gumbaz', params: { reverbMix: 0.48, reverbDecay: 4.1, delayMix: 0.12, delayTime: 0.34, eqLow: 2 } },
  { id: 'acoustic-stage', name: 'Ochiq Sahna', category: 'Akustika', description: 'Mikrofon va keng maydon hissi', params: { highPassHz: 90, eqHighMid: 3, delayMix: 0.16, delayTime: 0.24, reverbMix: 0.2, reverbDecay: 1.4 } },
  { id: 'acoustic-wood', name: 'Yog‘och Zal', category: 'Akustika', description: 'Iliq organik yog‘och aks-sadosi', params: { eqLow: 2, eqLowMid: 1.5, eqHigh: -1.5, reverbMix: 0.24, reverbDecay: 1.5 } },

  // 8. Makon (5)
  { id: 'space-echo', name: 'Chuqur Echo', category: 'Makon', description: 'Ritmik qaytuvchi kechikish effekti', params: { delayMix: 0.32, delayTime: 0.36, delayFeedback: 0.46, reverbMix: 0.18, reverbDecay: 1.8 } },
  { id: 'space-slap', name: 'Slapback Qisqa', category: 'Makon', description: 'Tez qaytuvchi qalin sahna ovozi', params: { delayMix: 0.28, delayTime: 0.11, delayFeedback: 0.18, eqHighMid: 2 } },
  { id: 'space-canyon', name: 'Dara Sadosi', category: 'Makon', description: 'Uzoq tog‘ darasidek takrorlanish', params: { delayMix: 0.42, delayTime: 0.58, delayFeedback: 0.58, reverbMix: 0.38, reverbDecay: 3.4 } },
  { id: 'space-wide', name: 'Keng Stereo', category: 'Makon', description: 'Quloqchinlarda 360° kenglik hissi', params: { stereoWidth: 1.85, chorusMix: 0.25, reverbMix: 0.16, reverbDecay: 1.3 } },
  { id: 'space-dream', name: 'Orzu Buluti', category: 'Makon', description: 'Yumshoq, suzuvchi efir muhiti', params: { lowPassHz: 9500, reverbMix: 0.52, reverbDecay: 3.8, chorusMix: 0.35, delayMix: 0.2 } },

  // 9. Retro (5)
  { id: 'retro-vinyl', name: 'Vinil Plastinka', category: 'Retro', description: 'Eski plastinkaga xos iliq rang', params: { highPassHz: 140, lowPassHz: 8500, eqMid: 2, drive: 14, warmth: 0.5 } },
  { id: 'retro-cassette', name: 'Kasseta 90-yillar', category: 'Retro', description: 'Biros siqilgan nostaljik lenta', params: { highPassHz: 180, lowPassHz: 7800, eqLowMid: 3, drive: 24, compRatio: 5 } },
  { id: 'retro-telephone', name: 'Eski Telefon', category: 'Retro', description: 'Klassik trubka ovozi effekti', params: { highPassHz: 480, lowPassHz: 2900, eqMid: 5.5, drive: 16 } },
  { id: 'retro-gramophone', name: 'Grammofon', category: 'Retro', description: '1920-yillar tarixiy plastinkasi', params: { highPassHz: 600, lowPassHz: 2800, eqMid: 6, drive: 32, bitCrush: 0.22 } },
  { id: 'retro-lofi', name: 'Lo-Fi Tungi', category: 'Retro', description: 'Sokin tungi beat va ovoz uyg‘unligi', params: { lowPassHz: 5400, eqLow: 3.5, bitCrush: 0.16, reverbMix: 0.25, reverbDecay: 1.7 } },

  // 10. Effekt (5)
  { id: 'fx-deep-voice', name: 'Bahaybat Past', category: 'Effekt', description: 'Quyi sekinlashgan kuchli obraz', params: { playbackRate: 0.84, eqLow: 6, subBass: 6, drive: 12, reverbMix: 0.18, reverbDecay: 1.8 } },
  { id: 'fx-chipmunk', name: 'Tezkor Multik', category: 'Effekt', description: 'Quvnoq tez va yuqori ovoz', params: { playbackRate: 1.32, eqHighMid: 3, eqHigh: 3, highPassHz: 180 } },
  { id: 'fx-robot', name: 'Robot Tremolo', category: 'Effekt', description: 'Mexanik tebranishli elektron ovoz', params: { tremoloDepth: 0.85, tremoloRate: 11, chorusMix: 0.5, bitCrush: 0.35, drive: 20 } },
  { id: 'fx-megaphone', name: 'Rupor / Megafon', category: 'Effekt', description: 'Ko‘cha karnayi uslubidagi zarba', params: { highPassHz: 620, lowPassHz: 3200, eqMid: 8, drive: 48, compRatio: 10, compThreshold: -26 } },
  { id: 'fx-underwater', name: 'Suv Osti', category: 'Effekt', description: 'Bo‘g‘iq va chuqur suv ichidagi ovoz', params: { lowPassHz: 950, eqLow: 4, chorusMix: 0.35, reverbMix: 0.4, reverbDecay: 2.5 } },
];
