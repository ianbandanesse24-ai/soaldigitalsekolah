import { ExamMetadata, QuestionItem, QuestionTier } from '../types/exam';
import { isEnglishSubject } from './englishBlueprints';
import { detectJenjangFromContext } from '../data/cpReferences';
import { defaultUseOptionEForJenjang } from '../data/defaultExamData';

const STOP_WORDS = new Set([
  'yang', 'dan', 'di', 'ke', 'dari', 'pada', 'dalam', 'untuk', 'dengan', 'adalah',
  'atau', 'itu', 'ini', 'oleh', 'sebagai', 'akan', 'tersebut', 'berikut', 'suatu',
  'sebuah', 'jika', 'apabila', 'maka', 'secara', 'dapat', 'harus', 'tidak', 'bukan',
  'juga', 'serta', 'karena', 'agar', 'tentang', 'mengenai', 'terkait', 'antar',
  'antara', 'lebih', 'paling', 'salah', 'satu', 'dua', 'tiga', 'berupa', 'yaitu',
  'yakni', 'bahwa', 'saat', 'ketika', 'sedang', 'telah', 'sudah', 'masih', 'belum',
  'the', 'a', 'an', 'of', 'in', 'on', 'at', 'to', 'for', 'with', 'by', 'is', 'are',
  'was', 'were', 'be', 'been', 'that', 'this', 'which', 'from', 'as', 'it', 'its',
  'perhatikan', 'cermati', 'bacalah', 'tentukan', 'berapakah', 'manakah', 'apakah',
  'jelaskan', 'sebutkan', 'tuliskan', 'uraikan', 'analisislah', 'hitunglah',
]);

export interface SimilarityMatch {
  indexA: number;
  indexB: number;
  nomorA: number;
  nomorB: number;
  score: number;
  reason: string;
}

export function normalizeQuestionText(text?: string): string {
  return String(text || '')
    .toLowerCase()
    .replace(/\((?:kasus|variant)\s*\d+(?:\.\d+)?\)\s*$/i, '')
    .replace(/\[(?:lots|mots|hots)\]/gi, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildQuestionSkeleton(text?: string): string {
  return normalizeQuestionText(text)
    .replace(/\b\d+(?:[.,]\d+)?\b/g, '#')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenizeContent(text?: string): string[] {
  const norm = normalizeQuestionText(text);
  if (!norm) return [];
  return norm
    .split(' ')
    .map((w) => w.trim())
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w));
}

function buildBigrams(tokens: string[]): Set<string> {
  const set = new Set<string>();
  for (let i = 0; i < tokens.length - 1; i++) {
    set.add(`${tokens[i]}_${tokens[i + 1]}`);
  }
  return set;
}

function jaccardSet(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const item of a) {
    if (b.has(item)) intersection++;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export function resolveQuestionAnswerCore(q: QuestionItem): string {
  if (q.type === 'PG') {
    return normalizeQuestionText(q.opsiPg?.[q.kunciPg] || q.kunciPg || '');
  }
  if (q.type === 'JAWABAN_SINGKAT') {
    return normalizeQuestionText(q.kunciSingkat || '');
  }
  if (q.type === 'MENJODOHKAN') {
    return (q.pasanganMenjodohkan || [])
      .map((p) => `${normalizeQuestionText(p.premise)}=${normalizeQuestionText(p.match)}`)
      .sort()
      .join('|');
  }
  return normalizeQuestionText(q.kunciEsai || '');
}

export function computeQuestionSimilarity(
  a: QuestionItem,
  b: QuestionItem
): { similar: boolean; score: number; reason: string } {
  const stemA = normalizeQuestionText(a.rumusanSoal);
  const stemB = normalizeQuestionText(b.rumusanSoal);

  if (!stemA || !stemB) {
    return { similar: false, score: 0, reason: '' };
  }

  // 1. Exact duplicate stem
  if (stemA === stemB) {
    return { similar: true, score: 1.0, reason: 'Rumusan soal sama persis' };
  }

  // 2. Identical structural skeleton (same phrasing, only trivial numbers/names swapped)
  const skelA = buildQuestionSkeleton(a.rumusanSoal);
  const skelB = buildQuestionSkeleton(b.rumusanSoal);
  if (skelA.length >= 24 && skelA === skelB && a.type === b.type) {
    return {
      similar: true,
      score: 0.94,
      reason: 'Pola kalimat dan struktur soal identik',
    };
  }

  // 3. Token & Bigram similarity on rumusanSoal
  const tokensA = tokenizeContent(a.rumusanSoal);
  const tokensB = tokenizeContent(b.rumusanSoal);
  const tokenSetA = new Set(tokensA);
  const tokenSetB = new Set(tokensB);
  const tokenSim = jaccardSet(tokenSetA, tokenSetB);

  const bigramSim = jaccardSet(buildBigrams(tokensA), buildBigrams(tokensB));

  // For MENJODOHKAN, also compare pairs directly
  if (a.type === 'MENJODOHKAN' && b.type === 'MENJODOHKAN') {
    const pairsA = new Set(
      (a.pasanganMenjodohkan || []).map((p) => normalizeQuestionText(p.premise)).filter(Boolean)
    );
    const pairsB = new Set(
      (b.pasanganMenjodohkan || []).map((p) => normalizeQuestionText(p.premise)).filter(Boolean)
    );
    const pairSim = jaccardSet(pairsA, pairsB);
    if (pairSim >= 0.65) {
      return {
        similar: true,
        score: Math.max(pairSim, tokenSim),
        reason: 'Daftar pasangan menjodohkan terlalu mirip',
      };
    }
  }

  // Check identical answer core combined with overlapping stem
  const ansA = resolveQuestionAnswerCore(a);
  const ansB = resolveQuestionAnswerCore(b);
  const sameAnswer = Boolean(ansA && ansB && ansA === ansB);

  if (tokenSim >= 0.72 || bigramSim >= 0.58) {
    return {
      similar: true,
      score: Math.max(tokenSim, bigramSim),
      reason: 'Kemiripan redaksi dan kata kunci soal terlalu tinggi',
    };
  }

  if (sameAnswer && a.type === b.type && tokenSim >= 0.52) {
    return {
      similar: true,
      score: Math.min(0.9, tokenSim + 0.25),
      reason: 'Pertanyaan dan kunci jawaban menguji hal yang sama',
    };
  }

  // Check near-identical indicator + same answer on same Bab & type
  const indTokensA = new Set(tokenizeContent(a.indikator));
  const indTokensB = new Set(tokenizeContent(b.indikator));
  const indSim = jaccardSet(indTokensA, indTokensB);
  if (sameAnswer && indSim >= 0.8 && tokenSim >= 0.45) {
    return {
      similar: true,
      score: (indSim + tokenSim) / 2,
      reason: 'Indikator dan jawaban soal serupa',
    };
  }

  return {
    similar: false,
    score: Math.max(tokenSim, bigramSim),
    reason: '',
  };
}

export function isQuestionSimilarToAny(
  candidate: QuestionItem,
  others: QuestionItem[]
): { similar: boolean; matchedNomor?: number; score: number; reason: string } {
  let maxScore = 0;
  for (const other of others) {
    if (other.id === candidate.id) continue;
    const res = computeQuestionSimilarity(candidate, other);
    if (res.score > maxScore) maxScore = res.score;
    if (res.similar) {
      return {
        similar: true,
        matchedNomor: other.nomor,
        score: res.score,
        reason: res.reason,
      };
    }
  }
  return { similar: false, score: maxScore, reason: '' };
}

export function findSimilarQuestionPairs(questions: QuestionItem[]): SimilarityMatch[] {
  const pairs: SimilarityMatch[] = [];
  for (let i = 0; i < questions.length; i++) {
    for (let j = i + 1; j < questions.length; j++) {
      const res = computeQuestionSimilarity(questions[i], questions[j]);
      if (res.similar) {
        pairs.push({
          indexA: i,
          indexB: j,
          nomorA: questions[i].nomor,
          nomorB: questions[j].nomor,
          score: res.score,
          reason: res.reason,
        });
      }
    }
  }
  return pairs;
}

function buildDistinctAngleQuestion(
  q: QuestionItem,
  metadata: ExamMetadata,
  angleIdx: number
): QuestionItem {
  const matchedBab = (metadata.babMateriList || []).find(
    (b) => b.id === q.babId || b.namaBab === q.namaBab
  );
  const babTitle = (matchedBab?.namaBab || q.namaBab || 'Materi Pokok')
    .replace(/^Bab\s*\d+\s*:\s*/i, '')
    .trim();
  const rawScope = matchedBab?.lingkupMateri || q.materi || babTitle;
  const subtopics = rawScope
    .split(/[,;&/]+|\bdan\b/i)
    .map((s) => s.trim())
    .filter((s) => s.length > 2);
  const focusTopic =
    subtopics.length > 0
      ? subtopics[Math.abs(angleIdx) % subtopics.length]
      : babTitle;
  const altTopic =
    subtopics.length > 1
      ? subtopics[(Math.abs(angleIdx) + 1) % subtopics.length]
      : `${babTitle} lanjutan`;

  const isEng = isEnglishSubject(metadata.mataPelajaran);
  const tier: QuestionTier =
    q.tingkatanSoal ||
    (q.levelKognitif === 'C1' || q.levelKognitif === 'C2'
      ? 'LOTS'
      : q.levelKognitif === 'C3'
      ? 'MOTS'
      : 'HOTS');

  const scenariosId = [
    `proyek laboratorium sekolah`,
    `kajian studi lapangan lingkungan sekitar`,
    `simulasi pemecahan masalah industri`,
    `observasi fenomena harian di masyarakat`,
    `evaluasi laporan penelitian siswa`,
    `perbandingan dua metode kerja berbeda`,
    `studi diagnostik kekeliruan prosedur`,
    `perancangan strategi optimal berbasis data`,
    `pengujian hipotesis pada kondisi berubah`,
    `telaah dokumen kasus kontemporer`,
    `pemetaan keterkaitan antarvariabel`,
    `audit ketepatan argumen ilmiah`,
  ];
  const scenariosEn = [
    `a school debate club discussion`,
    `an academic journal editorial review`,
    `a cross-cultural community project`,
    `a digital media literacy workshop`,
    `a formal business proposal evaluation`,
    `a student podcast script revision`,
    `an environmental campaign speech`,
    `a comparative literature seminar`,
    `a peer-editing grammar clinic`,
    `an international exchange interview`,
  ];

  const scIdx = Math.abs(angleIdx + q.nomor * 3) % (isEng ? scenariosEn.length : scenariosId.length);
  const scenario = isEng ? scenariosEn[scIdx] : scenariosId[scIdx];
  const numA = 12 + ((angleIdx * 7 + q.nomor * 3) % 35);
  const numB = 3 + ((angleIdx * 5 + q.nomor * 2) % 14);

  if (q.type === 'PG') {
    const anglesId = [
      `Dalam ${scenario} mengenai ${focusTopic}, langkah korektif apabila parameter awal diubah sebesar ${numB} satuan adalah ....`,
      `Seorang peserta didik membandingkan dua pendekatan untuk topik ${focusTopic} dan ${altTopic} pada ${babTitle}. Keunggulan pendekatan sistematisnya adalah ....`,
      `Pada telaah miskonsepsi terkait ${focusTopic} (kasus dengan ${numA} sampel pengamatan), kekeliruan konsep yang paling sering terjadi adalah ....`,
      `Jika variabel pengontrol pada kajian ${focusTopic} diperketat dalam ${scenario}, dampak langsung terhadap validitas kesimpulannya adalah ....`,
      `Berdasarkan prinsip ${babTitle}, keterkaitan fungsional antara aspek ${focusTopic} dan ${altTopic} paling akurat dijelaskan oleh pernyataan ....`,
      `Dalam menyusun rancangan solusi berbasis ${focusTopic} untuk ${scenario}, prioritas kriteria keberhasilan utamanya adalah ....`,
      `Evaluasi kritis terhadap data ${numA} unit pengamatan pada materi ${focusTopic} menunjukkan bahwa syarat berlakunya kaidah ${babTitle} adalah ....`,
      `Apabila terjadi penyimpangan hasil dalam praktik ${focusTopic} pada ${scenario}, hipotesis penyebab yang paling rasional adalah ....`,
    ];
    const anglesEn = [
      `During ${scenario}, a participant wants to emphasize ${focusTopic} while contrasting it with ${altTopic}. Which statement achieves the clearest rhetorical effect?`,
      `While reviewing notes on ${focusTopic} across ${numA} sample texts, which revision best eliminates ambiguity in meaning?`,
      `In ${scenario}, how can a speaker connect ideas from ${focusTopic} to ${altTopic} without losing formal academic tone?`,
      `Considering ${numB} distinct viewpoints on ${focusTopic}, which conclusion logically synthesizes the main evidence?`,
      `When adapting content about ${focusTopic} for ${scenario}, which linguistic choice ensures precision and audience engagement?`,
      `Suppose a draft paragraph on ${focusTopic} lacks coherence between sentences. Which strategy best resolves the issue?`,
    ];

    const pool = isEng ? anglesEn : anglesId;
    const rumusanSoal = pool[Math.abs(angleIdx) % pool.length];
    const resolvedJenjang = detectJenjangFromContext(
      metadata.jenjang,
      metadata.kelas,
      metadata.fase
    );
    const useOptE =
      q.useOptionE !== undefined
        ? Boolean(q.useOptionE)
        : defaultUseOptionEForJenjang(resolvedJenjang);
    const keys: ('A' | 'B' | 'C' | 'D' | 'E')[] = useOptE
      ? ['A', 'B', 'C', 'D', 'E']
      : ['A', 'B', 'C', 'D'];
    const choiceRangeLabel = useOptE ? 'A–E' : 'A–D';
    const targetKey = keys[Math.abs(q.nomor + angleIdx) % keys.length];

    const correct = isEng
      ? `Applying ${focusTopic} coherently with clear supporting evidence tailored to ${scenario}`
      : `Menyelaraskan penerapan ${focusTopic} dengan bukti analisis terukur serta keterkaitannya terhadap ${altTopic}`;
    const distractors = isEng
      ? [
          `Ignoring contextual clues from ${scenario} and relying on unsupported claims`,
          `Replacing ${focusTopic} entirely with unrelated informal expressions`,
          `Repeating identical phrasing without linking ${focusTopic} to ${altTopic}`,
          `Overlooking structural consistency across the ${numB} main arguments`,
        ]
      : [
          `Mengabaikan peran variabel ${altTopic} selama proses ${scenario} berlangsung`,
          `Menarik simpulan tanpa verifikasi data ${numA} pengamatan pada ${focusTopic}`,
          `Memisahkan konsep ${focusTopic} secara kaku dari kaidah dasar ${babTitle}`,
          `Mengubah parameter ${numB} satuan secara acak tanpa dasar teori yang sahih`,
        ];

    const opsiPg: QuestionItem['opsiPg'] = { A: '', B: '', C: '', D: '', E: '' };
    let dIdx = 0;
    for (const k of keys) {
      if (k === targetKey) {
        opsiPg[k] = correct;
      } else {
        opsiPg[k] = distractors[dIdx % distractors.length];
        dIdx++;
      }
    }

    return {
      ...q,
      rumusanSoal,
      useOptionE: useOptE,
      opsiPg,
      kunciPg: targetKey,
      indikator: q.manualFields?.indikator
        ? q.indikator
        : isEng
        ? `Presented with ${scenario} regarding ${focusTopic}, students can determine the most accurate analytical solution through options ${choiceRangeLabel} correctly.`
        : `Disajikan konteks ${scenario} terkait ${focusTopic} (${babTitle}), peserta didik dapat menentukan analisis atau solusi yang paling tepat melalui pilihan ${choiceRangeLabel} dengan benar.`,
      pembahasan: isEng
        ? `Evaluating ${focusTopic} in ${scenario} requires linking evidence coherently to ${altTopic} (${tier}). Final answer: ${targetKey}.`
        : `Pada konteks ${scenario}, analisis ${focusTopic} harus mempertimbangkan keterkaitannya dengan ${altTopic} secara konsisten (${tier}). Hasil akhir: ${targetKey}.`,
    };
  }

  if (q.type === 'JAWABAN_SINGKAT') {
    const promptsId = [
      `Dalam ${scenario}, sebutkan satu istilah teknis utama yang menghubungkan ${focusTopic} dengan ${altTopic}!`,
      `Jika pada kajian ${focusTopic} digunakan ${numA} sampel pengamatan dan ${numB} kelompok kontrol, tuliskan nama aspek ${babTitle} yang diuji!`,
      `Tuliskan satu syarat mutlak agar penerapan ${focusTopic} dalam ${scenario} berjalan akurat dan valid!`,
      `Sebutkan parameter penentu utama ketika mengevaluasi kesesuaian hasil pada materi ${focusTopic}!`,
    ];
    const promptsEn = [
      `In ${scenario}, state one key term from ${focusTopic} that strengthens coherence with ${altTopic}!`,
      `Write the exact grammatical or rhetorical concept from ${focusTopic} required in ${scenario}!`,
      `Identify one essential element needed to validate an argument about ${focusTopic} across ${numA} samples!`,
    ];
    const pool = isEng ? promptsEn : promptsId;
    const rumusanSoal = pool[Math.abs(angleIdx) % pool.length];
    const kunciSingkat = isEng
      ? `${focusTopic} (${altTopic})`
      : `Keterkaitan ${focusTopic} dan ${altTopic}`;
    return {
      ...q,
      rumusanSoal,
      kunciSingkat,
      indikator: q.manualFields?.indikator
        ? q.indikator
        : `Disajikan konteks ${scenario} tentang ${focusTopic}, peserta didik dapat menuliskan konsep atau syarat utamanya secara singkat dan tepat.`,
      pembahasan: `Kunci mengacu pada unsur inti ${focusTopic} dan hubungannya dengan ${altTopic} dalam ${babTitle}.`,
    };
  }

  if (q.type === 'MENJODOHKAN') {
    const pairSets = [
      [
        { premise: `Tahap awal kajian ${focusTopic} pada ${scenario}`, match: `Identifikasi variabel dan batasan masalah` },
        { premise: `Hubungan ${focusTopic} terhadap ${altTopic}`, match: `Korelasi prinsip dalam ${babTitle}` },
        { premise: `Validasi data (${numA} sampel)`, match: `Verifikasi ketepatan simpulan` },
      ],
      [
        { premise: `Kekeliruan konsep pada ${focusTopic}`, match: `Miskonsepsi yang perlu dikoreksi` },
        { premise: `Implementasi ${altTopic} dalam ${scenario}`, match: `Penerapan kontekstual lintas aspek` },
        { premise: `Indikator keberhasilan (${numB} kriteria)`, match: `Tolok ukur evaluasi akhir` },
      ],
    ];
    const chosen = pairSets[Math.abs(angleIdx) % pairSets.length];
    return {
      ...q,
      rumusanSoal: isEng
        ? `Considering ${scenario}, match each aspect of ${focusTopic} in Column A with its corresponding function in Column B!`
        : `Dalam konteks ${scenario}, pasangkanlah setiap komponen ${focusTopic} pada kolom kiri dengan peran atau penjelasannya pada kolom kanan!`,
      pasanganMenjodohkan: chosen.map((p, i) => ({
        id: `${q.id}_uniq_${angleIdx}_${i}`,
        premise: p.premise,
        match: p.match,
      })),
      indikator: q.manualFields?.indikator
        ? q.indikator
        : `Disajikan skenario ${scenario} pada materi ${focusTopic}, peserta didik dapat memasangkan komponen kolom kiri dengan padanan kolom kanan secara tepat.`,
      pembahasan: `Setiap pasangan memetakan komponen ${focusTopic} dan ${altTopic} dalam ${scenario}.`,
    };
  }

  // ESAY
  const essayPromptsId = [
    `Dalam ${scenario}, ditemukan perbedaan hasil pada penerapan ${focusTopic} dibanding teori ${altTopic}. Analisislah penyebab perbedaan tersebut dan rumuskan langkah perbaikannya!`,
    `Rancanglah sebuah prosedur sistematis menggunakan ${numA} tahap pengamatan untuk menguji penerapan ${focusTopic} dalam ${babTitle}, lengkap dengan indikator keberhasilannya!`,
    `Evaluasilah kelebihan serta keterbatasan penerapan ${focusTopic} pada ${scenario}, lalu berikan simpulan berbasis argumen ilmiah!`,
    `Bagaimana Anda menjelaskan keterkaitan sebab-akibat antara ${focusTopic} dan ${altTopic} kepada tim ${scenario} dengan contoh konkret?`,
  ];
  const essayPromptsEn = [
    `In ${scenario}, write a concise analytical paragraph connecting ${focusTopic} and ${altTopic} using at least ${numB} cohesive transitions!`,
    `Evaluate a common misconception about ${focusTopic} during ${scenario}, then propose a clear revision strategy with concrete examples!`,
  ];
  const pool = isEng ? essayPromptsEn : essayPromptsId;
  const totalBobot = Math.max(1, Math.round(Number(q.bobot) || 1));
  const s1 = Math.max(1, Math.floor(totalBobot * 0.3));
  const s2 = Math.max(1, Math.floor(totalBobot * 0.4));
  const s3 = Math.max(0, totalBobot - s1 - s2);

  return {
    ...q,
    rumusanSoal: pool[Math.abs(angleIdx) % pool.length],
    kunciEsai: isEng
      ? `1. Identifies the core context of ${focusTopic} in ${scenario} — Score ${s1}.\n2. Connects ${focusTopic} logically with ${altTopic} — Score ${s2}.\n3. Provides justified conclusion/revision — Score ${s3}.\nMaximum Total Score = ${totalBobot}.`
      : `1. Mengidentifikasi fokus masalah ${focusTopic} pada ${scenario} — Skor ${s1}.\n2. Menganalisis keterkaitan ${focusTopic} dan ${altTopic} secara runtut — Skor ${s2}.\n3. Merumuskan simpulan atau solusi terukur — Skor ${s3}.\nTotal Skor Maksimal = ${totalBobot}.`,
    indikator: q.manualFields?.indikator
      ? q.indikator
      : `Disajikan kasus ${scenario} terkait ${focusTopic}, peserta didik dapat menguraikan analisis dan solusi secara sistematis dan lengkap.`,
    pembahasan: `Rubrik menilai identifikasi masalah ${focusTopic}, kedalaman analisis ${altTopic}, dan ketepatan simpulan (${tier}).`,
  };
}

export type DraftRegeneratorFn = (
  q: QuestionItem,
  metadata: ExamMetadata,
  tpText: string,
  replacePlaceholders: boolean,
  forceReplaceAutoDraft: boolean,
  variantIdx?: number
) => QuestionItem;

export function makeQuestionUniqueAgainstOthers(
  q: QuestionItem,
  others: QuestionItem[],
  metadata: ExamMetadata,
  regenerateDraftFn: DraftRegeneratorFn,
  seedOffset = 0
): QuestionItem {
  const initialCheck = isQuestionSimilarToAny(q, others);
  if (!initialCheck.similar) {
    return q;
  }

  let candidate = q;
  let offset = Math.max(1, seedOffset) + q.nomor * 11;
  const tp = q.tujuanPembelajaran || '';

  // Try rich blueprint/template variations first (up to 36 distinct offsets)
  for (let attempt = 0; attempt < 36; attempt++) {
    offset += attempt % 2 === 0 ? 7 : 13;
    candidate = regenerateDraftFn(
      { ...q, isAutoDraft: true },
      metadata,
      tp,
      true,
      true,
      offset
    );
    const check = isQuestionSimilarToAny(candidate, others);
    if (!check.similar) {
      return {
        ...candidate,
        isAutoDraft: q.isAutoDraft,
        customFields: q.customFields || candidate.customFields || {},
      };
    }
  }

  // If the specific subtopic/type pool has fewer variants than needed,
  // synthesize a genuinely distinct scenario & analytical angle
  for (let angleIdx = 0; angleIdx < 24; angleIdx++) {
    candidate = buildDistinctAngleQuestion(q, metadata, angleIdx + seedOffset + q.nomor);
    const check = isQuestionSimilarToAny(candidate, others);
    if (!check.similar) {
      return {
        ...candidate,
        isAutoDraft: q.isAutoDraft,
        customFields: q.customFields || {},
      };
    }
  }

  return candidate;
}

export function deduplicateQuestionList(
  questions: QuestionItem[],
  metadata: ExamMetadata,
  regenerateDraftFn: DraftRegeneratorFn
): QuestionItem[] {
  const accepted: QuestionItem[] = [];
  for (let i = 0; i < questions.length; i++) {
    const current = questions[i];
    const unique = makeQuestionUniqueAgainstOthers(
      current,
      accepted,
      metadata,
      regenerateDraftFn,
      i * 19 + 5
    );
    accepted.push(unique);
  }
  return accepted;
}
