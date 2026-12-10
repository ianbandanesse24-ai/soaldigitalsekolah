export type QuestionType = 'PG' | 'ESAY' | 'JAWABAN_SINGKAT' | 'MENJODOHKAN';

export type CognitiveLevel = 'C1' | 'C2' | 'C3' | 'C4' | 'C5' | 'C6';

export type QuestionTier = 'LOTS' | 'MOTS' | 'HOTS';

export type ActiveModule =
  | 'dashboard'
  | 'profil_guru'
  | 'kisi_kisi'
  | 'kartu_soal'
  | 'naskah_soal';

export interface MatchingPair {
  id: string;
  premise: string;
  match: string;
}

export interface BabMateriConfig {
  id: string;
  namaBab: string;
  lingkupMateri: string;
  tpMode?: 'otomatis' | 'manual';
  tujuanPembelajaranList?: string[];
  elemenCp?: string;
  capaianPembelajaran?: string;
  jumlahSoal: number;
  isManualBab?: boolean;
}

export interface BabAnalysisNote {
  babId: string;
  namaBab: string;
  lingkupMateri: string;
  fokusKompetensi: string;
  cakupanKognitif: string;
  jumlahSoal: number;
}

export interface ExamAnalysisSummary {
  analyzedAt: string;
  mode: 'ai' | 'lokal';
  overview: string;
  perBabNotes: BabAnalysisNote[];
}

export interface QuestionManualFields {
  kdCp?: boolean;
  tujuanPembelajaran?: boolean;
  indikator?: boolean;
  rumusanSoal?: boolean;
  pembahasan?: boolean;
  sumberBuku?: boolean;
  customKeys?: string[];
}

export interface GeneratedQuestionAiResponse {
  indikator?: string;
  soal: string;
  butuh_gambar: boolean;
  jenis_gambar: 'ai' | 'svg';
  deskripsi_gambar: string;
  kode_svg: string;
  opsi: string[];
  pasangan?: { premise: string; match: string }[];
  kunci: string;
  pembahasan?: string;
}

export interface QuestionItem {
  id: string;
  nomor: number;
  type: QuestionType;
  babId?: string;
  namaBab?: string;
  kdCp: string;
  tujuanPembelajaran?: string;
  materi: string;
  indikator: string;
  levelKognitif: CognitiveLevel;
  tingkatanSoal: QuestionTier;
  bobot: number;
  sumberBuku: string;
  rumusanSoal: string;
  opsiPg: {
    A: string;
    B: string;
    C: string;
    D: string;
    E: string;
  };
  useOptionE: boolean;
  kunciPg: 'A' | 'B' | 'C' | 'D' | 'E';
  kunciEsai: string;
  kunciSingkat: string;
  pasanganMenjodohkan: MatchingPair[];
  pembahasan: string;
  catatanTelaah: string;
  butuhGambar?: boolean;
  jenisGambar?: 'ai' | 'svg' | 'manual' | 'matplotlib';
  deskripsiGambar?: string;
  kodeSvg?: string;
  gambarUrl?: string;
  gambarKeterangan?: string;
  gambarPosisi?: 'atas' | 'bawah';
  codeExecutionPython?: string;
  codeExecutionOutput?: string;
  customFields?: Record<string, string>;
  isAutoDraft?: boolean;
  manualFields?: QuestionManualFields;
}

export interface ExamMetadata {
  mataPelajaran: string;
  customSubjects?: string[];
  kelas: string;
  fase: string;
  jenjang: string;
  kelasSemester: string;
  judulUjian: string;
  namaSekolah: string;
  kurikulum: string;
  cpAcuanRegulasi?: string;
  cpAcuanRingkasan?: string;
  tahunAjaran: string;
  alokasiWaktu: string;
  penyusun: string;
  nipPenyusun: string;
  namaWakasekKurikulum?: string;
  nipWakasekKurikulum?: string;
  namaKetuaTimPenyusun?: string;
  nipKetuaTimPenyusun?: string;
  namaKepalaSekolah?: string;
  nipKepalaSekolah?: string;
  babMateriList: BabMateriConfig[];
  selectedQuestionTypes: Record<QuestionType, boolean>;
  tingkatanPersentase: Record<QuestionTier, number>;
  jumlahTotalSoal: number;
  komposisi: Record<QuestionType, number>;
  petunjukUmum: string;
  enableCodeExecution?: boolean;
  lastAnalysisSummary?: ExamAnalysisSummary;
}

export type MappedExamField =
  | 'nomor'
  | 'kdCp'
  | 'tujuanPembelajaran'
  | 'materi'
  | 'kelasSemester'
  | 'indikator'
  | 'levelKognitif'
  | 'tingkatanSoal'
  | 'type'
  | 'bobot'
  | 'sumberBuku'
  | 'rumusanSoal'
  | 'kunci'
  | 'pembahasan'
  | 'catatanTelaah'
  | 'mataPelajaran'
  | 'kurikulum'
  | 'namaSekolah'
  | 'penyusun'
  | 'tahunAjaran'
  | 'alokasiWaktu'
  | 'custom';

export interface ReferenceColumnDef {
  id: string;
  headerLabel: string;
  mappedField: MappedExamField;
  customValue?: string;
}

export interface UploadedFormatAcuan {
  fileName: string;
  fileType: string;
  fileSize: number;
  uploadedAt: string;
  detectedHeaders: string[];
  previewRows: string[][];
  rawHtml?: string;
  rawText?: string;
  dataUrl?: string;
  columns: ReferenceColumnDef[];
  detectedSampleValues?: Record<string, string>;
  detectedMetadata?: Partial<
    Pick<
      ExamMetadata,
      | 'namaSekolah'
      | 'judulUjian'
      | 'tahunAjaran'
      | 'alokasiWaktu'
      | 'penyusun'
      | 'mataPelajaran'
      | 'kelas'
      | 'fase'
      | 'jenjang'
    >
  >;
}

export interface ExamProjectState {
  metadata: ExamMetadata;
  questions: QuestionItem[];
  kisiKisiColumns: ReferenceColumnDef[];
  kisiKisiAcuan: UploadedFormatAcuan | null;
  kartuSoalFields: ReferenceColumnDef[];
  kartuSoalAcuan: UploadedFormatAcuan | null;
  lastSavedAt: string;
}
