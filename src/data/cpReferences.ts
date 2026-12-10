import { BabMateriConfig } from '../types/exam';
import {
  detectJenjangFromContext,
  EducationJenjang,
  faseFromSdGrade,
  getSdSubjectElements,
  getSdSubjectMeta,
  getSmpSubjectElements,
  getSmpSubjectMeta,
  JenjangSubjectDef,
  normalizeSdGrade,
  normalizeSmpGrade,
  SD_SUBJECT_CATALOG,
  SMP_SUBJECT_CATALOG,
} from './sdSmpCpReferences';

export {
  detectJenjangFromContext,
  faseFromSdGrade,
  normalizeSdGrade,
  normalizeSmpGrade,
  SD_SUBJECT_CATALOG,
  SMP_SUBJECT_CATALOG,
};
export type { EducationJenjang, JenjangSubjectDef };

export type CpRegulationCode = 'CP_046_2025' | 'CP_020_2026';

export type SmaSubjectGroup =
  | 'Mapel Umum SMA'
  | 'Pendidikan Agama & Budi Pekerti'
  | 'Mapel Dasar Fase E (Kelas X)'
  | 'Mapel Pilihan — MIPA'
  | 'Mapel Pilihan — IPS'
  | 'Mapel Pilihan — Bahasa & Budaya'
  | 'Mapel Pilihan — Prakarya & Vokasi';

export interface SmaSubjectDefinition {
  name: string;
  group: SmaSubjectGroup;
  kind: 'UMUM' | 'PILIHAN' | 'AGAMA';
}

export interface CpElementReference {
  elemen: string;
  namaBab: string;
  lingkupMateri: string;
  capaianPembelajaran: string;
}

export interface CpAnalysisResult {
  jenjang: EducationJenjang;
  regulationCode: CpRegulationCode;
  regulationShort: string;
  regulationFull: string;
  kategoriMapel: 'Mata Pelajaran Umum' | 'Pendidikan Agama dan Budi Pekerti';
  smaGroup: string;
  smaKind: 'UMUM' | 'PILIHAN' | 'AGAMA';
  summary: string;
  elements: CpElementReference[];
}

export const CP_REGULATIONS: Record<
  CpRegulationCode,
  { short: string; full: string; year: string }
> = {
  CP_046_2025: {
    short: 'CP 046 Tahun 2025',
    full: 'Keputusan Kepala BSKAP No. 046/H/KR/2025 (Mata Pelajaran Umum & Pilihan SD, SMP, SMA)',
    year: '2025',
  },
  CP_020_2026: {
    short: 'CP 020 Tahun 2026',
    full: 'Keputusan Kepala BKPDM No. 020 Tahun 2026 (Pendidikan Agama & Budi Pekerti SD, SMP, SMA)',
    year: '2026',
  },
};

export const SMA_SUBJECT_CATALOG: SmaSubjectDefinition[] = [
  // 1. Kelompok Mapel Umum SMA (Wajib Fase E & F — CP 046/2025)
  { name: 'Pendidikan Pancasila', group: 'Mapel Umum SMA', kind: 'UMUM' },
  { name: 'Bahasa Indonesia', group: 'Mapel Umum SMA', kind: 'UMUM' },
  { name: 'Matematika', group: 'Mapel Umum SMA', kind: 'UMUM' },
  { name: 'Bahasa Inggris', group: 'Mapel Umum SMA', kind: 'UMUM' },
  { name: 'Sejarah', group: 'Mapel Umum SMA', kind: 'UMUM' },
  {
    name: 'Pendidikan Jasmani, Olahraga, dan Kesehatan (PJOK)',
    group: 'Mapel Umum SMA',
    kind: 'UMUM',
  },
  { name: 'Seni Rupa', group: 'Mapel Umum SMA', kind: 'UMUM' },
  { name: 'Seni Musik', group: 'Mapel Umum SMA', kind: 'UMUM' },
  { name: 'Seni Tari', group: 'Mapel Umum SMA', kind: 'UMUM' },
  { name: 'Seni Teater', group: 'Mapel Umum SMA', kind: 'UMUM' },
  {
    name: 'Muatan Lokal / Bahasa Daerah',
    group: 'Mapel Umum SMA',
    kind: 'UMUM',
  },

  // 2. Kelompok Pendidikan Agama & Budi Pekerti SMA (Wajib Fase E & F — CP 020/2026)
  {
    name: 'Pendidikan Agama Islam dan Budi Pekerti',
    group: 'Pendidikan Agama & Budi Pekerti',
    kind: 'AGAMA',
  },
  {
    name: 'Pendidikan Agama Kristen dan Budi Pekerti',
    group: 'Pendidikan Agama & Budi Pekerti',
    kind: 'AGAMA',
  },
  {
    name: 'Pendidikan Agama Katolik dan Budi Pekerti',
    group: 'Pendidikan Agama & Budi Pekerti',
    kind: 'AGAMA',
  },
  {
    name: 'Pendidikan Agama Hindu dan Budi Pekerti',
    group: 'Pendidikan Agama & Budi Pekerti',
    kind: 'AGAMA',
  },
  {
    name: 'Pendidikan Agama Buddha dan Budi Pekerti',
    group: 'Pendidikan Agama & Budi Pekerti',
    kind: 'AGAMA',
  },
  {
    name: 'Pendidikan Agama Khonghucu dan Budi Pekerti',
    group: 'Pendidikan Agama & Budi Pekerti',
    kind: 'AGAMA',
  },
  {
    name: 'Pendidikan Kepercayaan terhadap Tuhan YME dan Budi Pekerti',
    group: 'Pendidikan Agama & Budi Pekerti',
    kind: 'AGAMA',
  },

  // 3. Kelompok Mapel Dasar Fase E / Kelas X SMA (CP 046/2025)
  {
    name: 'Ilmu Pengetahuan Alam (IPA)',
    group: 'Mapel Dasar Fase E (Kelas X)',
    kind: 'UMUM',
  },
  {
    name: 'Ilmu Pengetahuan Sosial (IPS)',
    group: 'Mapel Dasar Fase E (Kelas X)',
    kind: 'UMUM',
  },

  // 4. Kelompok Mapel Pilihan SMA — MIPA (CP 046/2025)
  {
    name: 'Matematika Tingkat Lanjut',
    group: 'Mapel Pilihan — MIPA',
    kind: 'PILIHAN',
  },
  { name: 'Fisika', group: 'Mapel Pilihan — MIPA', kind: 'PILIHAN' },
  { name: 'Kimia', group: 'Mapel Pilihan — MIPA', kind: 'PILIHAN' },
  { name: 'Biologi', group: 'Mapel Pilihan — MIPA', kind: 'PILIHAN' },
  { name: 'Informatika', group: 'Mapel Pilihan — MIPA', kind: 'PILIHAN' },

  // 5. Kelompok Mapel Pilihan SMA — IPS (CP 046/2025)
  { name: 'Ekonomi', group: 'Mapel Pilihan — IPS', kind: 'PILIHAN' },
  { name: 'Geografi', group: 'Mapel Pilihan — IPS', kind: 'PILIHAN' },
  { name: 'Sosiologi', group: 'Mapel Pilihan — IPS', kind: 'PILIHAN' },
  { name: 'Antropologi', group: 'Mapel Pilihan — IPS', kind: 'PILIHAN' },

  // 6. Kelompok Mapel Pilihan SMA — Bahasa & Budaya (CP 046/2025)
  {
    name: 'Bahasa Indonesia Tingkat Lanjut',
    group: 'Mapel Pilihan — Bahasa & Budaya',
    kind: 'PILIHAN',
  },
  {
    name: 'Bahasa Inggris Tingkat Lanjut',
    group: 'Mapel Pilihan — Bahasa & Budaya',
    kind: 'PILIHAN',
  },
  { name: 'Bahasa Arab', group: 'Mapel Pilihan — Bahasa & Budaya', kind: 'PILIHAN' },
  { name: 'Bahasa Jepang', group: 'Mapel Pilihan — Bahasa & Budaya', kind: 'PILIHAN' },
  { name: 'Bahasa Jerman', group: 'Mapel Pilihan — Bahasa & Budaya', kind: 'PILIHAN' },
  {
    name: 'Bahasa Mandarin',
    group: 'Mapel Pilihan — Bahasa & Budaya',
    kind: 'PILIHAN',
  },
  {
    name: 'Bahasa Prancis',
    group: 'Mapel Pilihan — Bahasa & Budaya',
    kind: 'PILIHAN',
  },
  { name: 'Bahasa Korea', group: 'Mapel Pilihan — Bahasa & Budaya', kind: 'PILIHAN' },

  // 7. Kelompok Mapel Pilihan SMA — Prakarya & Vokasi (CP 046/2025)
  {
    name: 'Prakarya dan Kewirausahaan (PKWU)',
    group: 'Mapel Pilihan — Prakarya & Vokasi',
    kind: 'PILIHAN',
  },
];

export function isAgamaBudiPekertiSubject(mataPelajaran: string): boolean {
  const lower = (mataPelajaran || '').toLowerCase();
  return (
    lower.includes('agama') ||
    lower.includes('budi pekerti') ||
    lower.includes('kepercayaan terhadap tuhan') ||
    lower.includes('pai') ||
    lower.includes('kristen') ||
    lower.includes('katolik') ||
    lower.includes('hindu') ||
    lower.includes('buddha') ||
    lower.includes('khonghucu')
  );
}

export function getSmaSubjectMeta(
  mataPelajaran: string
): Pick<SmaSubjectDefinition, 'group' | 'kind'> {
  const exact = SMA_SUBJECT_CATALOG.find(
    (s) => s.name.toLowerCase() === (mataPelajaran || '').trim().toLowerCase()
  );
  if (exact) return { group: exact.group, kind: exact.kind };

  if (isAgamaBudiPekertiSubject(mataPelajaran)) {
    return { group: 'Pendidikan Agama & Budi Pekerti', kind: 'AGAMA' };
  }
  const lower = (mataPelajaran || '').toLowerCase();
  if (
    lower.includes('tingkat lanjut') ||
    lower.includes('fisika') ||
    lower.includes('kimia') ||
    lower.includes('biologi') ||
    lower.includes('informatika')
  ) {
    return { group: 'Mapel Pilihan — MIPA', kind: 'PILIHAN' };
  }
  if (
    lower.includes('ekonomi') ||
    lower.includes('geografi') ||
    lower.includes('sosiologi') ||
    lower.includes('antropologi')
  ) {
    return { group: 'Mapel Pilihan — IPS', kind: 'PILIHAN' };
  }
  if (lower.includes('bahasa ')) {
    return { group: 'Mapel Pilihan — Bahasa & Budaya', kind: 'PILIHAN' };
  }
  if (lower.includes('prakarya') || lower.includes('pkwu')) {
    return { group: 'Mapel Pilihan — Prakarya & Vokasi', kind: 'PILIHAN' };
  }
  return { group: 'Mapel Umum SMA', kind: 'UMUM' };
}

export type SmaGradeLevel = 'X' | 'XI' | 'XII';

export function normalizeSmaGrade(kelas?: string, fase?: string): SmaGradeLevel {
  const k = (kelas || '').toUpperCase();
  if (k.includes('XII') || k.includes('12')) return 'XII';
  if (k.includes('XI') || k.includes('11')) return 'XI';
  if (k.includes('X') || k.includes('10')) return 'X';

  const f = (fase || '').toUpperCase();
  if (f.includes('XII') || f.includes('12')) return 'XII';
  if (f.includes('XI') || f.includes('11')) return 'XI';
  if (f.includes('FASE E') || f === 'E') return 'X';

  return 'XI';
}

export type SmaPhase = 'E' | 'F';

export function normalizeSmaPhase(fase: string, kelas?: string): SmaPhase {
  const grade = normalizeSmaGrade(kelas, fase);
  if (grade === 'X') return 'E';
  return 'F';
}

function getPaiSmaElements(
  phase: SmaPhase,
  grade: SmaGradeLevel
): CpElementReference[] {
  if (grade === 'X' || phase === 'E') {
    return [
      {
        elemen: "Al-Qur'an dan Hadis",
        namaBab: 'Bab 1: Fastabiqul Khairat & Etos Kerja Islami',
        lingkupMateri:
          'Analisis QS. Al-Maidah:48, QS. At-Taubah:105, tajwid & hadis etos kerja produktif',
        capaianPembelajaran:
          "Menganalisis ayat Al-Qur'an dan hadis tentang berlomba-lomba dalam kebaikan (fastabiqul khairat) dan etos kerja dalam kehidupan modern.",
      },
      {
        elemen: 'Akidah & Akhlak',
        namaBab: "Bab 2: Syu'abul Iman & Pengendalian Diri Remaja SMA",
        lingkupMateri:
          "Cabang-cabang iman (syu'abul iman), menjauhi pergaulan bebas, zina & gaya hidup berlebih-lebihan",
        capaianPembelajaran:
          "Memahami hakikat keimanan melalui syu'abul iman serta membiasakan pengendalian diri, kesederhanaan, dan penghormatan martabat manusia.",
      },
      {
        elemen: 'Fikih & Sejarah Peradaban Islam',
        namaBab: 'Bab 3: Prinsip Ekonomi Syariah & Islam di Nusantara',
        lingkupMateri:
          'Asuransi, perbankan, koperasi syariah, serta strategi dakwah damai Wali Songo di Nusantara',
        capaianPembelajaran:
          'Menerapkan prinsip muamalah ekonomi syariah yang adil dan meneladani strategi dakwah damai serta kultural Islam di Nusantara.',
      },
    ];
  }

  if (grade === 'XI') {
    return [
      {
        elemen: "Al-Qur'an dan Hadis",
        namaBab: 'Bab 1: Berpikir Kritis & Cinta Iptek (Kelas XI)',
        lingkupMateri:
          'Tadabur QS. Ali Imran:190-191, hukum tajwid tafkhim-tarqiq, integrasi akal & sains islami',
        capaianPembelajaran:
          "Menganalisis pesan Al-Qur'an dan hadis tentang berpikir kritis dan kecintaan pada ilmu pengetahuan dan teknologi bagi generasi muda.",
      },
      {
        elemen: 'Akidah & Akhlak',
        namaBab: 'Bab 2: Menjauhi Perilaku Menyimpang & Menguatkan Iman (Kelas XI)',
        lingkupMateri:
          "Syu'abul iman dalam interaksi sosial, bahaya miras, judi, narkoba, tawuran & fitnah digital",
        capaianPembelajaran:
          'Menginternalisasi cabang keimanan untuk membentengi diri dari perilaku menyimpang dan merawat integritas remaja muslim.',
      },
      {
        elemen: 'Fikih & Sejarah Peradaban Islam',
        namaBab: 'Bab 3: Fikih Jenazah, Khotbah & Dakwah Moderat (Kelas XI)',
        lingkupMateri:
          'Tata cara merawat jenazah (memandikan, mengafani, menyalatkan, menguburkan), rukun khotbah/tablig & dakwah rahmatan lil alamin',
        capaianPembelajaran:
          'Mempraktikkan tata cara penyelenggaraan jenazah secara runtut serta menyajikan khotbah dan dakwah yang damai dan menyejukkan.',
      },
    ];
  }

  // Kelas XII (Materi Berbeda: Munakahat, Waris, Musyawarah & Sejarah Modern)
  return [
    {
      elemen: "Al-Qur'an dan Hadis",
      namaBab: 'Bab 1: Sabar Menghadapi Cobaan & Musyawarah Bermartabat (Kelas XII)',
      lingkupMateri:
        'Kajian QS. Al-Baqarah:155-156, QS. Ali Imran:159, prinsip demokrasi & moderasi beragama',
      capaianPembelajaran:
        "Menganalisis ayat Al-Qur'an dan hadis tentang sikap sabar menghadapi musibah serta mengutamakan musyawarah dan toleransi.",
    },
    {
      elemen: 'Akidah & Akhlak',
      namaBab: 'Bab 2: Etos Kerja, Tanggung Jawab & Ijtihad Kontemporer (Kelas XII)',
      lingkupMateri:
        'Sikap tawakal aktif, profesionalisme kerja, kejujuran finansial & dinamika ijtihad ulama kontemporer',
      capaianPembelajaran:
        'Mewujudkan karakter mukmin yang mandiri, bertanggung jawab penuh dalam karier, dan bijak merespons perkembangan hukum kontemporer.',
    },
    {
      elemen: 'Fikih & Sejarah Peradaban Islam',
      namaBab: 'Bab 3: Fikih Munakahat, Mawaris & Pembaruan Islam (Kelas XII)',
      lingkupMateri:
        'Hukum pernikahan sakinah, rukun-syarat nikah, pembagian waris (mawaris) & peran tokoh pembaruan Islam modern',
      capaianPembelajaran:
        'Memahami hukum keluarga Islam (munakahat dan waris) secara komprehensif serta meneladani pemikiran pembaruan peradaban Islam modern.',
    },
  ];
}

function getAgamaSmaElements(
  subject: string,
  phase: SmaPhase,
  grade: SmaGradeLevel
): CpElementReference[] {
  const lower = subject.toLowerCase();
  const levelDesc =
    grade === 'X'
      ? 'Kelas X SMA (Fase E)'
      : grade === 'XI'
      ? 'Kelas XI SMA (Fase F)'
      : 'Kelas XII SMA (Fase F)';

  if (lower.includes('kristen')) {
    if (grade === 'X') {
      return [
        {
          elemen: 'Allah Berkarya',
          namaBab: `Bab 1: Bertumbuh Menjadi Dewasa dalam Kristus (${levelDesc})`,
          lingkupMateri: 'Kedewasaan pribadi, panggilan Allah dalam keluarga & peran Roh Kudus pembimbing hidup',
          capaianPembelajaran: 'Menganalisis karya Allah yang memelihara kehidupan serta meresponsnya melalui pertumbuhan kedewasaan iman.',
        },
        {
          elemen: 'Manusia dan Nilai-nilai Kristiani',
          namaBab: 'Bab 2: Nilai Kristiani dalam Pergaulan Remaja',
          lingkupMateri: 'Prinsip kejujuran, kesetaraan gender, pengendalian diri & etika persahabatan sejati',
          capaianPembelajaran: 'Menerapkan nilai-nilai Kristiani tentang kasih, kesetaraan, dan pengendalian diri dalam kehidupan remaja.',
        },
        {
          elemen: 'Gereja, Masyarakat Majemuk & Alam',
          namaBab: 'Bab 3: Tanggung Jawab Memelihara Ciptaan Allah',
          lingkupMateri: 'Pelestarian lingkungan hidup, kepedulian ekologis & keterlibatan aktif di gereja dan sekolah',
          capaianPembelajaran: 'Mewujudkan kepedulian terhadap kelestarian alam ciptaan Tuhan dan menjadi saksi Kristus di lingkungan sekitar.',
        },
      ];
    }
    if (grade === 'XI') {
      return [
        {
          elemen: 'Allah Berkarya',
          namaBab: `Bab 1: Karya Allah Membarui Kehidupan Sosial (${levelDesc})`,
          lingkupMateri: 'Pembaruan hati nurani, karya penebusan Kristus & komitmen menolak diskriminasi',
          capaianPembelajaran: 'Menganalisis karya pembaruan Allah dalam menghadapi tantangan ketidakadilan dan diskriminasi di masyarakat.',
        },
        {
          elemen: 'Manusia dan Nilai-nilai Kristiani',
          namaBab: 'Bab 2: Keadilan, Kebenaran & Demokrasi Kristiani',
          lingkupMateri: 'Menjunjung hak asasi manusia, sikap kritis terhadap korupsi & kejujuran akademik',
          capaianPembelajaran: 'Menerapkan nilai keadilan, kebenaran, dan keberanian moral dalam memperjuangkan hak sesama.',
        },
        {
          elemen: 'Gereja, Masyarakat Majemuk & Alam',
          namaBab: 'Bab 3: Kerukunan Lintas Iman & Moderasi Beragama',
          lingkupMateri: 'Dialog antarumat beragama, toleransi aktif, hidup rukun di tengah keberagaman bangsa',
          capaianPembelajaran: 'Mewujudkan sikap inklusif dan membawa damai sejahtera di tengah masyarakat majemuk Indonesia.',
        },
      ];
    }
    return [
      {
        elemen: 'Allah Berkarya',
        namaBab: `Bab 1: Panggilan Hidup, Integritas Karier & Pernikahan (${levelDesc})`,
        lingkupMateri: 'Memilih pasangan hidup seiman, pernikahan kudus Kristiani, etika profesi & panggilan kerja sebagai ibadah',
        capaianPembelajaran: 'Merencanakan panggilan hidup dan karier masa depan yang berakar pada firman Allah dan berintegritas tinggi.',
      },
      {
        elemen: 'Manusia dan Nilai-nilai Kristiani',
        namaBab: 'Bab 2: Iptek, Etika Medis & Tanggung Jawab Moral Abad 21',
        lingkupMateri: 'Sikap bijak atas kecerdasan artifisial, bioetika medis, keadilan distribusi teknologi & kebenaran digital',
        capaianPembelajaran: 'Mengevaluasi perkembangan ilmu pengetahuan dan teknologi dari sudut pandang iman dan etika Kristiani.',
      },
      {
        elemen: 'Gereja, Masyarakat Majemuk & Alam',
        namaBab: 'Bab 3: Gereja sebagai Pembawa Damai Sejahtera (Shalom)',
        lingkupMateri: 'Misi perdamaian gereja, advokasi kaum rentan, partisipasi kebangsaan dan keutuhan ciptaan global',
        capaianPembelajaran: 'Berperan nyata sebagai agen damai sejahtera (shalom) di tengah tantangan peradaban global.',
      },
    ];
  }

  if (lower.includes('katolik')) {
    if (grade === 'X') {
      return [
        {
          elemen: 'Pribadi Peserta Didik',
          namaBab: `Bab 1: Menemukan Diri sebagai Citra Allah yang Unik (${levelDesc})`,
          lingkupMateri: 'Keunikan talenta diri, suara hati, kesetaraan pria-wanita & sikap kritis terhadap media sosial',
          capaianPembelajaran: 'Memahami diri sebagai citra Allah yang bermartabat luhur dan mengembangkan suara hati yang benar.',
        },
        {
          elemen: 'Yesus Kristus & Kitab Suci',
          namaBab: 'Bab 2: Yesus Kristus Mewartakan Kerajaan Allah',
          lingkupMateri: 'Perumpamaan Yesus, mukjizat bela rasa & keteladanan mengasihi orang kecil (anawim)',
          capaianPembelajaran: 'Meneladani pribadi dan tindakan Yesus Kristus dalam mewartakan nilai-nilai Kerajaan Allah.',
        },
        {
          elemen: 'Gereja dan Masyarakat',
          namaBab: 'Bab 3: Gereja Umat Allah yang Terbuka',
          lingkupMateri: 'Sifat-sifat gereja (satu, kudus, katolik, apostolik) & keterlibatan aktif dalam kehidupan masyarakat',
          capaianPembelajaran: 'Memahami Gereja sebagai Umat Allah dan persekutuan yang terbuka melayani sesama.',
        },
      ];
    }
    if (grade === 'XI') {
      return [
        {
          elemen: 'Pribadi Peserta Didik',
          namaBab: `Bab 1: Makna Panggilan Hidup Berkeluarga & Membiara (${levelDesc})`,
          lingkupMateri: 'Sakramen perkawinan, keluarga basis kasih, panggilan selibat/membiara & penegasan panggilan hidup',
          capaianPembelajaran: 'Memahami hakikat sakramen perkawinan dan panggilan membiara sebagai wujud penyerahan diri kepada Allah.',
        },
        {
          elemen: 'Yesus Kristus & Kitab Suci',
          namaBab: 'Bab 2: Sengsara, Wafat & Kebangkitan Kristus Sumber Pengharapan',
          lingkupMateri: 'Makna teologis salib, misteri Paskah, kemenangan atas dosa & pengharapan hidup kekal',
          capaianPembelajaran: 'Menghayati makna sengsara, wafat, dan kebangkitan Kristus sebagai sumber kekuatan moral dan iman.',
        },
        {
          elemen: 'Gereja dan Masyarakat',
          namaBab: 'Bab 3: Ajaran Sosial Gereja (ASG) & Keadilan Kaum Tersingkir',
          lingkupMateri: 'Prinsip martabat manusia, solidaritas, subsidiaritas, opsi bagi yang miskin & etika perburuhan',
          capaianPembelajaran: 'Menerapkan prinsip-prinsip Ajaran Sosial Gereja dalam merespons persoalan ketidakadilan sosial.',
        },
      ];
    }
    return [
      {
        elemen: 'Pribadi Peserta Didik',
        namaBab: `Bab 1: Hati Nurani Kritis Menghadapi Budaya Kematian (${levelDesc})`,
        lingkupMateri: 'Menolak budaya kematian (aborsi, euthanasia, tawuran), membela budaya kehidupan & kejujuran moral',
        capaianPembelajaran: 'Mengembangkan suara hati yang tajam dalam membela nilai kehidupan manusia dari ancaman zaman.',
      },
      {
        elemen: 'Yesus Kristus & Kitab Suci',
        namaBab: 'Bab 2: Roh Kudus Pembaru Komunitas & Sakramen Penguatan',
        lingkupMateri: 'Tujuh karunia Roh Kudus, buah-buah Roh, kesaksian martir masa kini & misioner di era modern',
        capaianPembelajaran: 'Mengandalkan bimbingan Roh Kudus untuk memberi kesaksian iman yang berani dan kontekstual.',
      },
      {
        elemen: 'Gereja dan Masyarakat',
        namaBab: 'Bab 3: Dialog Ekumenis, Kerukunan Bangsa & Pertobatan Ekologis',
        lingkupMateri: 'Dekrit Nostra Aetate, ensiklik Laudato Si, persaudaraan lintas agama & advokasi lingkungan lestari',
        capaianPembelajaran: 'Berperan aktif memajukan persaudaraan insani lintas iman dan melakukan aksi pertobatan ekologis.',
      },
    ];
  }

  return getPaiSmaElements(phase, grade);
}

function getGeneralOrElectiveSmaElements(
  subject: string,
  phase: SmaPhase,
  grade: SmaGradeLevel
): CpElementReference[] {
  const lower = subject.toLowerCase();

  // 1. Matematika Tingkat Lanjut (Mapel Pilihan MIPA Fase F)
  if (lower.includes('matematika tingkat lanjut')) {
    if (grade === 'XI') {
      return [
        {
          elemen: 'Aljabar dan Fungsi Lanjut',
          namaBab: 'Bab 1: Polinomial (Suku Banyak) & Teorema Sisa (Kelas XI)',
          lingkupMateri:
            'Operasi aljabar polinomial, derajat dan koefisien, pembagian sintetik (Horner), teorema sisa, teorema faktor & akar-akar persamaan suku banyak',
          capaianPembelajaran:
            'Melakukan operasi aljabar pada polinomial, menganalisis keterbagian menggunakan teorema sisa dan teorema faktor, serta menentukan akar-akar rasional persamaan polinomial.',
        },
        {
          elemen: 'Aljabar dan Fungsi Lanjut',
          namaBab: 'Bab 2: Matriks & Sistem Persamaan Linear (Kelas XI)',
          lingkupMateri:
            'Operasi matriks, determinan ordo 2x2 dan 3x3 (metode Sarrus/ekspansi kofaktor), invers matriks & penyelesaian SPLDV/SPLTV dengan aturan Cramer dan invers',
          capaianPembelajaran:
            'Menerapkan operasi aljabar matriks, determinan, dan invers matriks dalam menyelesaikan sistem persamaan linear dan masalah kontekstual nyata.',
        },
        {
          elemen: 'Geometri Analitik',
          namaBab: 'Bab 3: Vektor di Ruang & Transformasi Geometri Matriks (Kelas XI)',
          lingkupMateri:
            'Vektor 2D dan 3D, operasi skalar dan vektor, panjang vektor, perkalian titik (dot product), sudut antarvektor, proyeksi ortogonal & komposisi transformasi geometri matriks',
          capaianPembelajaran:
            'Menggunakan operasi vektor dan transformasi geometri berbasis matriks untuk menganalisis relasi spasial dalam ruang dimensi dua dan tiga.',
        },
      ];
    }
    // Kelas XII
    return [
      {
        elemen: 'Aljabar dan Fungsi Lanjut',
        namaBab: 'Bab 1: Bilangan Kompleks & Bentuk Polar (Kelas XII)',
        lingkupMateri:
          'Bentuk aljabar z = a + bi, bidang kompleks (Argand), modulus dan konjugat, bentuk polar dan eksponensial (Euler), operasi aljabar bilangan kompleks & teorema De Moivre',
        capaianPembelajaran:
          'Menganalisis sifat-sifat bilangan kompleks, merepresentasikannya pada bidang Argand dan bentuk polar, serta melakukan operasi aljabar bilangan kompleks secara terampil.',
      },
      {
        elemen: 'Geometri Analitik',
        namaBab: 'Bab 2: Irisan Kerucut & Geometri Analitik Lanjut (Kelas XII)',
        lingkupMateri:
          'Persamaan dan sifat kurva parabola, elips, hiperbola, titik puncak, titik fokus, garis arah (direktriks), eksentrisitas & persamaan garis singgung irisan kerucut',
        capaianPembelajaran:
          'Menganalisis persamaan kurva irisan kerucut (parabola, elips, hiperbola) dan memodelkan fenomena lintasan orbit atau refleksi gelombang.',
      },
      {
        elemen: 'Kalkulus Lanjut',
        namaBab: 'Bab 3: Fungsi Trigonometri Lanjut, Limit & Turunan (Kelas XII)',
        lingkupMateri:
          'Identitas trigonometri penjumlahan sudut dan sudut rangkap, grafik fungsi trigonometri, limit fungsi aljabar di ketakhinggaan, limit fungsi trigonometri & turunan fungsi trigonometri untuk optimasi',
        capaianPembelajaran:
          'Menganalisis karakteristik fungsi trigonometri lanjut, menyelesaikan limit di ketakhinggaan dan trigonometri, serta menerapkan turunan untuk memecahkan masalah laju perubahan dan optimasi.',
      },
    ];
  }

  // 2. Matematika (Mapel Umum SMA Fase E & F)
  if (lower === 'matematika' || lower.includes('matematika')) {
    if (grade === 'X' || phase === 'E') {
      return [
        {
          elemen: 'Bilangan',
          namaBab: 'Bab 1: Eksponen & Logaritma',
          lingkupMateri:
            'Sifat bilangan berpangkat (termasuk pangkat pecahan), bentuk akar, pertumbuhan/peluruhan & logaritma',
          capaianPembelajaran:
            'Menggeneralisasi sifat-sifat bilangan berpangkat dan logaritma dalam pemecahan masalah bermakna.',
        },
        {
          elemen: 'Aljabar dan Fungsi',
          namaBab: 'Bab 2: Barisan, Deret, SPLTV & Fungsi Kuadrat',
          lingkupMateri:
            'Barisan dan deret aritmetika/geometri, sistem persamaan-pertidaksamaan linear & fungsi kuadrat',
          capaianPembelajaran:
            'Menyelesaikan masalah kontekstual yang berkaitan dengan barisan, deret, SPLTV, dan fungsi kuadrat.',
        },
        {
          elemen: 'Geometri & Analisis Data dan Peluang',
          namaBab: 'Bab 3: Trigonometri, Statistika & Peluang Kejadian',
          lingkupMateri:
            'Perbandingan trigonometri sudut istimewa, ukuran pemusatan-penyebaran data & peluang kejadian saling lepas',
          capaianPembelajaran:
            'Menyelesaikan masalah segitiga siku-siku dengan perbandingan trigonometri serta menganalisis data statistik dan peluang.',
        },
      ];
    }

    if (grade === 'XI') {
      return [
        {
          elemen: 'Aljabar dan Fungsi',
          namaBab: 'Bab 1: Komposisi Fungsi & Fungsi Invers (Kelas XI)',
          lingkupMateri:
            'Relasi dan fungsi, domain, kodomain, range, operasi aljabar fungsi, komposisi fungsi (f o g, g o f), fungsi invers dan sifat-sifat invers, pemodelan kontekstual',
          capaianPembelajaran:
            'Menjelaskan syarat dan aturan komposisi fungsi, menentukan fungsi invers, serta memodelkan fenomena kontekstual menggunakan fungsi komposisi dan fungsi invers.',
        },
        {
          elemen: 'Geometri',
          namaBab: 'Bab 2: Lingkaran, Busur, Juring & Garis Singgung (Kelas XI)',
          lingkupMateri:
            'Sudut pusat dan sudut keliling lingkaran, panjang busur, luas juring, segi empat tali busur, garis singgung persekutuan dalam dan luar lingkaran',
          capaianPembelajaran:
            'Menerapkan konsep dan teorema geometri lingkaran (sudut pusat, sudut keliling, tali busur, juring, garis singgung) dalam menyelesaikan masalah matematis.',
        },
        {
          elemen: 'Analisis Data dan Peluang',
          namaBab: 'Bab 3: Statistika: Regresi Linear & Data Bivariat (Kelas XI)',
          lingkupMateri:
            'Diagram pencar (scatter plot), pola hubungan data bivariat, persamaan garis regresi linear sederhana y = a + bx, korelasi Pearson & interpretasi korelasi',
          capaianPembelajaran:
            'Menggambar dan menginterpretasi diagram pencar data bivariat serta menentukan persamaan garis regresi linear untuk membuat prediksi data secara akurat.',
        },
      ];
    }

    // Kelas XII: Geometri Ruang (Dimensi Tiga), Kaidah Pencacahan & Peluang Bersyarat (TIDAK BOLEH SAMA DENGAN KELAS XI)
    return [
      {
        elemen: 'Geometri',
        namaBab: 'Bab 1: Geometri Ruang (Dimensi Tiga: Jarak Titik, Garis & Bidang) (Kelas XII)',
        lingkupMateri:
          'Kedudukan titik, garis, dan bidang dalam bangun ruang kubus dan balok; jarak titik ke titik, jarak titik ke garis, jarak titik ke bidang, proyeksi garis ke bidang & sudut ruang',
        capaianPembelajaran:
          'Menganalisis kedudukan titik, garis, dan bidang serta menentukan jarak titik ke titik, titik ke garis, dan titik ke bidang dalam ruang tiga dimensi secara cermat.',
      },
      {
        elemen: 'Analisis Data dan Peluang',
        namaBab: 'Bab 2: Kaidah Pencacahan & Kombinatorika (Kelas XII)',
        lingkupMateri:
          'Aturan penjumlahan, aturan perkalian, faktorial, permutasi unsur berbeda, permutasi dengan beberapa unsur sama, permutasi siklis, kombinasi & masalah pemilihan tim',
        capaianPembelajaran:
          'Menyelesaikan masalah kontekstual yang berkaitan dengan aturan penjumlahan, aturan perkalian, permutasi, dan kombinasi dalam kehidupan sehari-hari.',
      },
      {
        elemen: 'Analisis Data dan Peluang',
        namaBab: 'Bab 3: Peluang Kejadian Majemuk & Peluang Bersyarat (Kelas XII)',
        lingkupMateri:
          'Ruang sampel dan titik sampel, peluang kejadian saling lepas dan tidak saling lepas, peluang kejadian saling bebas, peluang bersyarat P(A|B) & pengambilan tanpa pengembalian',
        capaianPembelajaran:
          'Menentukan peluang kejadian majemuk (saling lepas, saling bebas) dan peluang bersyarat dari suatu percobaan acak serta mengevaluasi hasilnya dalam pemecahan masalah nyata.',
      },
    ];
  }

  // 3. Bahasa Indonesia & Bahasa Indonesia Tingkat Lanjut
  if (lower.includes('bahasa indonesia tingkat lanjut')) {
    if (grade === 'XI') {
      return [
        {
          elemen: 'Menyimak & Membaca Teks Sastra-Akademik',
          namaBab: 'Bab 1: Telaah Kritis Artikel Ilmiah & Sastra Realisme (Kelas XI)',
          lingkupMateri:
            'Analisis argumentasi jurnal ilmiah, telaah karya sastra angkatan Balai Pustaka hingga Pujangga Baru, serta apresiasi gaya bahasa figuratif',
          capaianPembelajaran:
            'Mengevaluasi gagasan ilmiah dan nilai estetika-filosofis karya sastra realisme Indonesia secara kritis dan berwawasan luas.',
        },
        {
          elemen: 'Berbicara & Berdiskusi Akademik',
          namaBab: 'Bab 2: Debat Akademik & Presentasi Panel Ilmiah (Kelas XI)',
          lingkupMateri:
            'Teknik orasi persuasif, penyampaian mosi debat berbasis data riset, kaidah adab berbicara ilmiah & teknik sanggahan logis',
          capaianPembelajaran:
            'Menyajikan gagasan ilmiah dan apresiasi sastra secara kritis, terstruktur, dan persuasif dalam forum akademik resmi.',
        },
        {
          elemen: 'Menulis Karya Ilmiah & Sastra Kreatif',
          namaBab: 'Bab 3: Penulisan Esai Kritis & Cerpen Bernilai Filosofis (Kelas XI)',
          lingkupMateri:
            'Sistematika esai akademik, teknik kutipan langsung-tak langsung, daftar pustaka APA, serta penulisan cerpen dengan karakterisasi mendalam',
          capaianPembelajaran:
            'Menyusun esai kritis berbasis bukti empiris dan memproduksi cerpen bermakna dengan penguasaan diksi tingkat lanjut.',
        },
      ];
    }
    return [
      {
        elemen: 'Menyimak & Membaca Teks Sastra-Akademik',
        namaBab: 'Bab 1: Kritik Sastra Kontemporer & Hermeneutika Puisi (Kelas XII)',
        lingkupMateri:
          'Teori kritik sastra mimetik-pragmatik-ekspresif-objektif, dekonstruksi teks puisi kontemporer & perbandingan sastra dunia',
        capaianPembelajaran:
          'Menganalisis karya sastra kontemporer secara komparatif dengan pendekatan hermeneutika dan teori sastra mutakhir.',
      },
      {
        elemen: 'Berbicara & Berdiskusi Akademik',
        namaBab: 'Bab 2: Simposium Kebahasaan & Orasi Ilmiah Wisuda (Kelas XII)',
        lingkupMateri:
          'Penyajian makalah simposium, teknik retorika orasi publik, respons kritis atas tanya-jawab panelis & etika kesantunan berbahasa tinggi',
        capaianPembelajaran:
          'Mempertahankan tesis akademik secara lisan di hadapan forum simposium dan menyampaikan orasi publik dengan artikulasi memukau.',
      },
      {
        elemen: 'Menulis Karya Ilmiah & Sastra Kreatif',
        namaBab: 'Bab 3: Karya Tulis Ilmiah (KTI) & Naskah Drama Teatrikal (Kelas XII)',
        lingkupMateri:
          'Penyusunan KTI lengkap (Bab 1–5), pengolahan data kualitatif/kuantitatif, penulisan naskah drama panggung berbabak & petunjuk lakon',
        capaianPembelajaran:
          'Menghasilkan laporan karya tulis ilmiah berstandar publikasi dan naskah drama teater yang siap dipentaskan secara kolaboratif.',
      },
    ];
  }

  if (lower.includes('bahasa indonesia')) {
    if (grade === 'X' || phase === 'E') {
      return [
        {
          elemen: 'Menyimak & Membaca-Memirsa',
          namaBab: 'Bab 1: Teks Laporan Hasil Observasi, Anekdot & Hikayat',
          lingkupMateri:
            'Struktur LHO, kritik sosial dalam teks anekdot, nilai kearifan hikayat & informasi multimodal',
          capaianPembelajaran:
            'Mengevaluasi dan mengkreasi informasi berupa gagasan, pikiran, perasaan, dan pandangan yang akurat dari berbagai tipe teks.',
        },
        {
          elemen: 'Berbicara dan Mempresentasikan',
          namaBab: 'Bab 2: Teks Negosiasi & Presentasi Biografi Tokoh',
          lingkupMateri:
            'Strategi kesepakatan dalam negosiasi, keteladanan tokoh biografi & presentasi santun',
          capaianPembelajaran:
            'Mengolah dan menyajikan gagasan serta tanggapan secara runtut, logis, kritis, dan santun dalam forum diskusi.',
        },
        {
          elemen: 'Menulis',
          namaBab: 'Bab 3: Puisi, Teks Eksposisi & Penyuntingan EYD V',
          lingkupMateri:
            'Diksi & majas puisi, pengembangan paragraf eksposisi serta ketepatan ejaan EYD V',
          capaianPembelajaran:
            'Menulis gagasan, pengalaman, atau hasil kajian ke dalam berbagai jenis teks secara terstruktur dan sesuai kaidah bahasa Indonesia.',
        },
      ];
    }

    if (grade === 'XI') {
      return [
        {
          elemen: 'Membaca-Memirsa & Menyimak',
          namaBab: 'Bab 1: Teks Argumentasi & Persuasi Ketahanan Pangan (Kelas XI)',
          lingkupMateri:
            'Identifikasi fakta dan opini, kalimat pendukung, struktur teks argumentasi, kohesi-koherensi paragraf & poster ketahanan pangan lokal',
          capaianPembelajaran:
            'Membaca kritis dan mengevaluasi akurasi data serta argumen dalam teks argumentasi dan teks persuasi bertema ketahanan pangan.',
        },
        {
          elemen: 'Berbicara dan Mempresentasikan',
          namaBab: 'Bab 2: Teks Berita Aktual & Vlog Eksplanasi (Kelas XI)',
          lingkupMateri:
            'Unsur 5W+1H / ADIKSIMBA, struktur piramida terbalik berita, verifikasi sumber berita valid, teknik membaca berita & vlog eksplanasi ilmiah',
          capaianPembelajaran:
            'Menyajikan informasi berita aktual secara lisan dan audiovisual dengan intonasi jelas, runtut, dan memikat khalayak.',
        },
        {
          elemen: 'Menulis',
          namaBab: 'Bab 3: Cerpen, Resensi Buku & Pementasan Drama (Kelas XI)',
          lingkupMateri:
            'Unsur intrinsik dan ekstrinsik cerpen, penulisan resensi buku fiksi/nonfiksi, konversi cerpen menjadi naskah drama & dialog ekspresif',
          capaianPembelajaran:
            'Menulis cerita pendek yang mengangkat realitas sosial, menyusun resensi objektif, dan mengadaptasinya menjadi naskah drama terstruktur.',
        },
      ];
    }

    // Kelas XII (Materi Berbeda: Surat Lamaran, Cerita Sejarah, Artikel Ilmiah Populer, Kritik & Esai)
    return [
      {
        elemen: 'Menulis',
        namaBab: 'Bab 1: Surat Lamaran Pekerjaan & Riwayat Hidup (Kelas XII)',
        lingkupMateri:
          'Sistematika surat lamaran pekerjaan dinas resmi, lampiran berkas, portofolio riwayat hidup (CV), kaidah bahasa baku & ejaan EYD V',
        capaianPembelajaran:
          'Menulis surat lamaran pekerjaan dan daftar riwayat hidup profesional yang tepat format, santun, persuasif, dan sesuai kaidah EYD V.',
      },
      {
        elemen: 'Membaca-Memirsa',
        namaBab: 'Bab 2: Teks Cerita Sejarah & Rekonstruksi Fakta (Kelas XII)',
        lingkupMateri:
          'Struktur teks novel sejarah (orientasi, komplikasi, klimaks, resolusi), membedakan fakta historis dan fiksi imajinatif, nilai kearifan kebangsaan',
        capaianPembelajaran:
          'Menganalisis nilai-nilai kearifan, struktur penceritaan, dan kaidah kebahasaan dalam teks novel atau cerita sejarah Indonesia.',
      },
      {
        elemen: 'Berbicara & Menulis',
        namaBab: 'Bab 3: Artikel Ilmiah Populer, Kritik Sastra & Esai (Kelas XII)',
        lingkupMateri:
          'Opini publik, fakta empiris artikel ilmiah populer, kaidah kritik sastra yang santun dan objektif, esai reflektif & teknik publikasi media',
        capaianPembelajaran:
          'Menyusun artikel ilmiah populer yang memikat serta menulis kritik sastra dan esai mendalam untuk dipublikasikan di media cetak/daring.',
      },
    ];
  }

  // 4. Bahasa Inggris & Bahasa Inggris Tingkat Lanjut
  if (lower.includes('bahasa inggris tingkat lanjut')) {
    if (grade === 'XI') {
      return [
        {
          elemen: 'Listening & Speaking',
          namaBab: 'Bab 1: Academic Debate & Critical Argumentation (Kelas XI)',
          lingkupMateri:
            'Expressing nuanced stance, rebuttal tactics, hedging words (likely, tend to), and structured oral argumentation in academic forums',
          capaianPembelajaran:
            'Participate actively in academic debates, formulating well-supported claims and evaluating counter-arguments logically.',
        },
        {
          elemen: 'Reading & Viewing',
          namaBab: 'Bab 2: Analytical Exposition & Environmental Policy (Kelas XI)',
          lingkupMateri:
            'Deconstructing complex thesis statements, analyzing statistical infographics, author bias, and passive constructions in scientific journals',
          capaianPembelajaran:
            'Critically analyze complex exposition texts on environmental sustainability, distinguishing factual claims from ideological positions.',
        },
        {
          elemen: 'Writing & Presenting',
          namaBab: 'Bab 3: Research Essay & Literary Prose (Kelas XI)',
          lingkupMateri:
            'Cohesive transitions, parenthetical citations, synthesis of multiple sources, and narrative characterization in literary creative writing',
          capaianPembelajaran:
            'Produce cohesive argumentative research essays and creative prose adhering to academic writing conventions and rich vocabulary.',
        },
      ];
    }
    return [
      {
        elemen: 'Listening & Speaking',
        namaBab: 'Bab 1: Global Issues Symposia & Keynote Speeches (Kelas XII)',
        lingkupMateri:
          'Delivering keynote presentations, moderating high-level multilateral discussions, diplomatic hedging, and fielding spontaneous audience queries',
        capaianPembelajaran:
          'Deliver compelling keynote speeches on global challenges, employing rhetorical devices and demonstrating sophisticated communicative competence.',
      },
      {
        elemen: 'Reading & Viewing',
        namaBab: 'Bab 2: Discourse Analysis of World Literature & Media (Kelas XII)',
        lingkupMateri:
          'Comparative textual analysis of world literary classics, ideological framing in international news editorials, and post-colonial motifs',
        capaianPembelajaran:
          'Evaluate socio-cultural subtexts, irony, and rhetorical strategies in diverse international literary masterpieces and media discourses.',
      },
      {
        elemen: 'Writing & Presenting',
        namaBab: 'Bab 3: Formal Critical Review & Capstone Academic Paper (Kelas XII)',
        lingkupMateri:
          'Structured book/film critical reviews, abstract writing, APA bibliographic formatting, and defending written thesis findings publicly',
        capaianPembelajaran:
          'Author publishable critical reviews and structured academic capstone papers addressing contemporary global and ethical dilemmas.',
      },
    ];
  }

  if (lower.includes('bahasa inggris')) {
    if (grade === 'X' || phase === 'E') {
      return [
        {
          elemen: 'Listening & Speaking',
          namaBab: 'Bab 1: Transactional & Interpersonal Communication',
          lingkupMateri:
            'Asking & giving opinions, agreeing/disagreeing, expressing empathy & oral presentation',
          capaianPembelajaran:
            'Menggunakan bahasa Inggris untuk berinteraksi dan bertukar gagasan secara bermakna, santun, dan percaya diri.',
        },
        {
          elemen: 'Reading & Viewing',
          namaBab: 'Bab 2: Descriptive, Recount & Narrative Texts',
          lingkupMateri:
            'Social function, generic structure, main ideas & implied meanings in multimodal texts',
          capaianPembelajaran:
            'Membaca, memirsa, dan mengevaluasi informasi tersurat maupun tersirat serta tujuan sosial berbagai ragam teks tertulis.',
        },
        {
          elemen: 'Writing & Presenting',
          namaBab: 'Bab 3: Structured Text Production & Language Features',
          lingkupMateri:
            'Simple past, present perfect, passive voice, modal verbs, connectors & text editing',
          capaianPembelajaran:
            'Memproduksi teks tulis dan multimodal yang koheren sesuai tujuan komunikatif, struktur teks, dan unsur kebahasaan.',
        },
      ];
    }

    if (grade === 'XI') {
      return [
        {
          elemen: 'Reading & Viewing',
          namaBab: 'Bab 1: Analytical Exposition & Environmental Issues (Kelas XI)',
          lingkupMateri:
            'Thesis statements, supporting arguments, reiteration, persuasive language features, emotive diction & renewable energy themes',
          capaianPembelajaran:
            'Read and evaluate analytical exposition texts on environmental sustainability, identifying writer purpose and argumentative structure.',
        },
        {
          elemen: 'Listening & Speaking',
          namaBab: 'Bab 2: Hortatory Exposition & Healthy Lifestyle (Kelas XI)',
          lingkupMateri:
            'Expressing recommendations, modal verbs (should, must, ought to), healthy eating debates, and formal spoken advice',
          capaianPembelajaran:
            'Deliver persuasive hortatory oral arguments proposing concrete recommendations on physical and mental health habits.',
        },
        {
          elemen: 'Writing & Presenting',
          namaBab: 'Bab 3: Narrative Text & Indonesian Folktales (Kelas XI)',
          lingkupMateri:
            'Narrative orientation, complication, resolution, past perfect and past continuous tenses, direct speech & cultural moral values',
          capaianPembelajaran:
            'Write imaginative narrative stories based on cultural heritage, developing vivid characters, engaging plotlines, and clear moral dilemmas.',
        },
      ];
    }

    // Kelas XII (Materi Berbeda: Job Application Letter, Explanation Text, Discussion Text)
    return [
      {
        elemen: 'Writing & Presenting',
        namaBab: 'Bab 1: Job Application Letter & Professional Resume (Kelas XII)',
        lingkupMateri:
          'Formal business correspondence layout, professional greeting/salutation, qualifications summary, action verbs & curriculum vitae design',
        capaianPembelajaran:
          'Compose professional job application letters and resumes matching job vacancy advertisements with accurate formal English conventions.',
      },
      {
        elemen: 'Reading & Viewing',
        namaBab: 'Bab 2: Explanation Text on Science & Natural Phenomena (Kelas XII)',
        lingkupMateri:
          'Sequential explanation structures, cause-and-effect connectors (due to, consequently), passive voice in scientific phenomena & infographics',
        capaianPembelajaran:
          'Analyze and explain how or why natural and technological phenomena occur, synthesizing complex multimodal diagrammatic information.',
      },
      {
        elemen: 'Listening & Speaking',
        namaBab: 'Bab 3: Discussion Text & Cultural Review (Kelas XII)',
        lingkupMateri:
          'Exploring pros and cons on controversial social topics, contrasting transitions (however, on the contrary), movie/book critical review',
        capaianPembelajaran:
          'Engage in balanced spoken discussions presenting contrasting perspectives and write constructive critical reviews of artistic works.',
      },
    ];
  }

  // 5. Fisika SMA
  if (lower.includes('fisika')) {
    if (grade === 'X' || phase === 'E') {
      return [
        {
          elemen: 'Pemahaman Fisika',
          namaBab: 'Bab 1: Pengukuran, Energi Terbarukan & Pemanasan Global',
          lingkupMateri:
            'Angka penting & ketidakpastian pengukuran, transformasi energi terbarukan & mitigasi perubahan iklim',
          capaianPembelajaran:
            'Menerapkan konsep pengukuran dan menganalisis transformasi energi terbarukan serta mitigasi pemanasan global.',
        },
        {
          elemen: 'Keterampilan Proses Fisika',
          namaBab: 'Bab 2: Metode Ilmiah, Grafik Data & Ketidakpastian Alat Ukur',
          lingkupMateri:
            'Jangka sorong, mikrometer sekrup, pengolahan data eksperimen & penarikan kesimpulan ilmiah',
          capaianPembelajaran:
            'Merencanakan penyelidikan ilmiah, mengolah data eksperimen dengan mempertimbangkan ketidakpastian, dan mengomunikasikan hasilnya.',
        },
        {
          elemen: 'Aplikasi Fisika',
          namaBab: 'Bab 3: Inovasi Teknologi Ramah Lingkungan & Instrumentasi',
          lingkupMateri:
            'Pembangkit listrik mikrohidro/surya, efisiensi energi, prinsip kerja sensor & penerapan fisika lingkungan',
          capaianPembelajaran:
            'Mengintegrasikan prinsip fisika untuk merancang solusi rekayasa ramah lingkungan yang aplikatif.',
        },
      ];
    }

    if (grade === 'XI') {
      return [
        {
          elemen: 'Pemahaman Fisika',
          namaBab: 'Bab 1: Kinematika & Dinamika Gerak Lurus/Melingkar (Kelas XI)',
          lingkupMateri:
            'Vektor gerak, GLB, GLBB, gerak parabola, gerak melingkar beraturan, Hukum I, II, dan III Newton, gaya gesek, gravitasi Newton & gerak planet Kepler',
          capaianPembelajaran:
            'Menerapkan konsep kinematika dan hukum-hukum dinamika gerak Newton dalam memprediksi lintasan benda di bumi dan antariksa.',
        },
        {
          elemen: 'Pemahaman Fisika',
          namaBab: 'Bab 2: Usaha, Energi, Momentum & Impuls (Kelas XI)',
          lingkupMateri:
            'Teorema usaha-energi kinetik, energi potensial gravitasi/pegas, hukum kekekalan energi mekanik, impuls, momentum & tumbukan lenting/tidak lenting',
          capaianPembelajaran:
            'Menganalisis hubungan antara usaha dan perubahan energi serta menerapkan hukum kekekalan momentum pada berbagai fenomena tumbukan.',
        },
        {
          elemen: 'Keterampilan Proses Fisika',
          namaBab: 'Bab 3: Fluida Statis, Fluida Dinamis & Termodinamika (Kelas XI)',
          lingkupMateri:
            'Tekanan hidrostatis, hukum Pascal, hukum Archimedes, persamaan kontinuitas, asas Bernoulli, kalor, hukum ke-1 dan ke-2 termodinamika & mesin Carnot',
          capaianPembelajaran:
            'Melakukan eksperimen fluida dan termodinamika serta menerapkan hukum Bernoulli dan siklus termodinamika pada teknologi modern.',
        },
      ];
    }

    // Kelas XII (Materi Berbeda: Listrik AC/DC, Medan Magnet, Induksi EM, Relativitas & Kuantum)
    return [
      {
        elemen: 'Pemahaman Fisika',
        namaBab: 'Bab 1: Listrik Searah (DC) & Listrik Bolak-Balik (AC) (Kelas XII)',
        lingkupMateri:
          'Hukum Ohm, hukum I dan II Kirchhoff, hambatan jembatan Wheatstone, energi dan daya listrik, rangkaian RLC seri, impedansi & resonansi listrik AC',
        capaianPembelajaran:
          'Menganalisis rangkaian listrik arus searah (DC) dan arus bolak-balik (AC) serta menghitung parameter impedansi, tegangan, dan daya listrik.',
      },
      {
        elemen: 'Pemahaman Fisika',
        namaBab: 'Bab 2: Medan Magnet, Induksi Elektromagnetik & Gelombang EM (Kelas XII)',
        lingkupMateri:
          'Medan magnet kawat lurus/melingkar, gaya Lorentz pada kawat/muatan, fluks magnet, hukum Faraday, hukum Lenz, transformator & spektrum gelombang elektromagnetik',
        capaianPembelajaran:
          'Menerapkan konsep kemagnetan dan induksi elektromagnetik dalam teknologi generator, transformator, dan transmisi gelombang radio/cahaya.',
      },
      {
        elemen: 'Aplikasi Fisika Modern',
        namaBab: 'Bab 3: Teori Relativitas Khusus & Pengantar Fisika Kuantum (Kelas XII)',
        lingkupMateri:
          'Postulat relativitas khusus Einstein, dilatasi waktu, kontraksi panjang, kesetaraan massa-energi E=mc², foton, radiasi benda hitam & efek fotolistrik',
        capaianPembelajaran:
          'Mengevaluasi konsep relativitas khusus dan fenomena dualisme gelombang-partikel cahaya (efek fotolistrik) dalam melandasi teknologi modern.',
      },
    ];
  }

  // 6. Kimia SMA
  if (lower.includes('kimia')) {
    if (grade === 'X' || phase === 'E') {
      return [
        {
          elemen: 'Pemahaman Kimia',
          namaBab: 'Bab 1: Kimia Hijau, Struktur Atom & Hukum Dasar Kimia',
          lingkupMateri:
            '12 prinsip kimia hijau, konfigurasi elektron, sistem periodik unsur & persamaan reaksi kimia',
          capaianPembelajaran:
            'Memahami struktur materi, sifat unsur, stoikiometri, dan dinamika reaksi kimia serta kaitannya dengan prinsip kimia hijau.',
        },
        {
          elemen: 'Keterampilan Proses Kimia',
          namaBab: 'Bab 2: Keselamatan Kerja Lab, Tata Nama Senyawa & Stoikiometri Dasar',
          lingkupMateri:
            'Simbol bahaya B3, tata nama IUPAC, hukum Lavoisier-Proust-Dalton & perhitungan mol sederhana',
          capaianPembelajaran:
            'Melakukan percobaan kimia secara aman, menganalisis data kuantitatif stoikiometri, serta menyusun laporan ilmiah.',
        },
        {
          elemen: 'Aplikasi Kimia',
          namaBab: 'Bab 3: Kimia Lingkungan, Polimer Dasar & Energi Terbarukan',
          lingkupMateri:
            'Pencegahan pencemaran lingkungan, baterai hijau, biopolimer ramah lingkungan & air bersih',
          capaianPembelajaran:
            'Menerapkan konsep kimia hijau untuk mengevaluasi solusi atas masalah lingkungan dan energi berkelanjutan.',
        },
      ];
    }

    if (grade === 'XI') {
      return [
        {
          elemen: 'Pemahaman Kimia',
          namaBab: 'Bab 1: Termokimia & Perubahan Entalpi Reaksi (Kelas XI)',
          lingkupMateri:
            'Sistem dan lingkungan, reaksi eksoterm dan endoterm, persamaan termokimia, kalorimetri, hukum Hess & data energi ikatan rata-rata',
          capaianPembelajaran:
            'Menjelaskan konsep perubahan entalpi reaksi dan menghitung nilai ΔH menggunakan data kalorimetri, hukum Hess, dan energi ikatan.',
        },
        {
          elemen: 'Pemahaman Kimia',
          namaBab: 'Bab 2: Laju Reaksi & Kesetimbangan Kimia (Kelas XI)',
          lingkupMateri:
            'Teori tumbukan, faktor laju reaksi (konsentrasi, suhu, luas permukaan, katalis), persamaan laju & tetapan kesetimbangan Kc-Kp serta asas Le Chatelier',
          capaianPembelajaran:
            'Menganalisis faktor yang memengaruhi laju reaksi dan pergeseran kesetimbangan kimia untuk mengoptimalkan efisiensi reaksi industri.',
        },
        {
          elemen: 'Keterampilan Proses Kimia',
          namaBab: 'Bab 3: Larutan Asam-Basa, Penyangga & Hidrolisis Garam (Kelas XI)',
          lingkupMateri:
            'Teori asam-basa Arrhenius-Bronsted-Lewis, perhitungan pH asam kuat/lemah, kurva titrasi asam-basa, larutan buffer tubuh & hidrolisis garam',
          capaianPembelajaran:
            'Merancang dan melaksanakan percobaan titrasi asam-basa serta menganalisis peran larutan penyangga dalam menjaga homeostasis cairan tubuh.',
        },
      ];
    }

    // Kelas XII (Materi Berbeda: Sifat Koligatif, Redoks-Elektrokimia, Senyawa Karbon, Polimer)
    return [
      {
        elemen: 'Pemahaman Kimia',
        namaBab: 'Bab 1: Sifat Koligatif Larutan & Penurunan Titik Beku (Kelas XII)',
        lingkupMateri:
          'Konsentrasi larutan (molalitas, fraksi mol), penurunan tekanan uap (hukum Raoult), kenaikan titik didih, penurunan titik beku, tekanan osmotik & faktor van Hoff elektrolit',
        capaianPembelajaran:
          'Menjelaskan fenomena sifat koligatif larutan elektrolit dan nonelektrolit serta menerapkannya dalam teknologi desalinasi dan cairan infus.',
      },
      {
        elemen: 'Pemahaman Kimia',
        namaBab: 'Bab 2: Penyetaraan Redoks, Sel Volta & Elektrolisis (Kelas XII)',
        lingkupMateri:
          'Penyetaraan reaksi redoks metode PBO dan ion-elektron, susunan sel Volta, potensial sel standar E°sel, deret keaktifan logam, sel elektrolisis & hukum Faraday I-II',
        capaianPembelajaran:
          'Menerapkan konsep elektrokimia dalam merancang sel Volta baterai ramah lingkungan dan menghitung massa produk elektroplating menggunakan hukum Faraday.',
      },
      {
        elemen: 'Aplikasi Kimia Berkelanjutan',
        namaBab: 'Bab 3: Senyawa Turunan Alkana, Benzena & Makromolekul (Kelas XII)',
        lingkupMateri:
          'Gugus fungsi haloalkana, alkohol, eter, aldehida, keton, asam karboksilat, ester; tata nama benzena monosubstitusi/disubstitusi; polimer, karbohidrat & protein',
        capaianPembelajaran:
          'Mengidentifikasi gugus fungsi senyawa organik, membedakan isomer, serta mengevaluasi pemanfaatan polimer dan biomolekul dalam industri pangan dan farmasi.',
      },
    ];
  }

  // 7. Biologi SMA
  if (lower.includes('biologi')) {
    if (grade === 'X' || phase === 'E') {
      return [
        {
          elemen: 'Pemahaman Biologi',
          namaBab: 'Bab 1: Keanekaragaman Hayati, Virus & Ekosistem Berkelanjutan',
          lingkupMateri:
            'Tingkat keanekaragaman gen-spesies-ekosistem, struktur dan replikasi virus, rantai makanan & mitigasi krisis iklim',
          capaianPembelajaran:
            'Menganalisis keterkaitan keanekaragaman hayati Indonesia, peranan virus, dan keseimbangan ekosistem dalam menjaga kelestarian bumi.',
        },
        {
          elemen: 'Bioteknologi Dasar',
          namaBab: 'Bab 2: Bioteknologi Konvensional & Pangan Lokal',
          lingkupMateri:
            'Fermentasi tape, tempe, yogurt, mikroorganisme berguna & ketahanan pangan',
          capaianPembelajaran:
            'Menerapkan prinsip bioteknologi konvensional untuk menghasilkan produk bernilai ekonomi berbasis bahan pangan lokal.',
        },
        {
          elemen: 'Keterampilan Proses Biologi',
          namaBab: 'Bab 3: Eksperimen Ekologi & Pelestarian Spesies Langka',
          lingkupMateri:
            'Pengamatan komponen biotik-abiotik, interaksi simbiosis & strategi konservasi in-situ/ex-situ',
          capaianPembelajaran:
            'Merancang dan melakukan observasi ekologis serta menyajikan solusi pelestarian satwa dan tumbuhan langka.',
        },
      ];
    }

    if (grade === 'XI') {
      return [
        {
          elemen: 'Pemahaman Biologi',
          namaBab: 'Bab 1: Struktur Organel Sel & Transpor Membran (Kelas XI)',
          lingkupMateri:
            'Struktur sel prokariotik dan eukariotik, fungsi mitokondria, ribosom, retikulum endoplasma, badan Golgi, lisosom; difusi, osmosis, transpor aktif & pompa ion',
          capaianPembelajaran:
            'Menganalisis hubungan antara struktur mikroskopis organel sel dengan fungsi fisiologis sel serta mekanisme transpor zat melintasi membran plasma.',
        },
        {
          elemen: 'Pemahaman Biologi',
          namaBab: 'Bab 2: Struktur Jaringan Tumbuhan & Jaringan Hewan (Kelas XI)',
          lingkupMateri:
            'Jaringan meristem, epidermis, parenkim, kolenkim, sklerenkim, xilem, floem pada organ akar-batang-daun; jaringan epitel, ikat, otot, dan saraf pada vertebrata',
          capaianPembelajaran:
            'Menganalisis keterkaitan struktur morfologi dan anatomi jaringan dengan fungsi adaptif organ pada tumbuhan dan hewan.',
        },
        {
          elemen: 'Keterampilan Proses Biologi',
          namaBab: 'Bab 3: Sistem Fisiologi Organ Manusia (Kelas XI)',
          lingkupMateri:
            'Sistem sirkulasi darah dan limfa, sistem pencernaan zat makanan, sistem respirasi pertukaran gas, sistem ekskresi ginjal, sistem regulasi saraf-hormon & sistem imun',
          capaianPembelajaran:
            'Menganalisis mekanisme kerja dan kelainan pada sistem organ tubuh manusia serta merumuskan pola hidup sehat untuk mencegah penyakit metabolik.',
        },
      ];
    }

    // Kelas XII (Materi Berbeda: Enzim-Metabolisme, Genetika-Hereditas, Evolusi & Bioteknologi Modern)
    return [
      {
        elemen: 'Pemahaman Biologi',
        namaBab: 'Bab 1: Enzim & Metabolisme Sel: Katabolisme & Anabolisme (Kelas XII)',
        lingkupMateri:
          'Karakteristik enzim, faktor kerja enzim, respirasi aerob (glikolisis, dekarboksilasi, siklus Krebs, fosforilasi transpor elektron), fermentasi & reaksi fotosintesis',
        capaianPembelajaran:
          'Menjelaskan proses metabolisme seluler (katabolisme karbohidrat dan anabolisme fotosintesis) serta peran krusial enzim sebagai biokatalisator.',
      },
      {
        elemen: 'Pemahaman Biologi',
        namaBab: 'Bab 2: Genetika, Pembelahan Sel & Pewarisan Sifat Mendel (Kelas XII)',
        lingkupMateri:
          'Struktur molekuler DNA-RNA, replikasi DNA, sintesis protein (transkripsi-translasi), mitosis dan meiosis, hukum Mendel I-II, penyimpangan semu & pola hereditas manusia',
        capaianPembelajaran:
          'Menganalisis keterkaitan DNA-RNA dalam sintesis protein serta menerapkan hukum Mendel dan pola hereditas untuk memprediksi probabilitas keturunan.',
      },
      {
        elemen: 'Aplikasi Biologi Modern',
        namaBab: 'Bab 3: Teori Evolusi & Inovasi Bioteknologi Modern (Kelas XII)',
        lingkupMateri:
          'Petunjuk dan bukti evolusi, mekanisme seleksi alam, spesiasi, teknologi DNA rekombinan, kloning hewan, tanaman transgenik, terapi gen & bioetika bioteknologi',
        capaianPembelajaran:
          'Mengevaluasi bukti-bukti ilmiah teori evolusi serta menganalisis dampak inovasi bioteknologi modern terhadap kesehatan, lingkungan, dan etika kemanusiaan.',
      },
    ];
  }

  // 8. Ekonomi SMA
  if (lower.includes('ekonomi')) {
    if (grade === 'X' || phase === 'E') {
      return [
        {
          elemen: 'Pemahaman Konsep Ekonomi',
          namaBab: 'Bab 1: Kelangkaan, Biaya Peluang, Pasar & Lembaga Keuangan',
          lingkupMateri:
            'Masalah pokok ekonomi, permintaan-penawaran, keseimbangan pasar, bank & OJK/literasi keuangan',
          capaianPembelajaran:
            'Menganalisis konsep kelangkaan dan mekanisme pasar serta peran lembaga keuangan dalam perekonomian.',
        },
        {
          elemen: 'Keterampilan Proses Ekonomi',
          namaBab: 'Bab 2: Pengambilan Keputusan Ekonomi & Literasi Keuangan Digital',
          lingkupMateri:
            'Perencanaan anggaran pribadi, investasi aman, fintech & analisis kurva ekonomi',
          capaianPembelajaran:
            'Mengolah data ekonomi serta menyusun keputusan finansial pribadi secara bijak dan bertanggung jawab.',
        },
        {
          elemen: 'Pembangunan Berkelanjutan',
          namaBab: 'Bab 3: Kewirausahaan Sosial & Ekonomi Kreatif Nasional',
          lingkupMateri:
            'Inovasi usaha lokal, peran UMKM, ekonomi sirkular & strategi mengatasi ketimpangan',
          capaianPembelajaran:
            'Merancang gagasan solusi ekonomi kreatif yang beretika dan berkontribusi pada kesejahteraan masyarakat.',
        },
      ];
    }

    if (grade === 'XI') {
      return [
        {
          elemen: 'Pemahaman Konsep Ekonomi',
          namaBab: 'Bab 1: Pendapatan Nasional & Kesenjangan Ekonomi (Kelas XI)',
          lingkupMateri:
            'Konsep PDB (GDP), PNB (GNP), NNI, PI, DI, pendapatan per kapita, metode perhitungan pengeluaran, pendapatan, dan produksi, serta koefisien Gini dan kurva Lorenz',
          capaianPembelajaran:
            'Menghitung pendapatan nasional dengan berbagai pendekatan serta menganalisis tingkat ketimpangan distribusi pendapatan masyarakat.',
        },
        {
          elemen: 'Pemahaman Konsep Ekonomi',
          namaBab: 'Bab 2: Pertumbuhan Ekonomi, Pembangunan & Ketenagakerjaan (Kelas XI)',
          lingkupMateri:
            'Teori pertumbuhan ekonomi, indikator indeks pembangunan manusia (IPM), angkatan kerja, tingkat pengangguran, sistem pengupahan & strategi peningkatan mutu tenaga kerja',
          capaianPembelajaran:
            'Menganalisis dinamika pertumbuhan ekonomi dan permasalahan ketenagakerjaan di Indonesia serta merumuskan alternatif solusinya.',
        },
        {
          elemen: 'Keterampilan Proses Ekonomi',
          namaBab: 'Bab 3: Kebijakan Moneter, Kebijakan Fiskal & Inflasi (Kelas XI)',
          lingkupMateri:
            'Penyebab dan dampak inflasi, indeks harga konsumen (IHK), instrumen Bank Indonesia (politik diskonto, operasi pasar terbuka, cadangan kas) & kebijakan anggaran APBN',
          capaianPembelajaran:
            'Mengevaluasi efektivitas kebijakan moneter dan kebijakan fiskal dalam menjaga stabilitas nilai mata uang dan mengendalikan inflasi.',
        },
      ];
    }

    // Kelas XII (Materi Berbeda: APBN/APBD, Pajak, Perdagangan Internasional, Akuntansi)
    return [
      {
        elemen: 'Pemahaman Konsep Ekonomi',
        namaBab: 'Bab 1: APBN, APBD & Sistem Perpajakan di Indonesia (Kelas XII)',
        lingkupMateri:
          'Fungsi alokasi, distribusi, dan stabilisasi APBN/APBD, sumber penerimaan negara/daerah, jenis pajak (PPh, PPN, PBB), tarif pajak progresif & asas pemungutan pajak',
        capaianPembelajaran:
          'Menganalisis struktur APBN dan APBD dalam pembangunan serta menghitung kewajiban perpajakan perorangan sesuai peraturan perundang-undangan.',
      },
      {
        elemen: 'Pemahaman Konsep Ekonomi',
        namaBab: 'Bab 2: Perdagangan Internasional, Devisa & Neraca Pembayaran (Kelas XII)',
        lingkupMateri:
          'Teori keunggulan mutlak Adam Smith dan komparatif David Ricardo, kebijakan proteksi (tarif, kuota, subsidi, dumping), kurs valuta asing & analisis neraca pembayaran',
        capaianPembelajaran:
          'Menganalisis faktor pendorong perdagangan internasional, mekanisme kurs valuta asing, serta dampak neraca pembayaran surplus atau defisit terhadap devisa.',
      },
      {
        elemen: 'Keterampilan Proses & Akuntansi',
        namaBab: 'Bab 3: Siklus Akuntansi Perusahaan Jasa & Perusahaan Dagang (Kelas XII)',
        lingkupMateri:
          'Persamaan dasar akuntansi (Aset = Liabilitas + Ekuitas), bukti transaksi, jurnal umum, buku besar, neraca saldo, jurnal penyesuaian, laporan laba rugi & neraca akhir',
        capaianPembelajaran:
          'Mempraktikkan siklus akuntansi perusahaan jasa dan dagang secara sistematis mulai dari pencatatan transaksi hingga penyusunan laporan keuangan yang akurat.',
      },
    ];
  }

  // 9. Geografi SMA
  if (lower.includes('geografi')) {
    if (grade === 'X' || phase === 'E') {
      return [
        {
          elemen: 'Pemahaman Konsep Geografi',
          namaBab: 'Bab 1: Konsep Geografi, Peta, Penginderaan Jauh & SIG',
          lingkupMateri:
            '10 konsep geografi, 4 prinsip & pendekatan keruangan-ekologi-kompleks wilayah, peta & dasar SIG',
          capaianPembelajaran:
            'Menganalisis fenomena geosfer menggunakan pendekatan keruangan, kelingkungan, dan kompleks wilayah.',
        },
        {
          elemen: 'Dinamika Geosfer',
          namaBab: 'Bab 2: Litosfer, Atmosfer, Hidrosfer & Mitigasi Bencana Alam',
          lingkupMateri:
            'Tektonik lempeng, klasifikasi iklim, siklus hidrologi & strategi adaptasi bencana geologis/hidrometeorologis',
          capaianPembelajaran:
            'Mengevaluasi dinamika litosfer, atmosfer, dan hidrosfer serta merumuskan langkah mitigasi bencana.',
        },
        {
          elemen: 'Keterampilan Spasial',
          namaBab: 'Bab 3: Pengelolaan Sumber Daya Alam & Pembangunan Berkelanjutan',
          lingkupMateri:
            'Sebaran potensi SDA strategis Indonesia, energi alternatif & analisis AMDAL lingkungan hidup',
          capaianPembelajaran:
            'Mengolah data spasial dan merancang rekomendasi pengelolaan sumber daya alam berkelanjutan.',
        },
      ];
    }

    if (grade === 'XI') {
      return [
        {
          elemen: 'Pemahaman Konsep Geografi',
          namaBab: 'Bab 1: Posisi Strategis Indonesia & Poros Maritim Dunia (Kelas XI)',
          lingkupMateri:
            'Letak astronomis, geografis, geologis Indonesia, batas landas kontinen dan ZEE, alur laut kepulauan Indonesia (ALKI) & potensi ekonomi maritim Nusantara',
          capaianPembelajaran:
            'Menganalisis posisi strategis wilayah Indonesia sebagai poros maritim dunia beserta implikasinya terhadap geopolitik dan ekonomi kelautan.',
        },
        {
          elemen: 'Pemahaman Konsep Geografi',
          namaBab: 'Bab 2: Sebaran Flora & Fauna di Indonesia dan Dunia (Kelas XI)',
          lingkupMateri:
            'Faktor biosfer, bioma dunia (tundra, taiga, gurun, hujan tropis), fauna Asiatis, Peralihan, Australis, garis Wallace dan Weber & konservasi cagar alam',
          capaianPembelajaran:
            'Menganalisis pola sebaran flora dan fauna di Indonesia dan dunia serta merumuskan aksi nyata pelestarian keanekaragaman hayati.',
        },
        {
          elemen: 'Keterampilan Spasial',
          namaBab: 'Bab 3: Dinamika Kependudukan & Ketahanan Pangan Nasional (Kelas XI)',
          lingkupMateri:
            'Sensus penduduk, piramida penduduk, angka beban ketergantungan, bonus demografi, migrasi, potensi pangan lokal & strategi kedaulatan pangan',
          capaianPembelajaran:
            'Mengolah data kependudukan Indonesia dan menganalisis tantangan ketahanan pangan nasional di era bonus demografi.',
        },
      ];
    }

    // Kelas XII (Materi Berbeda: Tata Ruang Desa-Kota, Penginderaan Jauh/SIG Tingkat Lanjut, Negara Maju-Berkembang)
    return [
      {
        elemen: 'Pemahaman Kewilayahan',
        namaBab: 'Bab 1: Tata Ruang Wilayah, Struktur Keruangan Desa & Kota (Kelas XII)',
        lingkupMateri:
          'Konsep wilayah formal dan nodal, struktur keruangan desa, teori konsentris, sektoral, dan inti berganda kota, interaksi spasial desa-kota & indeks gravitasi Reilly',
        capaianPembelajaran:
          'Menganalisis struktur keruangan desa dan kota serta mengevaluasi pola interaksi keruangan dalam perencanaan tata ruang wilayah terpadu.',
      },
      {
        elemen: 'Analisis Spasial & SIG',
        namaBab: 'Bab 2: Penginderaan Jauh & Sistem Informasi Geografis (SIG) (Kelas XII)',
        lingkupMateri:
          'Unsur interpretasi citra satelit (rona, warna, bentuk, tekstur, pola), analisis overlay dan buffering SIG untuk kesesuaian lahan, tata guna lahan & mitigasi bencana',
        capaianPembelajaran:
          'Menginterpretasi citra penginderaan jauh dan memproses data SIG untuk perencanaan wilayah dan mitigasi bencana secara presisi.',
      },
      {
        elemen: 'Dinamika Keruangan Global',
        namaBab: 'Bab 3: Kerjasama Antarnegara & Dinamika Negara Maju-Berkembang (Kelas XII)',
        lingkupMateri:
          'Karakteristik dan indikator negara maju vs negara berkembang, pola perdagangan global, kerjasama bilateral-multilateral & dampak globalisasi keruangan',
        capaianPembelajaran:
          'Mengevaluasi ketimpangan pembangunan antarnegara serta menganalisis peran diplomasi Indonesia dalam kerjasama pembangunan wilayah global.',
      },
    ];
  }

  // 10. Sosiologi SMA
  if (lower.includes('sosiologi')) {
    if (grade === 'X' || phase === 'E') {
      return [
        {
          elemen: 'Pemahaman Konsep Sosiologi',
          namaBab: 'Bab 1: Individu, Kelompok, Interaksi Sosial & Lembaga Sosial',
          lingkupMateri:
            'Fungsi sosiologi, nilai dan norma, proses sosialisasi, interaksi asosiatif-disosiatif & fungsi lembaga keluarga/sekolah',
          capaianPembelajaran:
            'Memahami hakikat manusia sebagai makhluk sosial serta fungsi nilai dan norma dalam menciptakan keteraturan sosial.',
        },
        {
          elemen: 'Keterampilan Proses Sosiologi',
          namaBab: 'Bab 2: Metode Penelitian Sosial Sederhana di Lingkungan Sekolah',
          lingkupMateri:
            'Observasi lapangan, wawancara mendalam, angket kuesioner & penyusunan laporan temuan sosial',
          capaianPembelajaran:
            'Melakukan penyelidikan sosial sederhana mengenai fenomena perilaku remaja di lingkungan sekitar.',
        },
        {
          elemen: 'Kepedulian Sosial',
          namaBab: 'Bab 3: Tertib Sosial, Pengendalian Sosial & Harmoni Hidup',
          lingkupMateri:
            'Bentuk penyimpangan sosial primer-sekunder, lembaga pengendalian sosial & budaya gotong royong',
          capaianPembelajaran:
            'Menunjukkan sikap empati dan tanggung jawab dalam mendukung tertib sosial di masyarakat majemuk.',
        },
      ];
    }

    if (grade === 'XI') {
      return [
        {
          elemen: 'Pemahaman Konsep Sosiologi',
          namaBab: 'Bab 1: Pembentukan & Dinamika Kelompok Sosial (Kelas XI)',
          lingkupMateri:
            'Klasifikasi kelompok sosial (primer-sekunder, paguyuban-patembayan, in group-out group, formal-informal), kepemimpinan & dinamika konformitas kelompok',
          capaianPembelajaran:
            'Menganalisis proses pembentukan kelompok sosial dan dinamika perkembangannya dalam kehidupan bermasyarakat.',
        },
        {
          elemen: 'Pemahaman Konsep Sosiologi',
          namaBab: 'Bab 2: Diferensiasi & Stratifikasi Sosial (Kelas XI)',
          lingkupMateri:
            'Struktur sosial horizontal (diferensiasi ras, etnik, klan, agama, gender) dan vertikal (stratifikasi terbuka/tertutup), serta saluran mobilitas sosial',
          capaianPembelajaran:
            'Menganalisis struktur sosial masyarakat Indonesia yang majemuk serta konsekuensinya terhadap mobilitas dan status sosial individu.',
        },
        {
          elemen: 'Kepedulian & Resolusi Konflik',
          namaBab: 'Bab 3: Konflik Sosial, Kekerasan & Resolusi Perdamaian (Kelas XI)',
          lingkupMateri:
            'Akar penyebab konflik antarkelompok, kekerasan langsung vs struktural, mekanisme resolusi konflik (mediasi, konsiliasi, arbitrase) & integrasi sosial',
          capaianPembelajaran:
            'Merancang pemetaan konflik sosial dan merekomendasikan mekanisme penyelesaian damai berbasis kearifan lokal untuk merawat kohesi sosial.',
        },
      ];
    }

    // Kelas XII (Materi Berbeda: Perubahan Sosial, Globalisasi & Pemberdayaan Komunitas)
    return [
      {
        elemen: 'Pemahaman Konsep Sosiologi',
        namaBab: 'Bab 1: Perubahan Sosial & Modernisasi di Era Digital (Kelas XII)',
        lingkupMateri:
          'Teori siklus, evolusi, konflik, dan fungsional perubahan sosial; faktor pendorong internal-eksternal; modernisasi, westernisasi & anomi sosial di era digital',
        capaianPembelajaran:
          'Menganalisis faktor penyebab, bentuk, dan dampak perubahan sosial budaya di tengah transformasi digital masyarakat modern.',
      },
      {
        elemen: 'Pemahaman Konsep Sosiologi',
        namaBab: 'Bab 2: Globalisasi & Ketimpangan Sosial di Masyarakat (Kelas XII)',
        lingkupMateri:
          'Dinamika globalisasi ekonomi dan budaya, kesenjangan ekonomi antarkelas, kesenjangan digital (digital divide), konsumerisme & degradasi kearifan lokal',
        capaianPembelajaran:
          'Mengevaluasi tantangan ketimpangan sosial akibat arus globalisasi serta merumuskan sikap kritis dan selektif terhadap budaya global.',
      },
      {
        elemen: 'Penelitian & Aksi Sosial',
        namaBab: 'Bab 3: Pemberdayaan Komunitas Berbasis Kearifan Lokal (Kelas XII)',
        lingkupMateri:
          'Prinsip partisipatif pemberdayaan komunitas lokal, revitalisasi kearifan Nusantara, evaluasi program pemberdayaan & aksi sosial berkelanjutan',
        capaianPembelajaran:
          'Merancang dan mengevaluasi program aksi pemberdayaan komunitas lokal untuk meningkatkan kemandirian warga dan melestarikan kearifan lokal.',
      },
    ];
  }

  // 11. Sejarah SMA
  if (lower.includes('sejarah')) {
    if (grade === 'X' || phase === 'E') {
      return [
        {
          elemen: 'Pemahaman Konsep Sejarah',
          namaBab: 'Bab 1: Pengantar Ilmu Sejarah, Asal-Usul Nenek Moyang & Kerajaan Nusantara',
          lingkupMateri:
            'Konsep ruang-waktu, cara berpikir diakronis-sinkronis, jalur rempah, kerajaan Hindu-Buddha & kesultanan Islam di Nusantara',
          capaianPembelajaran:
            'Menganalisis keterkaitan peristiwa sejarah lokal dan nasional dengan menggunakan cara berpikir diakronis dan sinkronis.',
        },
        {
          elemen: 'Keterampilan Proses Sejarah',
          namaBab: 'Bab 2: Heuristik, Kritik Sumber & Historiografi Sederhana',
          lingkupMateri:
            'Verifikasi sumber primer-sekunder, membedakan fakta-opini & penulisan narasi sejarah lokal',
          capaianPembelajaran:
            'Melakukan penyelidikan sejarah sederhana melalui tahapan heuristik, kritik sumber, interpretasi, dan historiografi.',
        },
        {
          elemen: 'Refleksi Sejarah',
          namaBab: 'Bab 3: Warisan Kemaritiman & Nilai Luhur Peradaban Nusantara',
          lingkupMateri:
            'Jaringan maritim Nusantara, akulturasi budaya, dan nilai toleransi leluhur bangsa',
          capaianPembelajaran:
            'Merefleksikan pelajaran dari sejarah maritim Nusantara untuk memperkuat identitas kebangsaan Indonesia.',
        },
      ];
    }

    if (grade === 'XI') {
      return [
        {
          elemen: 'Pemahaman Konsep Sejarah',
          namaBab: 'Bab 1: Kolonialisme & Imperialisme Bangsa Barat di Nusantara (Kelas XI)',
          lingkupMateri:
            'Jalur rempah dunia, monopoli dagang VOC, kebijakan kolonial Daendels, Raffles, sistem tanam paksa (Cultuurstelsel), politik etis & perlawanan bersenjata daerah',
          capaianPembelajaran:
            'Menganalisis proses masuk dan perkembangan kolonialisme serta imperialisme bangsa Barat dan perlawanan rakyat di berbagai daerah Nusantara.',
        },
        {
          elemen: 'Pemahaman Konsep Sejarah',
          namaBab: 'Bab 2: Kebangkitan Nasional & Lahirnya Sumpah Pemuda 1928 (Kelas XI)',
          lingkupMateri:
            'Faktor internal-eksternal nasionalisme, peran pers kebangsaan, organisasi Boedi Oetomo, Sarekat Islam, Indische Partij, Kongres Pemuda II & ikrar Sumpah Pemuda 1928',
          capaianPembelajaran:
            'Menganalisis transformasi perjuangan kebangsaan dari kedaerahan menuju persatuan nasional melalui Kongres Pemuda dan lahirnya ikrar kebangsaan.',
        },
        {
          elemen: 'Inkuiri Historis',
          namaBab: 'Bab 3: Pendudukan Jepang & Proklamasi Kemerdekaan Indonesia 1945 (Kelas XI)',
          lingkupMateri:
            'Dampak militerisasi masa fasisme Jepang, sidang BPUPKI, Piagam Jakarta, PPKI, peristiwa Rengasdengklok & detik-detik Proklamasi 17 Agustus 1945',
          capaianPembelajaran:
            'Menganalisis respon para tokoh bangsa pada masa pendudukan Jepang dan proses penyusunan teks hingga proklamasi kemerdekaan Republik Indonesia.',
        },
      ];
    }

    // Kelas XII (Materi Berbeda: Perang Kemerdekaan 1945-1949, Demokrasi Liberal/Terpimpin, Orde Baru & Reformasi)
    return [
      {
        elemen: 'Pemahaman Konsep Sejarah',
        namaBab: 'Bab 1: Perjuangan Mempertahankan Kemerdekaan RI (1945–1949) (Kelas XII)',
        lingkupMateri:
          'Pertempuran fisik Surabaya, Ambarawa, Medan Area, Bandung Lautan Api, perundingan Linggarjati, Renville, Roem-Royen, Agresi Militer Belanda I-II & Konferensi Meja Bundar (KMB)',
        capaianPembelajaran:
          'Menganalisis strategi diplomasi dan perjuangan bersenjata bangsa Indonesia dalam mempertahankan kedaulatan negara dari agresi militer Belanda.',
      },
      {
        elemen: 'Pemahaman Konsep Sejarah',
        namaBab: 'Bab 2: Dinamika Politik Demokrasi Liberal & Demokrasi Terpimpin (Kelas XII)',
        lingkupMateri:
          'Sistem multi-partai dan kabinet parlementer, Pemilu 1955, Dekrit Presiden 5 Juli 1959, Konferensi Asia Afrika (KAA), Gerakan Non-Blok, konfrontasi Dwikora & peristiwa G30S/PKI',
        capaianPembelajaran:
          'Menganalisis dinamika politik dan ekonomi Indonesia masa Demokrasi Parlementer dan Demokrasi Terpimpin serta peran Indonesia di kancah dunia.',
      },
      {
        elemen: 'Refleksi Sejarah Kontemporer',
        namaBab: 'Bab 3: Indonesia Era Orde Baru hingga Masa Reformasi (Kelas XII)',
        lingkupMateri:
          'Stabilitas politik dan program Repelita masa Orde Baru, krisis moneter 1997/1998, gerakan reformasi mahasiswa Mei 1998 & agenda demokratisasi Indonesia kontemporer',
        capaianPembelajaran:
          'Merefleksikan kepemimpinan dan pembangunan era Orde Baru serta transformasi demokratis era Reformasi untuk membangun visi masa depan bangsa.',
      },
    ];
  }

  // 12. Pendidikan Pancasila SMA
  if (lower.includes('pancasila')) {
    if (grade === 'X' || phase === 'E') {
      return [
        {
          elemen: 'Pancasila',
          namaBab: 'Bab 1: Pancasila sebagai Dasar Negara, Pandangan Hidup & Ideologi Terbuka',
          lingkupMateri:
            'Gagasan pendiri bangsa (Moh. Yamin, Soepomo, Soekarno), Piagam Jakarta, hakikat sila Pancasila & tantangan penerapan nilai Pancasila',
          capaianPembelajaran:
            'Menganalisis cara pandang para pendiri bangsa tentang rumusan Pancasila serta mengaktualisasikan nilainya dalam kehidupan sehari-hari.',
        },
        {
          elemen: 'UUD NRI Tahun 1945',
          namaBab: 'Bab 2: Konstitusi, Hierarki Hukum & Budaya Taat Hukum',
          lingkupMateri:
            'Hierarki peraturan perundang-undangan (UU No. 12/2011), hak dan kewajiban konstitusional warga negara & perilaku taat hukum',
          capaianPembelajaran:
            'Menganalisis tata urutan perundang-undangan nasional dan mempraktikkan perilaku taat hukum dalam kehidupan bermasyarakat.',
        },
        {
          elemen: 'Bhinneka Tunggal Ika & NKRI',
          namaBab: 'Bab 3: Harmoni Keberagaman, Batas Wilayah NKRI & Bela Negara',
          lingkupMateri:
            'Prinsip gotong royong, pencegahan diskriminasi, batas teritorial darat-laut NKRI & kesadaran bela negara',
          capaianPembelajaran:
            'Merancang inisiatif menjaga persatuan dalam keberagaman suku-agama-ras serta merawat kedaulatan wilayah NKRI.',
        },
      ];
    }

    if (grade === 'XI') {
      return [
        {
          elemen: 'Pancasila',
          namaBab: 'Bab 1: Menjiwai Pancasila dalam Kehidupan Berbangsa (Kelas XI)',
          lingkupMateri:
            'Pancasila sebagai pemandu moral bangsa, kedudukan ideologi terbuka dalam memfilter pengaruh asing, keterkaitan antarsila & etika bermedia sosial',
          capaianPembelajaran:
            'Menganalisis kedudukan Pancasila sebagai ideologi terbuka yang dinamis serta menerapkan nilai etika Pancasila dalam ruang publik digital.',
        },
        {
          elemen: 'UUD NRI Tahun 1945',
          namaBab: 'Bab 2: Demokrasi Pancasila & Pembentukan Produk Hukum (Kelas XI)',
          lingkupMateri:
            'Sistem ketatanegaraan pasca-amandemen UUD 1945, tahapan perancangan undang-undang di DPR, hak uji materiil ke Mahkamah Konstitusi & partisipasi warga',
          capaianPembelajaran:
            'Menganalisis sistem peradilan dan mekanisme pembuatan undang-undang serta berpartisipasi aktif dalam pengawalan kebijakan publik yang transparan.',
        },
        {
          elemen: 'Bhinneka Tunggal Ika & NKRI',
          namaBab: 'Bab 3: Merawat Kebinekaan & Harmoni Sosial Indonesia (Kelas XI)',
          lingkupMateri:
            'Resolusi konflik antarkelompok secara bermartabat, pencegahan politik identitas sektarian, kearifan lokal pemersatu bangsa & moderasi berbangsa',
          capaianPembelajaran:
            'Merumuskan gagasan kreatif untuk merawat persaudaraan kebangsaan, mencegah intoleransi, dan memperkokoh persatuan Indonesia.',
        },
      ];
    }

    // Kelas XII (Materi Berbeda: Tantangan Global, HAM Berat, Kedaulatan Batas Negara & Sishankamrata)
    return [
      {
        elemen: 'Pancasila',
        namaBab: 'Bab 1: Aktualisasi Pancasila Menghadapi Tantangan Abad 21 (Kelas XII)',
        lingkupMateri:
          'Ketahanan ideologi Pancasila menghadapi radikalisme, individualisme global, geopolitik regional, diplomasi luar negeri bebas aktif & etika kecerdasan buatan',
        capaianPembelajaran:
          'Mengembangkan argumen kritis dan solusi visioner berbasis Pancasila untuk menjawab krisis multidimensi dan tantangan peradaban abad ke-21.',
      },
      {
        elemen: 'UUD NRI Tahun 1945',
        namaBab: 'Bab 2: Penegakan Hak Asasi Manusia & Supremasi Hukum (Kelas XII)',
        lingkupMateri:
          'Instrumen hukum HAM nasional (UU No. 39/1999), pengadilan HAM (UU No. 26/2000), pencegahan pelanggaran HAM berat, independensi peradilan & perlindungan saksi/korban',
        capaianPembelajaran:
          'Mengevaluasi kasus-kasus penegakan hukum dan pelanggaran HAM di Indonesia serta merancang advokasi perlindungan hak warga negara.',
      },
      {
        elemen: 'NKRI & Pertahanan Negara',
        namaBab: 'Bab 3: Kedaulatan Batas Wilayah & Pertahanan Semesta NKRI (Kelas XII)',
        lingkupMateri:
          'Geopolitik batas darat, laut, dan udara nasional; sengketa wilayah terluar; konsep Sishankamrata; ancaman siber militer & wujud bela negara profesional',
        capaianPembelajaran:
          'Menganalisis strategi pertahanan keamanan rakyat semesta (Sishankamrata) dan berpartisipasi nyata menjaga integritas kedaulatan teritorial NKRI.',
      },
    ];
  }

  // 13. Informatika SMA
  if (lower.includes('informatika')) {
    if (grade === 'X' || phase === 'E') {
      return [
        {
          elemen: 'Berpikir Komputasional & Algoritma Pemrograman',
          namaBab: 'Bab 1: Pencarian, Pengurutan, Struktur Data & Pemrograman Dasar',
          lingkupMateri:
            'Searching, sorting, stack-queue, flowchart & pemrograman prosedural (Python/C++)',
          capaianPembelajaran:
            'Menerapkan berpikir komputasional untuk merancang algoritma efisien dan mengimplementasikannya dalam bahasa pemrograman.',
        },
        {
          elemen: 'Sistem Komputer & Jaringan',
          namaBab: 'Bab 2: Arsitektur Komputer, Jaringan Internet & Analisis Data',
          lingkupMateri:
            'Interaksi perangkat keras-OS, topologi & keamanan jaringan komputer, pengumpulan-visualisasi data',
          capaianPembelajaran:
            'Memahami arsitektur sistem komputer dan konektivitas jaringan yang aman serta menganalisis data berskala besar.',
        },
        {
          elemen: 'Dampak Sosial Informatika',
          namaBab: 'Bab 3: Keamanan Siber, Kecerdasan Artifisial & Etika Digital',
          lingkupMateri:
            'Perlindungan data pribadi, HAKI, etika pemanfaatan AI & proyek inovasi teknologi lintas bidang',
          capaianPembelajaran:
            'Mengevaluasi dampak sosial teknologi digital serta merancang karya komputasional yang aman dan beretika.',
        },
      ];
    }

    if (grade === 'XI') {
      return [
        {
          elemen: 'Berpikir Komputasional',
          namaBab: 'Bab 1: Berpikir Komputasional & Struktur Data Graf/Pohon (Kelas XI)',
          lingkupMateri:
            'Strategi algoritmik rekursif, divide and conquer, greedy, dynamic programming, representasi struktur data tree (pohon biner) dan graph (graf)',
          capaianPembelajaran:
            'Menerapkan strategi berpikir komputasional tingkat lanjut dan struktur data pohon serta graf untuk memecahkan persoalan komputasi kompleks.',
        },
        {
          elemen: 'Algoritma Pemrograman',
          namaBab: 'Bab 2: Rekayasa Perangkat Lunak & Pemrograman Modular (Kelas XI)',
          lingkupMateri:
            'Pemrograman modular berbasis fungsi/prosedur, array multidimensi, pemrosesan berkas (file handling), teknik debugging & version control system (Git)',
          capaianPembelajaran:
            'Mengembangkan perangkat lunak terstruktur dengan pendekatan modular, penanganan berkas data, dan manajemen repositori kode kolaboratif.',
        },
        {
          elemen: 'Sistem Komputer & Jaringan',
          namaBab: 'Bab 3: Jaringan Komputer, Internet & Analisis Data Terapan (Kelas XI)',
          lingkupMateri:
            'Arsitektur protokol TCP/IP, subnetting IP address, routing jaringan, pembersihan big data, visualisasi data interaktif & web scraping',
          capaianPembelajaran:
            'Merancang konfigurasi jaringan komputer lokal ber-subnetting serta memproses dan memvisualisasikan dataset terapan secara bermakna.',
        },
      ];
    }

    // Kelas XII (Materi Berbeda: Desain Basis Data SQL, Keamanan Siber & Kriptografi, Proyek Full-Stack / Dampak UU PDP)
    return [
      {
        elemen: 'Sistem Informasi & Basis Data',
        namaBab: 'Bab 1: Desain Basis Data Relasional & Query SQL (Kelas XII)',
        lingkupMateri:
          'Model Entity Relationship Diagram (ERD), normalisasi tabel 1NF-2NF-3NF, query SQL relasional (SELECT, JOIN, GROUP BY, subquery) & integritas referensial',
        capaianPembelajaran:
          'Merancang skema basis data relasional yang ternormalisasi serta mengeksekusi kueri SQL kompleks untuk aplikasi sistem informasi.',
      },
      {
        elemen: 'Keamanan Siber & AI',
        namaBab: 'Bab 2: Keamanan Siber, Kriptografi & Kecerdasan Artifisial (Kelas XII)',
        lingkupMateri:
          'Kriptografi simetris-asimetris (AES, RSA), fungsi hash SHA, pencegahan serangan malware/phishing, machine learning dasar & etika pemanfaatan AI',
        capaianPembelajaran:
          'Menganalisis kerentanan keamanan siber, menerapkan prinsip enkripsi dasar, dan mengevaluasi pemanfaatan model kecerdasan artifisial secara bertanggung jawab.',
      },
      {
        elemen: 'Praktik Lintas Bidang',
        namaBab: 'Bab 3: Proyek Terpadu Perangkat Lunak & Regulasi UU PDP (Kelas XII)',
        lingkupMateri:
          'Siklus hidup software development (SDLC), desain UI/UX berbasis prinsip aksesibilitas, kepatuhan UU Perlindungan Data Pribadi (UU PDP) & uji kelayakan produk',
        capaianPembelajaran:
          'Menuntaskan proyek purwarupa aplikasi komputer siap pakai yang mematuhi regulasi perlindungan privasi data dan standar kegunaan antarmuka pengguna.',
      },
    ];
  }

  // 14. PJOK SMA
  if (lower.includes('pjok') || lower.includes('jasmani')) {
    if (grade === 'XI') {
      return [
        {
          elemen: 'Keterampilan Gerak',
          namaBab: 'Bab 1: Permainan Bola Besar/Kecil Taktis & Bela Diri (Kelas XI)',
          lingkupMateri:
            'Taktik penyerangan dan pertahanan sepak bola/voli/basket, bulu tangkis, dan jurus pencak silat praktis',
          capaianPembelajaran:
            'Menganalisis dan mempraktikkan keterampilan gerak spesifik serta taktik pertandingan olahraga beregu dan beladiri secara sportif.',
        },
        {
          elemen: 'Kebugaran Jasmani',
          namaBab: 'Bab 2: Program Latihan Kebugaran Pribadi (Kelas XI)',
          lingkupMateri:
            'Latihan daya tahan aerobik, kekuatan otot, kelenturan dinamis & pemantauan denyut nadi latihan',
          capaianPembelajaran:
            'Merancang dan memantau program latihan fisik pribadi untuk meningkatkan taraf kebugaran jasmani.',
        },
        {
          elemen: 'Kesehatan Remaja',
          namaBab: 'Bab 3: Pencegahan Bahaya NAPZA & Pola Hidup Sehat (Kelas XI)',
          lingkupMateri:
            'Bahaya zat adiktif dan narkotika, kesehatan reproduksi remaja, P3K cedera olahraga & gizi seimbang',
          capaianPembelajaran:
            'Menunjukkan sikap tegas menolak penyalahgunaan zat berbahaya dan membudayakan gaya hidup higienis serta aktif.',
        },
      ];
    }
    if (grade === 'XII') {
      return [
        {
          elemen: 'Keterampilan Gerak',
          namaBab: 'Bab 1: Strategi Pertandingan Olahraga & Perwasitan (Kelas XII)',
          lingkupMateri:
            'Perancangan sistem formasi pertandingan, pemahaman regulasi perwasitan resmi & sportivitas kompetisi puncak',
          capaianPembelajaran:
            'Mengevaluasi strategi kompetisi olahraga dan mengaplikasikan peran perwasitan yang adil dan objektif.',
        },
        {
          elemen: 'Kebugaran Jasmani',
          namaBab: 'Bab 2: Kebugaran Terprogram Jangka Panjang & Manajemen Stres (Kelas XII)',
          lingkupMateri:
            'Program kebugaran kebugaran mandiri dewasa muda, teknik relaksasi fisik, dan pengelolaan stres ujian akhir',
          capaianPembelajaran:
            'Menyusun rencana pemeliharaan kebugaran jasmani berkelanjutan sebagai bekal kesehatan jangka panjang.',
        },
        {
          elemen: 'Kesehatan Remaja',
          namaBab: 'Bab 3: Budaya Hidup Bersih & Tanggap Darurat Medis (Kelas XII)',
          lingkupMateri:
            'Penanganan henti napas/jantung (CPR dasar), pertolongan darurat kecelakaan & advokasi kesehatan masyarakat',
          capaianPembelajaran:
            'Menerapkan prosedur pertolongan pertama pada kedaruratan medis serta mempromosikan perilaku hidup sehat di lingkungan sosial.',
        },
      ];
    }
    return [
      {
        elemen: 'Keterampilan Gerak',
        namaBab: 'Bab 1: Permainan Bola, Atletik, Senam & Bela Diri',
        lingkupMateri: 'Teknik dasar olahraga bola besar/kecil, nomor lari/lompat atletik & senam lantai',
        capaianPembelajaran: 'Mengevaluasi dan mempraktikkan keterampilan gerak dasar olahraga secara aman dan menyenangkan.',
      },
      {
        elemen: 'Pengembangan Kebugaran',
        namaBab: 'Bab 2: Program Latihan Kebugaran Jasmani & Aktivitas Ritmik',
        lingkupMateri: 'Latihan fisik teratur, kelincahan, daya tahan kardiovaskular & senam irama terstruktur',
        capaianPembelajaran: 'Mengukur dan memelihara status kebugaran jasmani sesuai standar kesehatan pelajar SMA.',
      },
      {
        elemen: 'Karakter Olahraga & Kesehatan',
        namaBab: 'Bab 3: Sportivitas, P3K & Pencegahan Bahaya Kesehatan Remaja',
        lingkupMateri: 'Nilai fair play, P3K dasar, gizi seimbang & pergaulan sehat remaja',
        capaianPembelajaran: 'Menerapkan karakter disiplin, kejujuran, dan sportivitas serta menjaga keselamatan diri dan kawan.',
      },
    ];
  }

  // 15. Seni & Prakarya (PKWU)
  if (lower.includes('prakarya') || lower.includes('pkwu')) {
    if (grade === 'XI') {
      return [
        {
          elemen: 'Observasi & Peluang Usaha',
          namaBab: 'Bab 1: Riset Pasar & Peluang Usaha Produk Kreatif Lokal (Kelas XI)',
          lingkupMateri:
            'Identifikasi potensi bahan baku alam/daerah, analisis SWOT usaha mikro, riset tren konsumen muda & perumusan ide produk inovatif',
          capaianPembelajaran:
            'Menganalisis potensi sumber daya lokal dan kebutuhan pasar untuk merumuskan ide wirausaha produk prakarya bernilai ekonomis.',
        },
        {
          elemen: 'Desain & Produksi',
          namaBab: 'Bab 2: Purwarupa Produk Kreatif & Perhitungan BEP (Kelas XI)',
          lingkupMateri:
            'Desain purwarupa (prototipe), standar K3 laboratorium/bengkel, teknik produksi efisien & kalkulasi Break Even Point (BEP)',
          capaianPembelajaran:
            'Merancang dan membuat purwarupa produk kreatif yang layak jual serta menghitung biaya produksi dan titik impas secara akurat.',
        },
        {
          elemen: 'Pemasaran & Evaluasi',
          namaBab: 'Bab 3: Strategi Pemasaran Digital & Promosi Produk (Kelas XI)',
          lingkupMateri:
            'Branding visual, pembuatan konten promosi media sosial, katalog digital, layanan pelanggan & laporan penjualan sederhana',
          capaianPembelajaran:
            'Memasarkan produk hasil karya melalui saluran digital dan mengevaluasi hasil penjualan awal secara objektif.',
        },
      ];
    }
    if (grade === 'XII') {
      return [
        {
          elemen: 'Desain & Standarisasi',
          namaBab: 'Bab 1: Standarisasi Mutu & Kemasan Ramah Lingkungan (Kelas XII)',
          lingkupMateri:
            'Standar kelayakan produk, sertifikasi halal/BPOM/SNI, desain kemasan ergonomis-biodegradable & perlindungan hak cipta (HAKI)',
          capaianPembelajaran:
            'Menerapkan standar mutu industri dan kemasan ramah lingkungan untuk meningkatkan daya saing produk di pasar nasional.',
        },
        {
          elemen: 'Finansial & Manajemen Usaha',
          namaBab: 'Bab 2: Laporan Keuangan Wirausaha & Skalabilitas Bisnis (Kelas XII)',
          lingkupMateri:
            'Laporan laba rugi, arus kas wirausaha, analisis margin keuntungan, modal kerja & strategi ekspansi skala usaha',
          capaianPembelajaran:
            'Menyusun laporan keuangan usaha secara profesional serta merancang rencana pengembangan usaha (business plan) yang realistis.',
        },
        {
          elemen: 'Pemasaran Omnichannel',
          namaBab: 'Bab 3: Pemasaran Omnichannel, Kerjasama Mitra & Ekspor (Kelas XII)',
          lingkupMateri:
            'Integrasi toko luring dan lokapasar digital (e-commerce), negosiasi kemitraan bisnis, konsinyasi & peluang pasar global',
          capaianPembelajaran:
            'Mengelola strategi penjualan terpadu omnichannel dan membangun kemitraan strategis untuk keberlanjutan bisnis.',
        },
      ];
    }
  }

  // 16. Fallback Umum / Muatan Lokal / Bahasa Asing
  const gradeLabel =
    grade === 'X'
      ? 'Kelas X (Fase E)'
      : grade === 'XI'
      ? 'Kelas XI (Fase F)'
      : 'Kelas XII (Fase F)';

  if (grade === 'XI') {
    return [
      {
        elemen: `Pemahaman Konsep ${subject}`,
        namaBab: `Bab 1: Konsep Inti & Nilai Kearifan Lokal (${gradeLabel})`,
        lingkupMateri: `Penguasaan konsep dasar dan teori pokok ${subject} untuk pendasaran materi Fase F di Kelas XI SMA`,
        capaianPembelajaran: `Memahami konsep pokok dan kerangka teoretis ${subject} secara komprehensif pada jenjang SMA Kelas XI.`,
      },
      {
        elemen: `Keterampilan Proses ${subject}`,
        namaBab: `Bab 2: Analisis Tematik & Praktik Terstruktur (${gradeLabel})`,
        lingkupMateri: `Penerapan metode penyelidikan terarah, analisis studi kasus dan penyelesaian persoalan pada ${subject}`,
        capaianPembelajaran: `Mengaplikasikan prosedur terstruktur dalam memecahkan masalah kontekstual yang berkaitan dengan ${subject}.`,
      },
      {
        elemen: `Refleksi & Karakter`,
        namaBab: `Bab 3: Karya Bermakna & Kolaborasi Siswa (${gradeLabel})`,
        lingkupMateri: `Penyusunan proyek kreatif berbasis nilai kebinekaan, evaluasi proses belajar & karakter bernalar kritis`,
        capaianPembelajaran: `Menghasilkan karya bermakna dan merefleksikan nilai Profil Pelajar Pancasila dalam pembelajaran ${subject}.`,
      },
    ];
  }

  if (grade === 'XII') {
    return [
      {
        elemen: `Pemahaman Lanjut ${subject}`,
        namaBab: `Bab 1: Konsep Lanjutan & Dinamika Kontemporer (${gradeLabel})`,
        lingkupMateri: `Kajian mendalam teori mutakhir, integrasi konsep interdisipliner dan analisis kritis materi ${subject} Kelas XII`,
        capaianPembelajaran: `Menganalisis prinsip-prinsip lanjutan dan isu kontemporer pada bidang ${subject} jenjang SMA Kelas XII.`,
      },
      {
        elemen: `Aplikasi Kompleks ${subject}`,
        namaBab: `Bab 2: Pemecahan Masalah Kompleks & Proyek Inovatif (${gradeLabel})`,
        lingkupMateri: `Perancangan solusi komprehensif atas masalah riil, analisis data empiris lanjutan dan rekayasa ide ${subject}`,
        capaianPembelajaran: `Menyelesaikan masalah kompleks dan menghasilkan inovasi kontekstual yang relevan dengan ${subject}.`,
      },
      {
        elemen: `Publikasi & Dampak Sosial`,
        namaBab: `Bab 3: Refleksi Kritis, Publikasi Karya & Manfaat Publik (${gradeLabel})`,
        lingkupMateri: `Uji kelayakan hasil karya, presentasi publik, laporan akhir komparatif dan diseminasi manfaat bagi masyarakat`,
        capaianPembelajaran: `Merefleksikan proses belajar mandiri dan mempublikasikan karya nyata yang memberikan kontribusi sosial.`,
      },
    ];
  }

  return [
    {
      elemen: `Pemahaman Konsep ${subject}`,
      namaBab: `Bab 1: Konsep Inti & Karakteristik ${subject} (${gradeLabel})`,
      lingkupMateri: `Penguasaan konsep fundamental dan materi pokok ${subject} jenjang SMA Kelas X`,
      capaianPembelajaran: `Memahami konsep dasar dan prinsip inti ${subject} secara mendalam sesuai standar SMA Fase E (Kelas X).`,
    },
    {
      elemen: `Keterampilan Proses & Aplikasi ${subject}`,
      namaBab: `Bab 2: Analisis Kasus & Praktik Kontekstual (${gradeLabel})`,
      lingkupMateri: `Penerapan konsep, pemecahan masalah nyata, dan praktik terstruktur pada ${subject}`,
      capaianPembelajaran: `Menerapkan keterampilan dan prosedur ${subject} dalam menyelesaikan tantangan kontekstual.`,
    },
    {
      elemen: `Refleksi, Kreativitas & Karakter`,
      namaBab: `Bab 3: Karya Bermakna, Refleksi & Kolaborasi (${gradeLabel})`,
      lingkupMateri: `Evaluasi hasil karya, refleksi pembelajaran mendalam dan penguatan karakter Profil Pelajar Pancasila`,
      capaianPembelajaran: `Merefleksikan proses belajar, menghasilkan karya bermakna, dan menunjukkan karakter bernalar kritis.`,
    },
  ];
}

export function getSubjectCatalogForJenjang(
  jenjang: EducationJenjang
): JenjangSubjectDef[] {
  if (jenjang === 'SD') return SD_SUBJECT_CATALOG;
  if (jenjang === 'SMP') return SMP_SUBJECT_CATALOG;
  return SMA_SUBJECT_CATALOG;
}

export function getSubjectGroupsForJenjang(jenjang: EducationJenjang): string[] {
  if (jenjang === 'SD') {
    return [
      'Mapel Wajib SD',
      'Pendidikan Agama & Budi Pekerti SD',
      'Mapel Pilihan / Muatan Lokal SD',
    ];
  }
  if (jenjang === 'SMP') {
    return [
      'Mapel Wajib SMP',
      'Pendidikan Agama & Budi Pekerti SMP',
      'Seni & Prakarya SMP',
      'Muatan Lokal SMP',
    ];
  }
  return [
    'Mapel Umum SMA',
    'Pendidikan Agama & Budi Pekerti',
    'Mapel Dasar Fase E (Kelas X)',
    'Mapel Pilihan — MIPA',
    'Mapel Pilihan — IPS',
    'Mapel Pilihan — Bahasa & Budaya',
    'Mapel Pilihan — Prakarya & Vokasi',
  ];
}

export function analyzeCpForSubjectAndPhase(
  mataPelajaran: string,
  fase: string,
  kelas?: string,
  jenjang?: string
): CpAnalysisResult {
  const isAgama = isAgamaBudiPekertiSubject(mataPelajaran);
  const regulationCode: CpRegulationCode = isAgama
    ? 'CP_020_2026'
    : 'CP_046_2025';
  const reg = CP_REGULATIONS[regulationCode];
  const resolvedJenjang = detectJenjangFromContext(jenjang, kelas, fase);

  if (resolvedJenjang === 'SD') {
    const sdGrade = normalizeSdGrade(kelas, fase);
    const sdFase = faseFromSdGrade(sdGrade);
    const sdMeta = getSdSubjectMeta(mataPelajaran);
    const phaseDisplay = `${sdFase} (Kelas ${sdGrade} SD)`;
    const elements = getSdSubjectElements(mataPelajaran, sdGrade, sdFase, isAgama);
    return {
      jenjang: 'SD',
      regulationCode,
      regulationShort: reg.short,
      regulationFull: reg.full,
      kategoriMapel: isAgama
        ? 'Pendidikan Agama dan Budi Pekerti'
        : 'Mata Pelajaran Umum',
      smaGroup: sdMeta.group,
      smaKind: sdMeta.kind,
      summary: `Mata pelajaran ${mataPelajaran} (${sdMeta.group}) mengacu pada ${reg.full} untuk ${phaseDisplay} sebagai dasar pemetaan elemen, bab, lingkup materi, dan indikator asesmen jenjang SD.`,
      elements,
    };
  }

  if (resolvedJenjang === 'SMP') {
    const smpGrade = normalizeSmpGrade(kelas);
    const smpMeta = getSmpSubjectMeta(mataPelajaran);
    const phaseDisplay = `Fase D (Kelas ${smpGrade} SMP)`;
    const elements = getSmpSubjectElements(mataPelajaran, smpGrade, isAgama);
    return {
      jenjang: 'SMP',
      regulationCode,
      regulationShort: reg.short,
      regulationFull: reg.full,
      kategoriMapel: isAgama
        ? 'Pendidikan Agama dan Budi Pekerti'
        : 'Mata Pelajaran Umum',
      smaGroup: smpMeta.group,
      smaKind: smpMeta.kind,
      summary: `Mata pelajaran ${mataPelajaran} (${smpMeta.group}) mengacu pada ${reg.full} untuk ${phaseDisplay} sebagai dasar pemetaan elemen, bab, lingkup materi, dan indikator asesmen jenjang SMP.`,
      elements,
    };
  }

  const grade = normalizeSmaGrade(kelas, fase);
  const smaPhase = normalizeSmaPhase(fase, kelas);
  const smaMeta = getSmaSubjectMeta(mataPelajaran);
  const phaseDisplay =
    grade === 'X'
      ? 'Fase E (Kelas X SMA)'
      : grade === 'XI'
      ? 'Fase F (Kelas XI SMA)'
      : 'Fase F (Kelas XII SMA)';

  const elements = isAgama
    ? getAgamaSmaElements(mataPelajaran, smaPhase, grade)
    : getGeneralOrElectiveSmaElements(mataPelajaran, smaPhase, grade);

  return {
    jenjang: 'SMA',
    regulationCode,
    regulationShort: reg.short,
    regulationFull: reg.full,
    kategoriMapel: isAgama
      ? 'Pendidikan Agama dan Budi Pekerti'
      : 'Mata Pelajaran Umum',
    smaGroup: smaMeta.group,
    smaKind: smaMeta.kind,
    summary: isAgama
      ? `Mata pelajaran ${mataPelajaran} (${smaMeta.group}) mengacu pada ${reg.full} untuk ${phaseDisplay} dengan pemisahan tegas capaian pembelajaran, bab, dan lingkup materi antar kelas.`
      : `Mata pelajaran ${mataPelajaran} (${smaMeta.group}) mengacu pada ${reg.full} untuk ${phaseDisplay} sebagai dasar pemetaan elemen, bab, lingkup materi, dan indikator asesmen SMA.`,
    elements,
  };
}

export function getComparisonForFaseF(mataPelajaran: string): {
  kelasXI: CpElementReference[];
  kelasXII: CpElementReference[];
} {
  const xiResult = analyzeCpForSubjectAndPhase(
    mataPelajaran,
    'Fase F',
    'Kelas XI (11)'
  );
  const xiiResult = analyzeCpForSubjectAndPhase(
    mataPelajaran,
    'Fase F',
    'Kelas XII (12)'
  );
  return {
    kelasXI: xiResult.elements,
    kelasXII: xiiResult.elements,
  };
}

function splitLingkupSubtopics(lingkupMateri: string, fallback: string): string[] {
  const parts = lingkupMateri
    .split(/[,;&/]+|\bdan\b/i)
    .map((p) => p.trim())
    .filter((p) => p.length > 2);
  if (parts.length > 0) return parts;
  return [fallback];
}

export function cleanTujuanPembelajaranText(tp: string): string {
  if (!tp || typeof tp !== 'string') return '';
  let cleaned = tp
    // 0a. Hilangkan kurung "(lingkup materi ...)" atau "(dengan lingkup materi ...)" atau "(Bab ...)" terlebih dahulu
    .replace(/\s*\(\s*(?:dengan\s+)?lingkup\s+materi[^)]*\)/gi, '')
    .replace(/\s*\(\s*bab\s*\d*[^)]*\)/gi, '')
    // 0b. Hilangkan pembuka kalimat yang menyebut Bab / Materi seperti "Pada Bab 1: deret, peserta didik ..."
    .replace(
      /^\s*(?:pada|dalam)\s+bab\b[^.!?]*?(?=(?:peserta\s+didik|siswa)\b)/i,
      ''
    )
    .replace(
      /^\s*(?:pada|dalam)\s+materi\b[^.!?]*?[,.:–-]\s*(?=(?:peserta\s+didik|siswa)\b)/i,
      ''
    )
    .replace(
      /^\s*(?:pada|dalam)\s+bab\s+\d*(?:\s*:\s*[^,.;!?]+)?\s*[,.;:–-]\s*/i,
      ''
    )
    .replace(/\s*(?:pada|dalam)\s+materi\s+bab\s+\d+[^.,;!?)]*/gi, '')
    // 1. Hilangkan akhiran kurung regulasi seperti (Fase E · CP 046 Tahun 2025), (CP 046 Tahun 2025), (Fase F · CP 020/2026), dsb.
    .replace(/\s*\((?:fase\s+[a-f]\s*[·,/|-]\s*)?cp\s*\d+[^)]*\)/gi, '')
    // 2. Hilangkan frasa "... pada mata pelajaran [Nama Mapel] (Fase ...)" atau "... pada [Nama Mapel] (Fase ...)"
    .replace(
      /\s*(?:pada|dalam)\s+(?:mata\s+pelajaran\s+)?[a-z0-9\s/&—–,-]*\((?:fase\s+[a-f]|cp\s*\d+)[^)]*\)/gi,
      ''
    )
    // 3. Hilangkan "... mata pelajaran [Nama Mapel] (Fase ...)" tanpa kata depan
    .replace(
      /\s*mata\s+pelajaran\s+[a-z0-9\s/&—–,-]*\((?:fase\s+[a-f]|cp\s*\d+)[^)]*\)/gi,
      ''
    )
    // 4. Hilangkan "... pada mata pelajaran [Nama Mapel]" atau "mata pelajaran [Nama Mapel] Fase A-F ..."
    .replace(
      /\s*(?:pada\s+)?mata\s+pelajaran\s+[a-z0-9\s/&—–,-]+?(?:fase\s+[a-f][^.,;!?]*)?(?=[.,!?]|$)/gi,
      ''
    )
    // 5. Hilangkan frasa "selaras capaian: ..." bila mengandung CP regulasi atau meta teks
    .replace(/\s*selaras\s+capaian\s*:[^.!?]+(?=[.!?]|$)/gi, '')
    // 6. Hilangkan "sesuai CP 046..." / "CP 046 Tahun 2025" / "CP 020..."
    .replace(/\s*(?:sesuai|berdasarkan)?\s*cp\s*\d{3}[^.,;!?)]*(?=[.,;!?)]|$)/gi, '')
    // 7. Hilangkan "(Fase A-F)" / "Fase A-F" jika masih tersisa
    .replace(/\s*\(\s*fase\s+[a-f]\s*\)/gi, '')
    .replace(/\s*\bfase\s+[a-f]\b/gi, '')
    // 8. Rapikan spasi dan tanda baca
    .replace(/^\s*[,.:–-]+\s*/, '')
    .replace(/\s+([.,!?])/g, '$1')
    .replace(/\.+$/g, '.')
    .replace(/\s{2,}/g, ' ')
    .trim();

  // Jika kalimat terpotong di akhir kata depan/konjungsi, lengkapi agar tetap natural dan utuh
  if (/\b(?:pada|dalam|untuk|dengan|secara)\s*\.?$/i.test(cleaned)) {
    cleaned = cleaned.replace(/\s*\b(?:pada|dalam|untuk|dengan|secara)\s*\.?$/i, '');
  }

  if (/dalam pemecahan masalah kontekstual\.?$/i.test(cleaned)) {
    cleaned = cleaned.replace(/\.?$/, '') + ' secara tepat sesuai kemampuan.';
  } else if (/untuk memecahkan masalah kontekstual\.?$/i.test(cleaned)) {
    cleaned = cleaned.replace(/\.?$/, '') + ' dengan runtut dan jelas.';
  } else if (!/[.!?]$/.test(cleaned) && cleaned.length > 0) {
    cleaned = `${cleaned}.`;
  }

  // Pastikan huruf pertama kapital setelah penghapusan awalan "Pada Bab ..."
  if (cleaned.length > 0) {
    cleaned = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  }

  return cleaned;
}

export function buildDefaultTpsForBab(
  namaBab: string,
  lingkupMateri: string,
  mataPelajaran: string,
  _fase: string,
  _capaianPembelajaran?: string
): string[] {
  const trimmedBab = (namaBab || '').trim();
  const trimmedScope = (lingkupMateri || '').trim();
  if (!trimmedBab && !trimmedScope) {
    return [];
  }

  const displayBab = trimmedBab || trimmedScope;
  const cleanBab = displayBab.replace(/^Bab\s*\d+\s*:\s*/i, '').trim() || displayBab;
  const cleanScope = trimmedScope || cleanBab;
  const subtopics = splitLingkupSubtopics(cleanScope, cleanBab);
  const topicAt = (idx: number) => subtopics[idx % subtopics.length] || cleanScope;

  const isAgama = isAgamaBudiPekertiSubject(mataPelajaran);
  const isBahasa = /bahasa|sastra|indonesia|inggris|arab|jepang|jerman|mandarin|daerah/i.test(
    mataPelajaran
  );

  // Urutan Tujuan Pembelajaran (TP) mengikuti taksonomi kognitif C1 -> C2 -> C3 -> C4 -> C5 -> C6
  // dengan kalimat yang luwes sesuai kemampuan peserta didik serta tanpa menyebut Bab/Lingkup Materi/CP.
  const tpList = isAgama
    ? [
        // C1 - Mengingat
        `Peserta didik dapat mengenali dan menyebutkan nilai-nilai kebaikan serta ajaran pokok terkait ${topicAt(0)} dengan jelas.`,
        // C2 - Memahami
        `Peserta didik dapat memahami dan menjelaskan makna serta hikmah ${topicAt(1)} menggunakan bahasa sendiri secara runtut.`,
        // C3 - Menerapkan
        `Peserta didik mampu membiasakan sikap terpuji dan menerapkan nilai ${topicAt(2)} dalam interaksi sehari-hari.`,
        // C4 - Menganalisis
        `Peserta didik mampu menelaah keterkaitan nilai ${topicAt(3)} dengan berbagai persoalan sosial di sekitarnya secara bijaksana.`,
        // C5 - Mengevaluasi
        `Peserta didik mampu menilai dan merefleksikan sikap yang paling tepat dalam menyikapi tantangan terkait ${topicAt(4)}.`,
        // C6 - Mencipta
        `Peserta didik mampu merancang kebiasaan baik atau aksi nyata yang mencerminkan nilai ${topicAt(5)} secara mandiri.`,
      ]
    : isBahasa
    ? [
        // C1 - Mengingat
        `Peserta didik dapat mengenali dan mengidentifikasi informasi utama serta unsur dasar pada ${topicAt(0)} dengan tepat.`,
        // C2 - Memahami
        `Peserta didik dapat memahami dan menjelaskan isi pokok, struktur, serta makna ${topicAt(1)} dengan bahasa yang jelas.`,
        // C3 - Menerapkan
        `Peserta didik mampu menggunakan kaidah dan pemahaman tentang ${topicAt(2)} untuk menyampaikan gagasan secara komunikatif.`,
        // C4 - Menganalisis
        `Peserta didik mampu menganalisis hubungan antarunsur serta makna tersirat pada ${topicAt(3)} secara cermat.`,
        // C5 - Mengevaluasi
        `Peserta didik mampu menilai ketepatan argumen, efektivitas bahasa, dan menyimpulkan gagasan utama dari ${topicAt(4)}.`,
        // C6 - Mencipta
        `Peserta didik mampu merancang dan menyusun karya tulis atau tanggapan kreatif terkait ${topicAt(5)} secara mandiri.`,
      ]
    : [
        // C1 - Mengingat
        `Peserta didik dapat mengenali dan menyebutkan konsep serta istilah dasar pada ${topicAt(0)} dengan jelas.`,
        // C2 - Memahami
        `Peserta didik dapat memahami dan menjelaskan kembali prinsip dasar ${topicAt(1)} menggunakan bahasa sendiri secara runtut.`,
        // C3 - Menerapkan
        `Peserta didik mampu menerapkan pemahaman tentang ${topicAt(2)} untuk menyelesaikan soal maupun situasi nyata sehari-hari dengan tepat.`,
        // C4 - Menganalisis
        `Peserta didik mampu menganalisis keterkaitan antarunsur serta langkah pemecahan masalah kontekstual terkait ${topicAt(3)}.`,
        // C5 - Mengevaluasi
        `Peserta didik mampu mengevaluasi ketepatan suatu solusi atau argumen terkait ${topicAt(4)} dan menarik simpulan yang logis.`,
        // C6 - Mencipta
        `Peserta didik mampu merumuskan gagasan, model penyelesaian, atau rancangan solusi kreatif terkait ${topicAt(5)} secara mandiri.`,
      ];

  return tpList.map((tp) => cleanTujuanPembelajaranText(tp));
}

export function buildBabListFromCpAnalysis(
  analysis: CpAnalysisResult,
  currentBabList: BabMateriConfig[],
  mataPelajaran = '',
  fase = 'Fase E',
  _kelas?: string
): BabMateriConfig[] {
  const totalExistingSoal = currentBabList.reduce(
    (sum, b) => sum + Math.max(0, Number(b.jumlahSoal) || 0),
    0
  );
  const targetTotal = totalExistingSoal > 0 ? totalExistingSoal : 10;

  const elements = analysis.elements;
  const count = elements.length || 1;
  const base = Math.floor(targetTotal / count);
  let remainder = targetTotal % count;

  return elements.map((el, idx) => {
    const soalForThisBab = base + (remainder > 0 ? 1 : 0);
    if (remainder > 0) remainder--;
    const effectiveSubject =
      mataPelajaran || analysis.smaGroup || `Mata Pelajaran ${analysis.jenjang || 'Sekolah'}`;
    return {
      id: `bab_${idx + 1}`,
      namaBab: el.namaBab,
      lingkupMateri: el.lingkupMateri,
      tujuanPembelajaranList: buildDefaultTpsForBab(
        el.namaBab,
        el.lingkupMateri,
        effectiveSubject,
        fase,
        el.capaianPembelajaran
      ),
      elemenCp: el.elemen,
      capaianPembelajaran: el.capaianPembelajaran,
      jumlahSoal: soalForThisBab,
    };
  });
}
