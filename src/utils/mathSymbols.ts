export interface SymbolCategory {
  id: 'operasi' | 'pangkat' | 'relasi' | 'yunani' | 'sains_bahasa' | 'rumus';
  label: string;
  items: { label: string; value: string; title: string }[];
}

export const MATH_SYMBOL_CATEGORIES: SymbolCategory[] = [
  {
    id: 'operasi',
    label: 'Operasi, Akar & Pecahan',
    items: [
      { label: '×', value: '×', title: 'Kali' },
      { label: '÷', value: '÷', title: 'Bagi' },
      { label: '·', value: '·', title: 'Titik kali' },
      { label: '±', value: '±', title: 'Plus minus' },
      { label: '∓', value: '∓', title: 'Minus plus' },
      { label: '√', value: '√', title: 'Akar kuadrat' },
      { label: '∛', value: '∛', title: 'Akar pangkat tiga' },
      { label: '∜', value: '∜', title: 'Akar pangkat empat' },
      { label: '∞', value: '∞', title: 'Tak hingga' },
      { label: '°', value: '°', title: 'Derajat' },
      { label: '′', value: '′', title: 'Menit sudut / Turunan pertama' },
      { label: '″', value: '″', title: 'Detik sudut / Turunan kedua' },
      { label: '%', value: '%', title: 'Persen' },
      { label: '‰', value: '‰', title: 'Permil' },
      { label: '½', value: '½', title: 'Seperdua' },
      { label: '⅓', value: '⅓', title: 'Sepertiga' },
      { label: '⅔', value: '⅔', title: 'Dua pertiga' },
      { label: '¼', value: '¼', title: 'Seperempat' },
      { label: '¾', value: '¾', title: 'Tiga perempat' },
      { label: '⅕', value: '⅕', title: 'Seperlima' },
      { label: '⅖', value: '⅖', title: 'Dua perlima' },
      { label: '⅗', value: '⅗', title: 'Tiga perlima' },
      { label: '⅘', value: '⅘', title: 'Empat perlima' },
      { label: '⅙', value: '⅙', title: 'Seperenam' },
      { label: '⅚', value: '⅚', title: 'Lima perenam' },
      { label: '⅛', value: '⅛', title: 'Seperdelapan' },
      { label: '|x|', value: '|x|', title: 'Nilai mutlak' },
    ],
  },
  {
    id: 'pangkat',
    label: 'Pangkat & Indeks',
    items: [
      { label: '⁰', value: '⁰', title: 'Pangkat 0' },
      { label: '¹', value: '¹', title: 'Pangkat 1' },
      { label: '²', value: '²', title: 'Kuadrat (pangkat 2)' },
      { label: '³', value: '³', title: 'Kubik (pangkat 3)' },
      { label: '⁴', value: '⁴', title: 'Pangkat 4' },
      { label: '⁵', value: '⁵', title: 'Pangkat 5' },
      { label: '⁶', value: '⁶', title: 'Pangkat 6' },
      { label: '⁷', value: '⁷', title: 'Pangkat 7' },
      { label: '⁸', value: '⁸', title: 'Pangkat 8' },
      { label: '⁹', value: '⁹', title: 'Pangkat 9' },
      { label: 'ⁿ', value: 'ⁿ', title: 'Pangkat n' },
      { label: 'ˣ', value: 'ˣ', title: 'Pangkat x' },
      { label: 'ʸ', value: 'ʸ', title: 'Pangkat y' },
      { label: '⁺', value: '⁺', title: 'Muatan / pangkat positif' },
      { label: '⁻', value: '⁻', title: 'Muatan / pangkat negatif' },
      { label: '₀', value: '₀', title: 'Indeks 0' },
      { label: '₁', value: '₁', title: 'Indeks 1' },
      { label: '₂', value: '₂', title: 'Indeks 2' },
      { label: '₃', value: '₃', title: 'Indeks 3' },
      { label: '₄', value: '₄', title: 'Indeks 4' },
      { label: '₅', value: '₅', title: 'Indeks 5' },
      { label: '₆', value: '₆', title: 'Indeks 6' },
      { label: 'ₙ', value: 'ₙ', title: 'Indeks n' },
      { label: 'ᵢ', value: 'ᵢ', title: 'Indeks i' },
      { label: 'ⱼ', value: 'ⱼ', title: 'Indeks j' },
      { label: '₊', value: '₊', title: 'Indeks +' },
      { label: '₋', value: '₋', title: 'Indeks -' },
    ],
  },
  {
    id: 'relasi',
    label: 'Relasi, Logika & Himpunan',
    items: [
      { label: '=', value: '=', title: 'Sama dengan' },
      { label: '≠', value: '≠', title: 'Tidak sama dengan' },
      { label: '≈', value: '≈', title: 'Kira-kira sama dengan' },
      { label: '≡', value: '≡', title: 'Kongruen / ekuivalen' },
      { label: '≤', value: '≤', title: 'Kurang dari atau sama dengan' },
      { label: '≥', value: '≥', title: 'Lebih dari atau sama dengan' },
      { label: '∝', value: '∝', title: 'Sebanding dengan' },
      { label: '∈', value: '∈', title: 'Anggota himpunan' },
      { label: '∉', value: '∉', title: 'Bukan anggota himpunan' },
      { label: '⊂', value: '⊂', title: 'Himpunan bagian' },
      { label: '⊆', value: '⊆', title: 'Himpunan bagian atau sama' },
      { label: '∪', value: '∪', title: 'Gabungan (Union)' },
      { label: '∩', value: '∩', title: 'Irisan (Intersection)' },
      { label: '∅', value: '∅', title: 'Himpunan kosong' },
      { label: '∀', value: '∀', title: 'Kuantor universal (untuk semua)' },
      { label: '∃', value: '∃', title: 'Kuantor eksistensial (terdapat)' },
      { label: '¬', value: '¬', title: 'Negasi / ingkaran' },
      { label: '∧', value: '∧', title: 'Konjungsi (DAN)' },
      { label: '∨', value: '∨', title: 'Disjungsi (ATAU)' },
      { label: '→', value: '→', title: 'Panah kanan / reaksi / limit' },
      { label: '←', value: '←', title: 'Panah kiri' },
      { label: '↔', value: '↔', title: 'Kesetimbangan / korespondensi' },
      { label: '⇌', value: '⇌', title: 'Reaksi kesetimbangan kimia bolak-balik' },
      { label: '⇒', value: '⇒', title: 'Implikasi (Maka)' },
      { label: '⇔', value: '⇔', title: 'Biimplikasi (Jika dan hanya jika)' },
      { label: '∴', value: '∴', title: 'Jadi / oleh karena itu' },
      { label: '∵', value: '∵', title: 'Karena' },
    ],
  },
  {
    id: 'yunani',
    label: 'Yunani, Kalkulus & Geometri',
    items: [
      { label: 'π', value: 'π', title: 'Pi' },
      { label: 'θ', value: 'θ', title: 'Theta' },
      { label: 'α', value: 'α', title: 'Alfa' },
      { label: 'β', value: 'β', title: 'Beta' },
      { label: 'γ', value: 'γ', title: 'Gamma' },
      { label: 'δ', value: 'δ', title: 'Delta kecil' },
      { label: 'Δ', value: 'Δ', title: 'Delta besar / perubahan / diskriminan' },
      { label: 'ε', value: 'ε', title: 'Epsilon' },
      { label: 'η', value: 'η', title: 'Eta (efisiensi)' },
      { label: 'λ', value: 'λ', title: 'Lambda (panjang gelombang / nilai eigen)' },
      { label: 'μ', value: 'μ', title: 'Mu (rata-rata / koefisien gesek / mikro)' },
      { label: 'ρ', value: 'ρ', title: 'Rho (massa jenis / hambatan jenis)' },
      { label: 'σ', value: 'σ', title: 'Sigma kecil (simpangan baku)' },
      { label: 'Σ', value: 'Σ', title: 'Sigma besar' },
      { label: 'τ', value: 'τ', title: 'Tau (torsi / momen gaya)' },
      { label: 'Φ', value: 'Φ', title: 'Phi besar (fluks)' },
      { label: 'Ω', value: 'Ω', title: 'Ohm' },
      { label: 'ω', value: 'ω', title: 'Omega kecil (kecepatan sudut)' },
      { label: '∑', value: '∑', title: 'Notasi Sigma (penjumlahan)' },
      { label: '∏', value: '∏', title: 'Notasi Pi (perkalian)' },
      { label: '∫', value: '∫', title: 'Integral' },
      { label: '∂', value: '∂', title: 'Turunan parsial' },
      { label: '∇', value: '∇', title: 'Nabla / gradien' },
      { label: '∠', value: '∠', title: 'Sudut' },
      { label: '△', value: '△', title: 'Segitiga' },
      { label: '⊥', value: '⊥', title: 'Tegak lurus' },
      { label: '∥', value: '∥', title: 'Sejajar' },
      { label: '≅', value: '≅', title: 'Kongruen' },
      { label: '∼', value: '∼', title: 'Sebangun' },
    ],
  },
  {
    id: 'sains_bahasa',
    label: 'Sains, Satuan & Bahasa',
    items: [
      { label: '℃', value: '℃', title: 'Derajat Celcius' },
      { label: '℉', value: '℉', title: 'Derajat Fahrenheit' },
      { label: 'Å', value: 'Å', title: 'Angstrom' },
      { label: 'µ', value: 'µ', title: 'Mikro' },
      { label: '↑', value: '↑', title: 'Gas terlepas / naik' },
      { label: '↓', value: '↓', title: 'Endapan / turun' },
      { label: 'ΔH', value: 'ΔH', title: 'Perubahan entalpi' },
      { label: 'Mᵣ', value: 'Mᵣ', title: 'Massa molekul relatif' },
      { label: 'Aᵣ', value: 'Aᵣ', title: 'Massa atom relatif' },
      { label: 'H⁺', value: 'H⁺', title: 'Ion hidrogen' },
      { label: 'OH⁻', value: 'OH⁻', title: 'Ion hidroksida' },
      { label: '—', value: '—', title: 'Tanda pisah (em dash)' },
      { label: '…', value: '…', title: 'Elipsis' },
      { label: '«', value: '«', title: 'Kurung sudut buka' },
      { label: '»', value: '»', title: 'Kurung sudut tutup' },
      { label: '€', value: '€', title: 'Euro' },
      { label: '£', value: '£', title: 'Pound' },
      { label: '¥', value: '¥', title: 'Yen' },
      { label: 'ﷺ', value: 'ﷺ', title: 'Shallallahu alaihi wasallam' },
      { label: 'ﷻ', value: 'ﷻ', title: 'Jalla jalaluhu' },
    ],
  },
  {
    id: 'rumus',
    label: 'Template Rumus Sekolah',
    items: [
      {
        label: 'x₁,₂ = (-b ± √(b² - 4ac)) / 2a',
        value: 'x₁,₂ = (-b ± √(b² - 4ac)) / 2a',
        title: 'Rumus ABC Persamaan Kuadrat',
      },
      {
        label: 'ᵃlog b = c ⇔ aᶜ = b',
        value: '²log 8 = 3 ⇔ 2³ = 8',
        title: 'Konsep Logaritma',
      },
      {
        label: 'Uₙ = a + (n - 1)b',
        value: 'Uₙ = a + (n - 1)b',
        title: 'Suku ke-n Barisan Aritmetika',
      },
      {
        label: 'Sₙ = ½n(2a + (n - 1)b)',
        value: 'Sₙ = ½n(2a + (n - 1)b)',
        title: 'Jumlah n Suku Deret Aritmetika',
      },
      {
        label: 'Uₙ = a · rⁿ⁻¹',
        value: 'Uₙ = a · rⁿ⁻¹',
        title: 'Suku ke-n Barisan Geometri',
      },
      {
        label: 'sin²θ + cos²θ = 1',
        value: 'sin²θ + cos²θ = 1',
        title: 'Identitas Trigonometri',
      },
      {
        label: 'lim(x→a) f(x)',
        value: 'lim(x→a) f(x)',
        title: 'Limit Fungsi',
      },
      {
        label: 'f′(x) = lim(h→0) [f(x+h) - f(x)] / h',
        value: 'f′(x) = lim(h→0) [f(x+h) - f(x)] / h',
        title: 'Definisi Turunan Fungsi',
      },
      {
        label: '∫ f(x) dx = F(x) + C',
        value: '∫ f(x) dx = F(x) + C',
        title: 'Integral Tak Tentu',
      },
      {
        label: 'x̄ = (∑ xᵢ · fᵢ) / ∑ fᵢ',
        value: 'x̄ = (∑ xᵢ · fᵢ) / ∑ fᵢ',
        title: 'Rata-Rata Data Berkelompok',
      },
      {
        label: 'F = m · a',
        value: 'F = m · a',
        title: 'Hukum II Newton',
      },
      {
        label: 'Eₖ = ½m · v²',
        value: 'Eₖ = ½m · v²',
        title: 'Energi Kinetik',
      },
      {
        label: 'V = I · R',
        value: 'V = I · R',
        title: 'Hukum Ohm',
      },
      {
        label: 'pH = -log[H⁺]',
        value: 'pH = -log[H⁺]',
        title: 'Derajat Keasaman Kimia',
      },
      {
        label: 'H₂O + CO₂ ⇌ H₂CO₃',
        value: 'H₂O + CO₂ ⇌ H₂CO₃',
        title: 'Persamaan Reaksi Kesetimbangan',
      },
      {
        label: 'E_d = (%ΔQ) / (%ΔP)',
        value: 'Ed = (%ΔQ) / (%ΔP)',
        title: 'Koefisien Elastisitas Permintaan',
      },
      {
        label: 'Y = C + I + G + (X - M)',
        value: 'Y = C + I + G + (X - M)',
        title: 'Pendapatan Nasional (Pendekatan Pengeluaran)',
      },
    ],
  },
];

const SUPERSCRIPT_MAP: Record<string, string> = {
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
  i: 'ⁱ',
  n: 'ⁿ',
  x: 'ˣ',
  y: 'ʸ',
  '+': '⁺',
  '-': '⁻',
  '−': '⁻',
  '=': '⁼',
  '(': '⁽',
  ')': '⁾',
};

const SUBSCRIPT_MAP: Record<string, string> = {
  '0': '₀',
  '1': '₁',
  '2': '₂',
  '3': '₃',
  '4': '₄',
  '5': '₅',
  '6': '₆',
  '7': '₇',
  '8': '₈',
  '9': '₉',
  a: 'ₐ',
  e: 'ₑ',
  i: 'ᵢ',
  j: 'ⱼ',
  k: 'ₖ',
  m: 'ₘ',
  n: 'ₙ',
  o: 'ₒ',
  p: 'ₚ',
  r: 'ᵣ',
  s: 'ₛ',
  t: 'ₜ',
  u: 'ᵤ',
  v: 'ᵥ',
  x: 'ₓ',
  '+': '₊',
  '-': '₋',
  '−': '₋',
};

const SIMPLE_FRACTION_UNICODE: Record<string, string> = {
  '1/2': '½',
  '1/3': '⅓',
  '2/3': '⅔',
  '1/4': '¼',
  '3/4': '¾',
  '1/5': '⅕',
  '2/5': '⅖',
  '3/5': '⅗',
  '4/5': '⅘',
  '1/6': '⅙',
  '5/6': '⅚',
  '1/8': '⅛',
  '3/8': '⅜',
  '5/8': '⅝',
  '7/8': '⅞',
};

function unwrapBraceGroup(input: string, startIdx: number): { content: string; endIdx: number } | null {
  if (input[startIdx] !== '{') return null;
  let depth = 0;
  for (let i = startIdx; i < input.length; i++) {
    if (input[i] === '{') depth++;
    else if (input[i] === '}') {
      depth--;
      if (depth === 0) {
        return { content: input.slice(startIdx + 1, i), endIdx: i + 1 };
      }
    }
  }
  return null;
}

function replaceLatexFractions(input: string): string {
  let out = input;
  const cmdRegex = /\\(?:d|t)?frac\s*/;
  let safety = 0;
  while (safety < 40) {
    safety++;
    const match = cmdRegex.exec(out);
    if (!match) break;
    const afterCmd = match.index + match[0].length;
    const numGroup = unwrapBraceGroup(out, afterCmd);
    if (!numGroup) break;
    let denStart = numGroup.endIdx;
    while (denStart < out.length && /\s/.test(out[denStart])) denStart++;
    const denGroup = unwrapBraceGroup(out, denStart);
    if (!denGroup) break;

    const numClean = numGroup.content.trim();
    const denClean = denGroup.content.trim();
    const simpleKey = `${numClean}/${denClean}`;
    let formatted: string;
    if (SIMPLE_FRACTION_UNICODE[simpleKey]) {
      formatted = SIMPLE_FRACTION_UNICODE[simpleKey];
    } else {
      const wrapNum = /[\s+\-−×·/]/.test(numClean) ? `(${numClean})` : numClean;
      const wrapDen = /[\s+\-−×·/]/.test(denClean) ? `(${denClean})` : denClean;
      formatted = wrapNum.includes('(') || wrapDen.includes('(')
        ? `${wrapNum} / ${wrapDen}`
        : `${wrapNum}/${wrapDen}`;
    }
    out = out.slice(0, match.index) + formatted + out.slice(denGroup.endIdx);
  }
  return out;
}

function replaceLatexRoots(input: string): string {
  let out = input;
  const cmdRegex = /\\sqrt(?:\[([^\]]+)\])?\s*/;
  let safety = 0;
  while (safety < 40) {
    safety++;
    const match = cmdRegex.exec(out);
    if (!match) break;
    const degree = (match[1] || '').trim();
    const rootSymbol = degree === '3' ? '∛' : degree === '4' ? '∜' : '√';
    const afterCmd = match.index + match[0].length;
    const grp = unwrapBraceGroup(out, afterCmd);
    if (!grp) {
      out = out.slice(0, match.index) + rootSymbol + out.slice(afterCmd);
      continue;
    }
    const inner = grp.content.trim();
    const formatted =
      inner.length <= 2 && !/[\s+\-−×·/]/.test(inner)
        ? `${rootSymbol}${inner}`
        : `${rootSymbol}(${inner})`;
    out = out.slice(0, match.index) + formatted + out.slice(grp.endIdx);
  }
  return out;
}

function stripLatexMathDelimiters(input: string): string {
  return input
    .replace(/\$\$([\s\S]*?)\$\$/g, (_, inner: string) => inner.trim())
    .replace(/\\\(([\s\S]*?)\\\)/g, (_, inner: string) => inner.trim())
    .replace(/\\\[([\s\S]*?)\\\]/g, (_, inner: string) => inner.trim())
    .replace(/\$([^$\n]{1,200}?)\$/g, (full, inner: string) => {
      const trimmed = inner.trim();
      // Pertahankan jika hanya nominal mata uang murni seperti $50 atau $12.50
      if (/^\d+(?:[.,]\d+)?$/.test(trimmed)) {
        return full;
      }
      return trimmed;
    });
}

/**
 * Mengonversi notasi ketikan maupun sintaks LaTeX ($, $$, \frac, \sqrt, \sum, ^, _, <=, >=, !=, ->, <->)
 * menjadi teks biasa dan simbol matematika/sains Unicode baku agar tampil rapi di aplikasi, PDF, Word, dan Excel.
 */
export function convertAsciiMathToUnicode(text: string): string {
  if (!text) return '';
  let out = stripLatexMathDelimiters(String(text));

  // Hapus wrapper teks LaTeX sebelum parsing pecahan & akar
  out = out
    .replace(/\\(?:text|mathrm|mathbf|mathit|operatorname)\{([^{}]+)\}/g, '$1')
    .replace(/\\overline\{([^{}]+)\}/g, '$1\u0304')
    .replace(/\\bar\{([^{}]+)\}/g, '$1\u0304')
    .replace(/\\left\b|\\right\b/g, '')
    .replace(/\\(?:quad|qquad|,|;|:|!)/g, ' ');

  // Pecahan & akar bertingkat
  out = replaceLatexFractions(out);
  out = replaceLatexRoots(out);

  // Penjumlahan, integral, limit berbatas
  out = out
    .replace(/\\sum_\{([^{}]+)\}\^\{([^{}]+)\}/g, 'Σ ($1 → $2) ')
    .replace(/\\int_\{([^{}]+)\}\^\{([^{}]+)\}/g, '∫ ($1 → $2) ')
    .replace(/\\lim_\{([^{}]+)\}/g, (_, cond: string) => `lim (${cond.replace(/\\to|\\rightarrow/g, '→')}) `)
    .replace(/\^\\circ|\^\{\\circ\}/g, '°');

  // Simbol Yunani, operator matematika, fisika, kimia, logika & himpunan
  out = out
    .replace(/\\pi\b/g, 'π')
    .replace(/\\theta\b/g, 'θ')
    .replace(/\\alpha\b/g, 'α')
    .replace(/\\beta\b/g, 'β')
    .replace(/\\gamma\b/g, 'γ')
    .replace(/\\delta\b/g, 'δ')
    .replace(/\\Delta\b/g, 'Δ')
    .replace(/\\varepsilon\b|\\epsilon\b/g, 'ε')
    .replace(/\\eta\b/g, 'η')
    .replace(/\\lambda\b/g, 'λ')
    .replace(/\\mu\b/g, 'μ')
    .replace(/\\rho\b/g, 'ρ')
    .replace(/\\sigma\b/g, 'σ')
    .replace(/\\tau\b/g, 'τ')
    .replace(/\\Phi\b/g, 'Φ')
    .replace(/\\phi\b/g, 'φ')
    .replace(/\\Sigma\b|\\sum\b/g, 'Σ')
    .replace(/\\prod\b/g, '∏')
    .replace(/\\int\b/g, '∫')
    .replace(/\\partial\b/g, '∂')
    .replace(/\\nabla\b/g, '∇')
    .replace(/\\infty\b|\\inf\b/g, '∞')
    .replace(/\\times\b/g, '×')
    .replace(/\\cdot\b/g, '·')
    .replace(/\\div\b/g, '÷')
    .replace(/\\pm\b/g, '±')
    .replace(/\\mp\b/g, '∓')
    .replace(/\\neq\b|\\ne\b/g, '≠')
    .replace(/\\leq\b|\\le\b/g, '≤')
    .replace(/\\geq\b|\\ge\b/g, '≥')
    .replace(/\\approx\b/g, '≈')
    .replace(/\\equiv\b/g, '≡')
    .replace(/\\in\b/g, '∈')
    .replace(/\\notin\b/g, '∉')
    .replace(/\\subseteq\b/g, '⊆')
    .replace(/\\subset\b/g, '⊂')
    .replace(/\\cup\b/g, '∪')
    .replace(/\\cap\b/g, '∩')
    .replace(/\\emptyset\b/g, '∅')
    .replace(/\\forall\b/g, '∀')
    .replace(/\\exists\b/g, '∃')
    .replace(/\\neg\b|\\lnot\b/g, '¬')
    .replace(/\\land\b/g, '∧')
    .replace(/\\lor\b/g, '∨')
    .replace(/\\angle\b/g, '∠')
    .replace(/\\triangle\b/g, '△')
    .replace(/\\perp\b/g, '⊥')
    .replace(/\\parallel\b/g, '∥')
    .replace(/\\deg\b|\\circ\b/g, '°')
    .replace(/\\Omega\b/g, 'Ω')
    .replace(/\\omega\b/g, 'ω')
    .replace(/\\rightleftharpoons\b/g, '⇌')
    .replace(/\\Rightarrow\b|\\implies\b/g, '⇒')
    .replace(/\\Leftrightarrow\b|\\iff\b/g, '⇔')
    .replace(/\\rightarrow\b|\\to\b/g, '→')
    .replace(/\\leftarrow\b/g, '←')
    .replace(/\\therefore\b/g, '∴')
    .replace(/\\because\b/g, '∵')
    .replace(/<->/g, '⇌')
    .replace(/<=>/g, '⇔')
    .replace(/=>/g, '⇒')
    .replace(/->/g, '→')
    .replace(/<-/g, '←')
    .replace(/<=/g, '≤')
    .replace(/>=/g, '≥')
    .replace(/!=/g, '≠')
    .replace(/~=/g, '≈')
    .replace(/\+-/g, '±')
    .replace(/\^\{([0-9inxy+\-−=()]+)\}/g, (_, chars: string) =>
      chars
        .split('')
        .map((c) => SUPERSCRIPT_MAP[c] ?? c)
        .join('')
    )
    .replace(/\^([0-9nxy+\-−]+)/g, (_, chars: string) =>
      chars
        .split('')
        .map((c) => SUPERSCRIPT_MAP[c] ?? c)
        .join('')
    )
    .replace(/_\{([0-9aeijkmnoprstuvx+\-−]+)\}/g, (_, chars: string) =>
      chars
        .split('')
        .map((c) => SUBSCRIPT_MAP[c] ?? c)
        .join('')
    )
    .replace(/_([0-9nijk]+)/g, (_, chars: string) =>
      chars
        .split('')
        .map((c) => SUBSCRIPT_MAP[c] ?? c)
        .join('')
    )
    .replace(/[ \t]{2,}/g, ' ');

  return out;
}

