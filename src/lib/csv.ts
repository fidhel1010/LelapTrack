import { SleepLogEntry } from '../types/index.ts';

export const csvCell = (value: string | number | undefined) =>
  `"${String(value ?? '').replace(/"/g, '""')}"`;

export function logsToCsv(logs: SleepLogEntry[], headers: string[]): string {
  const rows = logs.map((e) =>
    [
      csvCell(e.date),
      csvCell(e.bedtime),
      csvCell(e.wakeTime),
      e.durationMinutes,
      e.cleanSleepMinutes,
      e.latencyMinutes,
      e.cyclesCount,
      e.isOptimal ? 1 : 0,
      e.freshnessScore,
      e.hygieneFactors.caffeineLimit ? 1 : 0,
      e.hygieneFactors.screenOffMinutes,
      e.hygieneFactors.physicalActivity ? 1 : 0,
      e.hygieneFactors.coolDarkRoom ? 1 : 0,
      csvCell(e.subjectiveNotes),
    ].join(',')
  );
  // BOM so Excel opens UTF-8 correctly
  return '\ufeff' + [headers.map(csvCell).join(','), ...rows].join('\n');
}
