import React from 'react';
import { Dict, useLocale } from '../../i18n/context.tsx';
import { Icon } from '../ui.tsx';
import { DoctorSariCartoon } from '../illustrations/HealthIllustrations.tsx';

type Point = { icon: string; text: string };

const id = {
  kicker: 'Jurnal Anda, perangkat Anda',
  title: 'Tidur nyenyak, catatan tetap rapi',
  cloud: [
    { icon: 'devices', text: 'Buka jurnal yang sama dari perangkat lain.' },
    { icon: 'cloud_sync', text: 'Perubahan jurnal dan profil tersinkron otomatis.' },
    { icon: 'download', text: 'Cadangan JSON tetap bisa diunduh dari Profil.' },
  ] as Point[],
  local: [
    { icon: 'smartphone', text: 'Semua jurnal tersimpan di browser ini.' },
    { icon: 'cloud_off', text: 'Tidak ada data yang dikirim ke server.' },
    { icon: 'download', text: 'Pindahkan data lewat cadangan JSON di Profil.' },
  ] as Point[],
};

const TEXT: Dict<typeof id> = {
  id,
  en: {
    kicker: 'Your journal, your devices',
    title: 'Sleep well, keep your notes tidy',
    cloud: [
      { icon: 'devices', text: 'Open the same journal from another device.' },
      { icon: 'cloud_sync', text: 'Journal and profile changes sync automatically.' },
      { icon: 'download', text: 'You can still download a JSON backup from Profile.' },
    ],
    local: [
      { icon: 'smartphone', text: 'Every entry is stored in this browser.' },
      { icon: 'cloud_off', text: 'No data is sent to a server.' },
      { icon: 'download', text: 'Move your data with a JSON backup from Profile.' },
    ],
  },
};

/** Illustrated night panel beside the account forms. `cloud` picks the copy for synced or local-only installs. */
export const AuthAside: React.FC<{ cloud: boolean; className?: string }> = ({ cloud, className = '' }) => {
  const { lang } = useLocale();
  const t = TEXT[lang];
  const points = cloud ? t.cloud : t.local;
  return (
    <aside
      className={`relative overflow-hidden rounded-card night-panel text-white ring-1 ring-white/15 shadow-[0_24px_50px_-26px_rgba(15,23,42,0.8),inset_0_1px_0_rgba(255,255,255,0.12)] ${className}`}
    >
      <div aria-hidden="true" className="rail-stars pointer-events-none absolute inset-0"></div>
      <div className="relative grid gap-6 p-6 sm:p-8 sm:grid-cols-[auto_1fr] lg:grid-cols-1 items-center">
        <DoctorSariCartoon className="mx-auto h-40 w-auto sm:h-44 lg:h-52 motion-safe:animate-float" />
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-teal-200">{t.kicker}</p>
          <h2 className="mt-1 font-display text-xl font-bold leading-snug">{t.title}</h2>
          <ul className="mt-4 space-y-3">
            {points.map((p) => (
              <li key={p.icon} className="flex items-start gap-3 text-sm text-indigo-100">
                <span
                  aria-hidden="true"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/15 text-teal-200"
                >
                  <Icon name={p.icon} className="text-[17px]" />
                </span>
                <span className="pt-1.5 leading-snug">{p.text}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </aside>
  );
};
