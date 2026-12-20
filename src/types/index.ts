export type SleepHygieneFactors = {
  caffeineLimit: boolean; // Tidak minum kafein sore/malam
  screenOffMinutes: number; // Menit bebas layar sebelum tidur
  physicalActivity: boolean; // Olahraga berat malam
  coolDarkRoom: boolean; // Kamar dingin & gelap
};

export type SleepLogEntry = {
  id: string;
  date: string; // "YYYY-MM-DD", tanggal bangun
  dayName: string; // legacy, nama hari (ID) saat disimpan
  formattedDate: string; // legacy, tanggal terformat (ID) saat disimpan
  bedtime: string; // "HH:MM"
  wakeTime: string; // "HH:MM"
  durationMinutes: number;
  cleanSleepMinutes: number; // durasi - latensi
  latencyMinutes: number;
  cyclesCount: number;
  cycleDescription: string;
  isOptimal: boolean;
  freshnessScore: number; // 1 - 5
  freshnessLabel: string;
  hygieneFactors: SleepHygieneFactors;
  subjectiveNotes?: string;
  deviationMinutes?: number;
};

export type Language = 'id' | 'en';
export type ThemePreference = 'light' | 'dark' | 'system';

export type UserProfile = {
  id: string;
  displayName: string;
  email: string;
  timezone: string;
  targetSleepHours: number;
  wakeTimeAnchor: string; // "HH:MM"
  joinedDate: string; // "YYYY-MM-DD"
  language: Language;
  theme: ThemePreference;
  notifications: {
    circadianBedtimeWindow: boolean; // pengingat 45 menit sebelum jam tidur
    caffeineCutoff: boolean; // pengingat batas kafein 8 jam sebelum tidur
    weeklyReport: boolean; // pengingat ringkasan mingguan (Minggu 19:00)
  };
};

export type ActiveTab =
  | 'dashboard'
  | 'jurnal-harian'
  | 'kalkulator-siklus'
  | 'histori'
  | 'profil'
  | 'portal'
  | 'admin'
  | 'tentang';

export const ACTIVE_TABS: ActiveTab[] = [
  'dashboard',
  'jurnal-harian',
  'kalkulator-siklus',
  'histori',
  'profil',
  'portal',
  'admin',
  'tentang',
];

/** Habits that can be logged with one tap; the same habits as in the journal's hygiene factors. */
export type ActivityKind = 'coffee' | 'exercise' | 'screen' | 'dark_room';

export type ActivityEntry = {
  id: string;
  kind: ActivityKind;
  at: string; // ISO time
  /** False until the server has it (only used while signed in). */
  synced?: boolean;
};

export type ToastType = 'success' | 'info' | 'warning' | 'error';
export type TriggerToast = (title: string, description: string, type?: ToastType) => void;
