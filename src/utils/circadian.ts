/**
 * Circadian Rhythm and 90-Minute Ultradian Sleep Cycle Calculation Utilities
 */

export interface CycleRecommendation {
  cycles: number;
  totalDurationMinutes: number;
  durationHours: number;
  timeString: string;
  category: string;
  statusTag: string;
  tagColor: 'primary' | 'secondary' | 'warning' | 'error';
  isRecommended: boolean;
  description: string;
}

export function parseTimeToMinutes(timeStr: string): number {
  const parts = timeStr.trim().split(':');
  if (parts.length < 2) return 0;
  const hours = parseInt(parts[0], 10) || 0;
  const minutes = parseInt(parts[1], 10) || 0;
  return hours * 60 + minutes;
}

export function formatMinutesTo24H(totalMinutes: number): string {
  let normalized = totalMinutes % (24 * 60);
  if (normalized < 0) {
    normalized += 24 * 60;
  }
  const hours = Math.floor(normalized / 60);
  const minutes = normalized % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export function formatDurationIndonesian(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (m === 0) return `${h}j 00m`;
  return `${h}j ${String(m).padStart(2, '0')}m`;
}

/**
 * Calculates optimal bedtime recommendations given a target wake-up time.
 * Formula: Bedtime = TargetWake - (Cycles * 90m) - Latency (15m)
 */
export function calculateBedtimesForWakeTime(
  wakeHour: number,
  wakeMinute: number,
  latencyMinutes: number = 15
): CycleRecommendation[] {
  const targetWakeMinutes = wakeHour * 60 + wakeMinute;
  const cycleCounts = [3, 4, 5, 6];

  return cycleCounts.map((cycles) => {
    const sleepMinutes = cycles * 90;
    const bedtimeMinutes = targetWakeMinutes - sleepMinutes - latencyMinutes;
    const timeString = formatMinutesTo24H(bedtimeMinutes);
    const durationHours = sleepMinutes / 60;

    let category = 'Baik / Memadai';
    let statusTag = 'Siklus Penuh';
    let tagColor: 'primary' | 'secondary' | 'warning' | 'error' = 'primary';
    let isRecommended = false;
    let description = '';

    if (cycles === 3) {
      category = 'Cukup / Darurat (Tidur Singkat)';
      statusTag = 'Darurat';
      tagColor = 'error';
      description =
        'Hanya disarankan bila waktu sangat terbatas. Cukup untuk memulihkan fungsi kognitif darurat, namun mengorbankan durasi deep REM.';
    } else if (cycles === 4) {
      category = 'Baik / Memadai';
      statusTag = 'Memadai';
      tagColor = 'warning';
      description =
        'Ambang batas minimum yang direkomendasikan secara klinis untuk menjaga ketahanan sistem kekebalan tubuh dan retensi memori kerja.';
    } else if (cycles === 5) {
      category = 'Sangat Segar / Optimal';
      statusTag = 'Rekomendasi Ideal Dewasa';
      tagColor = 'primary';
      isRecommended = true;
      description =
        'Pola emas fisiologis: memfasilitasi regenerasi seluler, sintesis hormon pertumbuhan secara tuntas, serta konsolidasi emosional.';
    } else if (cycles === 6) {
      category = 'Pemulihan Ekstra / Atletis';
      statusTag = 'Ekstra Recovery';
      tagColor = 'secondary';
      description =
        'Dianjurkan khusus untuk atlet, individu dalam pemulihan cedera fisik intensif, atau saat menebus akumulasi utang tidur mingguan.';
    }

    return {
      cycles,
      totalDurationMinutes: sleepMinutes,
      durationHours,
      timeString,
      category,
      statusTag,
      tagColor,
      isRecommended,
      description,
    };
  });
}

/**
 * Calculates optimal wake times given an intended bedtime.
 * Formula: WakeTime = Bedtime + Latency (15m) + (Cycles * 90m)
 */
export function calculateWakeTimesForBedtime(
  bedHour: number,
  bedMinute: number,
  latencyMinutes: number = 15
): CycleRecommendation[] {
  const bedMinutes = bedHour * 60 + bedMinute;
  const cycleCounts = [3, 4, 5, 6];

  return cycleCounts.map((cycles) => {
    const sleepMinutes = cycles * 90;
    const wakeMinutes = bedMinutes + latencyMinutes + sleepMinutes;
    const timeString = formatMinutesTo24H(wakeMinutes);
    const durationHours = sleepMinutes / 60;

    let category = 'Baik / Memadai';
    let statusTag = 'Siklus Penuh';
    let tagColor: 'primary' | 'secondary' | 'warning' | 'error' = 'primary';
    let isRecommended = false;
    let description = '';

    if (cycles === 3) {
      category = 'Cukup / Darurat (Tidur Singkat)';
      statusTag = 'Darurat';
      tagColor = 'error';
      description =
        'Bangun di akhir siklus ke-3 (270 menit). Meminimalkan pusing pagi namun energi jangka panjang terbatas.';
    } else if (cycles === 4) {
      category = 'Baik / Memadai';
      statusTag = 'Memadai';
      tagColor = 'warning';
      description =
        'Bangun di akhir siklus ke-4 (360 menit). Cukup untuk aktivitas harian normal tanpa penurunan performa kognitif berat.';
    } else if (cycles === 5) {
      category = 'Sangat Segar / Optimal';
      statusTag = 'Rekomendasi Ideal Dewasa';
      tagColor = 'primary';
      isRecommended = true;
      description =
        'Bangun tepat setelah siklus ke-5 REM tuntas. Menyediakan pelepasan neurotransmiter segar dan bebas dari inersia tidur.';
    } else if (cycles === 6) {
      category = 'Pemulihan Ekstra / Atletis';
      statusTag = 'Ekstra Recovery';
      tagColor = 'secondary';
      description =
        'Bangun setelah 9.0 jam pemulihan mendalam. Direkomendasikan pasca aktivitas fisik ekstrem atau saat pemulihan sakit.';
    }

    return {
      cycles,
      totalDurationMinutes: sleepMinutes,
      durationHours,
      timeString,
      category,
      statusTag,
      tagColor,
      isRecommended,
      description,
    };
  });
}

/**
 * Computes duration, cycles, and compliance between bedtime and wakeTime
 */
export function evaluateSleepEntry(
  bedtimeStr: string,
  wakeTimeStr: string,
  latencyMinutes: number = 15
): {
  totalMinutes: number;
  cleanSleepMinutes: number;
  cycles: number;
  cycleLabel: string;
  isOptimal: boolean;
} {
  const bedM = parseTimeToMinutes(bedtimeStr);
  const wakeM = parseTimeToMinutes(wakeTimeStr);

  let rawDiff = wakeM - bedM;
  if (rawDiff <= 0) {
    rawDiff += 24 * 60; // spans midnight
  }

  const cleanSleepMinutes = Math.max(0, rawDiff - latencyMinutes);
  const rawCycles = cleanSleepMinutes / 90;
  const roundedCycles = Math.round(rawCycles * 10) / 10;

  // Determine if it matches near full 90-min cycle (deviation <= 12 min)
  const remainder = cleanSleepMinutes % 90;
  const isNearCycle = remainder <= 12 || remainder >= 78;
  const isOptimal = isNearCycle && cleanSleepMinutes >= 420; // 7+ hours and clean cycle

  let cycleLabel = `${Math.round(roundedCycles)} Siklus Utuh`;
  if (!isNearCycle) {
    const diffToCycle = remainder > 45 ? remainder - 90 : remainder;
    cycleLabel = `${roundedCycles} Siklus (${diffToCycle > 0 ? '+' : ''}${diffToCycle}m)`;
  }

  return {
    totalMinutes: rawDiff,
    cleanSleepMinutes,
    cycles: roundedCycles,
    cycleLabel,
    isOptimal,
  };
}

/**
 * Calculates consistency percentage based on target sleep hours and wake time standard deviation.
 */
export function calculateConsistencyScore(
  durationsInHours: number[],
  targetHours: number = 8.0
): number {
  if (durationsInHours.length === 0) return 0;

  // Calculate adherence to target
  let totalAdherence = 0;
  for (const d of durationsInHours) {
    const diff = Math.abs(d - targetHours);
    const score = Math.max(0, 100 - (diff / targetHours) * 80);
    totalAdherence += score;
  }
  const avgAdherence = totalAdherence / durationsInHours.length;
  return Math.min(99, Math.max(70, Math.round(avgAdherence)));
}

/**
 * Parses a "YYYY-MM-DD" string as a LOCAL calendar date.
 * `new Date("YYYY-MM-DD")` is parsed as UTC midnight, which shifts the day
 * backwards in timezones behind UTC.
 */
export function parseLocalDate(dateStr: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return null;
  const [, y, m, d] = match;
  const date = new Date(Number(y), Number(m) - 1, Number(d));
  return isNaN(date.getTime()) ? null : date;
}

/** Formats a Date as local "YYYY-MM-DD". */
export function toLocalDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

type SleepMetricsFields = {
  bedtime: string;
  wakeTime: string;
  latencyMinutes: number;
  durationMinutes: number;
  cleanSleepMinutes: number;
  cyclesCount: number;
  cycleDescription: string;
  isOptimal: boolean;
};

/** Recomputes the derived sleep metrics so they always match evaluateSleepEntry. */
export function withComputedMetrics<T extends SleepMetricsFields>(entry: T): T {
  const r = evaluateSleepEntry(entry.bedtime, entry.wakeTime, entry.latencyMinutes);
  return {
    ...entry,
    durationMinutes: r.totalMinutes,
    cleanSleepMinutes: r.cleanSleepMinutes,
    cyclesCount: r.cycles,
    cycleDescription: r.cycleLabel,
    isOptimal: r.isOptimal,
  };
}

/** Sorts entries newest date first (stable for equal dates). */
export function sortByDateDesc<T extends { date: string }>(entries: T[]): T[] {
  return [...entries].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}
