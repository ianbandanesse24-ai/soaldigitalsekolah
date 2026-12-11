import { ExamMetadata, QuestionItem, QuestionType } from '../types/exam';
import { sanitizeSvgMarkup, svgStringToDataUrl } from './imageHelpers';

export type VisualKind = 'tabel' | 'grafik' | 'geometri' | 'peta' | 'diagram';

export function escapeXmlText(value: string): string {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function truncateLabel(value: string, maxLen: number): string {
  const clean = String(value || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, Math.max(1, maxLen - 1)).trim()}…`;
}

export function indicatorRequiresImage(
  indikator?: string,
  rumusan?: string
): boolean {
  const combined = `${indikator || ''} ${rumusan || ''}`;
  return /\b(gambar|diagram|grafik|tabel|peta|skema|rangkaian|ilustrasi|kurva|bagan|histogram|denah|perhatikan\s+(?:gambar|tabel|grafik|diagram|skema|peta)|disajikan\s+(?:gambar|tabel|grafik|diagram|skema|peta)|figure|chart|graph|table|diagram|illustration)\b/i.test(
    combined
  );
}

export function detectVisualKind(
  indikator?: string,
  rumusan?: string,
  materi?: string
): VisualKind {
  const combined = `${indikator || ''} ${rumusan || ''} ${materi || ''}`.toLowerCase();
  if (/tabel|daftar nilai|frekuensi|tabulasi|baris dan kolom|\btable\b/i.test(combined)) {
    return 'tabel';
  }
  if (
    /grafik|kurva|koordinat|kartesius|histogram|diagram batang|diagram garis|diagram lingkaran|diagram pencar|garis bilangan|sumbu x|sumbu y|titik potong|titik puncak|gradien|persamaan garis|fungsi kuadrat|parabola|eksponen|logaritma|sinus|kosinus|\bgraph\b|\bchart\b/i.test(
      combined
    )
  ) {
    return 'grafik';
  }
  if (
    /segitiga|lingkaran|jari-jari|diameter|juring|busur|persegi panjang|persegi|trapesium|jajar\s*genjang|jajargenjang|belah\s*ketupat|layang-layang|kubus|balok|prisma|limas|tabung|kerucut|bola|sudut|berpelurus|berpenyiku|elevasi|depresi|tangga|menara|trigonometri|bangun\s*datar|bangun\s*ruang|\bbangun\b|geometri|vektor|gaya|bidang miring|rangkaian|resistor|hambatan|ohm|Ω|seri|paralel|triangle|circle|rectangle/i.test(
      combined
    )
  ) {
    return 'geometri';
  }
  if (/\b(peta|wilayah|geografis|benua|denah|map)\b/i.test(combined) && !/peta konsep/i.test(combined)) {
    return 'peta';
  }
  return 'diagram';
}

export function shouldAlwaysUseSvgVisual(
  question: Pick<QuestionItem, 'indikator' | 'rumusanSoal' | 'materi' | 'namaBab' | 'jenisGambar'>,
  metadata?: Pick<ExamMetadata, 'mataPelajaran'>
): boolean {
  if (question.jenisGambar === 'manual') return false;
  const kind = detectVisualKind(question.indikator, question.rumusanSoal, question.materi);
  if (kind === 'geometri' || kind === 'grafik' || kind === 'tabel' || kind === 'diagram') {
    const combined = `${metadata?.mataPelajaran || ''} ${question.materi || ''} ${question.namaBab || ''} ${question.indikator || ''} ${question.rumusanSoal || ''}`.toLowerCase();
    // Jika jelas merupakan ilustrasi biologi/peta geografis/eksperimen non-skematik, izinkan AI; selain itu (terutama Matematika & bangun/grafik/diagram/tabel) wajib SVG inline
    const isOrganicBioOrGeoPhoto =
      /\b(sel hewan|sel tumbuhan|organel|mitokondria|jantung|nefron|alveolus|anatomi|jaring makanan|fotosintesis|gunung|sungai|batuan)\b/i.test(
        combined
      ) &&
      !/\b(matematika|grafik|tabel|bangun|persegi|segitiga|lingkaran|diagram batang|diagram garis|diagram lingkaran|diagram venn)\b/i.test(
        combined
      );
    if (!isOrganicBioOrGeoPhoto) {
      return true;
    }
  }
  return /\b(matematika|statistika|geometri|aljabar|kalkulus|trigonometri|bangun datar|bangun ruang|grafik|diagram|koordinat)\b/i.test(
    `${metadata?.mataPelajaran || ''} ${question.materi || ''} ${question.indikator || ''} ${question.rumusanSoal || ''}`
  );
}

export function getVisualKindLabelId(kind: VisualKind): string {
  switch (kind) {
    case 'tabel':
      return 'tabel data';
    case 'grafik':
      return 'grafik';
    case 'geometri':
      return 'gambar skema geometri';
    case 'peta':
      return 'peta/ilustrasi wilayah';
    default:
      return 'diagram/skema';
  }
}

function getTypeBadgeText(type: QuestionType): string {
  switch (type) {
    case 'PG':
      return 'PILIHAN GANDA';
    case 'JAWABAN_SINGKAT':
      return 'JAWABAN SINGKAT';
    case 'MENJODOHKAN':
      return 'MENJODOHKAN';
    case 'ESAY':
      return 'URAIAN / ESAI';
    default:
      return 'STIMULUS VISUAL';
  }
}

function getMatchingItems(question: QuestionItem): { label: string; detail: string }[] {
  const pairs = Array.isArray(question.pasanganMenjodohkan)
    ? question.pasanganMenjodohkan.filter((p) => p.premise?.trim())
    : [];
  if (pairs.length > 0) {
    return pairs.slice(0, 4).map((p, idx) => ({
      label: `(${idx + 1}) ${truncateLabel(p.premise, 28)}`,
      detail: truncateLabel(p.match || `Pasangan ${idx + 1}`, 22),
    }));
  }
  const baseTopic = truncateLabel(question.materi || question.namaBab || 'Komponen', 20);
  return [
    { label: `(1) Konsep ${baseTopic}`, detail: 'Unsur / Nilai A' },
    { label: `(2) Prinsip / Rumus`, detail: 'Unsur / Nilai B' },
    { label: `(3) Penerapan Kasus`, detail: 'Unsur / Nilai C' },
    { label: `(4) Analisis Hasil`, detail: 'Unsur / Nilai D' },
  ];
}

function getQuestionTextBundle(question: QuestionItem): string {
  const opsiText = question.type === 'PG'
    ? Object.values(question.opsiPg || {}).filter(Boolean).join(' ')
    : '';
  return `${question.indikator || ''} ${question.rumusanSoal || ''} ${opsiText} ${
    question.kunciSingkat || ''
  } ${question.pembahasan || ''}`;
}

function extractNumericValues(text: string): string[] {
  const matches = text.match(/\b\d+(?:[.,]\d+)?(?:\s*(?:cm|mm|m|km|kg|g|s|detik|menit|jam|m\/s|N|J|W|V|A|Ω|ohm|%|°))?/gi);
  return matches ? matches.map((m) => m.replace(/\s+/g, ' ').trim()) : [];
}

function extractDiagramNodesFromQuestion(question: QuestionItem): string[] {
  const pairs = Array.isArray(question.pasanganMenjodohkan)
    ? question.pasanganMenjodohkan.filter((p) => p.premise?.trim())
    : [];
  if (pairs.length >= 2) {
    return pairs.slice(0, 4).map((p) => truncateLabel(p.premise, 24));
  }

  const combined = `${question.indikator || ''} ${question.rumusanSoal || ''}`;
  const listMatch = combined.match(/(?:terdiri atas|meliputi|bagian|tahap|yaitu|antara lain)[:\s]+([^.?!]+)/i);
  if (listMatch) {
    const parts = listMatch[1]
      .split(/,|;|\bdan\b|\bserta\b/i)
      .map((s) => truncateLabel(s, 22))
      .filter((s) => s.length >= 3);
    if (parts.length >= 2) {
      return parts.slice(0, 4);
    }
  }

  const topic = truncateLabel(question.materi || question.namaBab || 'Konsep Inti', 22);
  if (question.type === 'ESAY') {
    return [
      `1. Identifikasi`,
      `2. ${truncateLabel(topic, 18)}`,
      `3. Analisis`,
      `4. Simpulan`,
    ];
  }
  if (question.type === 'JAWABAN_SINGKAT') {
    return [`Diketahui`, topic, `Target = ?`];
  }
  return [`Stimulus ${truncateLabel(topic, 15)}`, `Proses / Konsep`, `Hasil / Simpulan`];
}

function buildGeometryContentSvg(question: QuestionItem, topicText: string): {
  inner: string;
  deskripsi: string;
} {
  const fullText = getQuestionTextBundle(question);
  const lower = fullText.toLowerCase();
  const isShort = question.type === 'JAWABAN_SINGKAT';
  const isEssay = question.type === 'ESAY';

  // 1. Rangkaian Listrik (Seri / Paralel)
  if (/rangkaian|resistor|hambatan|ohm|Ω|\bseri\b|\bparalel\b/i.test(lower)) {
    const isParallel = /paralel/i.test(lower) && !/seri\b/i.test(lower);
    const ohmMatches = Array.from(fullText.matchAll(/(\d+(?:[.,]\d+)?)\s*(?:Ω|ohm)/gi)).map(
      (m) => `${m[1]} Ω`
    );
    const voltMatch = fullText.match(/(\d+(?:[.,]\d+)?)\s*(?:V|volt)\b/i);
    const r1 = ohmMatches[0] || '4 Ω';
    const r2 = ohmMatches[1] || '6 Ω';
    const vVal = voltMatch ? `${voltMatch[1]} V` : '12 V';
    const targetBadge = isShort ? 'I = ? / R = ?' : isEssay ? 'Analisis V, I, R' : 'Rangkaian Listrik';

    if (isParallel) {
      return {
        deskripsi: `Skema rangkaian paralel dua hambatan (${r1} dan ${r2}) dengan sumber tegangan ${vVal} untuk soal nomor ${question.nomor}.`,
        inner: `
          <rect x="90" y="92" width="340" height="156" fill="none" stroke="#1e293b" stroke-width="2.5"/>
          <line x1="90" y1="170" x2="430" y2="170" stroke="#1e293b" stroke-width="2.2"/>
          <rect x="74" y="150" width="32" height="40" fill="#ffffff"/>
          <line x1="74" y1="162" x2="106" y2="162" stroke="#0f172a" stroke-width="3.5"/>
          <line x1="81" y1="178" x2="99" y2="178" stroke="#0f172a" stroke-width="2"/>
          <text x="58" y="174" text-anchor="end" font-family="DejaVu Sans, sans-serif" font-size="12" font-weight="bold" fill="#b91c1c">${escapeXmlText(vVal)}</text>
          <rect x="210" y="76" width="100" height="32" rx="4" fill="#eff6ff" stroke="#1d4ed8" stroke-width="2"/>
          <text x="260" y="96" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="12" font-weight="bold" fill="#1e3a8a">R₁ = ${escapeXmlText(r1)}</text>
          <rect x="210" y="154" width="100" height="32" rx="4" fill="#ecfdf5" stroke="#059669" stroke-width="2"/>
          <text x="260" y="174" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="12" font-weight="bold" fill="#065f46">R₂ = ${escapeXmlText(r2)}</text>
          <rect x="195" y="232" width="130" height="28" rx="6" fill="#fef3c7" stroke="#d97706" stroke-width="1.5"/>
          <text x="260" y="250" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="11.5" font-weight="bold" fill="#92400e">${escapeXmlText(targetBadge)}</text>
        `,
      };
    }

    return {
      deskripsi: `Skema rangkaian seri dua hambatan (${r1} dan ${r2}) dengan sumber tegangan ${vVal} untuk soal nomor ${question.nomor}.`,
      inner: `
        <rect x="90" y="102" width="340" height="142" fill="none" stroke="#1e293b" stroke-width="2.5"/>
        <rect x="150" y="86" width="96" height="32" rx="4" fill="#eff6ff" stroke="#1d4ed8" stroke-width="2"/>
        <text x="198" y="106" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="12" font-weight="bold" fill="#1e3a8a">R₁ = ${escapeXmlText(r1)}</text>
        <rect x="282" y="86" width="96" height="32" rx="4" fill="#ecfdf5" stroke="#059669" stroke-width="2"/>
        <text x="330" y="106" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="12" font-weight="bold" fill="#065f46">R₂ = ${escapeXmlText(r2)}</text>
        <rect x="234" y="230" width="52" height="28" fill="#ffffff"/>
        <line x1="252" y1="224" x2="252" y2="264" stroke="#0f172a" stroke-width="3.5"/>
        <line x1="268" y1="232" x2="268" y2="256" stroke="#0f172a" stroke-width="2"/>
        <text x="260" y="282" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="12.5" font-weight="bold" fill="#b91c1c">V = ${escapeXmlText(vVal)}</text>
        <rect x="196" y="156" width="128" height="28" rx="6" fill="#fef3c7" stroke="#d97706" stroke-width="1.5"/>
        <text x="260" y="174" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="11.5" font-weight="bold" fill="#92400e">${escapeXmlText(targetBadge)}</text>
      `,
    };
  }

  // 2. Lingkaran (Jari-jari / Diameter / Juring / Busur)
  if (/lingkaran|jari-jari|diameter|juring|busur|\bcircle\b/i.test(lower)) {
    const rMatch = fullText.match(/(?:jari-jari|radius|\br\b)\s*(?:=|sebesar|adalah|sepanjang)?\s*(\d+(?:[.,]\d+)?)\s*(cm|m|dm|mm|satuan)?/i);
    const dMatch = fullText.match(/(?:diameter|\bd\b)\s*(?:=|sebesar|adalah|sepanjang)?\s*(\d+(?:[.,]\d+)?)\s*(cm|m|dm|mm|satuan)?/i);
    const angleMatch = fullText.match(/(\d+(?:[.,]\d+)?)\s*°/);
    const hasSector = /juring|busur|sudut pusat/i.test(lower);
    const rLabel = rMatch
      ? `r = ${rMatch[1]} ${rMatch[2] || 'cm'}`
      : dMatch
      ? `d = ${dMatch[1]} ${dMatch[2] || 'cm'}`
      : isShort
      ? 'r = ?'
      : 'r = 14 cm';
    const sectorAngle = angleMatch ? `${angleMatch[1]}°` : '60°';

    return {
      deskripsi: `Gambar lingkaran dengan pusat O dan ${rLabel}${hasSector ? ` serta sudut pusat ${sectorAngle}` : ''} untuk soal nomor ${question.nomor}.`,
      inner: `
        <circle cx="240" cy="172" r="96" fill="#eff6ff" stroke="#1d4ed8" stroke-width="2.5"/>
        ${
          hasSector
            ? `<path d="M 240 172 L 336 172 A 96 96 0 0 0 288 89 Z" fill="#bfdbfe" fill-opacity="0.7" stroke="#1d4ed8" stroke-width="2"/>
               <text x="275" y="156" font-family="DejaVu Sans, sans-serif" font-size="12" font-weight="bold" fill="#1e3a8a">${escapeXmlText(sectorAngle)}</text>`
            : ''
        }
        ${
          dMatch && !rMatch
            ? `<line x1="144" y1="172" x2="336" y2="172" stroke="#dc2626" stroke-width="2.5"/>
               <text x="240" y="162" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="12.5" font-weight="bold" fill="#b91c1c">${escapeXmlText(rLabel)}</text>`
            : `<line x1="240" y1="172" x2="336" y2="172" stroke="#dc2626" stroke-width="2.5"/>
               <text x="288" y="192" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="12.5" font-weight="bold" fill="#b91c1c">${escapeXmlText(rLabel)}</text>`
        }
        <circle cx="240" cy="172" r="4.5" fill="#0f172a"/>
        <text x="226" y="176" font-family="DejaVu Sans, sans-serif" font-size="13" font-weight="bold" fill="#0f172a">O</text>
        ${
          isShort
            ? `<rect x="356" y="152" width="126" height="32" rx="6" fill="#fef3c7" stroke="#d97706" stroke-width="1.5"/>
               <text x="419" y="172" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="12" font-weight="bold" fill="#92400e">Target = ?</text>`
            : isEssay
            ? `<text x="356" y="158" font-family="DejaVu Sans, sans-serif" font-size="11.5" fill="#334155">1. Identifikasi ${escapeXmlText(rLabel)}</text>
               <text x="356" y="180" font-family="DejaVu Sans, sans-serif" font-size="11.5" fill="#334155">2. Uraikan perhitungan</text>`
            : ''
        }
      `,
    };
  }

  // 2b. Trapesium
  if (/trapesium/i.test(lower)) {
    const nums = extractNumericValues(fullText);
    const topLabel = nums[0] || '10 cm';
    const bottomLabel = nums[1] || '18 cm';
    const heightLabel = isShort ? 't = ?' : nums[2] || '8 cm';
    return {
      deskripsi: `Bangun datar trapesium dengan sisi sejajar ${topLabel}, ${bottomLabel}, dan tinggi ${heightLabel} untuk soal nomor ${question.nomor}.`,
      inner: `
        <polygon points="168,94 352,94 406,242 114,242" fill="#eff6ff" stroke="#1d4ed8" stroke-width="2.5"/>
        <line x1="168" y1="94" x2="168" y2="242" stroke="#dc2626" stroke-width="2" stroke-dasharray="5 4"/>
        <rect x="168" y="226" width="16" height="16" fill="none" stroke="#dc2626" stroke-width="1.6"/>
        <text x="260" y="82" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="13" font-weight="bold" fill="#1e3a8a">a = ${escapeXmlText(topLabel)}</text>
        <text x="260" y="266" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="13" font-weight="bold" fill="#1e3a8a">b = ${escapeXmlText(bottomLabel)}</text>
        <text x="156" y="172" text-anchor="end" font-family="DejaVu Sans, sans-serif" font-size="12.5" font-weight="bold" fill="#b91c1c">${escapeXmlText(heightLabel)}</text>
      `,
    };
  }

  // 2c. Jajar Genjang
  if (/jajar\s*genjang|jajargenjang/i.test(lower)) {
    const nums = extractNumericValues(fullText);
    const baseLabel = nums[0] || '14 cm';
    const heightLabel = isShort ? 't = ?' : nums[1] || '8 cm';
    return {
      deskripsi: `Bangun datar jajar genjang dengan alas ${baseLabel} dan tinggi ${heightLabel} untuk soal nomor ${question.nomor}.`,
      inner: `
        <polygon points="154,96 404,96 364,240 114,240" fill="#ecfdf5" stroke="#059669" stroke-width="2.5"/>
        <line x1="154" y1="96" x2="154" y2="240" stroke="#dc2626" stroke-width="2" stroke-dasharray="5 4"/>
        <rect x="154" y="224" width="16" height="16" fill="none" stroke="#dc2626" stroke-width="1.6"/>
        <text x="239" y="264" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="13" font-weight="bold" fill="#065f46">alas = ${escapeXmlText(baseLabel)}</text>
        <text x="144" y="172" text-anchor="end" font-family="DejaVu Sans, sans-serif" font-size="12.5" font-weight="bold" fill="#b91c1c">${escapeXmlText(heightLabel)}</text>
      `,
    };
  }

  // 2d. Belah Ketupat / Layang-Layang
  if (/belah\s*ketupat|layang-layang/i.test(lower)) {
    const isKite = /layang-layang/i.test(lower);
    const nums = extractNumericValues(fullText);
    const d1Label = nums[0] || '16 cm';
    const d2Label = isShort ? 'd₂ = ?' : nums[1] || '12 cm';
    const pts = isKite ? '260,72 372,146 260,268 148,146' : '260,76 376,170 260,264 144,170';
    const midY = isKite ? 146 : 170;
    return {
      deskripsi: `Bangun datar ${isKite ? 'layang-layang' : 'belah ketupat'} dengan diagonal ${d1Label} dan ${d2Label} untuk soal nomor ${question.nomor}.`,
      inner: `
        <polygon points="${pts}" fill="#f5f3ff" stroke="#6d28d9" stroke-width="2.5"/>
        <line x1="260" y1="${isKite ? 72 : 76}" x2="260" y2="${isKite ? 268 : 264}" stroke="#1d4ed8" stroke-width="1.8" stroke-dasharray="5 4"/>
        <line x1="${isKite ? 148 : 144}" y1="${midY}" x2="${isKite ? 372 : 376}" y2="${midY}" stroke="#dc2626" stroke-width="1.8" stroke-dasharray="5 4"/>
        <text x="272" y="${midY - 22}" font-family="DejaVu Sans, sans-serif" font-size="12" font-weight="bold" fill="#1e3a8a">d₁ = ${escapeXmlText(d1Label)}</text>
        <text x="320" y="${midY + 18}" font-family="DejaVu Sans, sans-serif" font-size="12" font-weight="bold" fill="#b91c1c">d₂ = ${escapeXmlText(d2Label)}</text>
      `,
    };
  }

  // 2e. Tabung / Kerucut (Bangun Ruang Sisi Lengkung)
  if (/tabung|silinder|kerucut/i.test(lower)) {
    const isCone = /kerucut/i.test(lower);
    const rMatch = fullText.match(/(?:jari-jari|radius|\br\b)\s*(?:=|adalah|sepanjang)?\s*(\d+(?:[.,]\d+)?)\s*(cm|m|dm)?/i);
    const tMatch = fullText.match(/(?:tinggi|\bt\b)\s*(?:=|adalah|setinggi)?\s*(\d+(?:[.,]\d+)?)\s*(cm|m|dm)?/i);
    const nums = extractNumericValues(fullText);
    const rVal = rMatch ? `${rMatch[1]} ${rMatch[2] || 'cm'}` : nums[0] || '7 cm';
    const tVal = isShort ? 't = ?' : tMatch ? `${tMatch[1]} ${tMatch[2] || 'cm'}` : nums[1] || '12 cm';
    if (isCone) {
      return {
        deskripsi: `Bangun ruang kerucut dengan jari-jari ${rVal} dan tinggi ${tVal} untuk soal nomor ${question.nomor}.`,
        inner: `
          <ellipse cx="250" cy="236" rx="92" ry="26" fill="#eff6ff" stroke="#1d4ed8" stroke-width="2.3"/>
          <line x1="158" y1="236" x2="250" y2="76" stroke="#1d4ed8" stroke-width="2.5"/>
          <line x1="342" y1="236" x2="250" y2="76" stroke="#1d4ed8" stroke-width="2.5"/>
          <line x1="250" y1="76" x2="250" y2="236" stroke="#dc2626" stroke-width="2" stroke-dasharray="5 4"/>
          <line x1="250" y1="236" x2="342" y2="236" stroke="#059669" stroke-width="2.2"/>
          <circle cx="250" cy="236" r="3.5" fill="#0f172a"/>
          <text x="238" y="166" text-anchor="end" font-family="DejaVu Sans, sans-serif" font-size="12.5" font-weight="bold" fill="#b91c1c">t = ${escapeXmlText(tVal)}</text>
          <text x="296" y="254" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="12.5" font-weight="bold" fill="#065f46">r = ${escapeXmlText(rVal)}</text>
        `,
      };
    }
    return {
      deskripsi: `Bangun ruang tabung dengan jari-jari ${rVal} dan tinggi ${tVal} untuk soal nomor ${question.nomor}.`,
      inner: `
        <rect x="162" y="102" width="176" height="134" fill="#eff6ff" stroke="none"/>
        <ellipse cx="250" cy="236" rx="88" ry="24" fill="#dbeafe" stroke="#1d4ed8" stroke-width="2.3"/>
        <line x1="162" y1="102" x2="162" y2="236" stroke="#1d4ed8" stroke-width="2.5"/>
        <line x1="338" y1="102" x2="338" y2="236" stroke="#1d4ed8" stroke-width="2.5"/>
        <ellipse cx="250" cy="102" rx="88" ry="24" fill="#eff6ff" stroke="#1d4ed8" stroke-width="2.5"/>
        <line x1="250" y1="102" x2="338" y2="102" stroke="#059669" stroke-width="2.2"/>
        <circle cx="250" cy="102" r="3.5" fill="#0f172a"/>
        <text x="294" y="95" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="12" font-weight="bold" fill="#065f46">r = ${escapeXmlText(rVal)}</text>
        <text x="352" y="174" font-family="DejaVu Sans, sans-serif" font-size="12.5" font-weight="bold" fill="#b91c1c">t = ${escapeXmlText(tVal)}</text>
      `,
    };
  }

  // 3. Kubus / Balok (3D Wireframe) & Persegi / Persegi Panjang (2D)
  if (/persegi panjang|persegi|kubus|balok|kebun|lapangan|\brectangle\b/i.test(lower)) {
    const pMatch = fullText.match(/(?:panjang|\bp\b)\s*(?:=|adalah|sebesar)?\s*(\d+(?:[.,]\d+)?)\s*(cm|m|dm|mm|satuan)?/i);
    const lMatch = fullText.match(/(?:lebar|\bl\b)\s*(?:=|adalah|sebesar)?\s*(\d+(?:[.,]\d+)?)\s*(cm|m|dm|mm|satuan)?/i);
    const tMatch = fullText.match(/(?:tinggi|\bt\b)\s*(?:=|adalah|sebesar)?\s*(\d+(?:[.,]\d+)?)\s*(cm|m|dm|mm|satuan)?/i);
    const sMatch = fullText.match(/(?:sisi|rusuk|\bs\b)\s*(?:=|adalah|sebesar)?\s*(\d+(?:[.,]\d+)?)\s*(cm|m|dm|mm|satuan)?/i);
    const nums = extractNumericValues(fullText);
    const isCubeOrBox = /kubus|balok/i.test(lower);
    const isSquare = /persegi(?!\s+panjang)|kubus/i.test(lower) && !lMatch;
    const widthVal = isSquare
      ? sMatch
        ? `${sMatch[1]} ${sMatch[2] || 'cm'}`
        : nums[0] || '10 cm'
      : pMatch
      ? `${pMatch[1]} ${pMatch[2] || 'cm'}`
      : nums[0] || '16 cm';
    const heightVal = isSquare
      ? widthVal
      : lMatch
      ? `${lMatch[1]} ${lMatch[2] || 'cm'}`
      : nums[1] || '10 cm';
    const depthVal = tMatch
      ? `${tMatch[1]} ${tMatch[2] || 'cm'}`
      : nums[2] || (isShort ? 't = ?' : '8 cm');

    if (isCubeOrBox) {
      const w = isSquare ? 128 : 178;
      const h = isSquare ? 128 : 106;
      const dx = 48;
      const dy = 38;
      const fx = isSquare ? 174 : 148;
      const fy = 122;
      return {
        deskripsi: `Bangun ruang ${isSquare ? 'kubus' : 'balok'} berukuran ${widthVal} × ${heightVal}${isSquare ? '' : ` × ${depthVal}`} untuk soal nomor ${question.nomor}.`,
        inner: `
          <rect x="${fx + dx}" y="${fy - dy}" width="${w}" height="${h}" fill="#eff6ff" fill-opacity="0.55" stroke="#93c5fd" stroke-width="1.6" stroke-dasharray="4 3"/>
          <line x1="${fx}" y1="${fy + h}" x2="${fx + dx}" y2="${fy + h - dy}" stroke="#93c5fd" stroke-width="1.6" stroke-dasharray="4 3"/>
          <rect x="${fx}" y="${fy}" width="${w}" height="${h}" fill="#eff6ff" fill-opacity="0.72" stroke="#1d4ed8" stroke-width="2.4"/>
          <line x1="${fx}" y1="${fy}" x2="${fx + dx}" y2="${fy - dy}" stroke="#1d4ed8" stroke-width="2.2"/>
          <line x1="${fx + w}" y1="${fy}" x2="${fx + w + dx}" y2="${fy - dy}" stroke="#1d4ed8" stroke-width="2.2"/>
          <line x1="${fx + w}" y1="${fy + h}" x2="${fx + w + dx}" y2="${fy + h - dy}" stroke="#1d4ed8" stroke-width="2.2"/>
          <line x1="${fx + dx}" y1="${fy - dy}" x2="${fx + w + dx}" y2="${fy - dy}" stroke="#1d4ed8" stroke-width="2.2"/>
          <line x1="${fx + w + dx}" y1="${fy - dy}" x2="${fx + w + dx}" y2="${fy + h - dy}" stroke="#1d4ed8" stroke-width="2.2"/>
          <text x="${fx + w / 2}" y="${fy + h + 22}" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="12.5" font-weight="bold" fill="#1e3a8a">${isSquare ? 's = ' : 'p = '}${escapeXmlText(widthVal)}</text>
          <text x="${fx + w + dx / 2 + 18}" y="${fy + h - dy / 2 + 12}" font-family="DejaVu Sans, sans-serif" font-size="12" font-weight="bold" fill="#065f46">${isSquare ? 's = ' : 'l = '}${escapeXmlText(heightVal)}</text>
          <text x="${fx + w + dx + 12}" y="${fy + h / 2 - dy / 2}" font-family="DejaVu Sans, sans-serif" font-size="12" font-weight="bold" fill="#b91c1c">${isSquare ? '' : `t = ${escapeXmlText(depthVal)}`}</text>
        `,
      };
    }

    const rectW = isSquare ? 156 : 240;
    const rectX = Math.round((520 - rectW) / 2);

    return {
      deskripsi: `Bangun datar ${isSquare ? 'persegi' : 'persegi panjang'} berukuran ${widthVal} × ${heightVal} untuk soal nomor ${question.nomor}.`,
      inner: `
        <rect x="${rectX}" y="94" width="${rectW}" height="148" fill="#eff6ff" stroke="#1d4ed8" stroke-width="2.5"/>
        <text x="260" y="264" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="13" font-weight="bold" fill="#1e3a8a">${isSquare ? 's = ' : 'p = '}${escapeXmlText(widthVal)}</text>
        <text x="${rectX + rectW + 14}" y="172" font-family="DejaVu Sans, sans-serif" font-size="13" font-weight="bold" fill="#065f46">${isSquare ? 's = ' : 'l = '}${escapeXmlText(heightVal)}</text>
        <text x="260" y="172" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="12.5" font-weight="bold" fill="${isShort ? '#b45309' : '#334155'}">${isShort ? 'Nilai Target = ?' : escapeXmlText(truncateLabel(topicText, 24))}</text>
      `,
    };
  }

  // 3b. Sudut / Garis Berpelurus / Berpenyiku (bukan segitiga)
  if (/sudut|berpelurus|berpenyiku|bertolak belakang|sehadap/i.test(lower) && !/segitiga|lingkaran|elevasi|depresi/i.test(lower)) {
    const isRight = /berpenyiku|siku-siku/i.test(lower);
    const angleMatch = fullText.match(/(\d+(?:[.,]\d+)?)\s*°/);
    const a1 = angleMatch ? `${angleMatch[1]}°` : isRight ? '35°' : '125°';
    const a2 = isShort ? 'x = ?' : 'x°';
    if (isRight) {
      return {
        deskripsi: `Diagram dua sudut berpenyiku (${a1} dan ${a2}) membentuk sudut siku-siku 90° untuk soal nomor ${question.nomor}.`,
        inner: `
          <line x1="150" y1="242" x2="390" y2="242" stroke="#0f172a" stroke-width="2.8"/>
          <line x1="150" y1="242" x2="150" y2="88" stroke="#0f172a" stroke-width="2.8"/>
          <rect x="150" y="220" width="22" height="22" fill="none" stroke="#64748b" stroke-width="1.8"/>
          <line x1="150" y1="242" x2="335" y2="115" stroke="#1d4ed8" stroke-width="2.5"/>
          <path d="M 218 242 A 68 68 0 0 0 205 204" fill="none" stroke="#dc2626" stroke-width="2.2"/>
          <path d="M 192 213 A 52 52 0 0 0 150 190" fill="none" stroke="#059669" stroke-width="2.2"/>
          <text x="236" y="224" font-family="DejaVu Sans, sans-serif" font-size="13" font-weight="bold" fill="#b91c1c">${escapeXmlText(a1)}</text>
          <text x="172" y="176" font-family="DejaVu Sans, sans-serif" font-size="13" font-weight="bold" fill="#065f46">${escapeXmlText(a2)}</text>
        `,
      };
    }
    return {
      deskripsi: `Diagram sudut berpelurus (${a1} dan ${a2}) pada garis lurus 180° untuk soal nomor ${question.nomor}.`,
      inner: `
        <line x1="76" y1="234" x2="444" y2="234" stroke="#0f172a" stroke-width="2.8"/>
        <circle cx="260" cy="234" r="4.5" fill="#0f172a"/>
        <line x1="260" y1="234" x2="365" y2="104" stroke="#1d4ed8" stroke-width="2.6"/>
        <path d="M 206 234 A 54 54 0 0 1 294 192" fill="none" stroke="#dc2626" stroke-width="2.2"/>
        <path d="M 304 180 A 68 68 0 0 1 328 234" fill="none" stroke="#059669" stroke-width="2.2"/>
        <text x="202" y="196" font-family="DejaVu Sans, sans-serif" font-size="13" font-weight="bold" fill="#b91c1c">${escapeXmlText(a1)}</text>
        <text x="334" y="216" font-family="DejaVu Sans, sans-serif" font-size="13" font-weight="bold" fill="#065f46">${escapeXmlText(a2)}</text>
      `,
    };
  }

  // 4. Gaya / Vektor / Bidang Miring Fisika
  if (/vektor|gaya|newton|bidang miring|katrol|\bF₁\b|\bF₂\b/i.test(lower)) {
    const fMatches = Array.from(fullText.matchAll(/(\d+(?:[.,]\d+)?)\s*N\b/gi)).map((m) => `${m[1]} N`);
    const mMatch = fullText.match(/(?:massa|\bm\b)\s*(?:=|sebesar)?\s*(\d+(?:[.,]\d+)?)\s*kg/i);
    const f1 = fMatches[0] || '20 N';
    const f2 = fMatches[1] || '8 N';
    const massLabel = mMatch ? `${mMatch[1]} kg` : 'm = 4 kg';

    return {
      deskripsi: `Diagram gaya pada benda bermassa ${massLabel} dengan gaya ${f1} dan ${f2} untuk soal nomor ${question.nomor}.`,
      inner: `
        <line x1="65" y1="224" x2="455" y2="224" stroke="#475569" stroke-width="2.5"/>
        <rect x="205" y="142" width="110" height="82" rx="6" fill="#eff6ff" stroke="#1d4ed8" stroke-width="2.5"/>
        <text x="260" y="188" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="13" font-weight="bold" fill="#0f172a">${escapeXmlText(massLabel)}</text>
        <line x1="315" y1="183" x2="428" y2="183" stroke="#059669" stroke-width="3"/>
        <polygon points="436,183 422,176 422,190" fill="#059669"/>
        <text x="376" y="170" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="12.5" font-weight="bold" fill="#065f46">F₁ = ${escapeXmlText(f1)}</text>
        <line x1="205" y1="183" x2="108" y2="183" stroke="#dc2626" stroke-width="3"/>
        <polygon points="100,183 114,176 114,190" fill="#dc2626"/>
        <text x="150" y="170" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="12.5" font-weight="bold" fill="#b91c1c">F₂ = ${escapeXmlText(f2)}</text>
        <text x="260" y="256" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="12" font-weight="bold" fill="${isShort ? '#b45309' : '#334155'}">${isShort ? 'ΣF / a = ?' : 'Diagram Bebas Gaya (Newton)'}</text>
      `,
    };
  }

  // 5. Segitiga / Sudut Elevasi / Trigonometri / Pythagoras (ekstrak nilai asli dari teks!)
  const angleMatch = fullText.match(/(\d+(?:[.,]\d+)?)\s*°/);
  const heightMatch = fullText.match(/(?:tinggi|menara|gedung|tiang|pohon|\bt\b|\bAB\b)\s*(?:=|sebesar|adalah|setinggi)?\s*(\d+(?:[.,]\d+)?)\s*(cm|m|satuan)?/i);
  const baseMatch = fullText.match(/(?:alas|jarak|bayangan|mendatar|\bBC\b)\s*(?:=|sebesar|adalah|sejauh)?\s*(\d+(?:[.,]\d+)?)\s*(cm|m|satuan)?/i);
  const hypMatch = fullText.match(/(?:tangga|miring|hipotenusa|\bAC\b)\s*(?:=|sepanjang|adalah)?\s*(\d+(?:[.,]\d+)?)\s*(cm|m|satuan)?/i);
  const nums = extractNumericValues(fullText);

  const alasLabel = baseMatch
    ? `${baseMatch[1]} ${baseMatch[2] || 'cm'}`
    : nums[0] || '12 cm';
  const tinggiLabel = heightMatch
    ? `${heightMatch[1]} ${heightMatch[2] || 'cm'}`
    : nums[1] && nums[1] !== alasLabel
    ? nums[1]
    : isShort && !hypMatch
    ? 't = ?'
    : '9 cm';
  const thetaLabel = angleMatch ? `${angleMatch[1]}°` : 'θ';
  const hypLabel = hypMatch
    ? `${hypMatch[1]} ${hypMatch[2] || 'cm'}`
    : isShort
    ? 'x = ?'
    : angleMatch
    ? 'sisi miring'
    : 'AC';

  return {
    deskripsi: `Skema segitiga siku-siku ABC (alas ${alasLabel}, tinggi ${tinggiLabel}, sudut ${thetaLabel}) untuk soal nomor ${question.nomor}.`,
    inner: `
      <polygon points="120,252 385,252 120,94" fill="#eff6ff" stroke="#1d4ed8" stroke-width="2.5"/>
      <rect x="120" y="232" width="20" height="20" fill="none" stroke="#1d4ed8" stroke-width="2"/>
      <circle cx="120" cy="94" r="4" fill="#0f172a"/>
      <circle cx="120" cy="252" r="4" fill="#0f172a"/>
      <circle cx="385" cy="252" r="4" fill="#0f172a"/>
      <text x="104" y="92" font-family="DejaVu Sans, sans-serif" font-size="14" font-weight="bold" fill="#0f172a">A</text>
      <text x="102" y="266" font-family="DejaVu Sans, sans-serif" font-size="14" font-weight="bold" fill="#0f172a">B</text>
      <text x="394" y="266" font-family="DejaVu Sans, sans-serif" font-size="14" font-weight="bold" fill="#0f172a">C</text>
      <text x="252" y="276" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="12.5" font-weight="bold" fill="#1e3a8a">${escapeXmlText(alasLabel)}</text>
      <text x="76" y="178" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="12.5" font-weight="bold" fill="#065f46">${escapeXmlText(tinggiLabel)}</text>
      <text x="334" y="242" font-family="DejaVu Sans, sans-serif" font-size="12" font-weight="bold" fill="#1d4ed8">${escapeXmlText(thetaLabel)}</text>
      ${
        isShort
          ? `<rect x="240" y="142" width="84" height="26" rx="6" fill="#fef3c7" stroke="#d97706" stroke-width="1.5"/>
             <text x="282" y="159" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="12.5" font-weight="bold" fill="#b45309">${escapeXmlText(hypLabel)}</text>`
          : `<text x="275" y="160" font-family="DejaVu Sans, sans-serif" font-size="12" font-weight="bold" fill="#334155">${escapeXmlText(hypLabel)}</text>`
      }
      ${
        isEssay
          ? `<text x="394" y="120" font-family="DejaVu Sans, sans-serif" font-size="11" fill="#334155">1. Identifikasi sisi</text>
             <text x="394" y="140" font-family="DejaVu Sans, sans-serif" font-size="11" fill="#334155">2. Hitung nilai target</text>`
          : ''
      }
    `,
  };
}

function buildTableContentSvg(question: QuestionItem, topicText: string): {
  inner: string;
  deskripsi: string;
} {
  const fullText = getQuestionTextBundle(question);
  const rawNums = fullText.match(/\b\d+(?:[.,]\d+)?\b/g) || [];
  const sampleNums = rawNums
    .filter((n) => Number(n.replace(',', '.')) !== question.nomor)
    .slice(0, 4);
  const isScoreData = /nilai|ulangan|skor|matematika|siswa|rata-rata|mean|median|modus/i.test(fullText);
  const isPhysicsData = /waktu|kecepatan|jarak|tegangan|arus|suhu|massa/i.test(fullText);

  const col1 = isScoreData ? 'Nilai / Kelas' : isPhysicsData ? 'Pengukuran' : 'Kategori';
  const col2 = isScoreData ? 'Frekuensi' : isPhysicsData ? 'Besaran / Nilai' : 'Nilai / Data';
  const col3 = question.type === 'JAWABAN_SINGKAT' ? 'Status' : question.type === 'ESAY' ? 'Analisis' : 'Keterangan';

  const rowLabels = isScoreData
    ? ['60', '70', '80', '90']
    : isPhysicsData
    ? ['Uji 1', 'Uji 2', 'Uji 3', 'Uji 4']
    : ['Data 1', 'Data 2', 'Data 3', 'Target'];

  const vals = [
    sampleNums[0] || (isScoreData ? '4' : '12'),
    sampleNums[1] || (isScoreData ? '8' : '18'),
    sampleNums[2] || (isScoreData ? '10' : '24'),
    question.type === 'JAWABAN_SINGKAT' ? '?' : sampleNums[3] || (isScoreData ? '6' : '16'),
  ];

  const statusLabels = question.type === 'JAWABAN_SINGKAT'
    ? ['Diketahui', 'Diketahui', 'Diketahui', 'Isikan 1 Nilai']
    : question.type === 'ESAY'
    ? ['Baseline', 'Perubahan I', 'Perubahan II', 'Uraikan tren!']
    : ['Tahap Awal', 'Pengamatan II', 'Kondisi III', 'Tahap Akhir'];

  return {
    deskripsi: `Tabel data (${col1} dan ${col2}) materi ${topicText} untuk soal nomor ${question.nomor}.`,
    inner: `
      <rect x="40" y="64" width="440" height="214" rx="8" fill="#f8fafc" stroke="#334155" stroke-width="2"/>
      <rect x="40" y="64" width="440" height="42" rx="8" fill="${question.type === 'ESAY' ? '#0f172a' : '#1e3a8a'}"/>
      <line x1="176" y1="64" x2="176" y2="278" stroke="#cbd5e1" stroke-width="1.5"/>
      <line x1="322" y1="64" x2="322" y2="278" stroke="#cbd5e1" stroke-width="1.5"/>
      <line x1="40" y1="148" x2="480" y2="148" stroke="#cbd5e1" stroke-width="1.5"/>
      <line x1="40" y1="191" x2="480" y2="191" stroke="#cbd5e1" stroke-width="1.5"/>
      <line x1="40" y1="234" x2="480" y2="234" stroke="#cbd5e1" stroke-width="1.5"/>
      <text x="108" y="90" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="12.5" font-weight="bold" fill="#ffffff">${escapeXmlText(col1)}</text>
      <text x="249" y="90" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="12.5" font-weight="bold" fill="#ffffff">${escapeXmlText(col2)}</text>
      <text x="401" y="90" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="12.5" font-weight="bold" fill="#ffffff">${escapeXmlText(col3)}</text>
      ${[0, 1, 2, 3]
        .map((idx) => {
          const textY = 132 + idx * 43;
          const isTargetRow = question.type === 'JAWABAN_SINGKAT' && idx === 3;
          return `
            ${isTargetRow ? '<rect x="41" y="235" width="438" height="42" fill="#fef3c7"/>' : ''}
            <text x="108" y="${textY}" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="12.5" font-weight="${isTargetRow ? 'bold' : 'normal'}" fill="${isTargetRow ? '#92400e' : '#0f172a'}">${escapeXmlText(rowLabels[idx])}</text>
            <text x="249" y="${textY}" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="13" font-weight="bold" fill="${isTargetRow ? '#b45309' : '#1d4ed8'}">${escapeXmlText(vals[idx])}</text>
            <text x="401" y="${textY}" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="11.5" font-weight="${isTargetRow || (question.type === 'ESAY' && idx === 3) ? 'bold' : 'normal'}" fill="${isTargetRow ? '#92400e' : '#475569'}">${escapeXmlText(statusLabels[idx])}</text>
          `;
        })
        .join('')}
    `,
  };
}

function normalizeMathAscii(text: string): string {
  return String(text || '')
    .replace(/[−–—]/g, '-')
    .replace(/,/g, '.')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3');
}

function chooseNiceStep(span: number, targetTicks = 8, preferUnit = false): number {
  const safeSpan = Math.max(2, span);
  if (preferUnit && safeSpan <= 13) return 1;
  const rawStep = safeSpan / Math.max(2, targetTicks);
  const mag = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const norm = rawStep / mag;
  if (norm <= 1.2) return 1 * mag;
  if (norm <= 2.3) return 2 * mag;
  if (norm <= 5.5) return 5 * mag;
  return 10 * mag;
}

function formatAxisNum(val: number): string {
  const rounded = Math.abs(val) < 1e-9 ? 0 : Math.round(val * 100) / 100;
  return String(rounded).replace('.', ',');
}

function extractFormulaBadgeText(rawText: string): string {
  const m = String(rawText || '').match(/(?:f\s*\(\s*x\s*\)|y)\s*=\s*[^.,;?!\n]{2,28}/i);
  if (!m) return '';
  return m[0].replace(/\s+/g, ' ').trim();
}

interface GraphPoint {
  x: number;
  y: number;
  label?: string;
  isTarget?: boolean;
  badge?: string;
}

function parseQuadraticFn(rawText: string): ((x: number) => number) | null {
  const clean = normalizeMathAscii(rawText)
    .replace(/\s+/g, ' ')
    .replace(/f\s*\(\s*x\s*\)|y/gi, (m) => m.toLowerCase());

  // Pattern 1: vertex form (f(x)|y) = a(x - h)^2 + k
  const vertexMatch = clean.match(
    /(?:f\s*\(\s*x\s*\)|y)\s*=\s*([+-]?\d*(?:\.\d+)?)?\s*\*?\s*\(\s*x\s*([+-]\s*\d+(?:\.\d+)?)\s*\)\s*\^2(?:\s*([+-]\s*\d+(?:\.\d+)?))?/i
  );
  if (vertexMatch) {
    const aStr = (vertexMatch[1] || '').trim();
    const a = aStr === '' || aStr === '+' ? 1 : aStr === '-' ? -1 : Number(aStr);
    const hShift = Number((vertexMatch[2] || '0').replace(/\s+/g, ''));
    const h = -hShift;
    const k = vertexMatch[3] ? Number(vertexMatch[3].replace(/\s+/g, '')) : 0;
    if (Number.isFinite(a) && a !== 0 && Number.isFinite(h) && Number.isFinite(k)) {
      return (x: number) => a * (x - h) * (x - h) + k;
    }
  }

  // Pattern 2: standard form ax^2 + bx + c
  const stdMatch = clean.match(
    /(?:f\s*\(\s*x\s*\)|y)\s*=\s*([+-]?\s*\d*(?:\.\d+)?)?\s*\*?\s*x\^2(?:\s*([+-]\s*\d*(?:\.\d+)?)\s*\*?\s*x)?(?:\s*([+-]\s*\d+(?:\.\d+)?))?/i
  );
  if (stdMatch) {
    const aRaw = (stdMatch[1] || '').replace(/\s+/g, '');
    const a = aRaw === '' || aRaw === '+' ? 1 : aRaw === '-' ? -1 : Number(aRaw);
    let b = 0;
    if (stdMatch[2] !== undefined) {
      const bRaw = stdMatch[2].replace(/\s+/g, '');
      b = bRaw === '' || bRaw === '+' ? 1 : bRaw === '-' ? -1 : Number(bRaw);
    }
    const c = stdMatch[3] ? Number(stdMatch[3].replace(/\s+/g, '')) : 0;
    if (Number.isFinite(a) && a !== 0 && Number.isFinite(b) && Number.isFinite(c)) {
      return (x: number) => a * x * x + b * x + c;
    }
  }

  return null;
}

function parseLinearFn(rawText: string): ((x: number) => number) | null {
  const clean = normalizeMathAscii(rawText).replace(/\s+/g, ' ');
  // Ensure not quadratic
  if (/x\^2/i.test(clean)) return null;

  // y = mx + c or f(x) = mx + c
  const linMatch = clean.match(
    /(?:f\s*\(\s*x\s*\)|y)\s*=\s*([+-]?\s*\d*(?:\.\d+)?)\s*\*?\s*x(?:\s*([+-]\s*\d+(?:\.\d+)?))?/i
  );
  if (linMatch) {
    const mRaw = (linMatch[1] || '').replace(/\s+/g, '');
    const m = mRaw === '' || mRaw === '+' ? 1 : mRaw === '-' ? -1 : Number(mRaw);
    const c = linMatch[2] ? Number(linMatch[2].replace(/\s+/g, '')) : 0;
    if (Number.isFinite(m) && Number.isFinite(c)) {
      return (x: number) => m * x + c;
    }
  }

  // ax + by = c
  const stdLine = clean.match(
    /([+-]?\d*(?:\.\d+)?)\s*x\s*([+-]\s*\d*(?:\.\d+)?)\s*y\s*=\s*([+-]?\d+(?:\.\d+)?)/i
  );
  if (stdLine) {
    const aRaw = stdLine[1].replace(/\s+/g, '');
    const bRaw = stdLine[2].replace(/\s+/g, '');
    const a = aRaw === '' || aRaw === '+' ? 1 : aRaw === '-' ? -1 : Number(aRaw);
    const b = bRaw === '' || bRaw === '+' ? 1 : bRaw === '-' ? -1 : Number(bRaw);
    const c = Number(stdLine[3]);
    if (Number.isFinite(a) && Number.isFinite(b) && b !== 0 && Number.isFinite(c)) {
      return (x: number) => (c - a * x) / b;
    }
  }

  return null;
}

function parseExplicitGraphPoints(
  question: QuestionItem,
  fnEval: ((x: number) => number) | null
): GraphPoint[] {
  const stemAndInd = `${question.indikator || ''} ${question.rumusanSoal || ''}`;
  const fullText = getQuestionTextBundle(question);
  const cleanStem = stemAndInd.replace(/[−–—]/g, '-');
  const cleanFull = fullText.replace(/[−–—]/g, '-');
  const points: GraphPoint[] = [];
  const seen = new Set<string>();

  const pushPoint = (pt: GraphPoint) => {
    const key = `${Math.round(pt.x * 100)}_${Math.round(pt.y * 100)}_${pt.isTarget ? '1' : '0'}`;
    if (!seen.has(key) && Number.isFinite(pt.x) && Number.isFinite(pt.y)) {
      seen.add(key);
      points.push(pt);
    }
  };

  // Match explicit (x, y) coordinates from indicator & stem first (keep decimals using comma-space separator)
  const exactRegex = /(?:[A-Z]\s*)?\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)/g;
  for (const m of cleanStem.matchAll(exactRegex)) {
    const x = Number(m[1]);
    const y = Number(m[2]);
    pushPoint({ x, y, label: `(${formatAxisNum(x)}, ${formatAxisNum(y)})` });
  }

  // Match unknown coordinate like P(6, ?) or (3, ?) or (?, 8)
  const unknownYMatch = cleanStem.match(/([A-Z])?\s*\(\s*(-?\d+(?:\.\d+)?)\s*,\s*\?\s*\)/);
  if (unknownYMatch) {
    const xKnown = Number(unknownYMatch[2]);
    const prefix = unknownYMatch[1] || 'P';
    const ansNumMatch = String(question.kunciSingkat || '').replace(/[−–—]/g, '-').match(/-?\d+(?:\.\d+)?/);
    let yResolved = fnEval ? fnEval(xKnown) : NaN;
    if (!Number.isFinite(yResolved) && ansNumMatch) {
      yResolved = Number(ansNumMatch[0]);
    }
    if (!Number.isFinite(yResolved) && points.length >= 2) {
      const p0 = points[0];
      const p1 = points[1];
      if (p1.x !== p0.x) {
        const slope = (p1.y - p0.y) / (p1.x - p0.x);
        yResolved = p0.y + slope * (xKnown - p0.x);
      }
    }
    if (Number.isFinite(yResolved)) {
      pushPoint({
        x: xKnown,
        y: yResolved,
        label: `${prefix}(${formatAxisNum(xKnown)}, ?)`,
        isTarget: true,
      });
    }
  }

  const unknownXMatch = cleanStem.match(/([A-Z])?\s*\(\s*\?\s*,\s*(-?\d+(?:\.\d+)?)\s*\)/);
  if (unknownXMatch) {
    const yKnown = Number(unknownXMatch[2]);
    const prefix = unknownXMatch[1] || 'P';
    const ansNumMatch = String(question.kunciSingkat || '').replace(/[−–—]/g, '-').match(/-?\d+(?:\.\d+)?/);
    const xResolved = ansNumMatch ? Number(ansNumMatch[0]) : 0;
    pushPoint({
      x: xResolved,
      y: yKnown,
      label: `${prefix}(?, ${formatAxisNum(yKnown)})`,
      isTarget: true,
    });
  }

  // If no coordinates in stem/indicator, inspect pembahasan / opsiPg
  if (points.length === 0) {
    for (const m of cleanFull.matchAll(exactRegex)) {
      const x = Number(m[1]);
      const y = Number(m[2]);
      pushPoint({ x, y, label: `(${formatAxisNum(x)}, ${formatAxisNum(y)})` });
      if (points.length >= 4) break;
    }
  }

  return points;
}

export function hasPreciseLocalGraphSpec(question: QuestionItem): boolean {
  const kind = detectVisualKind(question.indikator, question.rumusanSoal, question.materi);
  if (kind !== 'grafik') return false;
  const fullText = getQuestionTextBundle(question);
  if (/diagram batang|histogram/i.test(fullText)) {
    const labeled = `${question.indikator || ''} ${question.rumusanSoal || ''}`.match(
      /([A-Za-z0-9/.\-]+)\s*[:=→]\s*(\d+(?:[.,]\d+)?)/g
    );
    const nums = (fullText.match(/\b\d+(?:[.,]\d+)?\b/g) || []).filter(
      (n) => Number(n.replace(',', '.')) !== question.nomor
    );
    return (labeled?.length || 0) >= 3 || nums.length >= 3;
  }
  const quad = parseQuadraticFn(fullText);
  const lin = !quad ? parseLinearFn(fullText) : null;
  if (quad || lin) return true;
  const pts = parseExplicitGraphPoints(question, null);
  return pts.length >= 2;
}

function buildGraphContentSvg(question: QuestionItem, topicText: string): {
  inner: string;
  deskripsi: string;
} {
  const fullText = getQuestionTextBundle(question);
  const lower = fullText.toLowerCase();
  const isShort = question.type === 'JAWABAN_SINGKAT';
  const isMatching = question.type === 'MENJODOHKAN';
  const isBar = /diagram batang|histogram/i.test(lower);
  const isParabola = /kuadrat|parabola|titik balik|puncak|maksimum|minimum|x²|x\^2/i.test(lower);
  const isTrig = /sinus|kosinus|\bsin\s*x|\bcos\s*x/i.test(lower);
  const isExp = /eksponen|2\^x|2ˣ|a\^x|aˣ|logaritma/i.test(lower);
  const isKinematics = /kecepatan|v-t|jarak|s-t|\bt\s*\(s\)|\bv\s*\(m\/s\)/i.test(lower);

  // 1a. Garis Bilangan (Number Line)
  if (/garis bilangan/i.test(lower)) {
    const nums = (fullText.match(/-?\d+/g) || [])
      .map((n) => Number(n))
      .filter((n) => Number.isFinite(n) && Math.abs(n) <= 20 && n !== question.nomor);
    const minTick = Math.min(-5, ...(nums.length ? nums : [-5]));
    const maxTick = Math.max(5, ...(nums.length ? nums : [5]));
    const span = Math.max(10, maxTick - minTick);
    const step = span > 16 ? 2 : 1;
    const xStart = 52;
    const xEnd = 468;
    const axisY = 186;
    const toPx = (v: number) => xStart + ((v - minTick) / span) * (xEnd - xStart);
    const ticks: string[] = [];
    for (let v = minTick; v <= maxTick; v += step) {
      const px = toPx(v);
      ticks.push(`
        <line x1="${px.toFixed(1)}" y1="${axisY - 7}" x2="${px.toFixed(1)}" y2="${axisY + 7}" stroke="${v === 0 ? '#dc2626' : '#0f172a'}" stroke-width="${v === 0 ? 2.4 : 1.5}"/>
        <text x="${px.toFixed(1)}" y="${axisY + 24}" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="11" font-weight="${v === 0 ? 'bold' : 'normal'}" fill="${v === 0 ? '#dc2626' : '#0f172a'}">${v}</text>
      `);
    }
    const pA = nums[0] ?? -3;
    const pB = nums[1] ?? 4;
    const pxA = toPx(pA);
    const pxB = toPx(pB);
    return {
      deskripsi: `Garis bilangan berskala lengkap dengan titik pusat 0 untuk soal nomor ${question.nomor}.`,
      inner: `
        <line x1="${xStart - 16}" y1="${axisY}" x2="${xEnd + 16}" y2="${axisY}" stroke="#0f172a" stroke-width="2.4"/>
        <polygon points="${xEnd + 22},${axisY} ${xEnd + 11},${axisY - 5} ${xEnd + 11},${axisY + 5}" fill="#0f172a"/>
        <polygon points="${xStart - 22},${axisY} ${xStart - 11},${axisY - 5} ${xStart - 11},${axisY + 5}" fill="#0f172a"/>
        ${ticks.join('')}
        <path d="M ${pxA.toFixed(1)} ${axisY - 8} Q ${((pxA + pxB) / 2).toFixed(1)} 104 ${pxB.toFixed(1)} ${axisY - 12}" fill="none" stroke="#2563eb" stroke-width="2.5" stroke-dasharray="5 3"/>
        <circle cx="${pxA.toFixed(1)}" cy="${axisY}" r="5.5" fill="#1d4ed8"/>
        <circle cx="${pxB.toFixed(1)}" cy="${axisY}" r="5.5" fill="${isShort ? '#f59e0b' : '#059669'}"/>
        <text x="${pxB.toFixed(1)}" y="148" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="12" font-weight="bold" fill="${isShort ? '#b45309' : '#065f46'}">${isShort ? '?' : pB}</text>
      `,
    };
  }

  // 1b. Diagram Lingkaran (Pie Chart)
  if (/diagram lingkaran/i.test(lower)) {
    const labeledPairs = Array.from(
      `${question.indikator || ''} ${question.rumusanSoal || ''}`.matchAll(
        /([A-Za-z0-9/.\-]+)\s*[:=→]?\s*(\d+(?:[.,]\d+)?)\s*(%|°)?/g
      )
    )
      .map((m) => ({
        cat: truncateLabel(m[1], 12),
        val: Number(m[2].replace(',', '.')),
        unit: m[3] || '%',
      }))
      .filter((p) => Number.isFinite(p.val) && p.val > 0 && p.val <= 360 && p.cat.length >= 2 && !/soal|nomor|no/i.test(p.cat))
      .slice(0, 5);

    const slices =
      labeledPairs.length >= 2
        ? labeledPairs
        : [
            { cat: 'Kategori A', val: 40, unit: '%' },
            { cat: 'Kategori B', val: 25, unit: '%' },
            { cat: 'Kategori C', val: 20, unit: '%' },
            { cat: 'Kategori D', val: 15, unit: '%' },
          ];
    const totalVal = slices.reduce((acc, s) => acc + s.val, 0) || 100;
    const palette = ['#2563eb', '#059669', '#d97706', '#7c3aed', '#dc2626'];
    const cx = 175;
    const cy = 176;
    const r = 90;
    let startAngle = -Math.PI / 2;
    const wedgesSvg: string[] = [];
    const legendSvg: string[] = [];

    slices.forEach((s, idx) => {
      const angle = (s.val / totalVal) * Math.PI * 2;
      const endAngle = startAngle + angle;
      const x1 = cx + r * Math.cos(startAngle);
      const y1 = cy + r * Math.sin(startAngle);
      const x2 = cx + r * Math.cos(endAngle);
      const y2 = cy + r * Math.sin(endAngle);
      const largeArc = angle > Math.PI ? 1 : 0;
      const mid = startAngle + angle / 2;
      const lx = cx + r * 0.62 * Math.cos(mid);
      const ly = cy + r * 0.62 * Math.sin(mid);
      const col = palette[idx % palette.length];
      const isLastShort = isShort && idx === slices.length - 1;

      wedgesSvg.push(`
        <path d="M ${cx} ${cy} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z" fill="${col}" stroke="#ffffff" stroke-width="2"/>
        <text x="${lx.toFixed(1)}" y="${(ly + 4).toFixed(1)}" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="11" font-weight="bold" fill="#ffffff">${isLastShort ? '?' : `${formatAxisNum(s.val)}${s.unit}`}</text>
      `);
      const legY = 104 + idx * 34;
      legendSvg.push(`
        <rect x="308" y="${legY}" width="14" height="14" rx="3" fill="${col}"/>
        <text x="330" y="${legY + 11.5}" font-family="DejaVu Sans, sans-serif" font-size="11.5" font-weight="bold" fill="#1e293b">${escapeXmlText(s.cat)}: ${isLastShort ? '?' : `${formatAxisNum(s.val)}${s.unit}`}</text>
      `);
      startAngle = endAngle;
    });

    return {
      deskripsi: `Diagram lingkaran (${slices.map((s) => `${s.cat} ${s.val}${s.unit}`).join(', ')}) untuk soal nomor ${question.nomor}.`,
      inner: `${wedgesSvg.join('')}${legendSvg.join('')}`,
    };
  }

  // 1c. Diagram Batang / Histogram / Diagram Garis (berawal dari angka 0 pada sumbu Y dengan skala numerik lengkap)
  const isLineChart = /diagram garis/i.test(lower);
  if (isBar || isLineChart) {
    const labeledPairs = Array.from(
      `${question.indikator || ''} ${question.rumusanSoal || ''}`.matchAll(
        /([A-Za-z0-9/.\-]+)\s*[:=→]\s*(\d+(?:[.,]\d+)?)/g
      )
    )
      .map((m) => ({ cat: truncateLabel(m[1], 10), val: Number(m[2].replace(',', '.')) }))
      .filter((p) => Number.isFinite(p.val) && p.val > 0 && p.val !== question.nomor)
      .slice(0, 6);

    const nums = (fullText.match(/\b\d+(?:[.,]\d+)?\b/g) || [])
      .map((n) => Number(n.replace(',', '.')))
      .filter((n) => n > 0 && n <= 500 && n !== question.nomor)
      .slice(0, 5);

    const barData =
      labeledPairs.length >= 3
        ? labeledPairs
        : (nums.length >= 3 ? nums : [10, 18, 25, 15]).map((val, idx) => ({
            cat: `Data ${idx + 1}`,
            val,
          }));

    const rawMax = Math.max(...barData.map((d) => d.val), 5);
    const stepY = chooseNiceStep(rawMax, 5);
    const yMax = Math.ceil((rawMax * 1.15) / stepY) * stepY;

    const plotLeft = 78;
    const plotRight = 468;
    const plotTop = 64;
    const plotBottom = 256;
    const plotW = plotRight - plotLeft;
    const plotH = plotBottom - plotTop;

    const yTicksSvg: string[] = [];
    for (let yv = 0; yv <= yMax + 1e-9; yv += stepY) {
      const py = plotBottom - (yv / yMax) * plotH;
      yTicksSvg.push(`
        <line x1="${plotLeft}" y1="${py.toFixed(1)}" x2="${plotRight}" y2="${py.toFixed(1)}" stroke="${yv === 0 ? '#0f172a' : '#e2e8f0'}" stroke-width="${yv === 0 ? 2 : 1}" ${yv === 0 ? '' : 'stroke-dasharray="3 3"'}/>
        <line x1="${plotLeft - 5}" y1="${py.toFixed(1)}" x2="${plotLeft}" y2="${py.toFixed(1)}" stroke="#0f172a" stroke-width="1.5"/>
        <text x="${plotLeft - 9}" y="${(py + 4).toFixed(1)}" text-anchor="end" font-family="DejaVu Sans, sans-serif" font-size="10.5" font-weight="${yv === 0 ? 'bold' : 'normal'}" fill="#0f172a">${escapeXmlText(formatAxisNum(yv))}</text>
      `);
    }

    const slotW = plotW / barData.length;
    const barW = Math.min(48, Math.max(24, slotW * 0.54));

    if (isLineChart && !isBar) {
      const pts = barData.map((item, idx) => ({
        cx: plotLeft + slotW * (idx + 0.5),
        cy: plotBottom - Math.max(4, (item.val / yMax) * plotH),
        item,
        isLastTarget: isShort && idx === barData.length - 1,
      }));
      const pathD = pts
        .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.cx.toFixed(1)} ${p.cy.toFixed(1)}`)
        .join(' ');
      const pointsSvg = pts
        .map(
          (p) => `
            <line x1="${p.cx.toFixed(1)}" y1="${p.cy.toFixed(1)}" x2="${p.cx.toFixed(1)}" y2="${plotBottom}" stroke="#cbd5e1" stroke-width="1.2" stroke-dasharray="3 3"/>
            <circle cx="${p.cx.toFixed(1)}" cy="${p.cy.toFixed(1)}" r="5.5" fill="${p.isLastTarget ? '#f59e0b' : '#2563eb'}" stroke="#ffffff" stroke-width="2"/>
            <text x="${p.cx.toFixed(1)}" y="${(p.cy - 10).toFixed(1)}" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="11" font-weight="bold" fill="${p.isLastTarget ? '#b45309' : '#0f172a'}">${p.isLastTarget ? '?' : escapeXmlText(formatAxisNum(p.item.val))}</text>
            <text x="${p.cx.toFixed(1)}" y="${plotBottom + 18}" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="10.5" font-weight="bold" fill="#334155">${escapeXmlText(p.item.cat)}</text>
          `
        )
        .join('');
      return {
        deskripsi: `Diagram garis berskala mulai dari 0 (${barData.map((b) => `${b.cat}=${b.val}`).join(', ')}) materi ${topicText} untuk soal nomor ${question.nomor}.`,
        inner: `
          ${yTicksSvg.join('')}
          <line x1="${plotLeft}" y1="${plotTop - 8}" x2="${plotLeft}" y2="${plotBottom + 6}" stroke="#0f172a" stroke-width="2"/>
          <polygon points="${plotLeft},${plotTop - 12} ${plotLeft - 4},${plotTop - 3} ${plotLeft + 4},${plotTop - 3}" fill="#0f172a"/>
          <path d="${pathD}" fill="none" stroke="#2563eb" stroke-width="3"/>
          ${pointsSvg}
        `,
      };
    }

    const barsSvg = barData
      .map((item, idx) => {
        const h = Math.max(4, (item.val / yMax) * plotH);
        const cx = plotLeft + slotW * (idx + 0.5);
        const bx = cx - barW / 2;
        const by = plotBottom - h;
        const isLastTarget = isShort && idx === barData.length - 1;
        return `
          <rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="3" fill="${isLastTarget ? '#f59e0b' : '#2563eb'}"/>
          <text x="${cx.toFixed(1)}" y="${(by - 6).toFixed(1)}" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="11.5" font-weight="bold" fill="${isLastTarget ? '#b45309' : '#0f172a'}">${isLastTarget ? '?' : escapeXmlText(formatAxisNum(item.val))}</text>
          <text x="${cx.toFixed(1)}" y="${plotBottom + 18}" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="10.5" font-weight="bold" fill="#334155">${escapeXmlText(item.cat)}</text>
        `;
      })
      .join('');

    return {
      deskripsi: `Diagram batang berskala mulai dari 0 (${barData.map((b) => `${b.cat}=${b.val}`).join(', ')}) materi ${topicText} untuk soal nomor ${question.nomor}.`,
      inner: `
        ${yTicksSvg.join('')}
        <line x1="${plotLeft}" y1="${plotTop - 8}" x2="${plotLeft}" y2="${plotBottom + 6}" stroke="#0f172a" stroke-width="2"/>
        <polygon points="${plotLeft},${plotTop - 12} ${plotLeft - 4},${plotTop - 3} ${plotLeft + 4},${plotTop - 3}" fill="#0f172a"/>
        <text x="${plotLeft - 10}" y="${plotTop - 10}" text-anchor="end" font-family="DejaVu Sans, sans-serif" font-size="11" font-weight="bold" fill="#0f172a">Nilai</text>
        ${barsSvg}
      `,
    };
  }

  // 2. Grafik Koordinat Kartesius / Fungsi / Garis / Parabola / Kinematika (dengan angka lengkap mulai dari 0)
  const quadFn = parseQuadraticFn(fullText);
  const linFn = !quadFn ? parseLinearFn(fullText) : null;
  const activeFn = quadFn || linFn;
  const parsedPts = parseExplicitGraphPoints(question, activeFn);

  const wantsCenterZeroExplicit =
    /titik tengah\s*0|pusat\s*\(0\s*,\s*0\)|pusat\s*0|4\s*kuadran|kuadran|kartesius|negatif/i.test(
      lower
    );

  // Tentukan apakah grafik murni kuadran I non-negatif (khusus kinematika t >= 0 atau seluruh angka positif tanpa kata tengah/negatif)
  const hasNegativeData =
    parsedPts.some((p) => p.x < 0 || p.y < 0) ||
    /-\d+/.test(normalizeMathAscii(`${question.indikator || ''} ${question.rumusanSoal || ''}`));

  const useFirstQuadrantOnly =
    isKinematics && !wantsCenterZeroExplicit && !hasNegativeData && !isParabola;

  const matchingPairs = isMatching ? getMatchingItems(question) : [];

  // Kumpulkan titik yang akan diplot & tentukan batas sumbu X, Y
  let plotPoints: GraphPoint[] = [...parsedPts];

  if (isMatching && plotPoints.length < matchingPairs.length) {
    const defaultMatchingCoords: GraphPoint[] = [
      { x: -3, y: -2, badge: '1' },
      { x: -1, y: 2, badge: '2' },
      { x: 2, y: 1, badge: '3' },
      { x: 4, y: 3, badge: '4' },
    ];
    plotPoints = matchingPairs.map((m, idx) => {
      const existing = parsedPts[idx];
      if (existing) return { ...existing, badge: String(idx + 1) };
      const def = defaultMatchingCoords[idx] || { x: idx + 1, y: idx + 1 };
      return { ...def, badge: String(idx + 1), label: `(${def.x}, ${def.y})` };
    });
  } else if (plotPoints.length === 0) {
    if (isKinematics) {
      plotPoints = [
        { x: 0, y: 0, label: '(0, 0)' },
        { x: 4, y: 8, label: '(4, 8)' },
        { x: 8, y: 8, label: '(8, 8)' },
        { x: 10, y: 12, label: isShort ? 'P(10, ?)' : '(10, 12)', isTarget: isShort },
      ];
    } else if (quadFn) {
      // Cari titik sampel di sekitar vertex parabola
      let bestX = 0;
      let minAbsDiff = Infinity;
      for (let tx = -10; tx <= 10; tx += 0.5) {
        const slope = Math.abs(quadFn(tx + 0.01) - quadFn(tx - 0.01));
        if (slope < minAbsDiff) {
          minAbsDiff = slope;
          bestX = Math.round(tx * 2) / 2;
        }
      }
      const vy = quadFn(bestX);
      plotPoints = [
        { x: bestX - 2, y: quadFn(bestX - 2), label: `(${formatAxisNum(bestX - 2)}, ${formatAxisNum(quadFn(bestX - 2))})` },
        {
          x: bestX,
          y: vy,
          label: isShort ? `P(${formatAxisNum(bestX)}, ?)` : `P(${formatAxisNum(bestX)}, ${formatAxisNum(vy)})`,
          isTarget: isShort,
        },
        { x: bestX + 2, y: quadFn(bestX + 2), label: `(${formatAxisNum(bestX + 2)}, ${formatAxisNum(quadFn(bestX + 2))})` },
      ];
    } else if (linFn) {
      plotPoints = [
        { x: -2, y: linFn(-2), label: `(-2, ${formatAxisNum(linFn(-2))})` },
        { x: 0, y: linFn(0), label: `(0, ${formatAxisNum(linFn(0))})` },
        { x: 2, y: linFn(2), label: isShort ? `P(2, ?)` : `(2, ${formatAxisNum(linFn(2))})`, isTarget: isShort },
      ];
    } else if (isParabola) {
      const opensDown = /-\s*x²|maksimum|lemparan|peluru|ketinggian/i.test(lower);
      plotPoints = opensDown
        ? [
            { x: -2, y: 0, label: '(-2, 0)' },
            { x: 0, y: 4, label: isShort ? 'P(0, ?)' : 'P(0, 4)', isTarget: isShort },
            { x: 2, y: 0, label: '(2, 0)' },
          ]
        : [
            { x: -2, y: 0, label: '(-2, 0)' },
            { x: 0, y: -4, label: isShort ? 'P(0, ?)' : 'P(0, -4)', isTarget: isShort },
            { x: 2, y: 0, label: '(2, 0)' },
          ];
    } else if (isExp) {
      plotPoints = [
        { x: -1, y: 0.5, label: '(-1, 0,5)' },
        { x: 0, y: 1, label: '(0, 1)' },
        { x: 1, y: 2, label: '(1, 2)' },
        { x: 2, y: 4, label: isShort ? 'P(2, ?)' : '(2, 4)', isTarget: isShort },
      ];
    } else if (isTrig) {
      plotPoints = [
        { x: -2, y: 0, label: '(-180°, 0)' },
        { x: -1, y: -1, label: '(-90°, -1)' },
        { x: 0, y: 0, label: '(0, 0)' },
        { x: 1, y: 1, label: '(90°, 1)' },
        { x: 2, y: 0, label: '(180°, 0)' },
      ];
    } else {
      plotPoints = [
        { x: -2, y: -2, label: '(-2, -2)' },
        { x: 1, y: 1, label: '(1, 1)' },
        { x: 3, y: 3, label: isShort ? 'P(3, ?)' : '(3, 3)', isTarget: isShort },
      ];
    }
  }

  // Tambahkan titik target yang ditanyakan pada soal (misal "saat x = 2", "titik puncak", atau "titik potong sumbu X")
  // sehingga garis bantu putus-putus langsung mengarahkan siswa ke angka jawaban di sumbu X dan Y
  const pushUniquePoint = (pt: GraphPoint) => {
    const existingIdx = plotPoints.findIndex(
      (p) => Math.abs(p.x - pt.x) < 1e-6 && Math.abs(p.y - pt.y) < 1e-6
    );
    if (!Number.isFinite(pt.x) || !Number.isFinite(pt.y)) return;
    if (existingIdx >= 0) {
      if (pt.isTarget && !plotPoints[existingIdx].badge) {
        plotPoints[existingIdx] = {
          ...plotPoints[existingIdx],
          isTarget: true,
          label: pt.label || plotPoints[existingIdx].label,
        };
      }
      return;
    }
    plotPoints.push(pt);
  };

  if (activeFn && !isMatching) {
    const queryXMatch = normalizeMathAscii(`${question.indikator || ''} ${question.rumusanSoal || ''}`).match(
      /(?:saat|ketika|untuk|pada|jika|di)\s+(?:titik\s+)?x\s*=\s*(-?\d+(?:\.\d+)?)/i
    );
    if (queryXMatch) {
      const qx = Number(queryXMatch[1]);
      const qy = activeFn(qx);
      if (Number.isFinite(qy)) {
        const asksValue = /nilai\s+(?:y|fungsi|f\(x\))|tentukan\s+(?:nilai\s+)?y|berapakah\s+y/i.test(lower);
        pushUniquePoint({
          x: qx,
          y: qy,
          label: isShort ? `P(${formatAxisNum(qx)}, ?)` : asksValue ? `Titik x = ${formatAxisNum(qx)}` : `(${formatAxisNum(qx)}, ${formatAxisNum(qy)})`,
          isTarget: true,
        });
      }
    }
  }

  if (quadFn && !isMatching) {
    let bestVx = 0;
    let minSlope = Infinity;
    for (let tx = -12; tx <= 12; tx += 0.25) {
      const s = Math.abs(quadFn(tx + 0.01) - quadFn(tx - 0.01));
      if (s < minSlope) {
        minSlope = s;
        bestVx = Math.round(tx * 4) / 4;
      }
    }
    const vy = quadFn(bestVx);
    if (Number.isFinite(vy)) {
      const asksVertex = /titik\s+puncak|titik\s+balik|nilai\s+(?:maksimum|minimum)/i.test(lower);
      if (asksVertex) {
        pushUniquePoint({
          x: bestVx,
          y: vy,
          label: isShort ? `P(${formatAxisNum(bestVx)}, ?)` : 'Titik Puncak P',
          isTarget: true,
        });
      }
    }
  }

  // Pastikan titik puncak parabola maupun rentang eksplisit pada perintah soal ikut terakomodasi dalam skala sumbu
  const extraRangeXs: number[] = [];
  const extraRangeYs: number[] = [];
  if (quadFn) {
    let bestVx = 0;
    let minSlope = Infinity;
    for (let tx = -12; tx <= 12; tx += 0.25) {
      const s = Math.abs(quadFn(tx + 0.01) - quadFn(tx - 0.01));
      if (s < minSlope) {
        minSlope = s;
        bestVx = tx;
      }
    }
    const vy = quadFn(bestVx);
    if (Number.isFinite(vy)) {
      extraRangeXs.push(bestVx);
      extraRangeYs.push(vy);
    }
    const y0 = quadFn(0);
    if (Number.isFinite(y0)) extraRangeYs.push(y0);
  }
  const explicitRangeMatches = Array.from(
    normalizeMathAscii(`${question.indikator || ''} ${question.rumusanSoal || ''}`).matchAll(
      /(?:dari|rentang|interval)\s*(-?\d+)\s*(?:sampai|hingga|s\.?d\.?|ke)\s*(-?\d+)/gi
    )
  );
  for (const m of explicitRangeMatches) {
    extraRangeXs.push(Number(m[1]), Number(m[2]));
  }

  // Hitung rentang koordinat dunia nyata agar titik 0 selalu berada di tengah (untuk grafik 4 kuadran) atau di sudut (untuk kinematika murni)
  const xs = [...plotPoints.map((p) => p.x), ...extraRangeXs];
  const ys = [...plotPoints.map((p) => p.y), ...extraRangeYs];
  const rawMaxAbsX = Math.max(3, ...xs.map((v) => Math.abs(v)));
  const rawMaxAbsY = Math.max(3, ...ys.map((v) => Math.abs(v)));

  let xMin: number;
  let xMax: number;
  let yMin: number;
  let yMax: number;

  if (useFirstQuadrantOnly) {
    const maxXVal = Math.max(5, ...xs);
    const maxYVal = Math.max(5, ...ys);
    const sx = chooseNiceStep(maxXVal, 6, true);
    const sy = chooseNiceStep(maxYVal, 6, true);
    xMin = 0;
    xMax = Math.ceil((maxXVal + sx * 0.5) / sx) * sx;
    yMin = 0;
    yMax = Math.ceil((maxYVal + sy * 0.5) / sy) * sy;
  } else {
    // Pusat di titik tengah (0, 0): sumbu simetris atau mencakup penuh di sekitar 0
    const preferUnitX = rawMaxAbsX <= 5;
    const preferUnitY = rawMaxAbsY <= 4;
    const stepXCand = chooseNiceStep(rawMaxAbsX * 2, 10, preferUnitX);
    const stepYCand = chooseNiceStep(rawMaxAbsY * 2, 8, preferUnitY);
    const halfX = Math.max(
      preferUnitX ? 4 : stepXCand * 3,
      Math.ceil((rawMaxAbsX + stepXCand * 0.5) / stepXCand) * stepXCand
    );
    const halfY = Math.max(
      preferUnitY ? 4 : stepYCand * 2,
      Math.ceil((rawMaxAbsY + stepYCand * 0.5) / stepYCand) * stepYCand
    );
    xMin = -halfX;
    xMax = halfX;
    yMin = -halfY;
    yMax = halfY;
  }

  const stepX = chooseNiceStep(xMax - xMin, useFirstQuadrantOnly ? 6 : 10, !useFirstQuadrantOnly && xMax - xMin <= 12);
  const stepY = chooseNiceStep(yMax - yMin, useFirstQuadrantOnly ? 6 : 8, !useFirstQuadrantOnly && yMax - yMin <= 10);

  const plotLeft = 56;
  const plotRight = 468;
  const plotTop = 58;
  const plotBottom = 286;
  const plotW = plotRight - plotLeft;
  const plotH = plotBottom - plotTop;

  const toPxX = (x: number) => plotLeft + ((x - xMin) / (xMax - xMin)) * plotW;
  const toPxY = (y: number) => plotBottom - ((y - yMin) / (yMax - yMin)) * plotH;

  const originX = toPxX(0);
  const originY = toPxY(0);

  // Kisi & skala angka pada sumbu X dan Y mulai dari 0 (plus pastikan setiap koordinat titik penting punya angka skala di sumbunya)
  const gridAndTicks: string[] = [];
  const xTickValues = new Set<number>();
  const yTickValues = new Set<number>();

  const startTickX = Math.ceil(xMin / stepX) * stepX;
  for (let xv = startTickX; xv <= xMax + 1e-9; xv += stepX) {
    const rx = Math.abs(xv) < 1e-9 ? 0 : Math.round(xv * 100) / 100;
    if (rx !== 0) xTickValues.add(rx);
  }
  const startTickY = Math.ceil(yMin / stepY) * stepY;
  for (let yv = startTickY; yv <= yMax + 1e-9; yv += stepY) {
    const ry = Math.abs(yv) < 1e-9 ? 0 : Math.round(yv * 100) / 100;
    if (ry !== 0) yTickValues.add(ry);
  }

  // Pastikan seluruh koordinat titik penting tampil di skala angka sumbu jika tidak terlalu berdekatan
  const renderedPxX: number[] = [originX];
  for (const xv of Array.from(xTickValues).sort((a, b) => a - b)) {
    const px = toPxX(xv);
    if (px < plotLeft + 8 || px > plotRight - 8) continue;
    renderedPxX.push(px);
    gridAndTicks.push(
      `<line x1="${px.toFixed(1)}" y1="${plotTop}" x2="${px.toFixed(1)}" y2="${plotBottom}" stroke="#e2e8f0" stroke-width="1"/>`
    );
    gridAndTicks.push(
      `<line x1="${px.toFixed(1)}" y1="${(originY - 4).toFixed(1)}" x2="${px.toFixed(1)}" y2="${(originY + 4).toFixed(1)}" stroke="#0f172a" stroke-width="1.5"/>`
    );
    const labelText = isTrig ? `${xv * 90}°` : formatAxisNum(xv);
    gridAndTicks.push(
      `<text x="${px.toFixed(1)}" y="${(originY + 16).toFixed(1)}" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="10" font-weight="bold" fill="#334155">${escapeXmlText(labelText)}</text>`
    );
  }

  for (const pt of plotPoints) {
    const rx = Math.round(pt.x * 100) / 100;
    if (rx !== 0 && !xTickValues.has(rx)) {
      const px = toPxX(rx);
      if (px >= plotLeft + 10 && px <= plotRight - 10 && renderedPxX.every((opx) => Math.abs(opx - px) >= 18)) {
        renderedPxX.push(px);
        gridAndTicks.push(
          `<line x1="${px.toFixed(1)}" y1="${(originY - 4).toFixed(1)}" x2="${px.toFixed(1)}" y2="${(originY + 4).toFixed(1)}" stroke="#b45309" stroke-width="1.6"/>`
        );
        gridAndTicks.push(
          `<text x="${px.toFixed(1)}" y="${(originY + 16).toFixed(1)}" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="10" font-weight="bold" fill="#b45309">${escapeXmlText(formatAxisNum(rx))}</text>`
        );
      }
    }
  }

  const renderedPxY: number[] = [originY];
  for (const yv of Array.from(yTickValues).sort((a, b) => a - b)) {
    const py = toPxY(yv);
    if (py < plotTop + 8 || py > plotBottom - 8) continue;
    renderedPxY.push(py);
    gridAndTicks.push(
      `<line x1="${plotLeft}" y1="${py.toFixed(1)}" x2="${plotRight}" y2="${py.toFixed(1)}" stroke="#e2e8f0" stroke-width="1"/>`
    );
    gridAndTicks.push(
      `<line x1="${(originX - 4).toFixed(1)}" y1="${py.toFixed(1)}" x2="${(originX + 4).toFixed(1)}" y2="${py.toFixed(1)}" stroke="#0f172a" stroke-width="1.5"/>`
    );
    gridAndTicks.push(
      `<text x="${(originX - 8).toFixed(1)}" y="${(py + 3.5).toFixed(1)}" text-anchor="end" font-family="DejaVu Sans, sans-serif" font-size="10" font-weight="bold" fill="#334155">${escapeXmlText(formatAxisNum(yv))}</text>`
    );
  }

  for (const pt of plotPoints) {
    const ry = Math.round(pt.y * 100) / 100;
    if (ry !== 0 && !yTickValues.has(ry)) {
      const py = toPxY(ry);
      if (py >= plotTop + 10 && py <= plotBottom - 10 && renderedPxY.every((opy) => Math.abs(opy - py) >= 14)) {
        renderedPxY.push(py);
        gridAndTicks.push(
          `<line x1="${(originX - 4).toFixed(1)}" y1="${py.toFixed(1)}" x2="${(originX + 4).toFixed(1)}" y2="${py.toFixed(1)}" stroke="#b45309" stroke-width="1.6"/>`
        );
        gridAndTicks.push(
          `<text x="${(originX - 8).toFixed(1)}" y="${(py + 3.5).toFixed(1)}" text-anchor="end" font-family="DejaVu Sans, sans-serif" font-size="10" font-weight="bold" fill="#b45309">${escapeXmlText(formatAxisNum(ry))}</text>`
        );
      }
    }
  }

  // Sumbu utama X dan Y + tanda panah + titik tengah 0 + badge rumus jika ada
  const xAxisLabel = isKinematics ? 't (s)' : 'x';
  const yAxisLabel = isKinematics ? 'v (m/s)' : 'y';
  const formulaBadge = extractFormulaBadgeText(`${question.indikator || ''} ${question.rumusanSoal || ''}`);
  const formulaBadgeSvg = formulaBadge
    ? `<rect x="292" y="62" width="170" height="20" rx="5" fill="#eff6ff" stroke="#93c5fd" stroke-width="1"/><text x="377" y="75.5" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="9.5" font-weight="bold" fill="#1e3a8a">${escapeXmlText(truncateLabel(formulaBadge, 26))}</text>`
    : '';

  const axesSvg = `
    <rect x="${plotLeft}" y="${plotTop}" width="${plotW}" height="${plotH}" fill="#f8fafc" fill-opacity="0.45" stroke="#cbd5e1" stroke-width="1"/>
    ${gridAndTicks.join('')}
    <line x1="${plotLeft}" y1="${originY.toFixed(1)}" x2="${plotRight}" y2="${originY.toFixed(1)}" stroke="#0f172a" stroke-width="2"/>
    <polygon points="${plotRight + 4},${originY.toFixed(1)} ${plotRight - 5},${(originY - 4).toFixed(1)} ${plotRight - 5},${(originY + 4).toFixed(1)}" fill="#0f172a"/>
    ${!useFirstQuadrantOnly ? `<polygon points="${plotLeft - 4},${originY.toFixed(1)} ${plotLeft + 5},${(originY - 4).toFixed(1)} ${plotLeft + 5},${(originY + 4).toFixed(1)}" fill="#0f172a"/>` : ''}
    <line x1="${originX.toFixed(1)}" y1="${plotTop}" x2="${originX.toFixed(1)}" y2="${plotBottom}" stroke="#0f172a" stroke-width="2"/>
    <polygon points="${originX.toFixed(1)},${plotTop - 4} ${(originX - 4).toFixed(1)},${plotTop + 5} ${(originX + 4).toFixed(1)},${plotTop + 5}" fill="#0f172a"/>
    ${!useFirstQuadrantOnly ? `<polygon points="${originX.toFixed(1)},${plotBottom + 4} ${(originX - 4).toFixed(1)},${plotBottom - 5} ${(originX + 4).toFixed(1)},${plotBottom - 5}" fill="#0f172a"/>` : ''}
    <circle cx="${originX.toFixed(1)}" cy="${originY.toFixed(1)}" r="3" fill="#0f172a"/>
    <text x="${(originX - 7).toFixed(1)}" y="${(originY + 14).toFixed(1)}" text-anchor="end" font-family="DejaVu Sans, sans-serif" font-size="11" font-weight="bold" fill="#b91c1c">0</text>
    <text x="${plotRight + 8}" y="${(originY + 4).toFixed(1)}" font-family="DejaVu Sans, sans-serif" font-size="12" font-weight="bold" fill="#0f172a">${escapeXmlText(xAxisLabel)}</text>
    <text x="${(originX + 8).toFixed(1)}" y="${plotTop + 10}" font-family="DejaVu Sans, sans-serif" font-size="12" font-weight="bold" fill="#0f172a">${escapeXmlText(yAxisLabel)}</text>
    ${formulaBadgeSvg}
  `;

  // Plot kurva / garis sesuai fungsi atau titik pada soal
  let curveSvg = '';
  const sampleEval: ((x: number) => number) | null = activeFn
    ? activeFn
    : isParabola && plotPoints.length >= 3
    ? (() => {
        // Fit parabola dari 3 titik jika tidak ada persamaan eksplisit
        const [p1, p2, p3] = plotPoints;
        const denom = (p1.x - p2.x) * (p1.x - p3.x) * (p2.x - p3.x);
        if (Math.abs(denom) < 1e-6) return null;
        const a = (p3.x * (p2.y - p1.y) + p2.x * (p1.y - p3.y) + p1.x * (p3.y - p2.y)) / denom;
        const b = (p3.x * p3.x * (p1.y - p2.y) + p2.x * p2.x * (p3.y - p1.y) + p1.x * p1.x * (p2.y - p3.y)) / denom;
        const c = (p2.x * p3.x * (p2.x - p3.x) * p1.y + p3.x * p1.x * (p3.x - p1.x) * p2.y + p1.x * p2.x * (p1.x - p2.x) * p3.y) / denom;
        return (x: number) => a * x * x + b * x + c;
      })()
    : isExp
    ? (x: number) => Math.pow(2, x)
    : isTrig
    ? (x: number) => Math.sin((x * Math.PI) / 2)
    : null;

  if (sampleEval) {
    const segPts: string[] = [];
    const steps = 64;
    for (let i = 0; i <= steps; i++) {
      const xv = xMin + (i / steps) * (xMax - xMin);
      const yv = sampleEval(xv);
      if (Number.isFinite(yv) && yv >= yMin - (yMax - yMin) * 0.12 && yv <= yMax + (yMax - yMin) * 0.12) {
        const clampedY = Math.max(yMin, Math.min(yMax, yv));
        const px = toPxX(xv).toFixed(1);
        const py = toPxY(clampedY).toFixed(1);
        segPts.push(`${segPts.length === 0 ? 'M' : 'L'} ${px} ${py}`);
      }
    }
    if (segPts.length >= 2) {
      curveSvg = `<path d="${segPts.join(' ')}" fill="none" stroke="#2563eb" stroke-width="3"/>`;
    }
  } else if (plotPoints.length >= 2) {
    const sorted = [...plotPoints].sort((a, b) => a.x - b.x);
    if (isKinematics || question.type === 'ESAY') {
      const d = sorted
        .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${toPxX(pt.x).toFixed(1)} ${toPxY(pt.y).toFixed(1)}`)
        .join(' ');
      curveSvg = `<path d="${d}" fill="none" stroke="#2563eb" stroke-width="3"/>`;
    } else if (!isMatching) {
      // Hubungkan titik secara linear dan perpanjang hingga tepi kotak plot jika kolinear
      const p0 = sorted[0];
      const p1 = sorted[sorted.length - 1];
      if (Math.abs(p1.x - p0.x) > 1e-6) {
        const m = (p1.y - p0.y) / (p1.x - p0.x);
        const c = p0.y - m * p0.x;
        const pts: string[] = [];
        for (let i = 0; i <= 24; i++) {
          const xv = xMin + (i / 24) * (xMax - xMin);
          const yv = m * xv + c;
          if (yv >= yMin && yv <= yMax) {
            pts.push(`${pts.length === 0 ? 'M' : 'L'} ${toPxX(xv).toFixed(1)} ${toPxY(yv).toFixed(1)}`);
          }
        }
        if (pts.length >= 2) {
          curveSvg = `<path d="${pts.join(' ')}" fill="none" stroke="#2563eb" stroke-width="2.8"/>`;
        }
      }
    }
  }

  // Gambar garis proyeksi putus-putus ke sumbu X & Y + titik + label koordinat (hindari tumpang tindih dengan angka skala sumbu)
  const pointsSvg = plotPoints
    .map((pt) => {
      const px = toPxX(pt.x);
      const py = toPxY(pt.y);
      const projStroke = pt.isTarget ? '#d97706' : '#94a3b8';
      const projWidth = pt.isTarget ? '1.8' : '1.2';
      const projX =
        pt.y !== 0
          ? `<line x1="${px.toFixed(1)}" y1="${py.toFixed(1)}" x2="${px.toFixed(1)}" y2="${originY.toFixed(1)}" stroke="${projStroke}" stroke-width="${projWidth}" stroke-dasharray="4 3"/>`
          : '';
      const projY =
        pt.x !== 0
          ? `<line x1="${px.toFixed(1)}" y1="${py.toFixed(1)}" x2="${originX.toFixed(1)}" y2="${py.toFixed(1)}" stroke="${projStroke}" stroke-width="${projWidth}" stroke-dasharray="4 3"/>`
          : '';

      // Jaga agar label titik pada sumbu X (y=0) selalu di atas sumbu X (bukan menimpa angka skala di bawah sumbu X)
      // dan titik pada sumbu Y (x=0) berada di kanan sumbu Y (bukan menimpa angka skala di kiri sumbu Y)
      const nearXAxis = Math.abs(py - originY) < 12;
      const nearYAxis = Math.abs(px - originX) < 16;
      const labelYOffset = nearXAxis ? -12 : py < plotTop + 34 ? 18 : -11;
      const labelXPos = nearYAxis ? px + 10 : px;
      const labelAnchor = nearYAxis
        ? 'start'
        : px > plotRight - 46
        ? 'end'
        : px < plotLeft + 46
        ? 'start'
        : 'middle';
      const labelText = pt.label || `(${formatAxisNum(pt.x)}, ${formatAxisNum(pt.y)})`;

      if (pt.badge) {
        return `
          ${projX}${projY}
          <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="10.5" fill="#1d4ed8" stroke="#ffffff" stroke-width="2"/>
          <text x="${px.toFixed(1)}" y="${(py + 4).toFixed(1)}" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="11" font-weight="bold" fill="#ffffff">${escapeXmlText(pt.badge)}</text>
          <text x="${labelXPos.toFixed(1)}" y="${(py + (nearXAxis ? -14 : py < plotTop + 28 ? 22 : -14)).toFixed(1)}" text-anchor="${labelAnchor}" font-family="DejaVu Sans, sans-serif" font-size="10" font-weight="bold" fill="#1e293b">${escapeXmlText(labelText)}</text>
        `;
      }

      return `
        ${projX}${projY}
        <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${pt.isTarget ? 7.5 : 5}" fill="${pt.isTarget ? '#f59e0b' : '#dc2626'}" stroke="${pt.isTarget ? '#b45309' : '#ffffff'}" stroke-width="2"/>
        <text x="${labelXPos.toFixed(1)}" y="${(py + labelYOffset).toFixed(1)}" text-anchor="${labelAnchor}" font-family="DejaVu Sans, sans-serif" font-size="10.5" font-weight="bold" fill="${pt.isTarget ? '#b45309' : '#0f172a'}">${escapeXmlText(labelText)}</text>
      `;
    })
    .join('');

  return {
    deskripsi: `Grafik koordinat terperinci berskala angka mulai dari ${useFirstQuadrantOnly ? 'sudut 0' : 'titik tengah 0 (0, 0)'} dengan titik ${plotPoints.map((p) => p.label || `(${p.x},${p.y})`).join(', ')} untuk soal nomor ${question.nomor}.`,
    inner: `
      ${axesSvg}
      ${curveSvg}
      ${pointsSvg}
    `,
  };
}

function buildMapContentSvg(question: QuestionItem, topicText: string): {
  inner: string;
  deskripsi: string;
} {
  const isShort = question.type === 'JAWABAN_SINGKAT';
  return {
    deskripsi: `Peta skematik wilayah materi ${topicText} untuk soal nomor ${question.nomor}.`,
    inner: `
      <rect x="46" y="64" width="428" height="214" rx="8" fill="#eff6ff" stroke="#1e3a8a" stroke-width="2"/>
      <path d="M 85 110 Q 150 85, 220 120 T 345 108 L 415 150 L 385 228 Q 270 245, 195 215 T 95 190 Z" fill="#dcfce7" stroke="#059669" stroke-width="2"/>
      <line x1="46" y1="170" x2="474" y2="170" stroke="#93c5fd" stroke-width="1" stroke-dasharray="4 4"/>
      <line x1="260" y1="64" x2="260" y2="278" stroke="#93c5fd" stroke-width="1" stroke-dasharray="4 4"/>
      <circle cx="155" cy="145" r="7" fill="#dc2626"/>
      <text x="155" y="132" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="11" font-weight="bold" fill="#0f172a">Wilayah A</text>
      <circle cx="290" cy="168" r="7" fill="#1d4ed8"/>
      <text x="290" y="155" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="11" font-weight="bold" fill="#0f172a">Wilayah B</text>
      <circle cx="356" cy="202" r="8" fill="${isShort ? '#f59e0b' : '#7c3aed'}"/>
      <text x="356" y="224" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="11" font-weight="bold" fill="#0f172a">${isShort ? 'Lokasi = ?' : 'Wilayah C'}</text>
      <text x="444" y="88" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="11" font-weight="bold" fill="#1e3a8a">↑ U</text>
      <text x="64" y="266" font-family="DejaVu Sans, sans-serif" font-size="10.5" font-weight="bold" fill="#1e293b">Skala 1 : 100.000</text>
    `,
  };
}

export function buildLocalSvgDiagram(
  question: QuestionItem,
  metadata: ExamMetadata
): { kodeSvg: string; deskripsi: string } {
  const visualKind = detectVisualKind(
    question.indikator,
    question.rumusanSoal,
    question.materi
  );
  const topicText = question.namaBab || question.materi || metadata.mataPelajaran || 'Stimulus Visual';
  const titleText = escapeXmlText(truncateLabel(topicText, 34));
  const noLabel = `Soal No. ${question.nomor}`;
  const badgeText = getTypeBadgeText(question.type);

  let inner = '';
  let deskripsi = `Diagram visual ${topicText} (${badgeText.toLowerCase()}) untuk soal nomor ${question.nomor}.`;

  if (question.type === 'MENJODOHKAN') {
    const items = getMatchingItems(question);
    if (visualKind === 'tabel') {
      deskripsi = `Tabel stimulus bernomor (1–${items.length}) materi ${topicText} untuk soal menjodohkan nomor ${question.nomor}.`;
      const rowHeight = 42;
      const startY = 104;
      const rowsSvg = items
        .map((item, idx) => {
          const y = startY + idx * rowHeight;
          const textY = y + 26;
          return `
            <line x1="40" y1="${y}" x2="480" y2="${y}" stroke="#cbd5e1" stroke-width="1.5"/>
            <circle cx="72" cy="${y + 21}" r="12" fill="#1e40af"/>
            <text x="72" y="${y + 25}" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="12" font-weight="bold" fill="#ffffff">${idx + 1}</text>
            <text x="118" y="${textY}" font-family="DejaVu Sans, sans-serif" font-size="12" fill="#0f172a">${escapeXmlText(item.label.replace(/^\(\d+\)\s*/, ''))}</text>
            <rect x="342" y="${y + 9}" width="122" height="24" rx="5" fill="#eff6ff" stroke="#93c5fd" stroke-width="1.2"/>
            <text x="403" y="${y + 25}" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="11" font-weight="bold" fill="#1d4ed8">Pasangkan (...)</text>
          `;
        })
        .join('');
      const boxHeight = 44 + items.length * rowHeight;
      inner = `
        <rect x="40" y="60" width="440" height="${boxHeight}" rx="8" fill="#f8fafc" stroke="#334155" stroke-width="2"/>
        <rect x="40" y="60" width="440" height="44" rx="8" fill="#1e3a8a"/>
        <line x1="104" y1="60" x2="104" y2="${60 + boxHeight}" stroke="#cbd5e1" stroke-width="1.5"/>
        <line x1="330" y1="60" x2="330" y2="${60 + boxHeight}" stroke="#cbd5e1" stroke-width="1.5"/>
        <text x="72" y="87" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="12" font-weight="bold" fill="#ffffff">Label</text>
        <text x="217" y="87" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="12" font-weight="bold" fill="#ffffff">Unsur / Pernyataan (Kolom A)</text>
        <text x="405" y="87" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="12" font-weight="bold" fill="#ffffff">Target Kolom B</text>
        ${rowsSvg}
      `;
    } else if (visualKind === 'grafik') {
      const grp = buildGraphContentSvg(question, topicText);
      deskripsi = `Grafik koordinat terperinci berangka mulai dari 0 dengan titik berlabel (1–${items.length}) materi ${topicText} untuk soal menjodohkan nomor ${question.nomor}.`;
      inner = grp.inner;
    } else if (visualKind === 'geometri') {
      const geoRes = buildGeometryContentSvg(question, topicText);
      deskripsi = `Skema geometri berlabel (1–${items.length}) materi ${topicText} untuk soal menjodohkan nomor ${question.nomor}.`;
      const callouts = [
        { x: 132, y: 162, lx: 46, ly: 112, n: '1' },
        { x: 255, y: 245, lx: 255, ly: 286, n: '2' },
        { x: 265, y: 172, lx: 358, ly: 112, n: '3' },
        { x: 146, y: 235, lx: 46, ly: 224, n: '4' },
      ].slice(0, items.length);
      const calloutSvg = callouts
        .map(
          (c) => `
          <line x1="${c.x}" y1="${c.y}" x2="${c.lx}" y2="${c.ly}" stroke="#64748b" stroke-width="1.5" stroke-dasharray="3 3"/>
          <circle cx="${c.lx}" cy="${c.ly}" r="11" fill="#1d4ed8"/>
          <text x="${c.lx}" y="${c.ly + 4}" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="11" font-weight="bold" fill="#ffffff">${c.n}</text>
        `
        )
        .join('');
      inner = `
        ${geoRes.inner}
        ${calloutSvg}
        ${items
          .map(
            (it, idx) =>
              `<text x="388" y="${144 + idx * 22}" font-family="DejaVu Sans, sans-serif" font-size="10" fill="#334155">${escapeXmlText(truncateLabel(it.label, 20))}</text>`
          )
          .join('')}
      `;
    } else {
      deskripsi = `Diagram berlabel (1–${items.length}) materi ${topicText} yang dipasangkan dengan Kolom B untuk soal nomor ${question.nomor}.`;
      const cardPositions = [
        { x: 38, y: 74 },
        { x: 270, y: 74 },
        { x: 38, y: 186 },
        { x: 270, y: 186 },
      ];
      const cardsSvg = items
        .map((item, idx) => {
          const pos = cardPositions[idx];
          const colors = ['#1d4ed8', '#047857', '#b45309', '#6d28d9'];
          const bgColors = ['#eff6ff', '#ecfdf5', '#fffbeb', '#f5f3ff'];
          const col = colors[idx % colors.length];
          const bg = bgColors[idx % bgColors.length];
          return `
            <rect x="${pos.x}" y="${pos.y}" width="212" height="86" rx="10" fill="${bg}" stroke="${col}" stroke-width="2"/>
            <circle cx="${pos.x + 24}" cy="${pos.y + 24}" r="13" fill="${col}"/>
            <text x="${pos.x + 24}" y="${pos.y + 28}" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="12" font-weight="bold" fill="#ffffff">${idx + 1}</text>
            <text x="${pos.x + 46}" y="${pos.y + 28}" font-family="DejaVu Sans, sans-serif" font-size="11" font-weight="bold" fill="#0f172a">Bagian ${idx + 1}</text>
            <text x="${pos.x + 16}" y="${pos.y + 56}" font-family="DejaVu Sans, sans-serif" font-size="11" fill="#334155">${escapeXmlText(truncateLabel(item.label.replace(/^\(\d+\)\s*/, ''), 29))}</text>
            <text x="${pos.x + 16}" y="${pos.y + 74}" font-family="DejaVu Sans, sans-serif" font-size="10" fill="#64748b">→ Pasangkan ke Kolom B</text>
          `;
        })
        .join('');
      inner = cardsSvg;
    }
  } else if (visualKind === 'tabel') {
    const tbl = buildTableContentSvg(question, topicText);
    inner = tbl.inner;
    deskripsi = tbl.deskripsi;
  } else if (visualKind === 'grafik') {
    const grp = buildGraphContentSvg(question, topicText);
    inner = grp.inner;
    deskripsi = grp.deskripsi;
  } else if (visualKind === 'geometri') {
    const geo = buildGeometryContentSvg(question, topicText);
    inner = geo.inner;
    deskripsi = geo.deskripsi;
  } else if (visualKind === 'peta') {
    const mp = buildMapContentSvg(question, topicText);
    inner = mp.inner;
    deskripsi = mp.deskripsi;
  } else {
    const combinedDiagram = `${question.indikator || ''} ${question.rumusanSoal || ''} ${question.materi || ''}`.toLowerCase();
    if (/diagram\s*venn|himpunan|irisan|gabungan/i.test(combinedDiagram)) {
      deskripsi = `Diagram Venn himpunan S, A, dan B materi ${topicText} untuk soal nomor ${question.nomor}.`;
      inner = `
        <rect x="64" y="68" width="392" height="218" rx="10" fill="#f8fafc" stroke="#334155" stroke-width="2"/>
        <text x="82" y="92" font-family="DejaVu Sans, sans-serif" font-size="13" font-weight="bold" fill="#0f172a">S</text>
        <circle cx="212" cy="176" r="78" fill="#3b82f6" fill-opacity="0.18" stroke="#1d4ed8" stroke-width="2.5"/>
        <circle cx="308" cy="176" r="78" fill="#10b981" fill-opacity="0.18" stroke="#059669" stroke-width="2.5"/>
        <text x="164" y="132" font-family="DejaVu Sans, sans-serif" font-size="14" font-weight="bold" fill="#1e3a8a">A</text>
        <text x="348" y="132" font-family="DejaVu Sans, sans-serif" font-size="14" font-weight="bold" fill="#065f46">B</text>
        <text x="260" y="180" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="12" font-weight="bold" fill="#0f172a">${question.type === 'JAWABAN_SINGKAT' ? 'A ∩ B = ?' : 'A ∩ B'}</text>
      `;
    } else if (/diagram\s*panah|relasi|pemetaan|kodomain|domain/i.test(combinedDiagram)) {
      deskripsi = `Diagram panah relasi himpunan A ke B materi ${topicText} untuk soal nomor ${question.nomor}.`;
      inner = `
        <ellipse cx="145" cy="178" rx="74" ry="96" fill="#eff6ff" stroke="#1d4ed8" stroke-width="2.3"/>
        <ellipse cx="375" cy="178" rx="74" ry="96" fill="#ecfdf5" stroke="#059669" stroke-width="2.3"/>
        <text x="145" y="74" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="13" font-weight="bold" fill="#1e3a8a">A</text>
        <text x="375" y="74" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="13" font-weight="bold" fill="#065f46">B</text>
        <circle cx="155" cy="128" r="4" fill="#0f172a"/><text x="136" y="132" text-anchor="end" font-family="DejaVu Sans, sans-serif" font-size="12" font-weight="bold" fill="#0f172a">1</text>
        <circle cx="155" cy="178" r="4" fill="#0f172a"/><text x="136" y="182" text-anchor="end" font-family="DejaVu Sans, sans-serif" font-size="12" font-weight="bold" fill="#0f172a">2</text>
        <circle cx="155" cy="228" r="4" fill="#0f172a"/><text x="136" y="232" text-anchor="end" font-family="DejaVu Sans, sans-serif" font-size="12" font-weight="bold" fill="#0f172a">3</text>
        <circle cx="365" cy="128" r="4" fill="#0f172a"/><text x="384" y="132" font-family="DejaVu Sans, sans-serif" font-size="12" font-weight="bold" fill="#0f172a">2</text>
        <circle cx="365" cy="178" r="4" fill="#0f172a"/><text x="384" y="182" font-family="DejaVu Sans, sans-serif" font-size="12" font-weight="bold" fill="#0f172a">4</text>
        <circle cx="365" cy="228" r="4" fill="#0f172a"/><text x="384" y="232" font-family="DejaVu Sans, sans-serif" font-size="12" font-weight="bold" fill="#0f172a">${question.type === 'JAWABAN_SINGKAT' ? '?' : '6'}</text>
        <line x1="159" y1="128" x2="357" y2="128" stroke="#334155" stroke-width="2"/>
        <line x1="159" y1="178" x2="357" y2="178" stroke="#334155" stroke-width="2"/>
        <line x1="159" y1="228" x2="357" y2="228" stroke="#334155" stroke-width="2"/>
      `;
    } else {
      const nodes = extractDiagramNodesFromQuestion(question);
      if (nodes.length >= 4) {
        deskripsi = `Diagram 4 komponen (${nodes.join(', ')}) materi ${topicText} untuk soal nomor ${question.nomor}.`;
        inner = [0, 1, 2, 3]
          .map((idx) => {
            const x = 30 + idx * 120;
            const bg = ['#eff6ff', '#ecfdf5', '#fffbeb', '#f5f3ff'][idx];
            const stroke = ['#2563eb', '#059669', '#d97706', '#7c3aed'][idx];
            const fg = ['#1e3a8a', '#065f46', '#92400e', '#5b21b6'][idx];
            return `
              <rect x="${x}" y="124" width="102" height="78" rx="9" fill="${bg}" stroke="${stroke}" stroke-width="2"/>
              ${idx < 3 ? `<line x1="${x + 102}" y1="163" x2="${x + 117}" y2="163" stroke="#334155" stroke-width="2"/>` : ''}
              <text x="${x + 51}" y="154" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="11.5" font-weight="bold" fill="${fg}">${escapeXmlText(truncateLabel(nodes[idx], 15))}</text>
              <text x="${x + 51}" y="176" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="10" fill="#334155">Komponen ${idx + 1}</text>
            `;
          })
          .join('');
      } else {
        const n1 = nodes[0] || 'Stimulus';
        const n2 = nodes[1] || truncateLabel(topicText, 18);
        const n3 = nodes[2] || (question.type === 'JAWABAN_SINGKAT' ? 'Hasil = ?' : 'Simpulan');
        deskripsi = `Skema alur konsep (${n1} → ${n2} → ${n3}) materi ${topicText} untuk soal nomor ${question.nomor}.`;
        inner = `
          <rect x="44" y="124" width="122" height="76" rx="10" fill="#eff6ff" stroke="#2563eb" stroke-width="2"/>
          <rect x="199" y="124" width="122" height="76" rx="10" fill="#ecfdf5" stroke="#059669" stroke-width="2"/>
          <rect x="354" y="124" width="122" height="76" rx="10" fill="#fef3c7" stroke="#d97706" stroke-width="2.2"/>
          <line x1="166" y1="162" x2="195" y2="162" stroke="#334155" stroke-width="2.5"/>
          <polygon points="199,162 190,157 190,167" fill="#334155"/>
          <line x1="321" y1="162" x2="350" y2="162" stroke="#334155" stroke-width="2.5"/>
          <polygon points="354,162 345,157 345,167" fill="#334155"/>
          <text x="105" y="156" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="12" font-weight="bold" fill="#1e3a8a">${escapeXmlText(truncateLabel(n1, 16))}</text>
          <text x="105" y="176" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="10.5" fill="#334155">Data / Unsur</text>
          <text x="260" y="156" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="12" font-weight="bold" fill="#065f46">${escapeXmlText(truncateLabel(n2, 16))}</text>
          <text x="260" y="176" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="10.5" fill="#334155">Analisis Konsep</text>
          <text x="415" y="156" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="12.5" font-weight="bold" fill="#92400e">${escapeXmlText(truncateLabel(n3, 16))}</text>
          <text x="415" y="176" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="10.5" fill="#92400e">${escapeXmlText(badgeText)}</text>
        `;
      }
    }
  }

  const rawSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 320" width="520" height="320">
    <rect x="0" y="0" width="520" height="320" fill="#ffffff"/>
    <rect x="12" y="12" width="496" height="296" rx="10" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5"/>
    <text x="28" y="38" font-family="DejaVu Sans, sans-serif" font-size="12.5" font-weight="bold" fill="#0f172a">${escapeXmlText(noLabel)} · ${titleText}</text>
    <rect x="378" y="21" width="114" height="22" rx="6" fill="#eff6ff" stroke="#bfdbfe" stroke-width="1"/>
    <text x="435" y="36" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="9.5" font-weight="bold" fill="#1d4ed8">${escapeXmlText(badgeText)}</text>
    ${inner}
  </svg>`;

  return {
    kodeSvg: sanitizeSvgMarkup(rawSvg),
    deskripsi,
  };
}

export function applyVisualAdaptationToQuestion(
  question: QuestionItem,
  metadata: ExamMetadata,
  forceBuildSvgIfNeeded = false,
  resetNonManualVisual = false
): QuestionItem {
  const requiresByText = indicatorRequiresImage(question.indikator, question.rumusanSoal);
  const needsVisual =
    Boolean(question.butuhGambar) ||
    Boolean(question.kodeSvg) ||
    Boolean(question.gambarUrl) ||
    requiresByText;

  if (!needsVisual) {
    return question;
  }

  if (question.jenisGambar === 'manual' && question.gambarUrl) {
    return {
      ...question,
      butuhGambar: true,
    };
  }

  const preferInlineSvg = shouldAlwaysUseSvgVisual(question, metadata);
  const hasValidExistingSvg = Boolean(question.kodeSvg && sanitizeSvgMarkup(question.kodeSvg));

  const shouldRefreshSvg =
    (question.jenisGambar === 'svg' && (!hasValidExistingSvg || resetNonManualVisual)) ||
    (preferInlineSvg && !hasValidExistingSvg) ||
    (resetNonManualVisual && question.jenisGambar !== 'manual') ||
    (!question.gambarUrl && !hasValidExistingSvg && (forceBuildSvgIfNeeded || Boolean(question.butuhGambar) || requiresByText));

  if (shouldRefreshSvg) {
    const svgResult = buildLocalSvgDiagram(question, metadata);
    return {
      ...question,
      butuhGambar: true,
      jenisGambar: 'svg',
      deskripsiGambar: question.deskripsiGambar || svgResult.deskripsi,
      kodeSvg: svgResult.kodeSvg,
      gambarUrl: svgStringToDataUrl(svgResult.kodeSvg),
      gambarPosisi: question.gambarPosisi || 'atas',
      gambarKeterangan:
        question.gambarKeterangan?.trim() ||
        `${getVisualKindLabelId(
          detectVisualKind(question.indikator, question.rumusanSoal, question.materi)
        )} soal no. ${question.nomor}`.replace(/^[a-z]/, (c) => c.toUpperCase()),
    };
  }

  if (hasValidExistingSvg) {
    const clean = sanitizeSvgMarkup(question.kodeSvg);
    return {
      ...question,
      butuhGambar: true,
      jenisGambar: 'svg',
      kodeSvg: clean,
      gambarUrl: question.gambarUrl || svgStringToDataUrl(clean),
    };
  }

  return {
    ...question,
    butuhGambar: true,
  };
}
