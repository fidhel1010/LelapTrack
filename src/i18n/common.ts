import type { Dict } from './context.tsx';
import type { HygieneKey, QualityLevel } from '../lib/insights.ts';

type Common = {
  appName: string;
  freshness: Record<number, { title: string; subtitle: string }>;
  quality: Record<QualityLevel, string>;
  hygiene: Record<HygieneKey, string>;
  cycles: (n: string) => string;
  minutes: string;
  hoursShort: string;
  perNight: string;
  noData: string;
  needTwoEntries: string;
  optimal: string;
  partial: string;
  edit: string;
  delete: string;
  cancel: string;
  save: string;
  close: string;
  back: string;
  loading: string;
  storageLocal: string;
  storageCloud: string;
  storageSyncing: string;
  storageError: string;
  sampleBanner: string;
  removeSample: string;
  confirmDelete: (date: string) => string;
  entryDeleted: string;
  entryDeletedBody: string;
  skipToContent: string;
};

export const common: Dict<Common> = {
  id: {
    appName: 'LelapTrack',
    freshness: {
      1: { title: 'Sangat Lelah', subtitle: 'Inersia berat' },
      2: { title: 'Mengantuk', subtitle: 'Kurang pulih' },
      3: { title: 'Cukup', subtitle: 'Kondisi standar' },
      4: { title: 'Segar & Fokus', subtitle: 'Pulih baik' },
      5: { title: 'Sangat Prima', subtitle: 'Bugar maksimal' },
    },
    quality: { excellent: 'Sangat Baik', good: 'Baik', fair: 'Cukup', poor: 'Kurang' },
    hygiene: {
      noCaffeine: 'Tanpa kafein sore/malam',
      screenOff: 'Bebas layar ≥ 30 menit',
      coolDarkRoom: 'Kamar sejuk & gelap',
      noLateExercise: 'Tanpa olahraga berat malam',
    },
    cycles: (n) => `${n} siklus`,
    minutes: 'menit',
    hoursShort: 'jam',
    perNight: '/ malam',
    noData: 'Belum ada data',
    needTwoEntries: 'Butuh minimal 2 entri',
    optimal: 'Optimal',
    partial: 'Parsial',
    edit: 'Edit',
    delete: 'Hapus',
    cancel: 'Batal',
    save: 'Simpan',
    close: 'Tutup',
    back: 'Kembali',
    loading: 'Memuat…',
    storageLocal: 'Tersimpan di perangkat ini',
    storageCloud: 'Tersinkron ke akun',
    storageSyncing: 'Menyinkronkan…',
    storageError: 'Sinkronisasi gagal',
    sampleBanner: 'Anda sedang melihat data contoh. Hapus kapan saja sebelum mulai mencatat.',
    removeSample: 'Hapus data contoh',
    confirmDelete: (date) => `Hapus entri jurnal ${date}?`,
    entryDeleted: 'Entri dihapus',
    entryDeletedBody: 'Catatan tidur berhasil dihapus.',
    skipToContent: 'Lewati ke konten utama',
  },
  en: {
    appName: 'LelapTrack',
    freshness: {
      1: { title: 'Exhausted', subtitle: 'Heavy inertia' },
      2: { title: 'Drowsy', subtitle: 'Under-recovered' },
      3: { title: 'Okay', subtitle: 'Baseline' },
      4: { title: 'Fresh & Focused', subtitle: 'Well recovered' },
      5: { title: 'Excellent', subtitle: 'Fully restored' },
    },
    quality: { excellent: 'Excellent', good: 'Good', fair: 'Fair', poor: 'Poor' },
    hygiene: {
      noCaffeine: 'No afternoon/evening caffeine',
      screenOff: 'Screen-free ≥ 30 min',
      coolDarkRoom: 'Cool & dark room',
      noLateExercise: 'No intense late exercise',
    },
    cycles: (n) => `${n} cycles`,
    minutes: 'min',
    hoursShort: 'h',
    perNight: '/ night',
    noData: 'No data yet',
    needTwoEntries: 'Needs at least 2 entries',
    optimal: 'Optimal',
    partial: 'Partial',
    edit: 'Edit',
    delete: 'Delete',
    cancel: 'Cancel',
    save: 'Save',
    close: 'Close',
    back: 'Back',
    loading: 'Loading…',
    storageLocal: 'Stored on this device',
    storageCloud: 'Synced to your account',
    storageSyncing: 'Syncing…',
    storageError: 'Sync failed',
    sampleBanner: 'You are viewing sample data. Remove it any time before you start logging.',
    removeSample: 'Remove sample data',
    confirmDelete: (date) => `Delete the journal entry for ${date}?`,
    entryDeleted: 'Entry deleted',
    entryDeletedBody: 'The sleep entry was removed.',
    skipToContent: 'Skip to main content',
  },
};

/** Human cycle label computed from data, e.g. "4.8 siklus (−12m)". */
export function cycleLabel(cycles: number, cleanMinutes: number, lang: 'id' | 'en'): string {
  const remainder = cleanMinutes % 90;
  const near = remainder <= 12 || remainder >= 78;
  const word = lang === 'en' ? 'cycles' : 'siklus';
  if (near) return `${Math.round(cycles)} ${word}${lang === 'en' ? ' (complete)' : ' utuh'}`;
  const diff = remainder > 45 ? remainder - 90 : remainder;
  const num = new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'id-ID', { maximumFractionDigits: 1 }).format(cycles);
  return `${num} ${word} (${diff > 0 ? '+' : '−'}${Math.abs(diff)}m)`;
}
