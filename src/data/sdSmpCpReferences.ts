export type EducationJenjang = 'SD' | 'SMP' | 'SMA';

export type SdGradeLevel = 'I' | 'II' | 'III' | 'IV' | 'V' | 'VI';
export type SmpGradeLevel = 'VII' | 'VIII' | 'IX';

export interface CpElementRefBase {
  elemen: string;
  namaBab: string;
  lingkupMateri: string;
  capaianPembelajaran: string;
}

export type SdSubjectGroup =
  | 'Mapel Wajib SD'
  | 'Pendidikan Agama & Budi Pekerti SD'
  | 'Mapel Pilihan / Muatan Lokal SD';

export type SmpSubjectGroup =
  | 'Mapel Wajib SMP'
  | 'Pendidikan Agama & Budi Pekerti SMP'
  | 'Seni & Prakarya SMP'
  | 'Muatan Lokal SMP';

export interface JenjangSubjectDef {
  name: string;
  group: string;
  kind: 'UMUM' | 'PILIHAN' | 'AGAMA';
}

export const SD_SUBJECT_CATALOG: JenjangSubjectDef[] = [
  // Mapel Wajib SD
  { name: 'Pendidikan Pancasila', group: 'Mapel Wajib SD', kind: 'UMUM' },
  { name: 'Bahasa Indonesia', group: 'Mapel Wajib SD', kind: 'UMUM' },
  { name: 'Matematika', group: 'Mapel Wajib SD', kind: 'UMUM' },
  {
    name: 'Ilmu Pengetahuan Alam dan Sosial (IPAS)',
    group: 'Mapel Wajib SD',
    kind: 'UMUM',
  },
  {
    name: 'Pendidikan Jasmani, Olahraga, dan Kesehatan (PJOK)',
    group: 'Mapel Wajib SD',
    kind: 'UMUM',
  },
  { name: 'Seni Rupa', group: 'Mapel Wajib SD', kind: 'UMUM' },
  { name: 'Seni Musik', group: 'Mapel Wajib SD', kind: 'UMUM' },
  { name: 'Seni Tari', group: 'Mapel Wajib SD', kind: 'UMUM' },
  { name: 'Seni Teater', group: 'Mapel Wajib SD', kind: 'UMUM' },
  { name: 'Bahasa Inggris', group: 'Mapel Wajib SD', kind: 'UMUM' },

  // Agama & Budi Pekerti SD
  {
    name: 'Pendidikan Agama Islam dan Budi Pekerti',
    group: 'Pendidikan Agama & Budi Pekerti SD',
    kind: 'AGAMA',
  },
  {
    name: 'Pendidikan Agama Kristen dan Budi Pekerti',
    group: 'Pendidikan Agama & Budi Pekerti SD',
    kind: 'AGAMA',
  },
  {
    name: 'Pendidikan Agama Katolik dan Budi Pekerti',
    group: 'Pendidikan Agama & Budi Pekerti SD',
    kind: 'AGAMA',
  },
  {
    name: 'Pendidikan Agama Hindu dan Budi Pekerti',
    group: 'Pendidikan Agama & Budi Pekerti SD',
    kind: 'AGAMA',
  },
  {
    name: 'Pendidikan Agama Buddha dan Budi Pekerti',
    group: 'Pendidikan Agama & Budi Pekerti SD',
    kind: 'AGAMA',
  },
  {
    name: 'Pendidikan Agama Khonghucu dan Budi Pekerti',
    group: 'Pendidikan Agama & Budi Pekerti SD',
    kind: 'AGAMA',
  },
  {
    name: 'Pendidikan Kepercayaan terhadap Tuhan YME dan Budi Pekerti',
    group: 'Pendidikan Agama & Budi Pekerti SD',
    kind: 'AGAMA',
  },

  // Pilihan & Muatan Lokal SD
  {
    name: 'Koding dan Kecerdasan Artifisial',
    group: 'Mapel Pilihan / Muatan Lokal SD',
    kind: 'PILIHAN',
  },
  {
    name: 'Muatan Lokal / Bahasa Daerah',
    group: 'Mapel Pilihan / Muatan Lokal SD',
    kind: 'PILIHAN',
  },
];

export const SMP_SUBJECT_CATALOG: JenjangSubjectDef[] = [
  // Mapel Wajib SMP
  { name: 'Pendidikan Pancasila', group: 'Mapel Wajib SMP', kind: 'UMUM' },
  { name: 'Bahasa Indonesia', group: 'Mapel Wajib SMP', kind: 'UMUM' },
  { name: 'Matematika', group: 'Mapel Wajib SMP', kind: 'UMUM' },
  {
    name: 'Ilmu Pengetahuan Alam (IPA)',
    group: 'Mapel Wajib SMP',
    kind: 'UMUM',
  },
  {
    name: 'Ilmu Pengetahuan Sosial (IPS)',
    group: 'Mapel Wajib SMP',
    kind: 'UMUM',
  },
  { name: 'Bahasa Inggris', group: 'Mapel Wajib SMP', kind: 'UMUM' },
  {
    name: 'Pendidikan Jasmani, Olahraga, dan Kesehatan (PJOK)',
    group: 'Mapel Wajib SMP',
    kind: 'UMUM',
  },
  { name: 'Informatika', group: 'Mapel Wajib SMP', kind: 'UMUM' },

  // Agama & Budi Pekerti SMP
  {
    name: 'Pendidikan Agama Islam dan Budi Pekerti',
    group: 'Pendidikan Agama & Budi Pekerti SMP',
    kind: 'AGAMA',
  },
  {
    name: 'Pendidikan Agama Kristen dan Budi Pekerti',
    group: 'Pendidikan Agama & Budi Pekerti SMP',
    kind: 'AGAMA',
  },
  {
    name: 'Pendidikan Agama Katolik dan Budi Pekerti',
    group: 'Pendidikan Agama & Budi Pekerti SMP',
    kind: 'AGAMA',
  },
  {
    name: 'Pendidikan Agama Hindu dan Budi Pekerti',
    group: 'Pendidikan Agama & Budi Pekerti SMP',
    kind: 'AGAMA',
  },
  {
    name: 'Pendidikan Agama Buddha dan Budi Pekerti',
    group: 'Pendidikan Agama & Budi Pekerti SMP',
    kind: 'AGAMA',
  },
  {
    name: 'Pendidikan Agama Khonghucu dan Budi Pekerti',
    group: 'Pendidikan Agama & Budi Pekerti SMP',
    kind: 'AGAMA',
  },
  {
    name: 'Pendidikan Kepercayaan terhadap Tuhan YME dan Budi Pekerti',
    group: 'Pendidikan Agama & Budi Pekerti SMP',
    kind: 'AGAMA',
  },

  // Seni & Prakarya SMP
  { name: 'Seni Rupa', group: 'Seni & Prakarya SMP', kind: 'UMUM' },
  { name: 'Seni Musik', group: 'Seni & Prakarya SMP', kind: 'UMUM' },
  { name: 'Seni Tari', group: 'Seni & Prakarya SMP', kind: 'UMUM' },
  { name: 'Seni Teater', group: 'Seni & Prakarya SMP', kind: 'UMUM' },
  { name: 'Prakarya', group: 'Seni & Prakarya SMP', kind: 'UMUM' },

  // Muatan Lokal SMP
  {
    name: 'Muatan Lokal / Bahasa Daerah',
    group: 'Muatan Lokal SMP',
    kind: 'PILIHAN',
  },
];

export function detectJenjangFromContext(
  jenjang?: string,
  kelas?: string,
  fase?: string
): EducationJenjang {
  const j = (jenjang || '').toUpperCase().trim();
  if (j === 'SD' || j === 'MI' || j.includes('SD/')) return 'SD';
  if (j === 'SMP' || j === 'MTS' || j.includes('SMP/')) return 'SMP';
  if (j === 'SMA' || j === 'SMK' || j === 'MA') return 'SMA';

  const f = (fase || '').toUpperCase();
  if (f.includes('FASE A') || f.includes('FASE B') || f.includes('FASE C') || f === 'A' || f === 'B' || f === 'C') {
    return 'SD';
  }
  if (f.includes('FASE D') || f === 'D') {
    return 'SMP';
  }
  if (f.includes('FASE E') || f.includes('FASE F') || f === 'E' || f === 'F') {
    return 'SMA';
  }

  const k = (kelas || '').toUpperCase();
  if (/\b(IX|VIII|VII|7|8|9)\b/.test(k)) return 'SMP';
  if (/\b(XII|XI|X|10|11|12)\b/.test(k)) return 'SMA';
  if (/\b(VI|IV|V|III|II|I|1|2|3|4|5|6)\b/.test(k)) return 'SD';

  return 'SMA';
}

export function normalizeSdGrade(kelas?: string, fase?: string): SdGradeLevel {
  const k = (kelas || '').toUpperCase();
  if (/\bVI\b|\b6\b/.test(k)) return 'VI';
  if (/\bV\b|\b5\b/.test(k)) return 'V';
  if (/\bIV\b|\b4\b/.test(k)) return 'IV';
  if (/\bIII\b|\b3\b/.test(k)) return 'III';
  if (/\bII\b|\b2\b/.test(k)) return 'II';
  if (/\bI\b|\b1\b/.test(k)) return 'I';

  const f = (fase || '').toUpperCase();
  if (f.includes('FASE A') || f === 'A') return 'I';
  if (f.includes('FASE B') || f === 'B') return 'IV';
  return 'V';
}

export function faseFromSdGrade(grade: SdGradeLevel): 'Fase A' | 'Fase B' | 'Fase C' {
  if (grade === 'I' || grade === 'II') return 'Fase A';
  if (grade === 'III' || grade === 'IV') return 'Fase B';
  return 'Fase C';
}

export function normalizeSmpGrade(kelas?: string): SmpGradeLevel {
  const k = (kelas || '').toUpperCase();
  if (/\bIX\b|\b9\b/.test(k)) return 'IX';
  if (/\bVIII\b|\b8\b/.test(k)) return 'VIII';
  return 'VII';
}

export function getSdSubjectMeta(mataPelajaran: string): {
  group: string;
  kind: 'UMUM' | 'PILIHAN' | 'AGAMA';
} {
  const exact = SD_SUBJECT_CATALOG.find(
    (s) => s.name.toLowerCase() === (mataPelajaran || '').trim().toLowerCase()
  );
  if (exact) return { group: exact.group, kind: exact.kind };

  const lower = (mataPelajaran || '').toLowerCase();
  if (
    lower.includes('agama') ||
    lower.includes('budi pekerti') ||
    lower.includes('kepercayaan')
  ) {
    return { group: 'Pendidikan Agama & Budi Pekerti SD', kind: 'AGAMA' };
  }
  if (lower.includes('koding') || lower.includes('daerah') || lower.includes('lokal')) {
    return { group: 'Mapel Pilihan / Muatan Lokal SD', kind: 'PILIHAN' };
  }
  return { group: 'Mapel Wajib SD', kind: 'UMUM' };
}

export function getSmpSubjectMeta(mataPelajaran: string): {
  group: string;
  kind: 'UMUM' | 'PILIHAN' | 'AGAMA';
} {
  const exact = SMP_SUBJECT_CATALOG.find(
    (s) => s.name.toLowerCase() === (mataPelajaran || '').trim().toLowerCase()
  );
  if (exact) return { group: exact.group, kind: exact.kind };

  const lower = (mataPelajaran || '').toLowerCase();
  if (
    lower.includes('agama') ||
    lower.includes('budi pekerti') ||
    lower.includes('kepercayaan')
  ) {
    return { group: 'Pendidikan Agama & Budi Pekerti SMP', kind: 'AGAMA' };
  }
  if (lower.includes('seni') || lower.includes('prakarya')) {
    return { group: 'Seni & Prakarya SMP', kind: 'UMUM' };
  }
  if (lower.includes('daerah') || lower.includes('lokal')) {
    return { group: 'Muatan Lokal SMP', kind: 'PILIHAN' };
  }
  return { group: 'Mapel Wajib SMP', kind: 'UMUM' };
}

// ============================================================================
// CP & BAB REFERENSI JENJANG SD (FASE A: I-II, FASE B: III-IV, FASE C: V-VI)
// ============================================================================

function getSdAgamaElements(
  subject: string,
  grade: SdGradeLevel,
  fase: 'Fase A' | 'Fase B' | 'Fase C'
): CpElementRefBase[] {
  const lower = subject.toLowerCase();
  const isIslam = lower.includes('islam') || lower.includes('pai');

  if (isIslam) {
    if (fase === 'Fase A') {
      if (grade === 'I') {
        return [
          {
            elemen: "Al-Qur'an dan Hadis",
            namaBab: 'Bab 1: Huruf Hijaiah & Surah Al-Fatihah (Kelas I SD)',
            lingkupMateri: 'Mengenal huruf hijaiah bersyakal, melafalkan QS. Al-Fatihah & doa sehari-hari',
            capaianPembelajaran: "Mengenal huruf hijaiah, harakat sederhana, dan melafalkan QS. Al-Fatihah dengan tartil sesuai jenjang SD Kelas I.",
          },
          {
            elemen: 'Akidah & Akhlak',
            namaBab: 'Bab 2: Rukun Iman & Kasih Sayang Allah (Kelas I SD)',
            lingkupMateri: 'Rukun iman, Asmaulhusna Ar-Rahman dan Ar-Rahim, sikap jujur serta hormat kepada orang tua',
            capaianPembelajaran: 'Mengenal rukun iman, kasih sayang Allah SWT, serta membiasakan perilaku jujur dan santun di rumah maupun sekolah.',
          },
          {
            elemen: 'Fikih & Keteladanan Nabi',
            namaBab: 'Bab 3: Bersuci (Wudu) & Kisah Nabi Adam a.s. (Kelas I SD)',
            lingkupMateri: 'Tata cara bersuci dan berwudu sederhana, rukun Islam serta keteladanan Nabi Adam a.s.',
            capaianPembelajaran: 'Memahami tata cara bersuci dan meneladani kisah nabi dalam membiasakan hidup bersih serta taat beribadah.',
          },
        ];
      }
      return [
        {
          elemen: "Al-Qur'an dan Hadis",
          namaBab: 'Bab 1: Surah An-Nas, Al-Falaq & Tajwid Dasar (Kelas II SD)',
          lingkupMateri: 'Membaca QS. An-Nas dan QS. Al-Falaq, menyambung huruf hijaiah, dan pesan berbuat baik',
          capaianPembelajaran: "Melafalkan serta memahami pesan pokok surah-surah pendek Al-Qur'an di Kelas II SD Fase A.",
        },
        {
          elemen: 'Akidah & Akhlak',
          namaBab: 'Bab 2: Asmaulhusna & Perilaku Terpuji di Sekolah (Kelas II SD)',
          lingkupMateri: 'Asmaulhusna Al-Hafiz, Al-Wali, Al-Alim, sikap tolong-menolong, dan menjaga kebersihan',
          capaianPembelajaran: 'Mengenal sifat-sifat Allah SWT melalui Asmaulhusna dan membiasakan perilaku peduli serta amanah.',
        },
        {
          elemen: 'Fikih & Keteladanan Nabi',
          namaBab: 'Bab 3: Salat Fardu & Kisah Nabi Nuh a.s. (Kelas II SD)',
          lingkupMateri: 'Bacaan dan gerakan salat lima waktu, azan dan ikamah, serta kesabaran Nabi Nuh a.s.',
          capaianPembelajaran: 'Memahami praktik dasar salat fardu dan meneladani kesabaran para nabi dalam kehidupan sehari-hari.',
        },
      ];
    }

    if (fase === 'Fase B') {
      if (grade === 'III') {
        return [
          {
            elemen: "Al-Qur'an dan Hadis",
            namaBab: "Bab 1: Mengkaji QS. Al-'Alaq:1–5 & Gemar Belajar (Kelas III SD)",
            lingkupMateri: "Membaca dan mengartikan QS. Al-'Alaq ayat 1–5, hukum bacaan qalqalah, serta hadis menuntut ilmu",
            capaianPembelajaran: "Memahami pesan pokok QS. Al-'Alaq tentang pentingnya membaca dan menuntut ilmu pada jenjang SD Kelas III.",
          },
          {
            elemen: 'Akidah & Akhlak',
            namaBab: 'Bab 2: Sifat Wajib Allah & Bakti kepada Orang Tua (Kelas III SD)',
            lingkupMateri: 'Sifat wajib Allah SWT, iman kepada kitab suci, berbakti kepada orang tua dan guru',
            capaianPembelajaran: 'Meyakini sifat-sifat wajib Allah SWT dan mewujudkan akhlak mulia berbakti kepada orang tua serta guru.',
          },
          {
            elemen: 'Fikih & Sejarah Peradaban Islam',
            namaBab: 'Bab 3: Ketentuan Puasa & Masa Kecil Nabi Muhammad SAW (Kelas III SD)',
            lingkupMateri: 'Syarat, rukun, dan hikmah puasa Ramadan serta keteladanan masa kanak-kanak Nabi Muhammad SAW',
            capaianPembelajaran: 'Memahami ketentuan ibadah puasa dan meneladani kejujuran Nabi Muhammad SAW sejak usia muda.',
          },
        ];
      }
      return [
        {
          elemen: "Al-Qur'an dan Hadis",
          namaBab: 'Bab 1: Pesan Keragaman QS. Al-Hujurat:13 & Tajwid (Kelas IV SD)',
          lingkupMateri: 'Membaca QS. Al-Hujurat:13, hadis tentang keragaman, dan hukum bacaan mad thabi’i',
          capaianPembelajaran: 'Memahami pesan Al-Qur’an tentang saling menghormati keragaman suku dan budaya bangsa.',
        },
        {
          elemen: 'Akidah & Akhlak',
          namaBab: 'Bab 2: Iman kepada Rasul & Sikap Saling Menghargai (Kelas IV SD)',
          lingkupMateri: 'Asmaulhusna Al-Malik, Al-Aziz, Al-Quddus, iman kepada rasul Allah, dan sikap toleransi',
          capaianPembelajaran: 'Meneladani sifat rasul Allah dan membiasakan sikap menghargai perbedaan dalam pergaulan sehari-hari.',
        },
        {
          elemen: 'Fikih & Sejarah Peradaban Islam',
          namaBab: 'Bab 3: Salat Jumat, Duha & Hijrah ke Madinah (Kelas IV SD)',
          lingkupMateri: 'Ketentuan usia balig, tata cara salat Jumat dan Duha, serta kisah hijrah Nabi ke Madinah',
          capaianPembelajaran: 'Memahami tanggung jawab ibadah saat balig serta meneladani semangat persaudaraan dalam peristiwa hijrah.',
        },
      ];
    }

    // Fase C (Kelas V & VI)
    if (grade === 'V') {
      return [
        {
          elemen: "Al-Qur'an dan Hadis",
          namaBab: "Bab 1: Menyayangi Anak Yatim dalam QS. Al-Ma'un (Kelas V SD)",
          lingkupMateri: "Tadabur QS. Al-Ma'un, hukum bacaan mim mati (ikhfa syafawi, idgham mimi, izhar syafawi)",
          capaianPembelajaran: "Menganalisis pesan QS. Al-Ma'un tentang kepedulian sosial terhadap anak yatim dan fakir miskin.",
        },
        {
          elemen: 'Akidah & Akhlak',
          namaBab: 'Bab 2: Iman kepada Hari Akhir & Hidup Berbagi (Kelas V SD)',
          lingkupMateri: 'Asmaulhusna Al-Qawiyyu, Al-Qayyum, makna hari akhir, serta sikap lapang dada dan dermawan',
          capaianPembelajaran: 'Meyakini hari akhir sebagai motivasi beramal saleh, berempati, dan menjalin persaudaraan.',
        },
        {
          elemen: 'Fikih & Sejarah Peradaban Islam',
          namaBab: 'Bab 3: Zakat Fitrah, Infak & Fathu Makkah (Kelas V SD)',
          lingkupMateri: 'Ketentuan zakat fitrah, infak, sedekah, ibadah haji/kurban, serta keteladanan peristiwa Fathu Makkah',
          capaianPembelajaran: 'Menerapkan ketentuan zakat dan sedekah serta meneladani sikap pemaaf Nabi saat Fathu Makkah.',
        },
      ];
    }
    return [
      {
        elemen: "Al-Qur'an dan Hadis",
        namaBab: 'Bab 1: QS. Ad-Duha & Hadis Keutamaan Memberi (Kelas VI SD)',
        lingkupMateri: 'Membaca dan memahami isi QS. Ad-Duha, QS. Al-A’la, dan hadis tangan di atas lebih baik',
        capaianPembelajaran: "Menganalisis makna QS. Ad-Duha dan hadis keutamaan memberi sebagai wujud syukur di Kelas VI SD.",
      },
      {
        elemen: 'Akidah & Akhlak',
        namaBab: 'Bab 2: Iman kepada Qada dan Qadar serta Peduli Lingkungan (Kelas VI SD)',
        lingkupMateri: 'Asmaulhusna Al-Gaffar dan Al-Afuw, makna qada dan qadar, ikhtiar, tawakal, dan menjaga kelestarian alam',
        capaianPembelajaran: 'Memahami takdir Allah dengan ikhtiar sungguh-sungguh, tawakal, serta kepedulian terhadap lingkungan.',
      },
      {
        elemen: 'Fikih & Sejarah Peradaban Islam',
        namaBab: 'Bab 3: Halal-Haram dalam Islam & Khulafaurasyidin (Kelas VI SD)',
        lingkupMateri: 'Prinsip makanan/minuman halal dan haram, salat sunah, serta jasa Khalifah Abu Bakar hingga Ali bin Abi Thalib',
        capaianPembelajaran: 'Menerapkan prinsip halal-haram dalam kehidupan dan meneladani kepemimpinan Khulafaurasyidin.',
      },
    ];
  }

  return [
    {
      elemen: 'Kitab Suci & Ajaran Iman',
      namaBab: `Bab 1: Mengenal Kasih Tuhan & Ajaran Kitab Suci (Kelas ${grade} SD)`,
      lingkupMateri: `Pemahaman nilai kasih, syukur, dan ajaran iman dasar pada ${subject} (${fase})`,
      capaianPembelajaran: `Memahami ajaran iman dan pesan kasih Tuhan dalam kitab suci sesuai tingkat SD Kelas ${grade}.`,
    },
    {
      elemen: 'Akhlak & Budi Pekerti',
      namaBab: `Bab 2: Perilaku Jujur, Hormat & Peduli Sesama (Kelas ${grade} SD)`,
      lingkupMateri: 'Sikap hormat kepada orang tua dan guru, toleransi antarumat, serta tolong-menolong',
      capaianPembelajaran: 'Membiasakan budi pekerti luhur, kejujuran, serta hidup rukun di rumah dan sekolah.',
    },
    {
      elemen: 'Ibadah & Tradisi Keagamaan',
      namaBab: `Bab 3: Doa, Ibadah & Pelayanan Harian (Kelas ${grade} SD)`,
      lingkupMateri: 'Tata cara doa, ibadah pokok, serta teladan tokoh iman dalam kehidupan sehari-hari',
      capaianPembelajaran: 'Melaksanakan ibadah dan doa dengan penuh kesadaran serta meneladani sikap baik tokoh keagamaan.',
    },
  ];
}

export function getSdSubjectElements(
  subject: string,
  grade: SdGradeLevel,
  fase: 'Fase A' | 'Fase B' | 'Fase C',
  isAgama: boolean
): CpElementRefBase[] {
  if (isAgama) {
    return getSdAgamaElements(subject, grade, fase);
  }

  const lower = subject.toLowerCase();

  // Matematika SD
  if (lower === 'matematika' || lower.includes('matematika')) {
    if (grade === 'I') {
      return [
        {
          elemen: 'Bilangan',
          namaBab: 'Bab 1: Bilangan Cacah 1 sampai 20 & Nilai Tempat (Kelas I SD)',
          lingkupMateri: 'Membilang banyak benda, urutan bilangan 1–20, puluhan dan satuan, serta penjumlahan-pengurangan sederhana',
          capaianPembelajaran: 'Memahami bilangan cacah sampai 20 serta melakukan operasi penjumlahan dan pengurangan sederhana.',
        },
        {
          elemen: 'Pengukuran & Geometri',
          namaBab: 'Bab 2: Bangun Datar Sederhana & Pengukuran Panjang (Kelas I SD)',
          lingkupMateri: 'Mengenal segitiga, segiempat, lingkaran, pola gambar, serta membandingkan panjang dengan satuan tak baku',
          capaianPembelajaran: 'Mengenal berbagai bentuk bangun datar dan membandingkan panjang serta berat benda secara langsung.',
        },
        {
          elemen: 'Analisis Data',
          namaBab: 'Bab 3: Mengelompokkan Data & Diagram Gambar Sederhana (Kelas I SD)',
          lingkupMateri: 'Mengurutkan benda berdasarkan warna/ukuran serta membaca tabel turus atau diagram gambar sederhana',
          capaianPembelajaran: 'Mengelompokkan benda dan menyajikan data sederhana dalam bentuk daftar atau diagram gambar.',
        },
      ];
    }
    if (grade === 'II') {
      return [
        {
          elemen: 'Bilangan',
          namaBab: 'Bab 1: Bilangan Cacah sampai 100 & Pecahan Setengah (Kelas II SD)',
          lingkupMateri: 'Nilai tempat ratusan-puluhan-satuan, penjumlahan dan pengurangan bersusun, perkalian dasar, serta pecahan ½ dan ¼',
          capaianPembelajaran: 'Menentukan nilai tempat bilangan sampai 100, melakukan operasi hitung dasar, dan mengenal pecahan setengah serta seperempat.',
        },
        {
          elemen: 'Pengukuran & Geometri',
          namaBab: 'Bab 2: Waktu (Jam), Panjang (cm/m) & Bangun Ruang (Kelas II SD)',
          lingkupMateri: 'Membaca jam analog, pengukuran panjang baku, serta mengenal kubus, balok, bola, dan tabung',
          capaianPembelajaran: 'Mengukur panjang dan waktu menggunakan satuan baku serta mengenali bangun ruang di sekitar.',
        },
        {
          elemen: 'Analisis Data',
          namaBab: 'Bab 3: Membaca Tabel Turus & Piktogram (Kelas II SD)',
          lingkupMateri: 'Membaca data hasil survei kelas pada tabel turus dan diagram gambar (piktogram)',
          capaianPembelajaran: 'Menginterpretasikan data sederhana dari piktogram dan tabel turus dalam konteks keseharian siswa.',
        },
      ];
    }
    if (grade === 'III') {
      return [
        {
          elemen: 'Bilangan',
          namaBab: 'Bab 1: Bilangan Cacah sampai 1.000 & Perkalian-Pembagian (Kelas III SD)',
          lingkupMateri: 'Operasi hitung campuran bilangan cacah sampai 1.000, perkalian bersusun, pembagian dasar, dan garis bilangan',
          capaianPembelajaran: 'Menyelesaikan operasi penjumlahan, pengurangan, perkalian, dan pembagian bilangan cacah sampai 1.000.',
        },
        {
          elemen: 'Aljabar & Pengukuran',
          namaBab: 'Bab 2: Kalimat Matematika & Satuan Panjang, Berat, Waktu (Kelas III SD)',
          lingkupMateri: 'Mengisi nilai yang belum diketahui pada kalimat matematika serta konversi meter-sentimeter, kilogram-gram, dan jam-menit',
          capaianPembelajaran: 'Menentukan nilai rumpang dalam persamaan sederhana dan mengukur besaran dengan satuan baku.',
        },
        {
          elemen: 'Geometri & Data',
          namaBab: 'Bab 3: Sifat Bangun Datar, Sudut & Tabel Data (Kelas III SD)',
          lingkupMateri: 'Mengenal sudut siku-siku, lancip, tumpul, sisi-sudut bangun datar, dan membaca diagram batang sederhana',
          capaianPembelajaran: 'Mengidentifikasi jenis sudut dan sifat bangun datar serta membaca informasi pada diagram batang.',
        },
      ];
    }
    if (grade === 'IV') {
      return [
        {
          elemen: 'Bilangan',
          namaBab: 'Bab 1: Bilangan Cacah sampai 10.000 & Pecahan Senilai (Kelas IV SD)',
          lingkupMateri: 'Operasi bilangan sampai 10.000, faktor dan kelipatan, pecahan senilai, membandingkan pecahan, serta desimal persepuluhan',
          capaianPembelajaran: 'Menyelesaikan masalah operasi bilangan cacah sampai 10.000 serta memahami pecahan senilai dan desimal.',
        },
        {
          elemen: 'Pengukuran & Geometri',
          namaBab: 'Bab 2: Luas Persegi, Persegi Panjang & Volume Satuan (Kelas IV SD)',
          lingkupMateri: 'Menghitung luas dan keliling persegi/persegi panjang, pengukuran volume liter-mililiter, serta simetri bangun datar',
          capaianPembelajaran: 'Menentukan keliling dan luas bangun datar serta menggunakan satuan baku luas dan volume.',
        },
        {
          elemen: 'Analisis Data & Pola',
          namaBab: 'Bab 3: Pola Gambar/Bilangan & Piktogram-Diagram Batang (Kelas IV SD)',
          lingkupMateri: 'Menemukan pola bilangan membesar dan mengecil, menyusun tabel frekuensi, dan membaca diagram batang',
          capaianPembelajaran: 'Mengidentifikasi pola bilangan dan menyajikan serta menafsirkan data pada diagram batang.',
        },
      ];
    }
    if (grade === 'V') {
      return [
        {
          elemen: 'Bilangan',
          namaBab: 'Bab 1: KPK, FPB & Operasi Hitung Pecahan-Desimal (Kelas V SD)',
          lingkupMateri: 'Bilangan cacah sampai 100.000, KPK dan FPB dalam soal cerita, penjumlahan-pengurangan pecahan berbeda penyebut, serta persen',
          capaianPembelajaran: 'Menyelesaikan masalah kontekstual menggunakan KPK, FPB, serta operasi hitung pecahan dan desimal.',
        },
        {
          elemen: 'Pengukuran & Geometri',
          namaBab: 'Bab 2: Keliling-Luas Gabungan Bangun Datar & Besar Sudut (Kelas V SD)',
          lingkupMateri: 'Luas segitiga, jajargenjang, trapesium, keliling bangun gabungan, dan mengukur besar sudut dengan busur derajat',
          capaianPembelajaran: 'Menghitung luas bangun datar gabungan dan menentukan besar sudut pada bangun datar secara akurat.',
        },
        {
          elemen: 'Analisis Data & Peluang',
          namaBab: 'Bab 3: Pengolahan Data, Diagram Batang Ganda & Modus (Kelas V SD)',
          lingkupMateri: 'Mengumpulkan data hasil pengamatan, membaca diagram batang ganda/garis, dan menentukan nilai yang sering muncul',
          capaianPembelajaran: 'Menyajikan dan menganalisis data dalam diagram batang maupun diagram garis secara logis.',
        },
      ];
    }
    // Grade VI
    return [
      {
        elemen: 'Bilangan & Aljabar',
        namaBab: 'Bab 1: Perkalian-Pembagian Pecahan, Rasio & Proporsi (Kelas VI SD)',
        lingkupMateri: 'Perkalian dan pembagian pecahan-desimal, perbandingan senilai (rasio), skala peta sederhana, dan laju satuan',
        capaianPembelajaran: 'Menyelesaikan masalah perkalian dan pembagian pecahan serta permasalahan rasio dan proporsi sehari-hari.',
      },
      {
        elemen: 'Geometri & Pengukuran',
        namaBab: 'Bab 2: Kubus, Balok, Volume & Susunan Bangun Ruang (Kelas VI SD)',
        lingkupMateri: 'Menentukan jaring-jaring dan volume kubus serta balok, luas permukaan sederhana, dan koordinat lokasi pada petak',
        capaianPembelajaran: 'Mengkonstruksi serta menghitung volume dan luas permukaan kubus dan balok dalam masalah kontekstual.',
      },
      {
        elemen: 'Analisis Data & Peluang',
        namaBab: 'Bab 3: Rata-Rata (Mean), Median, Modus & Peluang Kejadian (Kelas VI SD)',
        lingkupMateri: 'Menghitung mean, median, modus data tunggal, membaca diagram lingkaran, serta menentukan peluang kejadian (pasti/mungkin/mustahil)',
        capaianPembelajaran: 'Menginterpretasikan ukuran pemusatan data serta membandingkan peluang kejadian dalam eksperimen sederhana.',
      },
    ];
  }

  // IPAS SD (Fase B & C, juga ramah jika dipilih di Fase A)
  if (lower.includes('ipas') || lower.includes('alam dan sosial')) {
    if (fase === 'Fase A') {
      return [
        {
          elemen: 'Pemahaman Lingkungan Alam',
          namaBab: `Bab 1: Bagian Tubuh, Tumbuhan & Hewan di Sekitar (Kelas ${grade} SD)`,
          lingkupMateri: 'Mengenal pancaindra, bagian utama tumbuhan dan hewan, serta cara merawat makhluk hidup',
          capaianPembelajaran: 'Mengenal ciri makhluk hidup dan benda di lingkungan sekitar serta cara menjaga kebersihan diri.',
        },
        {
          elemen: 'Lingkungan Sosial & Cuaca',
          namaBab: `Bab 2: Keluarga, Aturan Lingkungan & Pergantian Cuaca (Kelas ${grade} SD)`,
          lingkupMateri: 'Peran anggota keluarga, denah sederhana rumah-sekolah, siang-malam, dan perubahan cuaca harian',
          capaianPembelajaran: 'Memahami peran dalam keluarga dan mengenali peristiwa alam sederhana di sekitar.',
        },
        {
          elemen: 'Keterampilan Proses Sains',
          namaBab: `Bab 3: Mengamati Sifat Benda & Menjaga Alam Sekitar (Kelas ${grade} SD)`,
          lingkupMateri: 'Benda padat dan cair sederhana, menjaga kebersihan lingkungan rumah, dan menghemat air',
          capaianPembelajaran: 'Melakukan pengamatan sederhana terhadap benda sekitar dan membiasakan sikap peduli lingkungan.',
        },
      ];
    }
    if (grade === 'III') {
      return [
        {
          elemen: 'Pemahaman IPAS (Sains)',
          namaBab: 'Bab 1: Makhluk Hidup, Siklus Hidup & Energi Sederhana (Kelas III SD)',
          lingkupMateri: 'Ciri dan kebutuhan makhluk hidup, metamorfosis kupu-kupu/katak, bentuk energi panas, cahaya, dan bunyi',
          capaianPembelajaran: 'Menganalisis siklus hidup makhluk hidup dan menjelaskan bentuk serta sumber energi di lingkungan sekitar.',
        },
        {
          elemen: 'Pemahaman IPAS (Sosial)',
          namaBab: 'Bab 2: Denah Lingkungan, Bentang Alam & Tradisi Daerah (Kelas III SD)',
          lingkupMateri: 'Membaca denah dan arah mata angin, kenampakan alam dataran/pantai, serta keragaman budaya setempat',
          capaianPembelajaran: 'Mengidentifikasi lokasi melalui denah serta mengenali ragam bentang alam dan tradisi masyarakat sekitar.',
        },
        {
          elemen: 'Keterampilan Proses',
          namaBab: 'Bab 3: Pelestarian Sumber Daya Alam & Sikap Hemat Energi (Kelas III SD)',
          lingkupMateri: 'Pemanfaatan air bersih, pemilahan sampah organik-anorganik, dan upaya menjaga kelestarian alam',
          capaianPembelajaran: 'Melakukan tindakan sederhana pelestarian lingkungan berdasarkan hasil pengamatan sekitar.',
        },
      ];
    }
    if (grade === 'IV') {
      return [
        {
          elemen: 'Pemahaman IPAS (Sains)',
          namaBab: 'Bab 1: Bagian Tumbuhan, Fotosintesis & Wujud Zat (Kelas IV SD)',
          lingkupMateri: 'Fungsi akar-batang-daun, proses fotosintesis, perubahan wujud zat (mencair, membeku, menguap), dan gaya magnet-gesek',
          capaianPembelajaran: 'Menjelaskan keterkaitan bagian tubuh tumbuhan, proses fotosintesis, perubahan wujud zat, serta pengaruh gaya terhadap benda.',
        },
        {
          elemen: 'Pemahaman IPAS (Sosial)',
          namaBab: 'Bab 2: Kearifan Lokal, Kerajaan Nusantara & Kebutuhan Ekonomi (Kelas IV SD)',
          lingkupMateri: 'Ragam budaya provinsi, peninggalan sejarah kerajaan di Indonesia, uang dan kegiatan jual beli',
          capaianPembelajaran: 'Mendeskripsikan keragaman budaya dan sejarah daerah serta proses pemenuhan kebutuhan hidup masyarakat.',
        },
        {
          elemen: 'Keterampilan Proses',
          namaBab: 'Bab 3: Mengubah Bentuk Energi & Peta Wilayah Provinsi (Kelas IV SD)',
          lingkupMateri: 'Transformasi energi listrik-gerak-panas, percobaan gaya dan gerak, serta membaca simbol peta kabupaten/provinsi',
          capaianPembelajaran: 'Melakukan penyelidikan sederhana transformasi energi dan membaca informasi geografis peta daerah.',
        },
      ];
    }
    if (grade === 'V') {
      return [
        {
          elemen: 'Pemahaman IPAS (Sains)',
          namaBab: 'Bab 1: Cahaya, Bunyi, Ekosistem & Sistem Pernapasan-Pencernaan (Kelas V SD)',
          lingkupMateri: 'Sifat cahaya dan bunyi, rantai makanan dalam ekosistem, organ pernapasan dan pencernaan manusia',
          capaianPembelajaran: 'Menganalisis sifat gelombang cahaya dan bunyi, interaksi ekosistem, serta fungsi organ vital manusia.',
        },
        {
          elemen: 'Pemahaman IPAS (Sosial)',
          namaBab: 'Bab 2: Letak Geografis Indonesia, Sumber Daya & Kegiatan Ekonomi (Kelas V SD)',
          lingkupMateri: 'Letak geografis dan astronomis Indonesia, negara maritim-agraris, warisan budaya, dan jenis usaha ekonomi',
          capaianPembelajaran: 'Mengidentifikasi kondisi geografis Indonesia dan pengaruhnya terhadap kehidupan sosial serta ekonomi masyarakat.',
        },
        {
          elemen: 'Keterampilan Proses',
          namaBab: 'Bab 3: Listrik, Magnet & Siklus Air di Bumi (Kelas V SD)',
          lingkupMateri: 'Rangkaian listrik sederhana, sifat magnet, proses siklus air, dan mitigasi kerusakan lingkungan',
          capaianPembelajaran: 'Melakukan percobaan listrik-magnet sederhana serta menganalisis dampak perubahan lingkungan terhadap siklus air.',
        },
      ];
    }
    // Grade VI
    return [
      {
        elemen: 'Pemahaman IPAS (Sains)',
        namaBab: 'Bab 1: Sistem Gerak, Saraf & Tata Surya (Kelas VI SD)',
        lingkupMateri: 'Rangka, sendi, otot, sistem saraf manusia, rotasi-revolusi bumi, gerhana, dan planet tata surya',
        capaianPembelajaran: 'Menganalisis cara kerja sistem gerak manusia dan fenomena pergerakan benda langit dalam tata surya.',
      },
      {
        elemen: 'Pemahaman IPAS (Sosial)',
        namaBab: 'Bab 2: Kedatangan Bangsa Asing, Proklamasi & Interaksi Global (Kelas VI SD)',
        lingkupMateri: 'Perjuangan kemerdekaan dan proklamasi RI, peran Indonesia di ASEAN, dan dampak globalisasi',
        capaianPembelajaran: 'Menelaah perjuangan kemerdekaan bangsa Indonesia serta peran Indonesia dalam kerja sama internasional.',
      },
      {
        elemen: 'Keterampilan Proses',
        namaBab: 'Bab 3: Krisis Energi, Energi Terbarukan & Pelestarian Bumi (Kelas VI SD)',
        lingkupMateri: 'Sumber energi fosil vs energi terbarukan (surya, angin, air), pemanasan global, dan proyek aksi ramah lingkungan',
        capaianPembelajaran: 'Merancang solusi penghematan energi dan pemanfaatan energi alternatif berkelanjutan.',
      },
    ];
  }

  // Bahasa Indonesia SD
  if (lower.includes('bahasa indonesia')) {
    if (fase === 'Fase A') {
      return [
        {
          elemen: 'Menyimak & Membaca',
          namaBab: `Bab 1: Membaca Suku Kata, Kosakata & Cerita Bergambar (Kelas ${grade} SD)`,
          lingkupMateri: 'Pelafalan huruf vokal-konsonan, membaca kalimat sederhana, dan memahami isi cerita bergambar',
          capaianPembelajaran: 'Mengenali kata sehari-hari dan memahami informasi tersurat dari teks fiksi maupun nonfiksi pendek.',
        },
        {
          elemen: 'Berbicara & Berdiskusi',
          namaBab: `Bab 2: Ungkapan Santun, Memperkenalkan Diri & Bertanya (Kelas ${grade} SD)`,
          lingkupMateri: 'Penggunaan kata tolong, maaf, terima kasih, serta menceritakan pengalaman diri secara runtut',
          capaianPembelajaran: 'Mengungkapkan gagasan dan perasaan secara lisan dengan bahasa yang santun dan jelas.',
        },
        {
          elemen: 'Menulis',
          namaBab: `Bab 3: Menulis Kalimat Sederhana & Tanda Baca Titik-Tanya (Kelas ${grade} SD)`,
          lingkupMateri: 'Penulisan huruf kapital di awal kalimat dan nama orang, tanda titik, serta tanda tanya',
          capaianPembelajaran: 'Menulis kalimat pendek dengan ejaan dan tanda baca dasar secara rapi dan terbaca.',
        },
      ];
    }
    if (fase === 'Fase B') {
      return [
        {
          elemen: 'Membaca & Memirsa',
          namaBab: `Bab 1: Ide Pokok Paragraf, Kalimat Transitif-Intransitif & Kamus (Kelas ${grade} SD)`,
          lingkupMateri: 'Menentukan ide pokok paragraf, kata berimbuhan me-/ber-, kalimat efektif, dan arti kata baru',
          capaianPembelajaran: 'Menemukan gagasan pokok dan gagasan pendukung serta memahami kosakata baru dalam teks informatif maupun narasi.',
        },
        {
          elemen: 'Berbicara & Mempresentasikan',
          namaBab: `Bab 2: Teks Petunjuk, Wawancara Sederhana & Puisi Anak (Kelas ${grade} SD)`,
          lingkupMateri: 'Menyusun pertanyaan wawancara, menyampaikan petunjuk cara membuat sesuatu, dan membaca puisi dengan lafal tepat',
          capaianPembelajaran: 'Berpartisipasi aktif dalam diskusi serta menyampaikan informasi hasil pengamatan secara runtut.',
        },
        {
          elemen: 'Menulis',
          namaBab: `Bab 3: Menulis Teks Narasi, Deskripsi & Laporan Pengamatan (Kelas ${grade} SD)`,
          lingkupMateri: 'Pengembangan paragraf narasi berurutan, teks deskripsi benda/tempat, serta penggunaan tanda baca dan huruf kapital',
          capaianPembelajaran: 'Menulis berbagai teks sederhana untuk melaporkan hasil pengamatan dan pengalaman pribadi sesuai kaidah EYD.',
        },
      ];
    }
    // Fase C (V & VI)
    return [
      {
        elemen: 'Membaca & Memirsa',
        namaBab: `Bab 1: Unsur Intrinsik Cerita, Majas & Teks Eksplanasi (Kelas ${grade} SD)`,
        lingkupMateri: 'Analisis tokoh, latar, amanat cerita, majas metafora/personifikasi, fakta vs opini, dan teks eksplanasi ilmiah',
        capaianPembelajaran: 'Menganalisis informasi tersurat dan tersirat, membedakan fakta dan opini, serta mengidentifikasi unsur cerita dan majas.',
      },
      {
        elemen: 'Berbicara & Mempresentasikan',
        namaBab: `Bab 2: Pidato Persuasif Sederhana, Diskusi & Wawancara Tokoh (Kelas ${grade} SD)`,
        lingkupMateri: 'Struktur teks pidato (salam, isi, ajakan, penutup), menyampaikan argumen sopan, dan laporan hasil wawancara',
        capaianPembelajaran: 'Menyampaikan gagasan dan argumen dalam diskusi maupun pidato singkat secara logis, santun, dan percaya diri.',
      },
      {
        elemen: 'Menulis',
        namaBab: `Bab 3: Formulir Resmi, Surat Pribadi/Resmi & Teks Persuasi (Kelas ${grade} SD)`,
        lingkupMateri: 'Mengisi formulir pendaftaran/wesel, menulis surat resmi-pribadi, ringkasan teks, serta poster/teks persuasi',
        capaianPembelajaran: 'Menulis teks eksplanasi, persuasi, surat, dan mengisi formulir sesuai kaidah EYD V secara efektif.',
      },
    ];
  }

  // Pendidikan Pancasila SD
  if (lower.includes('pancasila')) {
    return [
      {
        elemen: 'Pancasila',
        namaBab: `Bab 1: Simbol, Sila & Pengamalan Pancasila dalam Keseharian (Kelas ${grade} SD)`,
        lingkupMateri:
          fase === 'Fase A'
            ? 'Lambang Garuda Pancasila, bunyi dan simbol lima sila, serta sikap rukun dan berbagi di rumah'
            : fase === 'Fase B'
            ? 'Makna setiap sila Pancasila, proses perumusan dasar negara, dan musyawarah di lingkungan sekolah'
            : 'Nilai luhur Pancasila sebagai dasar negara dan pandangan hidup bangsa serta keteladanan para pendiri bangsa',
        capaianPembelajaran: `Memahami makna simbol dan nilai-nilai Pancasila serta menerapkannya dalam interaksi sehari-hari (SD Kelas ${grade}).`,
      },
      {
        elemen: 'UUD NRI Tahun 1945',
        namaBab: `Bab 2: Aturan, Hak & Kewajiban di Rumah, Sekolah & Masyarakat (Kelas ${grade} SD)`,
        lingkupMateri:
          fase === 'Fase A'
            ? 'Aturan menjaga kebersihan dan ketertiban di rumah serta sekolah'
            : 'Norma kesopanan, hukum sederhana, serta keseimbangan hak dan kewajiban sebagai anak dan warga sekolah',
        capaianPembelajaran: 'Mengidentifikasi aturan, norma, hak, dan kewajiban serta menaatinya dengan penuh tanggung jawab.',
      },
      {
        elemen: 'Bhinneka Tunggal Ika & NKRI',
        namaBab: `Bab 3: Keragaman Budaya, Gotong Royong & Keutuhan NKRI (Kelas ${grade} SD)`,
        lingkupMateri:
          'Menghargai perbedaan suku, agama, bahasa daerah, tradisi gotong royong, serta mengenal wilayah NKRI dan kabupaten/provinsi',
        capaianPembelajaran: 'Menunjukkan sikap toleransi terhadap keberagaman budaya serta berpartisipasi dalam kegiatan gotong royong menjaga keutuhan NKRI.',
      },
    ];
  }

  // Bahasa Inggris SD
  if (lower.includes('inggris') || lower.includes('english')) {
    return [
      {
        elemen: 'Listening & Speaking',
        namaBab: `Bab 1: Greetings, Numbers, Family & Daily Activities (Kelas ${grade} SD)`,
        lingkupMateri:
          fase === 'Fase A'
            ? 'Greetings (Good morning/afternoon), numbers 1–20, colors, classroom objects, and animals'
            : fase === 'Fase B'
            ? 'Telling time, daily routines, hobbies, food and drinks, and prepositions of place'
            : 'Asking and giving directions, past activities (was/were, V2), comparative adjectives, and future plans',
        capaianPembelajaran: `Memahami dan merespons instruksi serta percakapan sederhana dalam bahasa Inggris dasar (SD Kelas ${grade}).`,
      },
      {
        elemen: 'Reading & Viewing',
        namaBab: `Bab 2: Short Picture Texts, Labels & Simple Stories (Kelas ${grade} SD)`,
        lingkupMateri: 'Membaca teks pendek bergambar, jadwal harian, menu, kartu ucapan, dan cerita pendek anak',
        capaianPembelajaran: 'Memahami kosakata dasar dan gagasan utama dari teks pendek bahasa Inggris bergambar.',
      },
      {
        elemen: 'Writing & Vocabulary',
        namaBab: `Bab 3: Simple Sentences, Descriptions & Personal Cards (Kelas ${grade} SD)`,
        lingkupMateri: 'Menyusun kalimat sederhana dengan kata kerja sehari-hari, deskripsi benda/orang, dan kalimat tanya dasar',
        capaianPembelajaran: 'Menulis kalimat dan paragraf pendek bahasa Inggris sederhana menggunakan kosakata yang dikenal.',
      },
    ];
  }

  // PJOK SD
  if (lower.includes('pjok') || lower.includes('jasmani')) {
    return [
      {
        elemen: 'Keterampilan Gerak',
        namaBab: `Bab 1: Gerak Lokomotor, Nonlokomotor & Manipulatif (Kelas ${grade} SD)`,
        lingkupMateri: 'Berjalan, berlari, melompat, melempar, menangkap, menendang bola, serta permainan tradisional',
        capaianPembelajaran: `Mempraktikkan variasi dan kombinasi pola gerak dasar dalam berbagai permainan anak SD Kelas ${grade}.`,
      },
      {
        elemen: 'Kebugaran Jasmani',
        namaBab: `Bab 2: Senam Lantai Sederhana, Gerak Berirama & Kebugaran (Kelas ${grade} SD)`,
        lingkupMateri: 'Latihan keseimbangan, kelenturan, senam irama beregu, dan aktivitas kebugaran jasmani sesuai usia',
        capaianPembelajaran: 'Melatih kekuatan, keseimbangan, kelenturan, dan kerja sama melalui senam serta aktivitas jasmani.',
      },
      {
        elemen: 'Kesehatan & Keselamatan',
        namaBab: `Bab 3: Kebersihan Diri, Makanan Bergizi & Keselamatan Diri (Kelas ${grade} SD)`,
        lingkupMateri: 'Pola hidup bersih dan sehat, gizi seimbang, menjaga kesehatan alat reproduksi dasar/diri, serta pencegahan cedera ringan',
        capaianPembelajaran: 'Memahami pola hidup sehat, asupan gizi seimbang, dan perilaku menjaga keselamatan diri.',
      },
    ];
  }

  // Koding & KA SD / Seni / Muatan Lokal / Umum SD
  return [
    {
      elemen: `Pemahaman Konsep ${subject}`,
      namaBab: `Bab 1: Pengenalan Konsep Inti ${subject} (Kelas ${grade} SD)`,
      lingkupMateri: `Pengetahuan dasar, contoh konkret sehari-hari, dan istilah inti ${subject} untuk SD ${fase}`,
      capaianPembelajaran: `Mengenal dan memahami konsep dasar ${subject} melalui benda dan pengalaman nyata di Kelas ${grade} SD.`,
    },
    {
      elemen: `Praktik & Keterampilan ${subject}`,
      namaBab: `Bab 2: Penerapan & Latihan Kontekstual ${subject} (Kelas ${grade} SD)`,
      lingkupMateri: `Latihan terarah, pengamatan lingkungan sekitar, dan pemecahan masalah sederhana pada ${subject}`,
      capaianPembelajaran: `Menerapkan keterampilan dasar ${subject} dalam aktivitas belajar yang menyenangkan dan bermakna.`,
    },
    {
      elemen: 'Karya & Karakter',
      namaBab: `Bab 3: Karya Sederhana, Refleksi & Kerja Sama (Kelas ${grade} SD)`,
      lingkupMateri: `Pembuatan karya kreatif sederhana, refleksi sikap jujur, mandiri, dan gotong royong dalam ${subject}`,
      capaianPembelajaran: `Menghasilkan karya sederhana serta menumbuhkan karakter bernalar kritis dan kolaboratif di jenjang SD.`,
    },
  ];
}

// ============================================================================
// CP & BAB REFERENSI JENJANG SMP (FASE D: KELAS VII, VIII, IX)
// ============================================================================

function getSmpAgamaElements(
  subject: string,
  grade: SmpGradeLevel
): CpElementRefBase[] {
  const lower = subject.toLowerCase();
  const isIslam = lower.includes('islam') || lower.includes('pai');

  if (isIslam) {
    if (grade === 'VII') {
      return [
        {
          elemen: "Al-Qur'an dan Hadis",
          namaBab: 'Bab 1: Al-Qur’an & Sunah sebagai Pedoman Hidup (Kelas VII SMP)',
          lingkupMateri: 'Tadabur QS. An-Nisa:59, QS. An-Nahl:64, hukum bacaan alif lam syamsiyah-qamariyah, dan fungsi hadis',
          capaianPembelajaran: "Memahami kedudukan Al-Qur'an dan hadis sebagai pedoman hidup serta hukum tajwid dasar pada Kelas VII SMP.",
        },
        {
          elemen: 'Akidah & Akhlak',
          namaBab: 'Bab 2: Asmaulhusna & Menghadirkan Salat sebagai Pencegah Keji (Kelas VII SMP)',
          lingkupMateri: 'Asmaulhusna Al-Alim, Al-Khabir, As-Sami’, Al-Basir, iman kepada malaikat, zikir, dan menjauhi ghibah',
          capaianPembelajaran: 'Menghayati makna Asmaulhusna serta membiasakan ibadah salat dan zikir untuk membentuk akhlak mulia.',
        },
        {
          elemen: 'Fikih & Sejarah Peradaban Islam',
          namaBab: 'Bab 3: Sujud Syukur, Sahwi, Tilawah & Daulah Umayyah Damaskus (Kelas VII SMP)',
          lingkupMateri: 'Tata cara sujud syukur, sahwi, tilawah, rukhsah dalam ibadah, serta kemajuan ilmu era Bani Umayyah di Damaskus',
          capaianPembelajaran: 'Mempraktikkan ketentuan sujud dan keringanan ibadah serta meneladani kejayaan peradaban Islam klasik.',
        },
      ];
    }
    if (grade === 'VIII') {
      return [
        {
          elemen: "Al-Qur'an dan Hadis",
          namaBab: 'Bab 1: Melestarikan Alam dalam QS. Ar-Rum:41 & Tajwid Nun Mati (Kelas VIII SMP)',
          lingkupMateri: 'Kandungan QS. Ar-Rum:41, QS. Ibrahim:32 tentang pelestarian alam, serta hukum nun sukun dan tanwin',
          capaianPembelajaran: 'Menganalisis ajaran Islam tentang kepedulian lingkungan hidup dan menerapkan kaidah bacaan tajwid dengan benar.',
        },
        {
          elemen: 'Akidah & Akhlak',
          namaBab: 'Bab 2: Iman kepada Kitab Allah, Amanah & Moderasi Beragama (Kelas VIII SMP)',
          lingkupMateri: 'Iman kepada kitab-kitab Allah, perilaku jujur dan amanah, serta sikap toleran (tasamuh) di sekolah',
          capaianPembelajaran: 'Meyakini kitab-kitab Allah serta mempraktikkan sikap amanah, jujur, dan toleransi antarumat beragama.',
        },
        {
          elemen: 'Fikih & Sejarah Peradaban Islam',
          namaBab: 'Bab 3: Salat Sunah, Zakat & Kejayaan Ilmuwan Bani Abbasiyah (Kelas VIII SMP)',
          lingkupMateri: 'Salat gerhana, istisqa, jenazah, ketentuan zakat mal, dan tokoh ilmuwan Muslim era Dinasti Abbasiyah',
          capaianPembelajaran: 'Memahami ketentuan salat sunah dan zakat serta meneladani semangat keilmuan peradaban Dinasti Abbasiyah.',
        },
      ];
    }
    return [
      {
        elemen: "Al-Qur'an dan Hadis",
        namaBab: 'Bab 1: Semangat Keilmuan dalam QS. Al-Mujadalah:11 & Waqaf (Kelas IX SMP)',
        lingkupMateri: 'Kandungan QS. Al-Mujadalah:11 dan QS. Az-Zumar:9 tentang derajat orang berilmu serta tanda waqaf',
        capaianPembelajaran: 'Menganalisis pesan Al-Qur’an tentang etos belajar dan keutamaan ilmu pengetahuan di Kelas IX SMP.',
      },
      {
        elemen: 'Akidah & Akhlak',
        namaBab: 'Bab 2: Iman kepada Hari Akhir, Qada-Qadar & Etika Pergaulan (Kelas IX SMP)',
        lingkupMateri: 'Tahapan hari akhir, keseimbangan ikhtiar dan takdir, tatakrama bergaul, serta komunikasi bijak di media sosial',
        capaianPembelajaran: 'Meyakini hari akhir serta qada-qadar untuk menumbuhkan etika bermedia dan tanggung jawab moral.',
      },
      {
        elemen: 'Fikih & Sejarah Peradaban Islam',
        namaBab: 'Bab 3: Penyembelihan Halal, Kurban-Akikah & Islam di Nusantara (Kelas IX SMP)',
        lingkupMateri: 'Syarat penyembelihan hewan syar’i, ketentuan kurban dan akikah, serta perkembangan kerajaan Islam Nusantara',
        capaianPembelajaran: 'Memahami fikih penyembelihan hewan, kurban, dan akikah serta mengapresiasi jejak budaya Islam Nusantara.',
      },
    ];
  }

  return [
    {
      elemen: 'Kitab Suci & Keimanan',
      namaBab: `Bab 1: Pemahaman Kitab Suci & Pembentukan Iman Remaja (Kelas ${grade} SMP)`,
      lingkupMateri: `Penghayatan ajaran kitab suci, pemaknaan iman dalam masa remaja, serta pengamalan kasih dan keadilan`,
      capaianPembelajaran: `Menganalisis pesan kitab suci sebagai landasan iman dan perilaku remaja SMP Kelas ${grade}.`,
    },
    {
      elemen: 'Etika & Budi Pekerti',
      namaBab: `Bab 2: Etika Pergaulan, Toleransi & Tanggung Jawab Sosial (Kelas ${grade} SMP)`,
      lingkupMateri: 'Persahabatan sehat, moderasi beragama, hormat pada orang tua/guru, dan kepedulian sosial',
      capaianPembelajaran: 'Mewujudkan budi pekerti luhur, kejujuran, serta kerukunan hidup dalam masyarakat majemuk.',
    },
    {
      elemen: 'Ibadah & Sejarah Agama',
      namaBab: `Bab 3: Ibadah Komunal, Nilai Kebangsaan & Tokoh Teladan (Kelas ${grade} SMP)`,
      lingkupMateri: 'Makna peribadatan, pelayanan kemanusiaan, dan kontribusi umat beragama dalam kehidupan berbangsa',
      capaianPembelajaran: 'Melaksanakan praktik ibadah secara sadar dan meneladani tokoh iman dalam kehidupan bermasyarakat.',
    },
  ];
}

export function getSmpSubjectElements(
  subject: string,
  grade: SmpGradeLevel,
  isAgama: boolean
): CpElementRefBase[] {
  if (isAgama) {
    return getSmpAgamaElements(subject, grade);
  }

  const lower = subject.toLowerCase();

  // Matematika SMP
  if (lower === 'matematika' || lower.includes('matematika')) {
    if (grade === 'VII') {
      return [
        {
          elemen: 'Bilangan & Aljabar',
          namaBab: 'Bab 1: Bilangan Bulat, Rasional & Bentuk Aljabar (Kelas VII SMP)',
          lingkupMateri: 'Operasi bilangan bulat dan pecahan/rasional, FPB-KPK terapan, bentuk aljabar, PLSV dan PtLSV',
          capaianPembelajaran: 'Menyelesaikan operasi bilangan rasional, menyederhanakan bentuk aljabar, serta menentukan penyelesaian PLSV.',
        },
        {
          elemen: 'Aritmetika Sosial & Perbandingan',
          namaBab: 'Bab 2: Rasio, Perbandingan Senilai-Berbalik Nilai & Aritmetika Sosial (Kelas VII SMP)',
          lingkupMateri: 'Skala peta, perbandingan senilai dan berbalik nilai, untung-rugi, diskon, bruto-neto-tara, serta bunga tunggal',
          capaianPembelajaran: 'Menerapkan konsep rasio, proporsi, dan aritmetika sosial dalam masalah perdagangan dan keseharian.',
        },
        {
          elemen: 'Geometri & Data',
          namaBab: 'Bab 3: Garis, Sudut, Kesebangunan Segitiga & Penyajian Data (Kelas VII SMP)',
          lingkupMateri: 'Hubungan antarsudut (berpelurus, berpenyiku, bertolak belakang), sudut garis sejajar, serta diagram batang-lingkaran',
          capaianPembelajaran: 'Menentukan besar sudut pada hubungan garis dan menyajikan serta menafsirkan data statistika dasar.',
        },
      ];
    }
    if (grade === 'VIII') {
      return [
        {
          elemen: 'Bilangan & Aljabar',
          namaBab: 'Bab 1: Bilangan Berpangkat, Bentuk Akar & Relasi-Fungsi (Kelas VIII SMP)',
          lingkupMateri: 'Sifat bilangan berpangkat dan bentuk akar sederhana, relasi, fungsi f(x), serta persamaan garis lurus dan gradien',
          capaianPembelajaran: 'Menyederhanakan bilangan berpangkat dan akar, menganalisis fungsi linear, serta menentukan persamaan garis lurus.',
        },
        {
          elemen: 'Geometri & Pengukuran',
          namaBab: 'Bab 2: Teorema Pythagoras, Lingkaran & Bangun Ruang Sisi Datar (Kelas VIII SMP)',
          lingkupMateri: 'Pembuktian dan tripel Pythagoras, unsur lingkaran, sudut pusat-keliling, luas-volume prisma dan limas',
          capaianPembelajaran: 'Menggunakan Teorema Pythagoras dan sifat lingkaran serta menghitung luas permukaan dan volume bangun ruang sisi datar.',
        },
        {
          elemen: 'Analisis Data & Peluang',
          namaBab: 'Bab 3: Statistika (Mean, Median, Modus, Kuartil) & Peluang Empirik (Kelas VIII SMP)',
          lingkupMateri: 'Ukuran pemusatan dan penyebaran data (jangkauan, kuartil), ruang sampel, peluang teoretik dan empirik',
          capaianPembelajaran: 'Menganalisis sebaran data statistika dan menghitung peluang kejadian sederhana dari ruang sampel.',
        },
      ];
    }
    // Grade IX
    return [
      {
        elemen: 'Aljabar & Sistem Persamaan',
        namaBab: 'Bab 1: Sistem Persamaan Linear Dua Variabel (SPLDV) & Fungsi Kuadrat (Kelas IX SMP)',
        lingkupMateri: 'Penyelesaian SPLDV metode eliminasi-substitusi, persamaan kuadrat, akar-akar kuadrat, dan sketsa grafik fungsi kuadrat',
        capaianPembelajaran: 'Menyelesaikan masalah kontekstual SPLDV serta menentukan karakteristik persamaan dan grafik fungsi kuadrat.',
      },
      {
        elemen: 'Geometri & Transformasi',
        namaBab: 'Bab 2: Bangun Ruang Sisi Lengkung, Transformasi & Kekongruenan (Kelas IX SMP)',
        lingkupMateri: 'Luas permukaan dan volume tabung, kerucut, bola; translasi, refleksi, rotasi, dilatasi; kesebangunan dan kekongruenan',
        capaianPembelajaran: 'Menghitung ukuran bangun ruang sisi lengkung, menerapkan transformasi geometri, dan membuktikan kesebangunan.',
      },
      {
        elemen: 'Analisis Data & Peluang',
        namaBab: 'Bab 3: Peluang Kejadian Majemuk Sederhana & Frekuensi Harapan (Kelas IX SMP)',
        lingkupMateri: 'Frekuensi harapan, peluang komplemen, kejadian saling lepas sederhana, dan pengambilan keputusan berbasis data',
        capaianPembelajaran: 'Menghitung frekuensi harapan dan peluang kejadian majemuk dasar untuk memprediksi hasil percobaan.',
      },
    ];
  }

  // IPA SMP
  if (lower === 'ilmu pengetahuan alam (ipa)' || lower === 'ipa' || lower.includes('(ipa)')) {
    if (grade === 'VII') {
      return [
        {
          elemen: 'Pengukuran & Zat',
          namaBab: 'Bab 1: Hakikat Sains, Pengukuran, Zat & Perubahannya (Kelas VII SMP)',
          lingkupMateri: 'Besaran pokok-turunan, alat ukur (mistar, jangka sorong, neraca), massa jenis, wujud zat, serta perubahan fisika-kimia',
          capaianPembelajaran: 'Melakukan pengukuran besaran fisis dengan satuan SI serta mengklasifikasikan sifat dan perubahan materi.',
        },
        {
          elemen: 'Energi & Gerak',
          namaBab: 'Bab 2: Suhu, Kalor, Pemuaian & Gerak serta Gaya (Kelas VII SMP)',
          lingkupMateri: 'Konversi termometer (C, R, F, K), perpindahan kalor, pemuaian zat, kecepatan, percepatan, dan Hukum Newton',
          capaianPembelajaran: 'Menganalisis pengaruh kalor terhadap suhu dan wujud benda serta menerapkan konsep gerak dan gaya.',
        },
        {
          elemen: 'Makhluk Hidup & Bumi',
          namaBab: 'Bab 3: Klasifikasi Makhluk Hidup, Ekologi & Tata Surya (Kelas VII SMP)',
          lingkupMateri: 'Kunci dikotomi klasifikasi, jaring makanan, pencemaran lingkungan, rotasi-revolusi bumi, dan lapisan atmosfer',
          capaianPembelajaran: 'Mengklasifikasikan makhluk hidup, menganalisis interaksi ekosistem, serta menjelaskan dinamika tata surya.',
        },
      ];
    }
    if (grade === 'VIII') {
      return [
        {
          elemen: 'Biologi Manusia & Sel',
          namaBab: 'Bab 1: Pengenalan Sel, Sistem Pencernaan, Pernapasan & Peredaran Darah (Kelas VIII SMP)',
          lingkupMateri: 'Mikroskop dan organel sel, nutrisi makanan, enzim pencernaan, mekanisme pernapasan, jantung dan pembuluh darah',
          capaianPembelajaran: 'Mendeskripsikan struktur sel serta menganalisis keterkaitan sistem pencernaan, pernapasan, dan sirkulasi manusia.',
        },
        {
          elemen: 'Fisika Mekanika & Optik',
          namaBab: 'Bab 2: Usaha, Energi, Pesawat Sederhana, Getaran & Cahaya (Kelas VIII SMP)',
          lingkupMateri: 'Usaha dan daya, katrol dan bidang miring, frekuensi-periode gelombang bunyi, pemantulan-pembiasan cahaya, cermin dan lensa',
          capaianPembelajaran: 'Menghitung besaran usaha, keuntungan mekanis pesawat sederhana, gelombang bunyi, serta pembentukan bayangan optik.',
        },
        {
          elemen: 'Kimia & Struktur Bumi',
          namaBab: 'Bab 3: Unsur, Senyawa, Campuran & Struktur Lapisan Bumi (Kelas VIII SMP)',
          lingkupMateri: 'Perbedaan unsur-senyawa-campuran, pemisahan campuran, lempeng tektonik, gempa bumi, dan gunung api',
          capaianPembelajaran: 'Membedakan unsur, senyawa, dan campuran serta menjelaskan dinamika kerak bumi dan mitigasi bencana.',
        },
      ];
    }
    // Grade IX
    return [
      {
        elemen: 'Biologi Lanjut',
        namaBab: 'Bab 1: Pertumbuhan, Sistem Koordinasi, Reproduksi & Pewarisan Sifat (Kelas IX SMP)',
        lingkupMateri: 'Sistem saraf dan hormon, pembelahan sel, persilangan monohibrid-dihibrid Hukum Mendel, dan bioteknologi pangan',
        capaianPembelajaran: 'Menganalisis mekanisme koordinasi manusia, pewarisan sifat genetik, serta penerapan bioteknologi konvensional dan modern.',
      },
      {
        elemen: 'Fisika Tekanan, Listrik & Magnet',
        namaBab: 'Bab 2: Tekanan Zat, Listrik Statis-Dinamis & Kemagnetan (Kelas IX SMP)',
        lingkupMateri: 'Tekanan hidrostatis, Hukum Archimedes-Pascal, Hukum Coulomb, Hukum Ohm, rangkaian seri-paralel, daya listrik, dan transformator',
        capaianPembelajaran: 'Menerapkan prinsip tekanan fluida, rangkaian listrik dinamis, serta induksi elektromagnetik dalam kehidupan.',
      },
      {
        elemen: 'Kimia & Lingkungan',
        namaBab: 'Bab 3: Reaksi Kimia, Asam-Basa & Isu Lingkungan Global (Kelas IX SMP)',
        lingkupMateri: 'Persamaan reaksi kimia sederhana, indikator asam-basa, pH, pemanasan global, dan teknologi ramah lingkungan',
        capaianPembelajaran: 'Mengidentifikasi sifat larutan asam-basa serta merancang solusi berbasis sains untuk mengatasi isu krisis lingkungan.',
      },
    ];
  }

  // IPS SMP
  if (lower === 'ilmu pengetahuan sosial (ips)' || lower === 'ips' || lower.includes('(ips)')) {
    if (grade === 'VII') {
      return [
        {
          elemen: 'Geografi & Lingkungan',
          namaBab: 'Bab 1: Keluarga, Lokasi Geografis, Peta & Kebutuhan Manusia (Kelas VII SMP)',
          lingkupMateri: 'Letak geografis dan astronomis Indonesia, komponen peta, kelangkaan sumber daya, dan skala prioritas kebutuhan',
          capaianPembelajaran: 'Menganalisis keterkaitan kondisi geografis Indonesia dengan pemenuhan kebutuhan ekonomi masyarakat.',
        },
        {
          elemen: 'Sosiologi & Sejarah Awal',
          namaBab: 'Bab 2: Interaksi Sosial, Sosialisasi & Masa Praaksara Nusantara (Kelas VII SMP)',
          lingkupMateri: 'Syarat interaksi sosial, lembaga sosial, pembabakan masa praaksara, dan pelestarian lingkungan bersejarah',
          capaianPembelajaran: 'Mendeskripsikan dinamika interaksi sosial, peran lembaga sosial, serta kehidupan masyarakat awal Nusantara.',
        },
        {
          elemen: 'Ekonomi & Pemberdayaan',
          namaBab: 'Bab 3: Potensi Sumber Daya Alam, Kegiatan Ekonomi & Literasi Finansial (Kelas VII SMP)',
          lingkupMateri: 'Produksi, distribusi, konsumsi, permintaan-penawaran sederhana, dan pengelolaan keuangan pribadi pelajar',
          capaianPembelajaran: 'Menjelaskan peran pelaku kegiatan ekonomi dan menerapkan prinsip literasi finansial dasar.',
        },
      ];
    }
    if (grade === 'VIII') {
      return [
        {
          elemen: 'Geografi & Demografi',
          namaBab: 'Bab 1: Kemajemukan Masyarakat, Sumber Daya & Mobilitas Sosial (Kelas VIII SMP)',
          lingkupMateri: 'Kondisi alam dan penduduk Indonesia, keragaman budaya, konflik dan integrasi sosial, serta mobilitas sosial',
          capaianPembelajaran: 'Menganalisis faktor pendorong dan penghambat mobilitas sosial serta upaya menjaga integrasi bangsa.',
        },
        {
          elemen: 'Sejarah Nasional',
          namaBab: 'Bab 2: Kedatangan Bangsa Barat, Pergerakan Nasional & Pendudukan Jepang (Kelas VIII SMP)',
          lingkupMateri: 'Imperialisme-kolonialisme di Nusantara, politik etis, Sumpah Pemuda 1928, dan semangat kebangkitan nasional',
          capaianPembelajaran: 'Menelaah perjuangan bangsa Indonesia menghadapi kolonialisme hingga lahirnya pergerakan nasional.',
        },
        {
          elemen: 'Ekonomi & Pembangunan',
          namaBab: 'Bab 3: Perdagangan Antarpulau, Perbankan, Koperasi & Ekspor-Impor (Kelas VIII SMP)',
          lingkupMateri: 'Perdagangan domestik dan internasional, lembaga keuangan bank/nonbank, koperasi, dan pemerataan ekonomi daerah',
          capaianPembelajaran: 'Memahami peran perdagangan dan lembaga keuangan dalam mendorong pemerataan pembangunan ekonomi.',
        },
      ];
    }
    // Grade IX
    return [
      {
        elemen: 'Perubahan Sosial & Globalisasi',
        namaBab: 'Bab 1: Perubahan Sosial, Modernisasi & Tantangan Globalisasi (Kelas IX SMP)',
        lingkupMateri: 'Faktor pendorong dan dampak perubahan sosial budaya, kearifan lokal di era digital, dan masyarakat jaringan',
        capaianPembelajaran: 'Mengevaluasi dampak modernisasi dan globalisasi terhadap jati diri budaya dan kehidupan masyarakat.',
      },
      {
        elemen: 'Ekonomi Digital & Kerja Sama',
        namaBab: 'Bab 2: Perkembangan Ekonomi Digital, Uang Elektronik & Kerja Sama Global (Kelas IX SMP)',
        lingkupMateri: 'Sistem pembayaran modern, transaksi e-commerce, pasar bebas, dan posisi Indonesia dalam kerja sama internasional',
        capaianPembelajaran: 'Menganalisis transformasi ekonomi digital dan strategi Indonesia dalam persaingan pasar global.',
      },
      {
        elemen: 'Sejarah Indonesia Modern',
        namaBab: 'Bab 3: Dinamika Indonesia Merdeka hingga Era Reformasi & Pembangunan (Kelas IX SMP)',
        lingkupMateri: 'Mempertahankan kemerdekaan, Demokrasi Terpimpin, Orde Baru, Reformasi, dan proyek pembangunan berkelanjutan (SDGs)',
        capaianPembelajaran: 'Merefleksikan perjalanan sejarah Indonesia pascakemerdekaan dan merancang kontribusi positif menuju Indonesia Maju.',
      },
    ];
  }

  // Bahasa Indonesia SMP
  if (lower.includes('bahasa indonesia')) {
    if (grade === 'VII') {
      return [
        {
          elemen: 'Membaca & Memirsa',
          namaBab: 'Bab 1: Teks Deskripsi, Puisi Rakyat & Cerita Fantasi (Kelas VII SMP)',
          lingkupMateri: 'Struktur dan ciri kebahasaan teks deskripsi, pantun-gurindam-syair, serta unsur intrinsik cerita fantasi',
          capaianPembelajaran: 'Mengidentifikasi informasi, struktur, dan ciri kebahasaan teks deskripsi serta karya sastra fantasi dan puisi rakyat.',
        },
        {
          elemen: 'Menulis & Berbicara',
          namaBab: 'Bab 2: Teks Prosedur, Berita & Surat Pribadi-Resmi (Kelas VII SMP)',
          lingkupMateri: 'Kalimat imperatif pada teks prosedur, unsur 5W+1H teks berita, serta penulisan surat resmi dan pribadi',
          capaianPembelajaran: 'Menyusun teks prosedur, berita, dan surat secara efektif sesuai struktur serta kaidah EYD.',
        },
        {
          elemen: 'Apresiasi Buku',
          namaBab: 'Bab 3: Menelaah Buku Fiksi dan Nonfiksi melalui Peta Pikiran (Kelas VII SMP)',
          lingkupMateri: 'Merangkum bagian buku, menanggapi isi buku, serta menyajikan ulasan sederhana secara lisan dan tulis',
          capaianPembelajaran: 'Mengevaluasi isi buku fiksi maupun nonfiksi dan menyajikan tanggapan secara runtut.',
        },
      ];
    }
    if (grade === 'VIII') {
      return [
        {
          elemen: 'Membaca & Memirsa',
          namaBab: 'Bab 1: Teks Laporan Hasil Observasi, Iklan-Slogan-Poster & Artikel Ilmiah Populer (Kelas VIII SMP)',
          lingkupMateri: 'Data objektif LHO, kalimat persuasif iklan/poster, serta membedakan fakta dan opini dalam artikel ilmiah populer',
          capaianPembelajaran: 'Menganalisis struktur, data faktual, dan efektivitas bahasa pada teks LHO, iklan, dan artikel ilmiah populer.',
        },
        {
          elemen: 'Menulis & Apresiasi Sastra',
          namaBab: 'Bab 2: Karya Fiksi (Cerpen), Puisi Modern & Majas (Kelas VIII SMP)',
          lingkupMateri: 'Unsur pembangun cerpen dan puisi prismatis, majas perbandingan-sindiran, serta menulis puisi kreatif',
          capaianPembelajaran: 'Menginterpretasikan makna tersirat dalam cerpen dan puisi serta menciptakan karya sastra bermakna.',
        },
        {
          elemen: 'Berbicara & Mempresentasikan',
          namaBab: 'Bab 3: Teks Pidato & Resensi Karya (Kelas VIII SMP)',
          lingkupMateri: 'Kerangka pidato persuasif, kalimat ajakan dan emotif, serta presentasi lisan hasil pengamatan atau ulasan buku',
          capaianPembelajaran: 'Menyusun dan menyampaikan pidato persuasif dengan artikulasi, intonasi, dan argumen yang meyakinkan.',
        },
      ];
    }
    return [
      {
        elemen: 'Membaca & Memirsa',
        namaBab: 'Bab 1: Teks Deskripsi Bertema Keluarga, Laporan Percobaan & Teks Rekaman (Kelas IX SMP)',
        lingkupMateri: 'Kohesi-koherensi paragraf, struktur laporan percobaan ilmiah, konjungsi antarkalimat, dan verifikasi fakta',
        capaianPembelajaran: 'Mengevaluasi keakuratan data, koherensi paragraf, dan kaidah kebahasaan dalam teks laporan dan informasi.',
      },
      {
        elemen: 'Berbicara & Berargumentasi',
        namaBab: 'Bab 2: Teks Diskusi, Argumentasi & Debat Santun (Kelas IX SMP)',
        lingkupMateri: 'Argumen pro dan kontra, kalimat sanggahan santun, simpulan berimbang, serta menyampaikan pendapat kritis',
        capaianPembelajaran: 'Merumuskan argumen pendukung dan penyanggah yang logis serta menyampaikan pendapat dalam forum diskusi.',
      },
      {
        elemen: 'Menulis Kreatif & Reflektif',
        namaBab: 'Bab 3: Teks Tanggapan, Cerita Inspiratif & Poster Kampanye Sosial (Kelas IX SMP)',
        lingkupMateri: 'Struktur pujian dan kritik membangun, alur cerita inspiratif, kalimat retoris, serta penyuntingan EYD',
        capaianPembelajaran: 'Menulis teks tanggapan kritis dan cerita inspiratif yang menggugah nilai empati sesuai kaidah bahasa baku.',
      },
    ];
  }

  // Bahasa Inggris SMP
  if (lower.includes('inggris') || lower.includes('english')) {
    if (grade === 'VII') {
      return [
        {
          elemen: 'Listening & Speaking',
          namaBab: 'Bab 1: Self-Introduction, Hobbies, School Schedules & Describing People (Kelas VII SMP)',
          lingkupMateri: 'Introducing oneself and others, Simple Present Tense, pronouns, telling time, and describing appearance/traits',
          capaianPembelajaran: 'Berkomunikasi secara lisan dan tulis dalam percakapan perkenalan, jadwal, dan deskripsi sederhana berbahasa Inggris.',
        },
        {
          elemen: 'Reading & Viewing',
          namaBab: 'Bab 2: Descriptive Texts, Procedure Texts (Recipes/Tips) & Notices (Kelas VII SMP)',
          lingkupMateri: 'Main idea and specific information of descriptive & procedural texts, imperative verbs, and short notices',
          capaianPembelajaran: 'Memahami tujuan komunikatif, struktur teks, dan informasi rinci pada teks deskriptif dan prosedur pendek.',
        },
        {
          elemen: 'Writing & Presenting',
          namaBab: 'Bab 3: Daily Routines, My School & Simple Short Messages (Kelas VII SMP)',
          lingkupMateri: 'Adverbs of frequency, prepositions of time/place, and writing short descriptive paragraphs',
          capaianPembelajaran: 'Menyusun teks deskriptif dan pesan pendek sederhana dengan tata bahasa Simple Present Tense yang tepat.',
        },
      ];
    }
    if (grade === 'VIII') {
      return [
        {
          elemen: 'Listening & Speaking',
          namaBab: 'Bab 1: Past Experiences (Recount), Asking/Giving Opinions & Comparisons (Kelas VIII SMP)',
          lingkupMateri: 'Simple Past Tense (regular/irregular verbs), degrees of comparison, expressing sympathy and opinions',
          capaianPembelajaran: 'Menceritakan pengalaman lampau serta bertukar pendapat secara santun dalam bahasa Inggris.',
        },
        {
          elemen: 'Reading & Viewing',
          namaBab: 'Bab 2: Recount Texts, Narrative Stories & Posters/Announcements (Kelas VIII SMP)',
          lingkupMateri: 'Generic structure (orientation, events, reorientation), moral value of fables/legends, and time connectors',
          capaianPembelajaran: 'Menganalisis informasi tersirat, pesan moral, dan alur waktu dalam teks recount serta naratif.',
        },
        {
          elemen: 'Writing & Presenting',
          namaBab: 'Bab 3: Writing Recount Paragraphs, Past Continuous & Short Dialogues (Kelas VIII SMP)',
          lingkupMateri: 'Combining Simple Past and Past Continuous (when/while) and writing coherent personal recount texts',
          capaianPembelajaran: 'Menulis teks recount dan dialog terstruktur menggunakan bentuk lampau yang gramatikal.',
        },
      ];
    }
    return [
      {
        elemen: 'Listening & Speaking',
        namaBab: 'Bab 1: Report Texts, Agreement/Disagreement & Presentations (Kelas IX SMP)',
        lingkupMateri: 'Passive voice in present/past, expressing hopes/congratulations, and presenting factual reports',
        capaianPembelajaran: 'Menyampaikan laporan faktual dan ungkapan persetujuan atau ucapan selamat secara alami dan tepat.',
      },
      {
        elemen: 'Reading & Viewing',
        namaBab: 'Bab 2: Factual Reports, Narrative Folktales & Advertisements/Labels (Kelas IX SMP)',
        lingkupMateri: 'General classification vs description in report texts, food/medicine labels, and implied meaning in narratives',
        capaianPembelajaran: 'Mengevaluasi informasi rinci pada label produk, teks laporan ilmiah populer, dan cerita rakyat.',
      },
      {
        elemen: 'Writing & Presenting',
        namaBab: 'Bab 3: Writing Scientific Reports, Passive Voice & Future Intentions (Kelas IX SMP)',
        lingkupMateri: 'Sentence transformation active-passive, present perfect vs simple past, and writing factual report texts',
        capaianPembelajaran: 'Menyusun teks laporan faktual dan naratif dengan kosakata akademik SMP serta tata bahasa baku.',
      },
    ];
  }

  // Pendidikan Pancasila SMP
  if (lower.includes('pancasila')) {
    return [
      {
        elemen: 'Pancasila & Sejarah Lahirnya',
        namaBab:
          grade === 'VII'
            ? 'Bab 1: Sejarah Perumusan & Penetapan Pancasila (Kelas VII SMP)'
            : grade === 'VIII'
            ? 'Bab 2: Kedudukan & Fungsi Pancasila sebagai Ideologi Negara (Kelas VIII SMP)'
            : 'Bab 3: Perwujudan Nilai Pancasila & Dinamika Penerapannya (Kelas IX SMP)',
        lingkupMateri: 'BPUPKI, PPKI, Piagam Jakarta, pengamalan nilai Pancasila dalam kehidupan bermasyarakat dan bernegara',
        capaianPembelajaran: `Menganalisis sejarah, kedudukan, dan implementasi nilai-nilai Pancasila dalam kehidupan sehari-hari (SMP Kelas ${grade}).`,
      },
      {
        elemen: 'UUD NRI Tahun 1945 & Norma',
        namaBab: `Bab 2: Norma Masyarakat, Tata Urutan Peraturan & Hak Warga Negara (Kelas ${grade} SMP)`,
        lingkupMateri: 'Norma agama, kesusilaan, kesopanan, hukum, hierarki peraturan perundang-undangan, serta tata kelola pemerintahan',
        capaianPembelajaran: 'Memahami kedudukan UUD NRI Tahun 1945, menaati norma hukum, dan menyeimbangkan hak serta kewajiban warga negara.',
      },
      {
        elemen: 'Bhinneka Tunggal Ika & NKRI',
        namaBab: `Bab 3: Keberagaman Suku-Budaya, Wawasan Nusantara & Bela Negara (Kelas ${grade} SMP)`,
        lingkupMateri: 'Harmoni dalam keberagaman, pencegahan perundungan/intoleransi, otonomi daerah, dan semangat bela negara pelajar',
        capaianPembelajaran: 'Menjaga persatuan bangsa dalam keberagaman serta berpartisipasi aktif mempertahankan keutuhan NKRI.',
      },
    ];
  }

  // Informatika SMP
  if (lower.includes('informatika')) {
    return [
      {
        elemen: 'Berpikir Komputasional & Algoritma',
        namaBab: `Bab 1: Dekomposisi, Pengenalan Pola, Sistem Bilangan & Algoritma (Kelas ${grade} SMP)`,
        lingkupMateri: 'Konversi bilangan biner-desimal, himpunan dan logika dasar, algoritma pemrograman visual/blok, serta struktur data dasar',
        capaianPembelajaran: `Menerapkan pemikiran komputasional untuk menyelesaikan persoalan logika dan pemrograman dasar di Kelas ${grade} SMP.`,
      },
      {
        elemen: 'TIK, Sistem Komputer & Jaringan',
        namaBab: `Bab 2: Integrasi Aplikasi Perkantoran, Perangkat Keras & Internet (Kelas ${grade} SMP)`,
        lingkupMateri: 'Pengolah kata, lembar kerja (rumus Excel dasar), perangkat keras-lunak komputer, jaringan lokal/internet, dan enkripsi sederhana',
        capaianPembelajaran: 'Memanfaatkan aplikasi perkantoran terpadu serta memahami cara kerja perangkat komputer dan keamanan jaringan.',
      },
      {
        elemen: 'Analisis Data & Dampak Sosial',
        namaBab: `Bab 3: Pengolahan Data Tabel, Etika Digital & Keamanan Siber (Kelas ${grade} SMP)`,
        lingkupMateri: 'Sortir dan filter data, visualisasi grafik sederhana, jejak digital, pencegahan hoaks/perundungan siber, dan hak cipta',
        capaianPembelajaran: 'Mengolah data secara sistematis dan menerapkan etika bermedia digital yang aman dan bertanggung jawab.',
      },
    ];
  }

  // PJOK SMP
  if (lower.includes('pjok') || lower.includes('jasmani')) {
    return [
      {
        elemen: 'Permainan & Atletik',
        namaBab: `Bab 1: Permainan Bola Besar-Kecil, Atletik & Pencak Silat (Kelas ${grade} SMP)`,
        lingkupMateri: 'Teknik dasar dan taktik sepak bola, bola basket/voli, bulu tangkis, lari jarak pendek/estafet, dan kuda-kuda bela diri',
        capaianPembelajaran: `Menganalisis dan mempraktikkan variasi kombinasi gerak spesifik dalam permainan serta olahraga atletik Kelas ${grade} SMP.`,
      },
      {
        elemen: 'Kebugaran Jasmani & Senam',
        namaBab: `Bab 2: Latihan Kekuatan, Daya Tahan, Kelentukan & Aktivitas Ritmik (Kelas ${grade} SMP)`,
        lingkupMateri: 'Komponen kebugaran jasmani terkait kesehatan dan keterampilan, senam lantai, serta senam irama beregu',
        capaianPembelajaran: 'Mengukur tingkat kebugaran jasmani dan merancang latihan peningkatan kebugaran pribadi.',
      },
      {
        elemen: 'Kesehatan Remaja & P3K',
        namaBab: `Bab 3: Gizi Seimbang, Pencegahan Pergaulan Bebas & P3K Dasar (Kelas ${grade} SMP)`,
        lingkupMateri: 'Kebutuhan kalori dan gizi remaja, bahaya rokok/NAPZA, keselamatan di jalan raya, dan pertolongan pertama cedera olahraga',
        capaianPembelajaran: 'Menerapkan pola hidup sehat remaja, menghindari perilaku berisiko, dan memahami prosedur pertolongan pertama.',
      },
    ];
  }

  // Fallback SMP (Seni, Prakarya, Muatan Lokal, Mapel Kustom)
  return [
    {
      elemen: `Pemahaman Konsep ${subject}`,
      namaBab: `Bab 1: Konsep Dasar & Prinsip Inti ${subject} (Kelas ${grade} SMP)`,
      lingkupMateri: `Konsep pokok, teknik dasar, dan landasan teori ${subject} pada jenjang SMP Fase D Kelas ${grade}`,
      capaianPembelajaran: `Memahami konsep, fungsi, dan teknik dasar ${subject} secara komprehensif sesuai standar SMP Kelas ${grade}.`,
    },
    {
      elemen: `Eksplorasi & Praktik ${subject}`,
      namaBab: `Bab 2: Analisis Terapan & Praktik Karya ${subject} (Kelas ${grade} SMP)`,
      lingkupMateri: `Eksplorasi alat, bahan, prosedur kerja, dan penyelesaian kasus kontekstual pada ${subject}`,
      capaianPembelajaran: `Menerapkan keterampilan prosedural dan analisis kontekstual dalam merancang karya atau solusi ${subject}.`,
    },
    {
      elemen: 'Apresiasi, Evaluasi & Refleksi',
      namaBab: `Bab 3: Evaluasi Produk, Nilai Budaya & Kolaborasi ${subject} (Kelas ${grade} SMP)`,
      lingkupMateri: `Penilaian mutu karya, apresiasi nilai kearifan lokal Nusantara, dan refleksi kerja sama tim`,
      capaianPembelajaran: `Mengevaluasi hasil karya secara kritis dan mengapresiasi keberagaman budaya melalui pembelajaran ${subject}.`,
    },
  ];
}
