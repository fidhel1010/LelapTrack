/** Builds an iCalendar event (optionally daily) that phones and calendars can import. */
export function buildIcsEvent(opts: {
  uid: string;
  title: string;
  description: string;
  date: string; // "YYYY-MM-DD" of first occurrence
  time: string; // "HH:MM"
  timezone: string;
  durationMinutes?: number;
  daily?: boolean;
  alarmMinutesBefore?: number;
  now?: Date;
}): string {
  const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/[,;]/g, (m) => `\\${m}`);
  const [y, mo, d] = opts.date.split('-');
  const [h, mi] = opts.time.split(':');
  const start = `${y}${mo}${d}T${h.padStart(2, '0')}${mi.padStart(2, '0')}00`;
  const dur = opts.durationMinutes ?? 15;
  const stamp = (opts.now ?? new Date()).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//LelapTrack//ID',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${opts.uid}`,
    `DTSTAMP:${stamp}`,
    `DTSTART;TZID=${opts.timezone}:${start}`,
    `DURATION:PT${dur}M`,
    `SUMMARY:${esc(opts.title)}`,
    `DESCRIPTION:${esc(opts.description)}`,
  ];
  if (opts.daily) lines.push('RRULE:FREQ=DAILY');
  lines.push(
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${esc(opts.title)}`,
    `TRIGGER:-PT${opts.alarmMinutesBefore ?? 0}M`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR'
  );
  return lines.join('\r\n');
}
