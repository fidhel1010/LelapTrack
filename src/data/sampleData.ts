import { Language, SleepLogEntry } from '../types/index.ts';
import { createEntry } from '../lib/entries.ts';
import { addDays } from '../lib/insights.ts';
import { formatMinutesTo24H } from '../utils/circadian.ts';

const NOTES: Record<Language, string[]> = {
  id: [
    'Bangun sebelum alarm, pikiran jernih.',
    'Sempat terbangun sekali tengah malam.',
    'Kopi sore membuat sulit terlelap.',
    'Kamar sejuk dan gelap, tidur nyenyak.',
    'Main ponsel terlalu lama sebelum tidur.',
    '',
  ],
  en: [
    'Woke up before the alarm, clear head.',
    'Woke up once in the middle of the night.',
    'Afternoon coffee made it hard to fall asleep.',
    'Cool, dark room — slept well.',
    'Too much phone time before bed.',
    '',
  ],
};

/** Deterministic pseudo-random sequence so the sample looks natural but stable. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

/**
 * Example journal for the `days` days ending yesterday (relative to `today`),
 * so date-based filters and weekly summaries have something to show.
 */
export function generateSampleLogs(today: string, language: Language, days = 28): SleepLogEntry[] {
  const rand = seeded(42);
  const logs: SleepLogEntry[] = [];
  for (let i = 1; i <= days; i++) {
    const date = addDays(today, -i);
    const caffeineLimit = rand() > 0.25;
    const coolDarkRoom = rand() > 0.3;
    const physicalActivity = rand() > 0.8;
    const screenOffMinutes = [0, 15, 30, 45, 60][Math.floor(rand() * 5)];
    // Poorer habits push bedtime later and lower freshness.
    const habitPenalty =
      (caffeineLimit ? 0 : 1) + (coolDarkRoom ? 0 : 1) + (physicalActivity ? 1 : 0) + (screenOffMinutes >= 30 ? 0 : 1);
    const bedMinutes = 22 * 60 + 30 + Math.round((rand() - 0.5) * 40) + habitPenalty * 10;
    const latency = 10 + Math.round(rand() * 10) + habitPenalty * 4;
    const wakeMinutes = 6 * 60 + 15 + Math.round((rand() - 0.5) * 30);
    const freshness = Math.max(1, Math.min(5, Math.round(4.6 - habitPenalty * 0.7 + (rand() - 0.5))));
    const notes = NOTES[language];
    logs.push(
      createEntry({
        id: `sample-${i}`,
        date,
        bedtime: formatMinutesTo24H(bedMinutes),
        wakeTime: formatMinutesTo24H(wakeMinutes),
        latencyMinutes: latency,
        freshnessScore: freshness,
        hygieneFactors: { caffeineLimit, screenOffMinutes, physicalActivity, coolDarkRoom },
        subjectiveNotes: notes[Math.floor(rand() * notes.length)] || undefined,
      })
    );
  }
  return logs;
}
