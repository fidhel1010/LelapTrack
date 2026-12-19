/**
 * Weekly report as a standalone printable HTML page. The browser's print dialog
 * offers "Save as PDF", so no PDF library is needed.
 */
import { Language, SleepLogEntry, UserProfile } from '../types/index.ts';
import { addDays, logsBetween, qualityLevel, summarize } from './insights.ts';
import { formatDate, formatDuration, formatNumber } from '../i18n/context.tsx';
import { common } from '../i18n/common.ts';

const TEXT = {
  id: {
    title: 'Laporan Tidur Mingguan',
    period: 'Periode',
    name: 'Nama',
    target: 'Target tidur',
    entries: 'Jumlah entri',
    avgDuration: 'Rata-rata durasi',
    avgCycles: 'Rata-rata siklus',
    consistency: 'Skor konsistensi',
    freshness: 'Rata-rata kesegaran',
    latency: 'Rata-rata latensi',
    debt: 'Selisih vs target',
    optimal: 'Malam optimal',
    date: 'Tanggal',
    bed: 'Tidur',
    wake: 'Bangun',
    duration: 'Durasi',
    cycles: 'Siklus',
    fresh: 'Kesegaran',
    notes: 'Catatan',
    empty: 'Tidak ada entri pada periode ini.',
    disclaimer:
      'LelapTrack adalah alat bantu pencatatan, bukan perangkat medis. Konsultasikan keluhan tidur kepada tenaga kesehatan.',
    generated: 'Dibuat',
  },
  en: {
    title: 'Weekly Sleep Report',
    period: 'Period',
    name: 'Name',
    target: 'Sleep target',
    entries: 'Entries',
    avgDuration: 'Average duration',
    avgCycles: 'Average cycles',
    consistency: 'Consistency score',
    freshness: 'Average freshness',
    latency: 'Average latency',
    debt: 'Difference vs target',
    optimal: 'Optimal nights',
    date: 'Date',
    bed: 'Bed',
    wake: 'Wake',
    duration: 'Duration',
    cycles: 'Cycles',
    fresh: 'Freshness',
    notes: 'Notes',
    empty: 'No entries in this period.',
    disclaimer: 'LelapTrack is a journaling aid, not a medical device. Talk to a health professional about sleep problems.',
    generated: 'Generated',
  },
};

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export function buildWeeklyReportHtml(
  logs: SleepLogEntry[],
  user: UserProfile,
  today: string,
  lang: Language,
  tzLabel: string
): string {
  const t = TEXT[lang];
  const c = common[lang];
  const start = addDays(today, -6);
  const week = logsBetween(logs, start, today).sort((a, b) => a.date.localeCompare(b.date));
  const s = summarize(week, user.targetSleepHours);
  const stat = (label: string, value: string) =>
    `<div class="stat"><div class="label">${label}</div><div class="value">${value}</div></div>`;
  const rows = week
    .map(
      (e) => `<tr>
        <td>${escapeHtml(formatDate(e.date, lang, 'medium'))}</td>
        <td>${e.bedtime} ${tzLabel}</td>
        <td>${e.wakeTime} ${tzLabel}</td>
        <td>${formatDuration(e.durationMinutes, lang)}</td>
        <td>${formatNumber(e.cyclesCount, lang)}</td>
        <td>${e.freshnessScore}/5</td>
        <td>${escapeHtml(e.subjectiveNotes ?? '')}</td>
      </tr>`
    )
    .join('');

  return `<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><title>${t.title}</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: Inter, system-ui, sans-serif; color: #131b2e; margin: 32px; font-size: 12px; }
  h1 { font-size: 22px; margin: 0 0 4px; }
  .meta { color: #444656; margin-bottom: 20px; }
  .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 20px; }
  .stat { border: 1px solid #e2e8f0; padding: 10px; }
  .label { font-size: 10px; text-transform: uppercase; letter-spacing: .05em; color: #5f6175; }
  .value { font-size: 16px; font-weight: 700; margin-top: 4px; }
  table { width: 100%; border-collapse: collapse; }
  th, td { text-align: left; padding: 6px 8px; border-bottom: 1px solid #e2e8f0; vertical-align: top; }
  th { background: #f2f3ff; font-size: 10px; text-transform: uppercase; letter-spacing: .05em; }
  .footer { margin-top: 24px; color: #5f6175; font-size: 10px; }
  @page { margin: 16mm; }
</style></head><body>
  <h1>LelapTrack — ${t.title}</h1>
  <div class="meta">
    ${t.period}: ${escapeHtml(formatDate(start, lang, 'medium'))} – ${escapeHtml(formatDate(today, lang, 'medium'))}
    ${user.displayName ? ` · ${t.name}: ${escapeHtml(user.displayName)}` : ''}
    · ${t.target}: ${formatNumber(user.targetSleepHours, lang)} ${c.hoursShort}
  </div>
  <div class="grid">
    ${stat(t.entries, String(s.count))}
    ${stat(t.avgDuration, s.count ? formatDuration(s.avgDurationMin, lang) : '–')}
    ${stat(t.avgCycles, s.count ? formatNumber(s.avgCycles, lang) : '–')}
    ${stat(t.consistency, s.consistency !== null ? `${s.consistency}/100` : '–')}
    ${stat(t.freshness, s.count ? `${formatNumber(s.avgFreshness, lang)}/5 (${c.quality[qualityLevel(s.avgFreshness)]})` : '–')}
    ${stat(t.latency, s.count ? `${s.avgLatency} ${c.minutes}` : '–')}
    ${stat(t.debt, s.count ? formatDuration(s.sleepDebtMin, lang) : '–')}
    ${stat(t.optimal, s.count ? `${s.optimalCount}/${s.count}` : '–')}
  </div>
  ${
    week.length
      ? `<table><thead><tr><th>${t.date}</th><th>${t.bed}</th><th>${t.wake}</th><th>${t.duration}</th><th>${t.cycles}</th><th>${t.fresh}</th><th>${t.notes}</th></tr></thead><tbody>${rows}</tbody></table>`
      : `<p>${t.empty}</p>`
  }
  <p class="footer">${t.generated}: ${escapeHtml(new Date().toLocaleString(lang === 'en' ? 'en-US' : 'id-ID'))}. ${t.disclaimer}</p>
</body></html>`;
}

/** Prints an HTML document through a hidden iframe (no pop-up needed). */
export function printHtml(html: string) {
  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
  document.body.appendChild(iframe);
  const doc = iframe.contentDocument!;
  doc.open();
  doc.write(html);
  doc.close();
  const cleanup = () => setTimeout(() => iframe.remove(), 1000);
  iframe.contentWindow!.addEventListener('afterprint', cleanup);
  setTimeout(() => {
    iframe.contentWindow!.focus();
    iframe.contentWindow!.print();
    // Safari may not fire afterprint
    setTimeout(cleanup, 60_000);
  }, 250);
}
