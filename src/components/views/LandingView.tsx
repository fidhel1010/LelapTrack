import React from 'react';
import { ActiveTab, Language } from '../../types/index.ts';
import { appText } from '../../i18n/app.ts';
import { Dict, useLocale, useText } from '../../i18n/context.tsx';
import { Icon } from '../ui.tsx';
import { Brand } from '../shell/Sidebar.tsx';
import { Footer } from '../Footer.tsx';
import { DoctorCartoon, SleepClinicScene } from '../illustrations/HealthIllustrations.tsx';

/*
 * Front page for new visitors: what LelapTrack does, how to start, and what each menu is for,
 * using the same menu names as the app. Shown on the first visit and at ?tab=tentang.
 */

type Tool = 'dashboard' | 'jurnal-harian' | 'kalkulator-siklus' | 'histori' | 'profil';
const TOOLS: Tool[] = ['dashboard', 'jurnal-harian', 'kalkulator-siklus', 'histori', 'profil'];
const TOOL_ICONS: Record<Tool, string> = {
  dashboard: 'space_dashboard',
  'jurnal-harian': 'edit_note',
  'kalkulator-siklus': 'calculate',
  histori: 'insights',
  profil: 'account_circle',
};

const TEXT: Dict<{
  navHow: string;
  navTools: string;
  navAbout: string;
  navFaq: string;
  signIn: string;
  tryFree: string;
  langSwitch: string;
  kicker: string;
  title1: string;
  title2: string;
  lead: string;
  ctaSignUp: string;
  ctaTry: string;
  ctaStart: string;
  noEmail: string;
  howKicker: string;
  howTitle: string;
  how: { title: string; body: string }[];
  toolsKicker: string;
  toolsTitle: string;
  toolsLead: string;
  what: string;
  when: string;
  tools: Record<Tool, { what: string; when: string }>;
  aboutKicker: string;
  aboutTitle: string;
  aboutBody: string;
  disclaimer: string;
  faqKicker: string;
  faq: { q: string; a: string }[];
  bandTitle: string;
  bandBody: string;
}> = {
  id: {
    navHow: 'Cara kerja',
    navTools: 'Alat',
    navAbout: 'Tentang',
    navFaq: 'Pertanyaan',
    signIn: 'Masuk',
    tryFree: 'Coba gratis',
    langSwitch: 'Switch to English',
    kicker: 'Jurnal tidur',
    title1: 'Tidur lebih teratur,',
    title2: 'mulai malam ini.',
    lead: 'Catat jam tidur, rasa segar di pagi hari, dan kebiasaan seperti minum kopi atau main HP sebelum tidur. LelapTrack menghitung siklus 90 menit dan menunjukkan polanya.',
    ctaSignUp: 'Daftar & langsung masuk',
    ctaTry: 'Coba tanpa akun',
    ctaStart: 'Mulai sekarang',
    noEmail: 'Tanpa verifikasi email, cukup username dan kata sandi.',
    howKicker: 'Cara kerja',
    howTitle: 'Tiga langkah, tanpa ribet',
    how: [
      { title: 'Catat tidur semalam', body: 'Isi jam tidur, jam bangun, dan rasa segar pagi ini di Jurnal Harian. Siklus dihitung otomatis.' },
      { title: 'Tambah aktivitas', body: 'Satu ketukan di Dashboard untuk mencatat kopi, olahraga, atau main HP sebelum tidur.' },
      { title: 'Lihat pola di Histori', body: 'Grafik 7, 30, atau 90 hari menunjukkan kebiasaan yang membuat tidurmu nyenyak.' },
    ],
    toolsKicker: 'Alat di LelapTrack',
    toolsTitle: 'Setiap menu, dijelaskan singkat',
    toolsLead: 'Nama menunya sama dengan yang kamu lihat di aplikasi.',
    what: 'Apa ini?',
    when: 'Kapan dipakai?',
    tools: {
      dashboard: { what: 'Ringkasan 7 hari, saran jam tidur malam ini, dan catat aktivitas cepat.', when: 'Setiap kali membuka aplikasi.' },
      'jurnal-harian': { what: 'Catatan tidur semalam: jam tidur, jam bangun, rasa segar, kebiasaan malam.', when: 'Setiap pagi setelah bangun.' },
      'kalkulator-siklus': {
        what: 'Tidur berjalan dalam siklus 90 menit. Alat ini mencari jam tidur agar kamu bangun di akhir siklus.',
        when: 'Sebelum tidur atau saat memasang alarm.',
      },
      histori: { what: 'Grafik tren, jendela tidur–bangun, dan dampak kebiasaan. Bisa ekspor CSV.', when: 'Seminggu sekali untuk melihat perkembangan.' },
      profil: { what: 'Target tidur, jam bangun, bahasa, tema, pengingat, dan cadangan data.', when: 'Saat pertama kali, lalu sesekali.' },
    },
    aboutKicker: 'Tentang',
    aboutTitle: 'Kenapa LelapTrack?',
    aboutBody:
      'Banyak orang tidur di jam yang berbeda setiap hari tanpa sadar. LelapTrack membantu melihat pola itu dari catatanmu sendiri, lalu menyarankan jam tidur yang pas dengan siklus 90 menit.',
    disclaimer: 'Alat bantu pencatatan, bukan perangkat medis.',
    faqKicker: 'Pertanyaan umum',
    faq: [
      { q: 'Perlu email atau verifikasi?', a: 'Tidak. Buat username dan kata sandi, akun langsung aktif.' },
      { q: 'Bisa dipakai tanpa akun?', a: 'Bisa. Data disimpan di browser ini saja. Buat akun kapan pun untuk menyimpannya di server dan membukanya dari perangkat lain.' },
      { q: 'Siapa yang bisa melihat dataku?', a: 'Kamu sendiri. Admin LelapTrack dapat melihat catatan aktivitas untuk mengelola layanan, dan bisa mengatur ulang kata sandi jika kamu lupa.' },
      { q: 'Bisa dibuka di HP?', a: 'Bisa. Tampilannya menyesuaikan layar HP, dan ada tombol catat di bagian bawah.' },
    ],
    bandTitle: 'Siap tidur lebih teratur?',
    bandBody: 'Mulai dengan satu catatan malam ini.',
  },
  en: {
    navHow: 'How it works',
    navTools: 'Tools',
    navAbout: 'About',
    navFaq: 'FAQ',
    signIn: 'Sign in',
    tryFree: 'Try it free',
    langSwitch: 'Ganti ke Bahasa Indonesia',
    kicker: 'Sleep journal',
    title1: 'Sleep more regularly,',
    title2: 'starting tonight.',
    lead: 'Log your bedtime, how fresh you feel in the morning, and habits like coffee or phone use before bed. LelapTrack counts 90-minute cycles and shows you the pattern.',
    ctaSignUp: 'Sign up & start',
    ctaTry: 'Try without an account',
    ctaStart: 'Start now',
    noEmail: 'No email verification, just a username and password.',
    howKicker: 'How it works',
    howTitle: 'Three easy steps',
    how: [
      { title: "Log last night's sleep", body: 'Enter bedtime, wake time and how fresh you feel in the Daily Journal. Cycles are counted for you.' },
      { title: 'Add activities', body: 'One tap on the Dashboard logs a coffee, exercise or phone use before bed.' },
      { title: 'See the pattern in History', body: '7, 30 or 90-day charts show which habits help you sleep well.' },
    ],
    toolsKicker: 'Tools in LelapTrack',
    toolsTitle: 'Every menu, briefly explained',
    toolsLead: 'The names match the menu in the app.',
    what: 'What is it?',
    when: 'When to use it?',
    tools: {
      dashboard: { what: "A 7-day summary, tonight's suggested bedtime and the quick activity log.", when: 'Every time you open the app.' },
      'jurnal-harian': { what: "Last night's sleep: bedtime, wake time, freshness and evening habits.", when: 'Every morning after waking up.' },
      'kalkulator-siklus': {
        what: 'Sleep runs in 90-minute cycles. This finds bedtimes so you wake at the end of a cycle.',
        when: 'Before bed or when setting an alarm.',
      },
      histori: { what: 'Trend charts, your sleep window and the effect of habits. Exports to CSV.', when: 'Once a week to see your progress.' },
      profil: { what: 'Sleep target, wake time, language, theme, reminders and backups.', when: 'At the start, then now and then.' },
    },
    aboutKicker: 'About',
    aboutTitle: 'Why LelapTrack?',
    aboutBody:
      'Many people go to bed at a different time every day without noticing. LelapTrack shows that pattern from your own notes and suggests bedtimes that fit 90-minute cycles.',
    disclaimer: 'A journaling aid, not a medical device.',
    faqKicker: 'FAQ',
    faq: [
      { q: 'Do I need an email or verification?', a: 'No. Pick a username and password and the account is ready.' },
      { q: 'Can I use it without an account?', a: 'Yes. Your data stays in this browser. Create an account any time to keep it on the server and open it on other devices.' },
      { q: 'Who can see my data?', a: 'You. LelapTrack admins can see the activity log to run the service, and can reset your password if you forget it.' },
      { q: 'Does it work on a phone?', a: 'Yes. The layout fits phone screens, with a log button at the bottom.' },
    ],
    bandTitle: 'Ready to sleep more regularly?',
    bandBody: 'Start with one entry tonight.',
  },
};

const sectionClass = 'max-w-[1240px] mx-auto w-full px-4 md:px-8';

export const LandingView: React.FC<{
  /** Accounts exist only when the API is configured. */
  cloudAvailable: boolean;
  onEnter: (tab: ActiveTab) => void;
  onLanguage: (lang: Language) => void;
}> = ({ cloudAvailable, onEnter, onLanguage }) => {
  const t = useText(TEXT);
  const app = useText(appText);
  const { lang } = useLocale();
  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });

  const pill =
    'inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-6 text-xs font-bold uppercase tracking-wider transition-[background-color,translate] motion-safe:hover:-translate-y-px';
  const primary = `${pill} bg-white text-indigo-800 hover:bg-indigo-50 shadow-[0_14px_30px_-14px_rgba(0,0,0,0.6)]`;
  const outline = `${pill} border border-line-strong text-ink hover:bg-soft`;

  return (
    <div className="min-h-screen flex flex-col bg-page text-ink">
      <header className="no-print sticky top-0 z-50 border-b border-line bg-page/85 backdrop-blur-xl">
        <div className={`${sectionClass} h-16 sm:h-20 flex items-center justify-between gap-4`}>
          <Brand onHome={() => onEnter('dashboard')} />
          <nav aria-label={app.mainNav} className="hidden md:flex items-center gap-1 text-sm text-muted">
            {(
              [
                ['how', t.navHow],
                ['tools', t.navTools],
                ['about', t.navAbout],
                ['faq', t.navFaq],
              ] as const
            ).map(([target, label]) => (
              <button key={target} type="button" onClick={() => scrollTo(target)} className="min-h-10 px-3 rounded-full hover:text-ink hover:bg-soft">
                {label}
              </button>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onLanguage(lang === 'id' ? 'en' : 'id')}
              aria-label={t.langSwitch}
              className="min-h-10 px-3 rounded-xl border border-line text-xs font-bold hover:bg-soft"
            >
              {lang === 'id' ? 'EN' : 'ID'}
            </button>
            {cloudAvailable && (
              <button type="button" onClick={() => onEnter('portal')} className={`${outline} hidden sm:inline-flex px-5`}>
                {t.signIn}
              </button>
            )}
            <button type="button" onClick={() => onEnter(cloudAvailable ? 'portal' : 'dashboard')} className={`${primary} px-5`}>
              {t.tryFree}
            </button>
          </div>
        </div>
      </header>

      <main id="main" tabIndex={-1} className="flex-1">
        <section className="relative overflow-hidden">
          <div aria-hidden="true" className="pointer-events-none absolute -top-32 left-1/4 h-96 w-[44rem] max-w-full rounded-full bg-circadian/20 blur-3xl"></div>
          <div className={`${sectionClass} relative py-12 sm:py-20 grid lg:grid-cols-2 gap-10 lg:gap-14 items-center`}>
            <div>
              <span className="inline-flex items-center rounded-full border border-line px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
                {t.kicker}
              </span>
              <h1 className="mt-5 font-display text-4xl sm:text-5xl font-extrabold leading-[1.05] tracking-tight">
                <span className="bg-linear-to-r from-bio to-brand bg-clip-text text-transparent">{t.title1}</span>
                <br />
                {t.title2}
              </h1>
              <p className="mt-5 max-w-xl text-base sm:text-lg leading-relaxed text-muted">{t.lead}</p>
              <div className="mt-7 flex flex-wrap gap-3">
                {cloudAvailable ? (
                  <>
                    <button type="button" onClick={() => onEnter('portal')} className={primary}>
                      {t.ctaSignUp}
                      <Icon name="arrow_forward" className="text-[18px]" />
                    </button>
                    <button type="button" onClick={() => onEnter('dashboard')} className={outline}>
                      {t.ctaTry}
                    </button>
                  </>
                ) : (
                  <button type="button" onClick={() => onEnter('dashboard')} className={primary}>
                    {t.ctaStart}
                    <Icon name="arrow_forward" className="text-[18px]" />
                  </button>
                )}
              </div>
              {cloudAvailable && (
                <p className="mt-4 flex items-center gap-2 text-sm text-muted">
                  <Icon name="check" className="text-[18px] text-ok" />
                  {t.noEmail}
                </p>
              )}
            </div>
            <div className="surface rounded-[1.75rem] border border-line p-5 sm:p-6">
              <SleepClinicScene className="w-full h-auto" />
            </div>
          </div>
        </section>

        <section id="how" className={`${sectionClass} py-12 sm:py-16 scroll-mt-24`} aria-labelledby="how-title">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-bio">{t.howKicker}</p>
          <h2 id="how-title" className="mt-2 font-display text-3xl font-extrabold">
            {t.howTitle}
          </h2>
          <ol className="mt-8 grid gap-4 md:grid-cols-3">
            {t.how.map((step, i) => (
              <li key={step.title} className="surface rounded-card border border-line p-6">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-soft-2 font-display font-bold text-bio">{i + 1}</span>
                <h3 className="mt-4 text-lg font-bold">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="tools" className={`${sectionClass} py-12 sm:py-16 scroll-mt-24`} aria-labelledby="tools-title">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-bio">{t.toolsKicker}</p>
          <h2 id="tools-title" className="mt-2 font-display text-3xl font-extrabold">
            {t.toolsTitle}
          </h2>
          <p className="mt-2 text-muted">{t.toolsLead}</p>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {TOOLS.map((tool) => (
              <li key={tool} className="surface rounded-card border border-line p-5">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand/15 text-brand">
                  <Icon name={TOOL_ICONS[tool]} className="text-[22px]" />
                </span>
                <h3 className="mt-4 text-lg font-bold">{app.nav[tool]}</h3>
                <p className="mt-3 text-[11px] font-bold uppercase tracking-wider text-subtle">{t.what}</p>
                <p className="mt-1 text-sm leading-relaxed">{t.tools[tool].what}</p>
                <p className="mt-3 text-[11px] font-bold uppercase tracking-wider text-subtle">{t.when}</p>
                <p className="mt-1 text-sm leading-relaxed">{t.tools[tool].when}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className={`${sectionClass} py-12 sm:py-16 grid gap-6 lg:grid-cols-2`}>
          <div id="about" className="surface rounded-card border border-line p-6 sm:p-8 flex flex-col sm:flex-row gap-6 items-start scroll-mt-24">
            <DoctorCartoon className="h-36 w-auto shrink-0" />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-bio">{t.aboutKicker}</p>
              <h2 className="mt-2 font-display text-2xl font-extrabold">{t.aboutTitle}</h2>
              <p className="mt-3 text-sm leading-relaxed text-muted">{t.aboutBody}</p>
              <p className="mt-3 text-xs text-subtle">{t.disclaimer}</p>
            </div>
          </div>
          <div id="faq" className="scroll-mt-24">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-bio">{t.faqKicker}</p>
            <div className="mt-3 space-y-3">
              {t.faq.map((item, i) => (
                <details key={item.q} open={i === 0} className="surface rounded-2xl border border-line px-5 py-4 group">
                  <summary className="cursor-pointer list-none flex items-center justify-between gap-3 font-semibold">
                    {item.q}
                    <Icon name="expand_more" className="text-[20px] text-muted transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-muted">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className={`${sectionClass} pb-16`}>
          <div className="night-panel rounded-[1.75rem] p-8 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6 text-white">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold">{t.bandTitle}</h2>
              <p className="mt-2 text-indigo-100">{t.bandBody}</p>
            </div>
            <button type="button" onClick={() => onEnter(cloudAvailable ? 'portal' : 'dashboard')} className={primary}>
              {cloudAvailable ? t.ctaSignUp : t.ctaStart}
              <Icon name="arrow_forward" className="text-[18px]" />
            </button>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};
