export interface CalibrationScript {
  id: string;
  title: string;
  purpose: string;
  durationHint: string;
  text: string;
}

export const CALIBRATION_SCRIPTS: CalibrationScript[] = [
  {
    id: 'cal-1',
    title: '01. Asosiy unli va undoshlar balansi',
    purpose: 'Ovozning fundamental chastotasi (Hz) va tiniqlik profilini aniq o‘lchash uchun',
    durationHint: '10–14 soniya',
    text: 'Assalomu alaykum! Bugungi quyoshli kunda ovozimning har bir unli va undosh tovushi aniq, tiniq va tabiiy eshitilishi uchun ushbu matnni osoyishta o‘qiyapman. O, a, u, e, i, o‘ — barchasi ravon va baland jaranglaydi.',
  },
  {
    id: 'cal-2',
    title: '02. Diksiya va qattiq-yumshoq undoshlar',
    purpose: 'S, Sh, Ch, Q, G‘, X tovushlaridagi yorqinlik va de-esser chegarasini aniqlash',
    durationHint: '12–16 soniya',
    text: 'Sharqning qadimiy shaharlari — Samarqand, Buxoro va Xiva osmoni ostida shabadalar shivirlaydi. Qushlar charx urib uchadi, g‘azalxonlar qalb qo‘ri bilan she’r o‘qishadi. Chiroyli talaffuz — har bir so‘zning eng go‘zal libosidir.',
  },
  {
    id: 'cal-3',
    title: '03. Intonatsiya va his-tuyg‘u diapazoni',
    purpose: 'Ovozning dinamik kengligi, urg‘u va ritm o‘zgarishlarini olish',
    durationHint: '14–18 soniya',
    text: 'Rostdan ham bu yangilik meni juda hayron qoldirdi! Axir kechagina hammasi tinch va sokin edi. Ammo bugun... katta orzular sari birinchi qadamni tashlash vaqti keldi. Ishonchim komil, biz albatta uddalaymiz!',
  },
  {
    id: 'cal-4',
    title: '04. Diktor va podkast ohangi',
    purpose: 'Qisqa pauzalar va barqaror o‘rtacha nutq tezligini sozlash',
    durationHint: '12–15 soniya',
    text: 'Hurmatli tinglovchilar, yangi mavsumdagi suhbatimizga xush kelibsiz. Bugun biz sifatli audio yaratish, tabiiy ovoz rangini saqlash va tomoshabin e’tiborini birinchi soniyadanoq tortish sirlari haqida gaplashamiz.',
  },
];
