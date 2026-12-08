import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  ExamMetadata,
  ExamProjectState,
  QuestionItem,
  QuestionType,
  ReferenceColumnDef,
} from '../types/exam';
import {
  SHORT_LABEL_JENIS_SOAL,
  tierFromCognitiveLevel,
} from '../data/defaultExamData';
import { cleanTujuanPembelajaranText } from '../data/cpReferences';
import {
  generateAutoCustomFieldValue,
  generateDefaultPembahasan,
  generateDefaultTujuanPembelajaran,
  normalizeCustomFieldKey,
} from './autoFillAcuan';
import {
  measureImageForPdf,
  resolveQuestionImageForExport,
  sanitizeSvgMarkup,
} from './imageHelpers';

export function resolveQuestionFieldValue(
  question: QuestionItem,
  metadata: ExamMetadata,
  col: ReferenceColumnDef
): string {
  switch (col.mappedField) {
    case 'nomor':
      return String(question.nomor);
    case 'kdCp':
      return question.kdCp || '-';
    case 'tujuanPembelajaran':
      return cleanTujuanPembelajaranText(
        question.tujuanPembelajaran ||
          generateDefaultTujuanPembelajaran(question, metadata)
      );
    case 'materi':
      return question.materi || '-';
    case 'kelasSemester':
      return `${metadata.kelas} / ${metadata.fase}`;
    case 'indikator':
      return question.indikator || '-';
    case 'levelKognitif':
      return question.levelKognitif;
    case 'tingkatanSoal':
      return question.tingkatanSoal || tierFromCognitiveLevel(question.levelKognitif);
    case 'type':
      return SHORT_LABEL_JENIS_SOAL[question.type];
    case 'bobot':
      return String(question.bobot);
    case 'sumberBuku':
      return question.sumberBuku || '-';
    case 'rumusanSoal':
      return question.rumusanSoal || '-';
    case 'kunci':
      if (question.type === 'PG') return question.kunciPg || 'A';
      if (question.type === 'JAWABAN_SINGKAT') return question.kunciSingkat || '';
      if (question.type === 'MENJODOHKAN') {
        return (question.pasanganMenjodohkan || [])
          .map((p) => `${p.premise} -> ${p.match}`)
          .join('; ');
      }
      return question.kunciEsai || '';
    case 'pembahasan':
      return question.pembahasan || generateDefaultPembahasan(question, metadata);
    case 'catatanTelaah':
      return question.catatanTelaah || '-';
    case 'mataPelajaran':
      return metadata.mataPelajaran || '-';
    case 'kurikulum':
      return metadata.kurikulum || '-';
    case 'namaSekolah':
      return metadata.namaSekolah || '-';
    case 'penyusun':
      return metadata.penyusun || '-';
    case 'tahunAjaran':
      return metadata.tahunAjaran || '-';
    case 'alokasiWaktu':
      return metadata.alokasiWaktu || '-';
    case 'custom':
    default: {
      const key = normalizeCustomFieldKey(col.headerLabel);
      const saved = question.customFields?.[key];
      if (saved && saved.trim() !== '-' && saved.trim().length > 0) {
        return saved;
      }
      if (col.customValue && col.customValue !== '-' && col.customValue.trim().length > 0) {
        return col.customValue;
      }
      return generateAutoCustomFieldValue(col.headerLabel, question, metadata);
    }
  }
}

let cachedRegularFontBase64: string | null = null;
let cachedBoldFontBase64: string | null = null;

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

async function ensurePdfUnicodeFont(doc: jsPDF): Promise<'times' | 'DejaVuSans' | 'helvetica'> {
  return 'times';
}

export function sanitizePdfText(text: string, allowUnicode = false): string {
  const raw = String(text || '').replace(/\r/g, '');
  if (allowUnicode) {
    return raw;
  }
  const subAscii: Record<string, string> = {
    '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4',
    '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9',
    'ₐ': 'a', 'ₑ': 'e', 'ᵢ': 'i', 'ⱼ': 'j', 'ₖ': 'k',
    'ₘ': 'm', 'ₙ': 'n', 'ₒ': 'o', 'ₚ': 'p', 'ᵣ': 'r',
    'ₛ': 's', 'ₜ': 't', 'ᵤ': 'u', 'ᵥ': 'v', 'ₓ': 'x',
    '₊': '+', '₋': '-',
  };
  const supAscii: Record<string, string> = {
    '⁰': '^0', '¹': '^1', '⁴': '^4', '⁵': '^5', '⁶': '^6',
    '⁷': '^7', '⁸': '^8', '⁹': '^9', 'ⁿ': '^n', 'ˣ': '^x',
    'ʸ': '^y', 'ⁱ': '^i', '⁺': '^+', '⁻': '^-',
  };
  return raw
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/[⁰¹⁴⁵⁶⁷⁸⁹ⁿˣʸⁱ⁺⁻]/g, (ch) => supAscii[ch] ?? ch)
    .replace(/[₀₁₂₃₄₅₆₇₈₉ₐₑᵢⱼₖₘₙₒₚᵣₛₜᵤᵥₓ₊₋]/g, (ch) => subAscii[ch] ?? ch)
    .replace(/×/g, 'x')
    .replace(/÷/g, '/')
    .replace(/∛/g, 'akar3 ')
    .replace(/∜/g, 'akar4 ')
    .replace(/√/g, 'akar ')
    .replace(/°/g, ' derajat')
    .replace(/⇌/g, '<->')
    .replace(/⇒/g, '=>')
    .replace(/⇔/g, '<=>')
    .replace(/→/g, '->')
    .replace(/←/g, '<-')
    .replace(/≤/g, '<=')
    .replace(/≥/g, '>=')
    .replace(/≠/g, '!=')
    .replace(/≈/g, '~')
    .replace(/∞/g, 'tak hingga')
    .replace(/π/g, 'pi')
    .replace(/θ/g, 'theta')
    .replace(/α/g, 'alpha')
    .replace(/β/g, 'beta')
    .replace(/γ/g, 'gamma')
    .replace(/δ/g, 'delta')
    .replace(/Δ/g, 'Delta ')
    .replace(/[Σ∑]/g, 'Sigma ')
    .replace(/∫/g, 'Integral ')
    .replace(/∂/g, 'd')
    .replace(/∇/g, 'nabla')
    .replace(/μ/g, 'mikro')
    .replace(/Ω/g, 'Ohm')
    .replace(/ω/g, 'omega')
    .replace(/λ/g, 'lambda')
    .replace(/ρ/g, 'rho')
    .replace(/σ/g, 'sigma')
    .replace(/∈/g, ' elemen ')
    .replace(/∉/g, ' bukan elemen ')
    .replace(/⊂|⊆/g, ' himpunan bagian ')
    .replace(/∪/g, ' U ')
    .replace(/∩/g, ' irisan ')
    .replace(/∀/g, 'untuk semua ')
    .replace(/∃/g, 'terdapat ')
    .replace(/·/g, '.')
    .replace(/[–—]/g, '-');
}

export function getShuffledRightColumn(q: QuestionItem): {
  letter: string;
  match: string;
  originalIndex: number;
}[] {
  const indexed = q.pasanganMenjodohkan.map((p, idx) => ({
    match: p.match,
    originalIndex: idx,
  }));
  if (indexed.length > 1) {
    const shifted = [...indexed.slice(1), indexed[0]];
    if (shifted.length > 3) {
      const tmp = shifted[1];
      shifted[1] = shifted[2];
      shifted[2] = tmp;
    }
    return shifted.map((item, i) => ({
      letter: String.fromCharCode(65 + i),
      ...item,
    }));
  }
  return indexed.map((item, i) => ({
    letter: String.fromCharCode(65 + i),
    ...item,
  }));
}

function getSafeFileSubject(metadata: ExamMetadata): string {
  return (metadata.mataPelajaran || 'Paket_Soal').replace(/[^a-zA-Z0-9]+/g, '_');
}

function getSignatureOfficials(metadata: ExamMetadata) {
  return {
    wakasekNama:
      metadata.namaWakasekKurikulum?.trim() ||
      '........................................',
    wakasekNip: metadata.nipWakasekKurikulum?.trim() || '',
    ketuaNama:
      metadata.namaKetuaTimPenyusun?.trim() ||
      metadata.penyusun?.trim() ||
      '........................................',
    ketuaNip:
      metadata.nipKetuaTimPenyusun?.trim() ||
      metadata.nipPenyusun?.trim() ||
      '',
    kepsekNama:
      metadata.namaKepalaSekolah?.trim() ||
      '........................................',
    kepsekNip: metadata.nipKepalaSekolah?.trim() || '',
  };
}

export function buildDocumentSignatureHtml(metadata: ExamMetadata): string {
  const sig = getSignatureOfficials(metadata);
  return `
    <table class="no-border" style="margin-top:20pt; width:100%; page-break-inside:avoid; font-family:'Times New Roman', Times, serif; font-size:11pt;">
      <tr>
        <td style="width:50%; vertical-align:top; padding-left:12pt; font-size:11pt;">
          Mengetahui,<br/>
          <strong>Wakasek Kurikulum,</strong><br/><br/><br/><br/>
          <u><strong>${escapeHtml(sig.wakasekNama)}</strong></u>${
    sig.wakasekNip ? `<br/>NIP. ${escapeHtml(sig.wakasekNip)}` : ''
  }
        </td>
        <td style="width:50%; vertical-align:top; padding-left:14%; font-size:11pt;">
          &nbsp;<br/>
          <strong>Ketua Tim Penyusun,</strong><br/><br/><br/><br/>
          <u><strong>${escapeHtml(sig.ketuaNama)}</strong></u>${
    sig.ketuaNip ? `<br/>NIP. ${escapeHtml(sig.ketuaNip)}` : ''
  }
        </td>
      </tr>
      <tr>
        <td colspan="2" style="text-align:center; padding-top:16pt; vertical-align:top; font-size:11pt;">
          Menyetujui,<br/>
          <strong>Kepala Sekolah,</strong><br/><br/><br/><br/>
          <u><strong>${escapeHtml(sig.kepsekNama)}</strong></u>${
    sig.kepsekNip ? `<br/>NIP. ${escapeHtml(sig.kepsekNip)}` : ''
  }
        </td>
      </tr>
    </table>
  `;
}

function appendSignatureRowsToSheet(
  rows: (string | number)[][],
  metadata: ExamMetadata,
  rightColIdx: number
): void {
  const sig = getSignatureOfficials(metadata);
  const safeRight = Math.max(1, rightColIdx);
  const centerCol = Math.max(0, Math.floor(safeRight / 2));

  const makeRow = (entries: [number, string][]): string[] => {
    const arr = new Array<string>(safeRight + 1).fill('');
    for (const [col, val] of entries) {
      arr[col] = val;
    }
    return arr;
  };

  rows.push([]);
  rows.push(makeRow([[0, 'Mengetahui,']]));
  rows.push(
    makeRow([
      [0, 'Wakasek Kurikulum,'],
      [safeRight, 'Ketua Tim Penyusun,'],
    ])
  );
  rows.push([]);
  rows.push([]);
  rows.push([]);
  rows.push(
    makeRow([
      [0, sig.wakasekNama],
      [safeRight, sig.ketuaNama],
    ])
  );
  if (sig.wakasekNip || sig.ketuaNip) {
    rows.push(
      makeRow([
        [0, sig.wakasekNip ? `NIP. ${sig.wakasekNip}` : ''],
        [safeRight, sig.ketuaNip ? `NIP. ${sig.ketuaNip}` : ''],
      ])
    );
  }
  rows.push([]);
  rows.push(makeRow([[centerCol, 'Menyetujui,']]));
  rows.push(makeRow([[centerCol, 'Kepala Sekolah,']]));
  rows.push([]);
  rows.push([]);
  rows.push([]);
  rows.push(makeRow([[centerCol, sig.kepsekNama]]));
  if (sig.kepsekNip) {
    rows.push(makeRow([[centerCol, `NIP. ${sig.kepsekNip}`]]));
  }
}

function appendSignatureBlockToPdf(
  doc: jsPDF,
  startY: number,
  margin: number,
  pageWidth: number,
  pageHeight: number,
  fontName: 'DejaVuSans' | 'helvetica' | 'times',
  unicodeReady: boolean,
  metadata: ExamMetadata
): void {
  const sig = getSignatureOfficials(metadata);
  let y = startY;
  const neededHeight = 76;
  if (y + neededHeight > pageHeight - 14) {
    doc.addPage();
    y = 18;
  }

  const leftX = margin + 6;
  const rightX = Math.max(pageWidth / 2 + 12, pageWidth - margin - 68);
  const centerX = pageWidth / 2;

  doc.setFontSize(11);
  doc.setFont(fontName, 'normal');
  doc.text('Mengetahui,', leftX, y);
  doc.setFont(fontName, 'bold');
  doc.text('Wakasek Kurikulum,', leftX, y + 5);
  doc.text('Ketua Tim Penyusun,', rightX, y + 5);

  const nameY = y + 23;
  const wakasekText = sanitizePdfText(sig.wakasekNama, unicodeReady);
  const ketuaText = sanitizePdfText(sig.ketuaNama, unicodeReady);
  doc.text(wakasekText, leftX, nameY);
  const wWidth = doc.getTextWidth(wakasekText);
  doc.setLineWidth(0.25);
  doc.line(leftX, nameY + 0.9, leftX + wWidth, nameY + 0.9);

  doc.text(ketuaText, rightX, nameY);
  const kWidth = doc.getTextWidth(ketuaText);
  doc.line(rightX, nameY + 0.9, rightX + kWidth, nameY + 0.9);

  doc.setFont(fontName, 'normal');
  if (sig.wakasekNip) {
    doc.text(sanitizePdfText(`NIP. ${sig.wakasekNip}`, unicodeReady), leftX, nameY + 5);
  }
  if (sig.ketuaNip) {
    doc.text(sanitizePdfText(`NIP. ${sig.ketuaNip}`, unicodeReady), rightX, nameY + 5);
  }

  // Baris Bawah Tengah: Menyetujui, Kepala Sekolah
  const kepsekTopY = nameY + 14;
  doc.setFont(fontName, 'normal');
  doc.text('Menyetujui,', centerX, kepsekTopY, { align: 'center' });
  doc.setFont(fontName, 'bold');
  doc.text('Kepala Sekolah,', centerX, kepsekTopY + 5, { align: 'center' });

  const kepsekNameY = kepsekTopY + 23;
  const kepsekText = sanitizePdfText(sig.kepsekNama, unicodeReady);
  doc.text(kepsekText, centerX, kepsekNameY, { align: 'center' });
  const ksWidth = doc.getTextWidth(kepsekText);
  doc.line(centerX - ksWidth / 2, kepsekNameY + 0.9, centerX + ksWidth / 2, kepsekNameY + 0.9);

  if (sig.kepsekNip) {
    doc.setFont(fontName, 'normal');
    doc.text(sanitizePdfText(`NIP. ${sig.kepsekNip}`, unicodeReady), centerX, kepsekNameY + 5, {
      align: 'center',
    });
  }
}

// ==========================================
// 1. KISI-KISI SOAL (PDF, WORD, EXCEL)
// ==========================================

export function downloadKisiKisiExcel(
  metadata: ExamMetadata,
  questions: QuestionItem[],
  columns: ReferenceColumnDef[]
): void {
  const headerMeta: (string | number)[][] = [
    ['KISI-KISI PENULISAN SOAL'],
    ['Satuan Pendidikan', `: ${metadata.namaSekolah}`],
    ['Judul Penilaian', `: ${metadata.judulUjian}`],
    ['Mata Pelajaran', `: ${metadata.mataPelajaran}`],
    ['Kelas / Fase', `: ${metadata.kelas} / ${metadata.fase}`],
    ['Kurikulum', `: ${metadata.kurikulum}`],
    ['Tahun Ajaran', `: ${metadata.tahunAjaran}`],
    ['Penyusun', `: ${metadata.penyusun}`],
    [],
    columns.map((c) => c.headerLabel),
  ];

  const dataRows = questions.map((q) =>
    columns.map((col) => resolveQuestionFieldValue(q, metadata, col))
  );

  const allRows: (string | number)[][] = [...headerMeta, ...dataRows];
  appendSignatureRowsToSheet(
    allRows,
    metadata,
    Math.max(1, columns.length - 2)
  );

  const ws = XLSX.utils.aoa_to_sheet(allRows);
  ws['!cols'] = columns.map((c) => ({
    wch:
      c.mappedField === 'nomor' ||
      c.mappedField === 'levelKognitif' ||
      c.mappedField === 'bobot'
        ? 12
        : c.mappedField === 'indikator' || c.mappedField === 'kdCp'
        ? 38
        : 24,
  }));

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Kisi-Kisi Soal');
  XLSX.writeFile(wb, `Kisi_Kisi_${getSafeFileSubject(metadata)}.xlsx`);
}

interface KisiColSpec {
  widthMm: number;
  widthPct: number;
  halign: 'left' | 'center';
}

function getKisiColumnSpecs(
  columns: ReferenceColumnDef[],
  totalWidthMm: number
): KisiColSpec[] {
  const fixedMinMm: Record<string, number> = {
    nomor: 12,
    bobot: 15,
    levelKognitif: 17,
    tingkatanSoal: 21,
  };
  const weights: Record<string, number> = {
    nomor: 8,
    bobot: 10,
    levelKognitif: 12,
    tingkatanSoal: 15,
    tahunAjaran: 17,
    alokasiWaktu: 17,
    type: 22,
    kelasSemester: 22,
    materi: 28,
    sumberBuku: 28,
    kunci: 26,
    catatanTelaah: 28,
    pembahasan: 34,
    kdCp: 42,
    tujuanPembelajaran: 44,
    indikator: 46,
    rumusanSoal: 46,
  };
  const centeredFields = new Set([
    'nomor',
    'levelKognitif',
    'tingkatanSoal',
    'bobot',
    'tahunAjaran',
    'alokasiWaktu',
  ]);

  const rawMinTotal = columns.reduce(
    (sum, c) => sum + (fixedMinMm[c.mappedField] || 0),
    0
  );
  const flexTotalWidth = Math.max(40, totalWidthMm - rawMinTotal);
  const flexWeights = columns.map((c) =>
    fixedMinMm[c.mappedField] ? 0 : weights[c.mappedField] || 24
  );
  const sumFlexWeight =
    flexWeights.reduce((acc, w) => acc + w, 0) || columns.length || 1;

  return columns.map((c, idx) => {
    const minMm = fixedMinMm[c.mappedField];
    const widthMm = minMm
      ? minMm
      : (flexWeights[idx] / sumFlexWeight) * flexTotalWidth;
    const widthPct = (widthMm / totalWidthMm) * 100;
    return {
      widthMm: Number(widthMm.toFixed(2)),
      widthPct: Number(widthPct.toFixed(2)),
      halign: centeredFields.has(c.mappedField) ? 'center' : 'left',
    };
  });
}

export async function downloadKisiKisiPdf(
  metadata: ExamMetadata,
  questions: QuestionItem[],
  columns: ReferenceColumnDef[]
): Promise<void> {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: [330, 215.9] });
  const fontName = await ensurePdfUnicodeFont(doc);
  const unicodeReady = false;
  const margin = 14;
  const pageWidth = doc.internal.pageSize.getWidth();
  const contentWidth = pageWidth - margin * 2;
  const totalBobot = Math.round(
    questions.reduce((sum, q) => sum + (Number(q.bobot) || 0), 0)
  );

  doc.setFontSize(13);
  doc.setFont(fontName, 'bold');
  doc.text('KISI-KISI PENULISAN SOAL', pageWidth / 2, 14, { align: 'center' });

  doc.setFontSize(11);
  doc.setFont(fontName, 'normal');
  doc.text(
    sanitizePdfText(`${metadata.judulUjian} - ${metadata.kurikulum}`, unicodeReady),
    pageWidth / 2,
    20,
    { align: 'center' }
  );

  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.45);
  doc.line(margin, 23, pageWidth - margin, 23);

  doc.setFontSize(11);
  doc.setFont(fontName, 'normal');
  const leftLabelX = margin;
  const leftValX = margin + 35;
  const rightLabelX = pageWidth / 2 + 6;
  const rightValX = pageWidth / 2 + 39;

  doc.setFont(fontName, 'bold');
  doc.text('Satuan Pendidikan', leftLabelX, 29);
  doc.text('Mata Pelajaran', leftLabelX, 34.5);
  doc.text('Penyusun', leftLabelX, 40);
  doc.text('Kelas / Fase', rightLabelX, 29);
  doc.text('Tahun Ajaran', rightLabelX, 34.5);
  doc.text('Jumlah Soal', rightLabelX, 40);

  doc.setFont(fontName, 'normal');
  doc.text(sanitizePdfText(`: ${metadata.namaSekolah}`, unicodeReady), leftValX, 29);
  doc.text(sanitizePdfText(`: ${metadata.mataPelajaran}`, unicodeReady), leftValX, 34.5);
  doc.text(sanitizePdfText(`: ${metadata.penyusun}`, unicodeReady), leftValX, 40);
  doc.text(
    sanitizePdfText(`: ${metadata.kelas} / ${metadata.fase}`, unicodeReady),
    rightValX,
    29
  );
  doc.text(sanitizePdfText(`: ${metadata.tahunAjaran}`, unicodeReady), rightValX, 34.5);
  doc.text(
    sanitizePdfText(
      `: ${questions.length} Butir (Total Bobot ${totalBobot})`,
      unicodeReady
    ),
    rightValX,
    40
  );

  const colSpecs = getKisiColumnSpecs(columns, contentWidth);
  const columnStyles: Record<
    number,
    { cellWidth: number; halign: 'left' | 'center' }
  > = {};
  colSpecs.forEach((spec, idx) => {
    columnStyles[idx] = { cellWidth: spec.widthMm, halign: spec.halign };
  });

  autoTable(doc, {
    startY: 45,
    head: [columns.map((c) => sanitizePdfText(c.headerLabel, unicodeReady))],
    body: questions.map((q) =>
      columns.map((col) =>
        sanitizePdfText(resolveQuestionFieldValue(q, metadata, col), unicodeReady)
      )
    ),
    columnStyles,
    styles: {
      font: fontName,
      fontSize: 10.5,
      cellPadding: 2,
      valign: 'top',
      textColor: [15, 23, 42],
      lineColor: [148, 163, 184],
      lineWidth: 0.25,
    },
    headStyles: {
      font: fontName,
      fillColor: [241, 245, 249],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
      fontSize: 10.5,
    },
    didParseCell: (data) => {
      if (data.section === 'head' && colSpecs[data.column.index]) {
        data.cell.styles.halign = colSpecs[data.column.index].halign;
      }
    },
    margin: { left: margin, right: margin },
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const finalY = ((doc as any).lastAutoTable?.finalY || 120) + 10;
  appendSignatureBlockToPdf(
    doc,
    finalY,
    margin,
    pageWidth,
    doc.internal.pageSize.getHeight(),
    fontName,
    unicodeReady,
    metadata
  );

  doc.save(`Kisi_Kisi_${getSafeFileSubject(metadata)}.pdf`);
}

export function downloadKisiKisiWord(
  metadata: ExamMetadata,
  questions: QuestionItem[],
  columns: ReferenceColumnDef[]
): void {
  const totalBobot = Math.round(
    questions.reduce((sum, q) => sum + (Number(q.bobot) || 0), 0)
  );
  const colSpecs = getKisiColumnSpecs(columns, 302);
  const colgroupHtml = colSpecs
    .map((spec) => `<col style="width:${spec.widthPct}%;" />`)
    .join('');

  const thead = columns
    .map(
      (c, idx) =>
        `<th style="text-align:${colSpecs[idx].halign};">${escapeHtml(
          c.headerLabel
        )}</th>`
    )
    .join('');

  const tbody = questions
    .map((q) => {
      const tds = columns
        .map(
          (col, idx) =>
            `<td style="text-align:${colSpecs[idx].halign};">${escapeHtml(
              resolveQuestionFieldValue(q, metadata, col)
            )}</td>`
        )
        .join('');
      return `<tr>${tds}</tr>`;
    })
    .join('');

  const htmlBody = `
    <div style="text-align:center; margin-bottom:4pt;">
      <div style="font-size:13pt; font-weight:bold; letter-spacing:0.4pt;">KISI-KISI PENULISAN SOAL</div>
      <div style="font-size:11pt; margin-top:2pt;">${escapeHtml(
        `${metadata.judulUjian} - ${metadata.kurikulum}`
      )}</div>
    </div>
    <div class="kop-divider"></div>
    <table class="no-border" style="margin-bottom:10pt; width:100%;">
      <tr>
        <td style="width:16%;"><strong>Satuan Pendidikan</strong></td>
        <td style="width:34%;">: ${escapeHtml(metadata.namaSekolah)}</td>
        <td style="width:15%;"><strong>Kelas / Fase</strong></td>
        <td style="width:35%;">: ${escapeHtml(metadata.kelas)} / ${escapeHtml(
    metadata.fase
  )}</td>
      </tr>
      <tr>
        <td><strong>Mata Pelajaran</strong></td>
        <td>: ${escapeHtml(metadata.mataPelajaran)}</td>
        <td><strong>Tahun Ajaran</strong></td>
        <td>: ${escapeHtml(metadata.tahunAjaran)}</td>
      </tr>
      <tr>
        <td><strong>Penyusun</strong></td>
        <td>: ${escapeHtml(metadata.penyusun)}</td>
        <td><strong>Jumlah Soal</strong></td>
        <td>: ${questions.length} Butir (Total Bobot ${totalBobot})</td>
      </tr>
    </table>
    <table class="fixed-table">
      <colgroup>${colgroupHtml}</colgroup>
      <thead><tr>${thead}</tr></thead>
      <tbody>${tbody}</tbody>
    </table>
    ${buildDocumentSignatureHtml(metadata)}
  `;

  downloadWordDocument(
    `Kisi_Kisi_${getSafeFileSubject(metadata)}.doc`,
    `Kisi-Kisi ${metadata.mataPelajaran}`,
    htmlBody,
    { orientation: 'landscape' }
  );
}

// ==========================================
// 2. KARTU SOAL (PDF, WORD, EXCEL)
// ==========================================

const KARTU_IDENTITY_DEDUP_FIELDS = new Set<string>([
  'mataPelajaran',
  'kurikulum',
  'kelasSemester',
  'alokasiWaktu',
  'penyusun',
  'type',
  'rumusanSoal',
  'kunci',
  'pembahasan',
  'catatanTelaah',
]);

function getKartuSpecFields(fields: ReferenceColumnDef[]): ReferenceColumnDef[] {
  return fields.filter((f) => !KARTU_IDENTITY_DEDUP_FIELDS.has(f.mappedField));
}

export function downloadKartuSoalExcel(
  metadata: ExamMetadata,
  questions: QuestionItem[],
  fields: ReferenceColumnDef[]
): void {
  const rows: (string | number)[][] = [
    ['KARTU SOAL - ' + metadata.kurikulum.toUpperCase()],
    ['Satuan Pendidikan', metadata.namaSekolah],
    ['Mata Pelajaran', metadata.mataPelajaran],
    ['Kelas / Fase', `${metadata.kelas} / ${metadata.fase}`],
    [],
  ];

  questions.forEach((q) => {
    rows.push([`KARTU SOAL NOMOR ${q.nomor}`, SHORT_LABEL_JENIS_SOAL[q.type]]);
    fields.forEach((f) => {
      rows.push([f.headerLabel, resolveQuestionFieldValue(q, metadata, f)]);
    });
    rows.push(['Rumusan Butir Soal', q.rumusanSoal]);
    if (q.gambarUrl || q.kodeSvg) {
      rows.push([
        'Lampiran Gambar',
        q.gambarKeterangan?.trim()
          ? `[Terlampir Gambar: ${q.gambarKeterangan.trim()}]`
          : '[Terlampir Gambar Stimulus]',
      ]);
    }
    if (q.type === 'PG') {
      const keys = (['A', 'B', 'C', 'D', ...(q.useOptionE ? ['E'] : [])] as const);
      keys.forEach((k) => {
        rows.push([`Opsi ${k}`, q.opsiPg[k as 'A' | 'B' | 'C' | 'D' | 'E']]);
      });
    } else if (q.type === 'MENJODOHKAN') {
      q.pasanganMenjodohkan.forEach((p, idx) => {
        rows.push([`Pasangan ${idx + 1}`, `${p.premise} -> ${p.match}`]);
      });
    }
    rows.push([
      'Kunci Jawaban / Pedoman',
      resolveQuestionFieldValue(q, metadata, {
        id: 'k',
        headerLabel: 'Kunci',
        mappedField: 'kunci',
      }),
    ]);
    rows.push(['Catatan Telaah', q.catatanTelaah || '-']);
    rows.push([]);
  });

  appendSignatureRowsToSheet(rows, metadata, 1);

  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [{ wch: 36 }, { wch: 76 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Kartu Soal');
  XLSX.writeFile(wb, `Kartu_Soal_${getSafeFileSubject(metadata)}.xlsx`);
}

export async function downloadKartuSoalPdf(
  metadata: ExamMetadata,
  questions: QuestionItem[],
  fields: ReferenceColumnDef[]
): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: [215.9, 330] });
  const fontName = await ensurePdfUnicodeFont(doc);
  const unicodeReady = false;
  const margin = 14;
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const contentWidth = pageWidth - margin * 2; // 187.9mm
  const specFields = getKartuSpecFields(fields);

  let lastCardY = 40;

  for (let idx = 0; idx < questions.length; idx++) {
    const q = questions[idx];
    if (idx > 0) doc.addPage();

    const tier = q.tingkatanSoal || tierFromCognitiveLevel(q.levelKognitif);

    doc.setFontSize(12);
    doc.setFont(fontName, 'bold');
    doc.text(
      sanitizePdfText(
        `KARTU SOAL NOMOR ${q.nomor} (${SHORT_LABEL_JENIS_SOAL[q.type].toUpperCase()})`,
        unicodeReady
      ),
      pageWidth / 2,
      15,
      { align: 'center' }
    );

    doc.setFontSize(11);
    doc.setFont(fontName, 'normal');
    doc.text(
      sanitizePdfText(
        `${metadata.namaSekolah} - ${metadata.judulUjian} - Tahun Ajaran ${metadata.tahunAjaran}`,
        unicodeReady
      ),
      pageWidth / 2,
      21,
      { align: 'center' }
    );

    doc.setDrawColor(15, 23, 42);
    doc.setLineWidth(0.45);
    doc.line(margin, 24, pageWidth - margin, 24);

    // 1. Tabel Identitas (4 kolom)
    autoTable(doc, {
      startY: 27,
      body: [
        [
          'Mata Pelajaran',
          sanitizePdfText(`: ${metadata.mataPelajaran}`, unicodeReady),
          'Kurikulum',
          sanitizePdfText(`: ${metadata.kurikulum}`, unicodeReady),
        ],
        [
          'Kelas / Fase',
          sanitizePdfText(`: ${metadata.kelas} / ${metadata.fase}`, unicodeReady),
          'Alokasi Waktu',
          sanitizePdfText(`: ${metadata.alokasiWaktu}`, unicodeReady),
        ],
        [
          'Bentuk Soal',
          sanitizePdfText(`: ${SHORT_LABEL_JENIS_SOAL[q.type]}`, unicodeReady),
          'Penyusun',
          sanitizePdfText(`: ${metadata.penyusun}`, unicodeReady),
        ],
      ],
      columnStyles: {
        0: { cellWidth: 38, fontStyle: 'bold', fillColor: [248, 250, 252] },
        1: { cellWidth: 55.9 },
        2: { cellWidth: 34, fontStyle: 'bold', fillColor: [248, 250, 252] },
        3: { cellWidth: 60 },
      },
      styles: {
        font: fontName,
        fontSize: 10.5,
        cellPadding: 2,
        textColor: [15, 23, 42],
        lineColor: [148, 163, 184],
        lineWidth: 0.25,
        valign: 'top',
      },
      margin: { left: margin, right: margin },
    });

    let rumusanBlock = q.rumusanSoal;
    if (q.type === 'PG') {
      const keys = (['A', 'B', 'C', 'D', ...(q.useOptionE ? ['E'] : [])] as const);
      rumusanBlock +=
        '\n\n' +
        keys
          .map((k) => `${k}. ${q.opsiPg[k as 'A' | 'B' | 'C' | 'D' | 'E']}`)
          .join('\n');
    } else if (q.type === 'JAWABAN_SINGKAT') {
      rumusanBlock += '\n\nJawaban: ............................................................';
    } else if (q.type === 'MENJODOHKAN') {
      rumusanBlock +=
        '\n\n' +
        q.pasanganMenjodohkan
          .map((p, i) => `${i + 1}. ${p.premise}  ->  ${p.match}`)
          .join('\n');
    }

    // 2. Tabel Spesifikasi & Rumusan Butir Soal
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const afterIdentY = ((doc as any).lastAutoTable?.finalY || 48) + 2.5;
    const specRows = specFields.map((f) => [
      sanitizePdfText(f.headerLabel, unicodeReady),
      sanitizePdfText(resolveQuestionFieldValue(q, metadata, f), unicodeReady),
    ]);

    autoTable(doc, {
      startY: afterIdentY,
      body: [
        ...specRows,
        [
          {
            content: sanitizePdfText(
              `RUMUSAN BUTIR SOAL (Nomor ${q.nomor} - Tingkatan ${tier} - Level ${q.levelKognitif} - Bobot ${q.bobot})`,
              unicodeReady
            ),
            colSpan: 2,
            styles: {
              fontStyle: 'bold',
              fillColor: [241, 245, 249],
              textColor: [15, 23, 42],
            },
          },
        ],
        [
          {
            content: sanitizePdfText(rumusanBlock, unicodeReady),
            colSpan: 2,
          },
        ],
      ],
      columnStyles: {
        0: { cellWidth: 56.4, fontStyle: 'bold', fillColor: [248, 250, 252] },
        1: { cellWidth: 131.5 },
      },
      styles: {
        font: fontName,
        fontSize: 10.5,
        cellPadding: 2.3,
        textColor: [15, 23, 42],
        lineColor: [148, 163, 184],
        lineWidth: 0.25,
        valign: 'top',
      },
      margin: { left: margin, right: margin },
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let currentY = ((doc as any).lastAutoTable?.finalY || 140);

    // 3. Gambar Stimulus / SVG (jika ada) di antara Rumusan dan Kunci
    const resolvedCardImg = await resolveQuestionImageForExport(q);
    if (resolvedCardImg) {
      const imgPayload = await measureImageForPdf(resolvedCardImg);
      if (imgPayload) {
        const maxImgW = Math.min(100, contentWidth - 10);
        const maxImgH = 52;
        const scale = Math.min(maxImgW / imgPayload.width, maxImgH / imgPayload.height, 1);
        const drawW = Math.max(20, imgPayload.width * scale);
        const drawH = Math.max(14, imgPayload.height * scale);
        const hasCaption = Boolean(q.gambarKeterangan?.trim());
        const boxHeight = drawH + (hasCaption ? 12 : 7);

        if (currentY + boxHeight + 10 > pageHeight - 16) {
          doc.addPage();
          currentY = 16;
        }

        doc.setDrawColor(148, 163, 184);
        doc.setLineWidth(0.25);
        doc.rect(margin, currentY, contentWidth, boxHeight);

        const imgX = margin + (contentWidth - drawW) / 2;
        doc.addImage(imgPayload.dataUrl, imgPayload.format, imgX, currentY + 3, drawW, drawH);

        if (hasCaption) {
          doc.setFont(fontName, 'italic');
          doc.setFontSize(10);
          doc.text(
            sanitizePdfText(q.gambarKeterangan!.trim(), unicodeReady),
            pageWidth / 2,
            currentY + drawH + 8,
            { align: 'center' }
          );
          doc.setFont(fontName, 'normal');
        }

        currentY += boxHeight;
      }
    }

    // 4. Tabel Kunci, Pembahasan & Catatan Telaah
    const kunciText = resolveQuestionFieldValue(q, metadata, {
      id: 'k',
      headerLabel: 'Kunci',
      mappedField: 'kunci',
    });
    const pembText = q.pembahasan || generateDefaultPembahasan(q, metadata);

    autoTable(doc, {
      startY: currentY,
      body: [
        [
          sanitizePdfText('Kunci Jawaban / Pedoman Penskoran', unicodeReady),
          sanitizePdfText(kunciText, unicodeReady),
        ],
        [
          sanitizePdfText('Pembahasan / Langkah Penyelesaian', unicodeReady),
          sanitizePdfText(pembText, unicodeReady),
        ],
        [
          sanitizePdfText('Catatan Telaah', unicodeReady),
          sanitizePdfText(q.catatanTelaah || '-', unicodeReady),
        ],
      ],
      columnStyles: {
        0: { cellWidth: 56.4, fontStyle: 'bold', fillColor: [248, 250, 252] },
        1: { cellWidth: 131.5 },
      },
      styles: {
        font: fontName,
        fontSize: 10.5,
        cellPadding: 2.3,
        textColor: [15, 23, 42],
        lineColor: [148, 163, 184],
        lineWidth: 0.25,
        valign: 'top',
      },
      margin: { left: margin, right: margin },
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    lastCardY = ((doc as any).lastAutoTable?.finalY || currentY + 24) + 10;
  }

  appendSignatureBlockToPdf(
    doc,
    lastCardY,
    margin,
    pageWidth,
    pageHeight,
    fontName,
    unicodeReady,
    metadata
  );

  doc.save(`Kartu_Soal_${getSafeFileSubject(metadata)}.pdf`);
}

export async function downloadKartuSoalWord(
  metadata: ExamMetadata,
  questions: QuestionItem[],
  fields: ReferenceColumnDef[]
): Promise<void> {
  const specFields = getKartuSpecFields(fields);

  const cardsHtmlList = await Promise.all(
    questions.map(async (q, idx) => {
      const tier = q.tingkatanSoal || tierFromCognitiveLevel(q.levelKognitif);

      const specRows = specFields
        .map(
          (f) =>
            `<tr>
              <td style="width:30%; font-weight:bold; background:#f8fafc;">${escapeHtml(
                f.headerLabel
              )}</td>
              <td style="width:70%;">${escapeHtml(
                resolveQuestionFieldValue(q, metadata, f)
              )}</td>
            </tr>`
        )
        .join('');

      const resolvedImgSrc = await resolveQuestionImageForExport(q);
      const imgHtml = resolvedImgSrc
        ? `<div style="margin:6pt 0; text-align:center;">
            <img src="${resolvedImgSrc}" style="max-width:260pt; max-height:145pt; border:0.5pt solid #cbd5e1;" />
            ${
              q.gambarKeterangan?.trim()
                ? `<div style="font-style:italic; font-size:10.5pt; margin-top:3pt;">${escapeHtml(
                    q.gambarKeterangan.trim()
                  )}</div>`
                : ''
            }
          </div>`
        : '';

      let extraHtml = '';
      if (q.type === 'PG') {
        const keys = (['A', 'B', 'C', 'D', ...(q.useOptionE ? ['E'] : [])] as const);
        extraHtml = `<div style="margin-top:6pt;">${keys
          .map(
            (k) =>
              `<div style="margin-bottom:2pt;">${k}. ${escapeHtml(
                q.opsiPg[k as 'A' | 'B' | 'C' | 'D' | 'E']
              )}</div>`
          )
          .join('')}</div>`;
      } else if (q.type === 'JAWABAN_SINGKAT') {
        extraHtml = `<div style="margin-top:8pt;">Jawaban: ............................................................</div>`;
      } else if (q.type === 'MENJODOHKAN') {
        extraHtml = `<table style="margin-top:6pt; margin-bottom:4pt; width:100%;">
          <thead>
            <tr>
              <th style="width:50%;">Kolom A (Premis)</th>
              <th style="width:50%;">Kolom B (Pasangan Benar)</th>
            </tr>
          </thead>
          <tbody>
            ${q.pasanganMenjodohkan
              .map(
                (p, i) =>
                  `<tr><td>${i + 1}. ${escapeHtml(p.premise)}</td><td>${escapeHtml(
                    p.match
                  )}</td></tr>`
              )
              .join('')}
          </tbody>
        </table>`;
      }

      const rumusanSectionHtml = `
        ${resolvedImgSrc && q.gambarPosisi !== 'bawah' ? imgHtml : ''}
        <div>${escapeHtml(q.rumusanSoal)}</div>
        ${resolvedImgSrc && q.gambarPosisi === 'bawah' ? imgHtml : ''}
        ${extraHtml}
      `;

      const kunciText = resolveQuestionFieldValue(q, metadata, {
        id: 'k',
        headerLabel: 'Kunci',
        mappedField: 'kunci',
      });
      const pembText = q.pembahasan || generateDefaultPembahasan(q, metadata);

      return `
        <div class="${idx > 0 ? 'page-break' : ''}">
          <div style="text-align:center; margin-bottom:4pt;">
            <div style="font-size:12pt; font-weight:bold;">KARTU SOAL NOMOR ${q.nomor} (${escapeHtml(
        SHORT_LABEL_JENIS_SOAL[q.type].toUpperCase()
      )})</div>
            <div style="font-size:11pt; margin-top:2pt;">${escapeHtml(
              `${metadata.namaSekolah} - ${metadata.judulUjian} - Tahun Ajaran ${metadata.tahunAjaran}`
            )}</div>
          </div>
          <div class="kop-divider"></div>
          <table class="fixed-table" style="margin-bottom:6pt;">
            <colgroup>
              <col style="width:20%;" />
              <col style="width:30%;" />
              <col style="width:18%;" />
              <col style="width:32%;" />
            </colgroup>
            <tr>
              <td style="font-weight:bold; background:#f8fafc;">Mata Pelajaran</td>
              <td>: ${escapeHtml(metadata.mataPelajaran)}</td>
              <td style="font-weight:bold; background:#f8fafc;">Kurikulum</td>
              <td>: ${escapeHtml(metadata.kurikulum)}</td>
            </tr>
            <tr>
              <td style="font-weight:bold; background:#f8fafc;">Kelas / Fase</td>
              <td>: ${escapeHtml(metadata.kelas)} / ${escapeHtml(metadata.fase)}</td>
              <td style="font-weight:bold; background:#f8fafc;">Alokasi Waktu</td>
              <td>: ${escapeHtml(metadata.alokasiWaktu)}</td>
            </tr>
            <tr>
              <td style="font-weight:bold; background:#f8fafc;">Bentuk Soal</td>
              <td>: ${escapeHtml(SHORT_LABEL_JENIS_SOAL[q.type])}</td>
              <td style="font-weight:bold; background:#f8fafc;">Penyusun</td>
              <td>: ${escapeHtml(metadata.penyusun)}</td>
            </tr>
          </table>
          <table class="fixed-table">
            <colgroup>
              <col style="width:30%;" />
              <col style="width:70%;" />
            </colgroup>
            ${specRows}
            <tr>
              <td colspan="2" style="background:#f1f5f9; font-weight:bold;">RUMUSAN BUTIR SOAL (Nomor ${q.nomor} - Tingkatan ${escapeHtml(
        tier
      )} - Level ${escapeHtml(q.levelKognitif)} - Bobot ${q.bobot})</td>
            </tr>
            <tr>
              <td colspan="2">${rumusanSectionHtml}</td>
            </tr>
            <tr>
              <td style="font-weight:bold; background:#f8fafc;">Kunci Jawaban / Pedoman Penskoran</td>
              <td>${escapeHtml(kunciText)}</td>
            </tr>
            <tr>
              <td style="font-weight:bold; background:#f8fafc;">Pembahasan / Langkah Penyelesaian</td>
              <td>${escapeHtml(pembText)}</td>
            </tr>
            <tr>
              <td style="font-weight:bold; background:#f8fafc;">Catatan Telaah</td>
              <td>${escapeHtml(q.catatanTelaah || '-')}</td>
            </tr>
          </table>
        </div>
      `;
    })
  );
  const cardsHtml = cardsHtmlList.join('');

  downloadWordDocument(
    `Kartu_Soal_${getSafeFileSubject(metadata)}.doc`,
    `Kartu Soal ${metadata.mataPelajaran}`,
    `${cardsHtml}${buildDocumentSignatureHtml(metadata)}`,
    { orientation: 'portrait' }
  );
}

// ==========================================
// 3. KUMPULAN SOAL (PDF, WORD, EXCEL)
// ==========================================

export function downloadKumpulanSoalExcel(
  metadata: ExamMetadata,
  questions: QuestionItem[],
  showAnswerKey: boolean
): void {
  const soalRows: (string | number)[][] = [
    ['KUMPULAN SOAL - ' + metadata.judulUjian.toUpperCase()],
    ['Mata Pelajaran', metadata.mataPelajaran],
    ['Kelas / Fase', `${metadata.kelas} / ${metadata.fase}`],
    ['Kurikulum', metadata.kurikulum],
    [],
    ['No.', 'Tingkatan', 'Jenis Soal', 'Bab / Materi', 'Rumusan Soal', 'Pilihan / Pasangan', 'Bobot'],
  ];

  questions.forEach((q, idx) => {
    let detail = '';
    if (q.type === 'PG') {
      const keys = (['A', 'B', 'C', 'D', ...(q.useOptionE ? ['E'] : [])] as const);
      detail = keys
        .map((k) => `${k}. ${q.opsiPg[k as 'A' | 'B' | 'C' | 'D' | 'E']}`)
        .join(' | ');
    } else if (q.type === 'MENJODOHKAN') {
      detail = q.pasanganMenjodohkan
        .map((p, i) => `${i + 1}. ${p.premise} (${p.match})`)
        .join(' | ');
    } else if (q.type === 'JAWABAN_SINGKAT') {
      detail = 'Isian Singkat';
    } else {
      detail = 'Uraian / Esai';
    }

    const tier = q.tingkatanSoal || tierFromCognitiveLevel(q.levelKognitif);

    const rumusanWithImgNote =
      q.gambarUrl || q.kodeSvg
        ? `${q.rumusanSoal}\n[Gambar Stimulus: ${q.gambarKeterangan || 'Terlampir'}]`
        : q.rumusanSoal;

    soalRows.push([
      idx + 1,
      tier,
      SHORT_LABEL_JENIS_SOAL[q.type],
      q.materi,
      rumusanWithImgNote,
      detail,
      q.bobot,
    ]);
  });

  appendSignatureRowsToSheet(soalRows, metadata, 5);

  const wb = XLSX.utils.book_new();
  const wsSoal = XLSX.utils.aoa_to_sheet(soalRows);
  wsSoal['!cols'] = [
    { wch: 6 },
    { wch: 12 },
    { wch: 18 },
    { wch: 28 },
    { wch: 48 },
    { wch: 48 },
    { wch: 8 },
  ];
  XLSX.utils.book_append_sheet(wb, wsSoal, 'Kumpulan Soal');

  if (showAnswerKey) {
    const keyRows: (string | number)[][] = [
      ['KUNCI JAWABAN & PEDOMAN PENSKORAN'],
      ['No.', 'Tingkatan', 'Jenis Soal', 'Kunci Jawaban / Pedoman', 'Pembahasan', 'Bobot'],
    ];
    questions.forEach((q, idx) => {
      const tier = q.tingkatanSoal || tierFromCognitiveLevel(q.levelKognitif);
      keyRows.push([
        idx + 1,
        tier,
        SHORT_LABEL_JENIS_SOAL[q.type],
        resolveQuestionFieldValue(q, metadata, {
          id: 'k',
          headerLabel: 'Kunci',
          mappedField: 'kunci',
        }),
        q.pembahasan || '-',
        q.bobot,
      ]);
    });
    const wsKey = XLSX.utils.aoa_to_sheet(keyRows);
    wsKey['!cols'] = [
      { wch: 6 },
      { wch: 12 },
      { wch: 18 },
      { wch: 44 },
      { wch: 40 },
      { wch: 8 },
    ];
    XLSX.utils.book_append_sheet(wb, wsKey, 'Kunci Jawaban');
  }

  XLSX.writeFile(wb, `Kumpulan_Soal_${getSafeFileSubject(metadata)}.xlsx`);
}

export async function downloadKumpulanSoalPdf(
  metadata: ExamMetadata,
  questions: QuestionItem[],
  options: {
    groupByType: boolean;
    showAnswerKey: boolean;
    showStudentHeader: boolean;
    showTierLabel?: boolean;
  }
): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: [215.9, 330] });
  const fontName = await ensurePdfUnicodeFont(doc);
  const unicodeReady = false;

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  const maxWidth = pageWidth - margin * 2;
  let y = 15;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 16) {
      doc.addPage();
      y = 16;
    }
  };

  // Kop Surat
  doc.setFont(fontName, 'bold');
  doc.setFontSize(12);
  doc.text(
    sanitizePdfText(metadata.namaSekolah.toUpperCase(), unicodeReady),
    pageWidth / 2,
    y,
    { align: 'center' }
  );
  y += 5.5;
  doc.setFontSize(11);
  doc.text(
    sanitizePdfText(metadata.judulUjian.toUpperCase(), unicodeReady),
    pageWidth / 2,
    y,
    { align: 'center' }
  );
  y += 5;
  doc.setFont(fontName, 'normal');
  doc.setFontSize(9);
  doc.text(
    sanitizePdfText(`${metadata.kurikulum} - Tahun Ajaran ${metadata.tahunAjaran}`, unicodeReady),
    pageWidth / 2,
    y,
    { align: 'center' }
  );
  y += 3;
  doc.setLineWidth(0.5);
  doc.line(margin, y, pageWidth - margin, y);
  y += 6;

  // Identitas
  doc.setFontSize(9);
  doc.text(sanitizePdfText(`Mata Pelajaran : ${metadata.mataPelajaran}`, unicodeReady), margin, y);
  doc.text(sanitizePdfText(`Alokasi Waktu : ${metadata.alokasiWaktu}`, unicodeReady), 115, y);
  y += 4.5;
  doc.text(
    sanitizePdfText(`Kelas / Fase   : ${metadata.kelas} / ${metadata.fase}`, unicodeReady),
    margin,
    y
  );
  doc.text(sanitizePdfText(`Jumlah Soal   : ${questions.length} Butir`, unicodeReady), 115, y);
  y += 6;

  if (options.showStudentHeader) {
    doc.setLineWidth(0.2);
    doc.rect(margin, y, maxWidth, 9);
    doc.text('Nama : ...............................................', margin + 3, y + 5.8);
    doc.text('No. Absen / Kelas : .............................', 115, y + 5.8);
    y += 13;
  }

  // Petunjuk
  doc.setFont(fontName, 'bold');
  doc.text('Petunjuk Pengerjaan:', margin, y);
  y += 4.5;
  doc.setFont(fontName, 'normal');
  const petunjukLines = doc.splitTextToSize(
    sanitizePdfText(metadata.petunjukUmum, unicodeReady),
    maxWidth
  );
  doc.text(petunjukLines, margin, y);
  y += petunjukLines.length * 4.2 + 5;

  const renderQuestionImagePdf = async (q: QuestionItem) => {
    const resolvedImgSrc = await resolveQuestionImageForExport(q);
    if (!resolvedImgSrc) return;
    const imgPayload = await measureImageForPdf(resolvedImgSrc);
    if (!imgPayload) return;

    const maxImgW = Math.min(98, maxWidth - 10);
    const maxImgH = 54;
    const scale = Math.min(maxImgW / imgPayload.width, maxImgH / imgPayload.height, 1);
    const drawW = Math.max(20, imgPayload.width * scale);
    const drawH = Math.max(14, imgPayload.height * scale);

    ensureSpace(drawH + (q.gambarKeterangan?.trim() ? 9 : 4));
    doc.addImage(imgPayload.dataUrl, imgPayload.format, margin + 5, y, drawW, drawH);
    y += drawH + 3.5;
    if (q.gambarKeterangan?.trim()) {
      doc.setFont(fontName, 'normal');
      doc.setFontSize(8);
      doc.text(sanitizePdfText(q.gambarKeterangan.trim(), unicodeReady), margin + 5, y);
      y += 4;
    }
  };

  const renderSingleQuestionPdf = async (q: QuestionItem, displayNo: number) => {
    const tier = q.tingkatanSoal || tierFromCognitiveLevel(q.levelKognitif);
    const prefix = options.showTierLabel !== false ? `${displayNo}. [${tier}] ` : `${displayNo}. `;
    const qLines = doc.splitTextToSize(
      sanitizePdfText(`${prefix}${q.rumusanSoal}`, unicodeReady),
      maxWidth
    );
    ensureSpace(qLines.length * 4.5 + 18);
    const hasVisual = Boolean(q.gambarUrl || q.kodeSvg);

    if (hasVisual && q.gambarPosisi !== 'bawah') {
      await renderQuestionImagePdf(q);
    }

    doc.setFont(fontName, 'normal');
    doc.setFontSize(9.5);
    doc.text(qLines, margin, y);
    y += qLines.length * 4.4 + 1.5;

    if (hasVisual && q.gambarPosisi === 'bawah') {
      await renderQuestionImagePdf(q);
    }

    if (q.type === 'PG') {
      const keys = (['A', 'B', 'C', 'D', ...(q.useOptionE ? ['E'] : [])] as const);
      for (const k of keys) {
        const optLines = doc.splitTextToSize(
          sanitizePdfText(`${k}. ${q.opsiPg[k as 'A' | 'B' | 'C' | 'D' | 'E']}`, unicodeReady),
          maxWidth - 6
        );
        ensureSpace(optLines.length * 4.2 + 2);
        doc.text(optLines, margin + 5, y);
        y += optLines.length * 4.2;
      }
      y += 3;
    } else if (q.type === 'JAWABAN_SINGKAT') {
      ensureSpace(7);
      doc.text('Jawaban: ............................................................', margin + 5, y + 1);
      y += 7;
    } else if (q.type === 'MENJODOHKAN') {
      const rightCol = getShuffledRightColumn(q);
      autoTable(doc, {
        startY: y,
        head: [['Pernyataan (Kolom A)', 'Pasangan', 'Pilihan Jawaban (Kolom B)']],
        body: q.pasanganMenjodohkan.map((p, i) => [
          sanitizePdfText(`${i + 1}. ${p.premise}`, unicodeReady),
          '( .... )',
          rightCol[i]
            ? sanitizePdfText(`${rightCol[i].letter}. ${rightCol[i].match}`, unicodeReady)
            : '',
        ]),
        styles: {
          font: fontName,
          fontSize: 8.5,
          cellPadding: 2,
          lineColor: [203, 213, 225],
          lineWidth: 0.2,
        },
        headStyles: {
          font: fontName,
          fillColor: [241, 245, 249],
          textColor: [15, 23, 42],
        },
        margin: { left: margin + 4, right: margin },
      });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      y = ((doc as any).lastAutoTable?.finalY || y + 20) + 5;
    } else {
      ensureSpace(16);
      doc.setDrawColor(180);
      doc.line(margin + 5, y + 5, pageWidth - margin, y + 5);
      doc.line(margin + 5, y + 11, pageWidth - margin, y + 11);
      y += 15;
    }
  };

  if (options.groupByType) {
    const sections: { type: QuestionType; title: string }[] = [
      { type: 'PG', title: 'BAGIAN I. PILIHAN GANDA' },
      { type: 'JAWABAN_SINGKAT', title: 'BAGIAN II. JAWABAN SINGKAT' },
      { type: 'MENJODOHKAN', title: 'BAGIAN III. MENJODOHKAN' },
      { type: 'ESAY', title: 'BAGIAN IV. URAIAN / ESAI' },
    ];
    let runningNo = 1;
    for (const sec of sections) {
      const items = questions.filter((q) => q.type === sec.type);
      if (items.length === 0) continue;
      ensureSpace(14);
      doc.setFont(fontName, 'bold');
      doc.setFontSize(10);
      doc.text(sec.title, margin, y);
      y += 5.5;
      for (const item of items) {
        await renderSingleQuestionPdf(item, runningNo++);
      }
      y += 2;
    }
  } else {
    for (let idx = 0; idx < questions.length; idx++) {
      await renderSingleQuestionPdf(questions[idx], idx + 1);
    }
  }

  if (options.showAnswerKey && questions.length > 0) {
    doc.addPage();
    doc.setFont(fontName, 'bold');
    doc.setFontSize(11);
    doc.text('KUNCI JAWABAN & PEDOMAN PENSKORAN', pageWidth / 2, 16, {
      align: 'center',
    });

    autoTable(doc, {
      startY: 22,
      head: [['No.', 'Tingkatan', 'Jenis Soal', 'Kunci Jawaban / Pedoman', 'Bobot']],
      body: questions.map((q, idx) => [
        String(idx + 1),
        q.tingkatanSoal || tierFromCognitiveLevel(q.levelKognitif),
        SHORT_LABEL_JENIS_SOAL[q.type],
        sanitizePdfText(
          resolveQuestionFieldValue(q, metadata, {
            id: 'k',
            headerLabel: 'Kunci',
            mappedField: 'kunci',
          }),
          unicodeReady
        ),
        String(q.bobot),
      ]),
      styles: { font: fontName, fontSize: 8.5, cellPadding: 2.2, valign: 'top' },
      headStyles: {
        font: fontName,
        fillColor: [241, 245, 249],
        textColor: [15, 23, 42],
      },
      margin: { left: margin, right: margin },
    });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    y = ((doc as any).lastAutoTable?.finalY || y + 40) + 10;
  } else {
    y += 8;
  }

  appendSignatureBlockToPdf(
    doc,
    y,
    margin,
    pageWidth,
    pageHeight,
    fontName,
    unicodeReady,
    metadata
  );

  doc.save(`Kumpulan_Soal_${getSafeFileSubject(metadata)}.pdf`);
}

// ==========================================
// 4. TEMPLATE ACUAN & WORD & JSON HELPERS
// ==========================================

export function downloadTemplateAcuanKisiKisi(): void {
  const rows = [
    ['FORMAT ACUAN KISI-KISI PENULISAN SOAL'],
    ['Kurikulum', ': Kurikulum Deep Learning'],
    ['Mata Pelajaran', ': (Isi Mata Pelajaran)'],
    ['Kelas / Fase', ': (Isi Kelas / Fase)'],
    [],
    [
      'No.',
      'Capaian Pembelajaran (Deep Learning)',
      'Tujuan Pembelajaran',
      'Bab / Lingkup Materi',
      'Kelas / Fase',
      'Indikator Soal',
      'Level Kognitif',
      'Tingkatan (LOTS/MOTS/HOTS)',
      'Bentuk Soal',
      'Nomor Soal',
    ],
    [
      1,
      'Contoh: Menganalisis konsep eksponen secara bermakna',
      'Contoh: Peserta didik mampu menyederhanakan sifat bilangan berpangkat',
      'Bab 1: Eksponen',
      'Kelas X (10) / Fase E',
      'Peserta didik dapat menyederhanakan bilangan berpangkat.',
      'C2',
      'LOTS',
      'Pilihan Ganda',
      '1',
    ],
  ];

  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [
    { wch: 6 },
    { wch: 38 },
    { wch: 38 },
    { wch: 26 },
    { wch: 20 },
    { wch: 40 },
    { wch: 15 },
    { wch: 24 },
    { wch: 18 },
    { wch: 12 },
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Format Acuan Kisi-Kisi');
  XLSX.writeFile(wb, 'Contoh_Format_Acuan_Kisi_Kisi.xlsx');
}

export function downloadTemplateAcuanKartuSoal(): void {
  const rows = [
    ['FORMAT ACUAN KARTU SOAL'],
    ['Field Kartu Soal', 'Isian Contoh'],
    ['Capaian Pembelajaran (Deep Learning)', 'Menggeneralisasi sifat-sifat bilangan berpangkat'],
    ['Tujuan Pembelajaran', 'Peserta didik mampu menjelaskan dan menghitung operasi bilangan berpangkat'],
    ['Bab / Lingkup Materi', 'Bab 1: Eksponen'],
    ['Indikator Soal', 'Peserta didik dapat menghitung hasil operasi eksponen'],
    ['Tingkatan Soal', 'LOTS'],
    ['Level Kognitif', 'C2'],
    ['Bentuk Soal', 'Pilihan Ganda'],
    ['Bobot Skor', '5'],
    ['Buku Sumber', 'Buku Panduan Kurikulum Deep Learning'],
    ['Rumusan Butir Soal', 'Tuliskan naskah soal'],
    ['Kunci Jawaban', 'B'],
    ['Catatan Telaah', 'Layak pakai'],
  ];

  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [{ wch: 36 }, { wch: 52 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Format Acuan Kartu Soal');
  XLSX.writeFile(wb, 'Contoh_Format_Acuan_Kartu_Soal.xlsx');
}

export function downloadWordDocument(
  filename: string,
  documentTitle: string,
  bodyHtml: string,
  options?: { orientation?: 'portrait' | 'landscape' }
): void {
  const isLandscape = options?.orientation === 'landscape';
  const pageSizeCss = isLandscape
    ? 'size: 330mm 215.9mm; mso-page-orientation: landscape;'
    : 'size: 215.9mm 330mm; mso-page-orientation: portrait;';

  const html = `
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(documentTitle)}</title>
  <style>
    @page Section1 { ${pageSizeCss} margin: 14mm 14mm 14mm 14mm; }
    div.Section1 { page: Section1; }
    body, p, div, span, h1, h2, h3, h4, table, th, td {
      font-family: 'Times New Roman', Times, serif;
      font-size: 11pt;
      color: #0f172a;
      line-height: 1.35;
    }
    h1, h2, h3 { margin: 0 0 4pt 0; font-weight: bold; }
    table { border-collapse: collapse; width: 100%; margin-bottom: 10pt; }
    table.fixed-table { table-layout: fixed; }
    thead { display: table-header-group; }
    tr { page-break-inside: avoid; }
    th, td {
      border: 0.75pt solid #94a3b8;
      padding: 4pt 5pt;
      vertical-align: top;
      text-align: left;
      word-wrap: break-word;
      overflow-wrap: break-word;
    }
    th { background-color: #f1f5f9; font-weight: bold; color: #0f172a; }
    .no-border td, .no-border th { border: none; padding: 1.5pt 3pt; }
    .kop-divider { border-bottom: 1.5pt solid #0f172a; margin: 5pt 0 9pt 0; }
    .page-break { page-break-before: always; }
  </style>
</head>
<body>
  <div class="Section1">
    ${bodyHtml}
  </div>
</body>
</html>`;

  const blob = new Blob(['\ufeff', html], {
    type: 'application/msword;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.doc') ? filename : `${filename}.doc`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function downloadExamJson(project: ExamProjectState): void {
  const blob = new Blob([JSON.stringify(project, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `Paket_Soal_${getSafeFileSubject(project.metadata)}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function escapeHtml(str: string): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/\n/g, '<br/>');
}

export async function downloadKumpulanSoalHtmlA4(
  metadata: ExamMetadata,
  questions: QuestionItem[],
  options: {
    groupByType: boolean;
    showAnswerKey: boolean;
    showStudentHeader: boolean;
    showTierLabel?: boolean;
  }
): Promise<void> {
  const sectionMeta: {
    type: QuestionType;
    roman: string;
    title: string;
    instruction: string;
  }[] = [
    {
      type: 'PG',
      roman: 'I',
      title: 'PILIHAN GANDA',
      instruction: 'Pilihlah satu jawaban yang paling tepat (A, B, C, D, atau E).',
    },
    {
      type: 'JAWABAN_SINGKAT',
      roman: 'II',
      title: 'JAWABAN SINGKAT',
      instruction: 'Isilah titik-titik di bawah ini dengan jawaban yang singkat dan tepat.',
    },
    {
      type: 'MENJODOHKAN',
      roman: 'III',
      title: 'MENJODOHKAN',
      instruction:
        'Pasangkan pernyataan pada kolom sebelah kiri dengan pilihan jawaban yang tepat pada kolom sebelah kanan.',
    },
    {
      type: 'ESAY',
      roman: 'IV',
      title: 'URAIAN / ESAI',
      instruction: 'Jawablah pertanyaan berikut ini dengan jelas, runtut, dan lengkap.',
    },
  ];

  const renderVisualHtml = async (q: QuestionItem, displayNo: number): Promise<string> => {
    const cleanSvg =
      q.kodeSvg && (q.jenisGambar === 'svg' || !q.gambarUrl)
        ? sanitizeSvgMarkup(q.kodeSvg)
        : '';
    if (cleanSvg) {
      return `<div class="visual-box">${cleanSvg}${
        q.gambarKeterangan?.trim()
          ? `<div class="visual-caption">${escapeHtml(q.gambarKeterangan.trim())}</div>`
          : ''
      }</div>`;
    }
    const resolved = await resolveQuestionImageForExport(q);
    if (!resolved) return '';
    return `<div class="visual-box"><img src="${resolved}" alt="Visual Soal ${displayNo}" />${
      q.gambarKeterangan?.trim()
        ? `<div class="visual-caption">${escapeHtml(q.gambarKeterangan.trim())}</div>`
        : ''
    }</div>`;
  };

  const renderQuestionHtml = async (q: QuestionItem, displayNo: number): Promise<string> => {
    const tier = q.tingkatanSoal || tierFromCognitiveLevel(q.levelKognitif);
    const tierTag = options.showTierLabel ? `<span class="tier-badge">[${tier}]</span> ` : '';
    const visualHtml = await renderVisualHtml(q, displayNo);
    const imgTop = q.gambarPosisi === 'atas' ? visualHtml : '';
    const imgBottom = q.gambarPosisi !== 'atas' ? visualHtml : '';

    let bodyHtml = '';
    if (q.type === 'PG') {
      const keys = (['A', 'B', 'C', 'D', ...(q.useOptionE ? ['E'] : [])] as const);
      bodyHtml = `
        <div class="options-grid">
          ${keys
            .map(
              (k) =>
                `<div class="option-item"><strong>${k}.</strong> <span>${escapeHtml(
                  q.opsiPg[k as 'A' | 'B' | 'C' | 'D' | 'E']
                )}</span></div>`
            )
            .join('')}
        </div>`;
    } else if (q.type === 'JAWABAN_SINGKAT') {
      bodyHtml = `<div class="short-answer">Jawaban: ........................................................................</div>`;
    } else if (q.type === 'MENJODOHKAN') {
      const rightCol = getShuffledRightColumn(q);
      bodyHtml = `
        <table class="match-table">
          <thead>
            <tr>
              <th style="width:44%;">Pernyataan (Kolom Kiri)</th>
              <th style="width:12%; text-align:center;">Pasangan</th>
              <th style="width:44%;">Pilihan (Kolom Kanan)</th>
            </tr>
          </thead>
          <tbody>
            ${q.pasanganMenjodohkan
              .map((p, idx) => {
                const r = rightCol[idx];
                return `<tr>
                  <td>${idx + 1}. ${escapeHtml(p.premise)}</td>
                  <td style="text-align:center;">( .... )</td>
                  <td>${r ? `${r.letter}. ${escapeHtml(r.match)}` : ''}</td>
                </tr>`;
              })
              .join('')}
          </tbody>
        </table>`;
    } else {
      bodyHtml = `<div class="essay-lines"><div></div><div></div><div></div></div>`;
    }

    return `
      <div class="question-item">
        <div class="question-row">
          <div class="question-no">${displayNo}.</div>
          <div class="question-content">
            ${imgTop}
            <div class="question-prompt">${tierTag}${escapeHtml(q.rumusanSoal)}</div>
            ${imgBottom}
            ${bodyHtml}
          </div>
        </div>
      </div>`;
  };

  let questionsSectionHtml = '';
  const orderedWithDisplayNo: { q: QuestionItem; displayNo: number }[] = [];

  if (options.groupByType) {
    let runningNo = 1;
    for (const sec of sectionMeta) {
      const items = questions.filter((q) => q.type === sec.type);
      if (items.length === 0) continue;
      const rendered = await Promise.all(
        items.map((item) => {
          const no = runningNo++;
          orderedWithDisplayNo.push({ q: item, displayNo: no });
          return renderQuestionHtml(item, no);
        })
      );
      questionsSectionHtml += `
        <div class="section-block">
          <div class="section-header">
            <h3>BAGIAN ${sec.roman}. ${sec.title}</h3>
            <p class="section-instruction">${sec.instruction}</p>
          </div>
          ${rendered.join('\n')}
        </div>`;
    }
  } else {
    const rendered = await Promise.all(
      questions.map((item, idx) => {
        const no = idx + 1;
        orderedWithDisplayNo.push({ q: item, displayNo: no });
        return renderQuestionHtml(item, no);
      })
    );
    questionsSectionHtml = rendered.join('\n');
  }

  const kisiKisiRowsHtml = orderedWithDisplayNo
    .map(({ q, displayNo }) => {
      const tier = q.tingkatanSoal || tierFromCognitiveLevel(q.levelKognitif);
      return `<tr>
        <td style="text-align:center; font-weight:bold;">${displayNo}</td>
        <td>${escapeHtml(q.namaBab || q.materi)}</td>
        <td>${escapeHtml(cleanTujuanPembelajaranText(q.tujuanPembelajaran || generateDefaultTujuanPembelajaran(q, metadata)))}</td>
        <td>${escapeHtml(q.indikator)}</td>
        <td style="text-align:center;">${escapeHtml(q.levelKognitif)} (${escapeHtml(tier)})</td>
        <td>${escapeHtml(SHORT_LABEL_JENIS_SOAL[q.type])}</td>
        <td style="text-align:center;">${q.bobot}</td>
      </tr>`;
    })
    .join('');

  const keyPembahasanRowsHtml = orderedWithDisplayNo
    .map(({ q, displayNo }) => {
      const tier = q.tingkatanSoal || tierFromCognitiveLevel(q.levelKognitif);
      const kunci = resolveQuestionFieldValue(q, metadata, {
        id: 'k_html',
        headerLabel: 'Kunci',
        mappedField: 'kunci',
      });
      const pembahasan = q.pembahasan || generateDefaultPembahasan(q, metadata);
      return `<tr>
        <td style="text-align:center; font-weight:bold;">${displayNo}</td>
        <td style="text-align:center;">${escapeHtml(tier)} (${escapeHtml(q.levelKognitif)})</td>
        <td>${escapeHtml(SHORT_LABEL_JENIS_SOAL[q.type])}</td>
        <td style="font-weight:bold;">${escapeHtml(kunci)}</td>
        <td>${escapeHtml(pembahasan)}</td>
        <td style="text-align:center;">${q.bobot}</td>
      </tr>`;
    })
    .join('');

  const studentBoxHtml = options.showStudentHeader
    ? `<div class="student-box">
        <div>Nama Lengkap : ...........................................................</div>
        <div>Kelas / No. Absen : ....................................................</div>
      </div>`
    : '';

  const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(metadata.judulUjian)} - ${escapeHtml(metadata.mataPelajaran)}</title>
  <script>
    window.MathJax = {
      tex: {
        inlineMath: [['$', '$'], ['\\\\(', '\\\\)']],
        displayMath: [['$$', '$$'], ['\\\\[', '\\\\]']]
      },
      svg: { fontCache: 'global' }
    };
  </script>
  <script async src="https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-mml-chtml.js"></script>
  <style>
    @page { size: A4 portrait; margin: 15mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 20px;
      background: #e5e7eb;
      color: #0f172a;
      font-family: 'Times New Roman', Georgia, serif;
      font-size: 11pt;
      line-height: 1.45;
    }
    .sheet {
      max-width: 210mm;
      margin: 0 auto;
      background: #ffffff;
      padding: 16mm 16mm 18mm 16mm;
      box-shadow: 0 4px 20px rgba(15, 23, 42, 0.08);
    }
    .toolbar-print {
      max-width: 210mm;
      margin: 0 auto 12px auto;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 12px;
      color: #334155;
    }
    .btn-print {
      background: #0f172a;
      color: #ffffff;
      border: none;
      border-radius: 6px;
      padding: 8px 14px;
      font-weight: 700;
      cursor: pointer;
    }
    .kop {
      text-align: center;
      border-bottom: 2px solid #0f172a;
      padding-bottom: 8px;
      margin-bottom: 10px;
    }
    .kop h1 { margin: 0; font-size: 13pt; text-transform: uppercase; letter-spacing: 0.4px; }
    .kop h2 { margin: 3px 0 2px 0; font-size: 12pt; text-transform: uppercase; }
    .kop p { margin: 0; font-size: 10pt; color: #334155; }
    .meta-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 4px 20px;
      font-size: 10.5pt;
      border-bottom: 1px solid #cbd5e1;
      padding-bottom: 8px;
      margin-bottom: 10px;
    }
    .student-box {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
      border: 1px solid #94a3b8;
      padding: 8px 10px;
      font-size: 10.5pt;
      margin-bottom: 10px;
    }
    .instructions {
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      padding: 8px 10px;
      font-size: 10pt;
      margin-bottom: 14px;
    }
    .section-header {
      border-bottom: 1px solid #334155;
      padding-bottom: 3px;
      margin: 14px 0 10px 0;
    }
    .section-header h3 { margin: 0; font-size: 11pt; }
    .section-instruction { margin: 2px 0 0 0; font-size: 10pt; font-style: italic; color: #334155; }
    .question-item {
      break-inside: avoid;
      page-break-inside: avoid;
      margin-bottom: 12px;
    }
    .question-row {
      display: flex;
      gap: 8px;
      align-items: flex-start;
    }
    .question-no {
      min-width: 24px;
      font-weight: bold;
    }
    .question-content { flex: 1; min-width: 0; }
    .tier-badge {
      font-family: monospace;
      font-size: 9.5pt;
      font-weight: bold;
      color: #334155;
    }
    .visual-box {
      margin: 8px 0;
      padding: 8px;
      border: 1px solid #cbd5e1;
      background: #ffffff;
      text-align: center;
      max-width: 460px;
    }
    .visual-box img, .visual-box svg {
      max-width: 100%;
      max-height: 230px;
      width: auto;
      height: auto;
      display: block;
      margin: 0 auto;
    }
    .visual-caption {
      margin-top: 4px;
      font-size: 9.5pt;
      font-style: italic;
      color: #475569;
    }
    .options-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 4px 16px;
      margin-top: 6px;
    }
    .option-item { display: flex; gap: 6px; align-items: flex-start; }
    .short-answer { margin-top: 6px; font-size: 10.5pt; }
    .essay-lines { margin-top: 8px; }
    .essay-lines div { border-bottom: 1px dotted #94a3b8; height: 22px; }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 8px;
      font-size: 9.5pt;
    }
    th, td {
      border: 1px solid #64748b;
      padding: 5px 6px;
      vertical-align: top;
      text-align: left;
    }
    th { background: #f1f5f9; font-weight: bold; }
    .page-break { page-break-before: always; break-before: page; margin-top: 24px; padding-top: 12px; border-top: 2px dashed #cbd5e1; }
    @media print {
      body { background: #ffffff; padding: 0; }
      .sheet { box-shadow: none; padding: 0; max-width: none; }
      .toolbar-print { display: none; }
      .page-break { border-top: none; margin-top: 0; padding-top: 0; }
      .instructions { background: #ffffff; }
    }
  </style>
</head>
<body>
  <div class="toolbar-print">
    <span><strong>Naskah Soal Siap Cetak A4</strong> · ${escapeHtml(metadata.mataPelajaran)} (${escapeHtml(metadata.kelas)})</span>
    <button class="btn-print" onclick="window.print()">Cetak / Simpan PDF (A4)</button>
  </div>

  <div class="sheet">
    <div class="kop">
      <h1>${escapeHtml(metadata.namaSekolah)}</h1>
      <h2>${escapeHtml(metadata.judulUjian)}</h2>
      <p>${escapeHtml(metadata.kurikulum)} · Tahun Ajaran ${escapeHtml(metadata.tahunAjaran)}</p>
    </div>

    <div class="meta-grid">
      <div><strong>Mata Pelajaran:</strong> ${escapeHtml(metadata.mataPelajaran)}</div>
      <div><strong>Alokasi Waktu:</strong> ${escapeHtml(metadata.alokasiWaktu)}</div>
      <div><strong>Kelas / Fase:</strong> ${escapeHtml(metadata.kelas)} (${escapeHtml(metadata.fase)})</div>
      <div><strong>Jumlah Soal:</strong> ${questions.length} Butir</div>
    </div>

    ${studentBoxHtml}

    <div class="instructions">
      <strong>Petunjuk Pengerjaan:</strong><br/>
      ${escapeHtml(metadata.petunjukUmum)}
    </div>

    ${questionsSectionHtml}

    <div class="page-break">
      <div class="kop">
        <h2>KISI-KISI PENULISAN SOAL</h2>
        <p>${escapeHtml(metadata.mataPelajaran)} · ${escapeHtml(metadata.kelas)} (${escapeHtml(metadata.fase)})</p>
      </div>
      <table>
        <thead>
          <tr>
            <th style="width:36px; text-align:center;">No.</th>
            <th style="width:16%;">Bab / Materi</th>
            <th style="width:24%;">Tujuan Pembelajaran (TP)</th>
            <th style="width:30%;">Indikator Soal</th>
            <th style="width:12%; text-align:center;">Level</th>
            <th style="width:11%;">Bentuk</th>
            <th style="width:42px; text-align:center;">Bobot</th>
          </tr>
        </thead>
        <tbody>
          ${kisiKisiRowsHtml}
        </tbody>
      </table>
    </div>

    ${
      options.showAnswerKey
        ? `<div class="page-break">
            <div class="kop">
              <h2>KUNCI JAWABAN, PEDOMAN PENSKORAN &amp; PEMBAHASAN</h2>
              <p>${escapeHtml(metadata.mataPelajaran)} · ${escapeHtml(metadata.kelas)} (${escapeHtml(metadata.fase)})</p>
            </div>
            <table>
              <thead>
                <tr>
                  <th style="width:36px; text-align:center;">No.</th>
                  <th style="width:12%; text-align:center;">Tingkatan</th>
                  <th style="width:14%;">Bentuk</th>
                  <th style="width:18%;">Kunci Jawaban</th>
                  <th>Pembahasan &amp; Langkah Penyelesaian</th>
                  <th style="width:42px; text-align:center;">Bobot</th>
                </tr>
              </thead>
              <tbody>
                ${keyPembahasanRowsHtml}
              </tbody>
            </table>
            ${buildDocumentSignatureHtml(metadata)}
          </div>`
        : buildDocumentSignatureHtml(metadata)
    }
  </div>
</body>
</html>`;

  const blob = new Blob(['\ufeff', html], {
    type: 'text/html;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `Naskah_A4_${getSafeFileSubject(metadata)}.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
