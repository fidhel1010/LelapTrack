import React, { useState } from 'react';
import { ActiveTab, SleepLogEntry, TriggerToast, UserProfile } from '../../types/index.ts';
import { Dict, useLocale } from '../../i18n/context.tsx';
import { common } from '../../i18n/common.ts';
import * as cloud from '../../lib/cloud.ts';
import { StorageChip, type StorageStatus } from '../StorageChip.tsx';
import { Button, Card, Field, Icon, PageHeader, PageTitle, inputClass } from '../ui.tsx';
import { AuthAside } from '../auth/AuthAside.tsx';
import { AuthWindowScene, type MoonMood } from '../auth/AuthWindowScene.tsx';

const id = {
  trail: 'Akun',
  kicker: 'Akun',
  title: 'Akun LelapTrack',
  description: 'Masuk untuk menyimpan jurnal di server dan membukanya dari perangkat lain.',
  disabledTitle: 'Akun cloud belum diaktifkan',
  disabledBody:
    'Instalasi LelapTrack ini berjalan sepenuhnya di perangkat Anda. Jurnal disimpan di browser ini dan tidak dikirim ke server. Untuk memindahkan data ke perangkat lain, gunakan "Unduh cadangan" di halaman Profil.',
  disabledAdmin: 'Pengelola situs dapat mengaktifkan akun dengan menjalankan server (docker compose up) dan mengisi VITE_API_URL.',
  toProfile: 'Buka Profil & cadangan',
  login: 'Masuk',
  register: 'Daftar',
  username: 'Username',
  usernameHint: '3–20 karakter: huruf kecil, angka, titik atau garis bawah.',
  usernameInvalid: 'Username harus 3–20 karakter: huruf kecil, angka, titik atau garis bawah.',
  password: 'Kata sandi',
  passwordHint: 'Minimal 8 karakter.',
  capsLock: 'Caps Lock sedang aktif.',
  forgotHint: 'Lupa kata sandi? Minta admin LelapTrack membuat kata sandi sementara, lalu ganti sendiri setelah masuk.',
  loginTitle: 'Selamat datang kembali',
  loginDescription: 'Masuk untuk membuka jurnalmu dari perangkat mana pun.',
  registerTitle: 'Buat akun dalam 10 detik',
  registerDescription: 'Cukup username dan kata sandi, tanpa email. Akun langsung aktif.',
  needUsername: 'Isi username dulu.',
  needPassword: 'Isi kata sandi dulu.',
  ruleLength: '3–20 karakter',
  ruleChars: 'Huruf kecil, angka, titik atau garis bawah',
  strength: 'Kekuatan kata sandi',
  strengthLevels: ['Terlalu pendek', 'Cukup', 'Kuat'],
  or: 'atau',
  continueLocal: 'Lanjut tanpa akun',
  continueLocalHint: 'Data disimpan di perangkat ini saja.',
  openAdmin: 'Buka Panel admin',
  name: 'Nama panggilan (opsional)',
  showPassword: 'Tampilkan kata sandi',
  hidePassword: 'Sembunyikan kata sandi',
  tooShort: 'Kata sandi minimal 8 karakter.',
  submitLogin: 'Masuk',
  submitRegister: 'Buat akun',
  failed: 'Gagal',
  signedInAs: (name: string) => `Masuk sebagai ${name}`,
  activeAccount: 'Akun aktif di perangkat ini',
  continueBody: 'Kamu masih masuk dari kunjungan sebelumnya. Lanjutkan, atau ganti ke akun lain.',
  continueAs: (name: string) => `Lanjut sebagai ${name}`,
  switchAccount: 'Ganti akun',
  switchInfo: 'Ganti akun akan mengeluarkan akun ini dari perangkat ini, lalu kamu bisa masuk dengan akun lain.',
  gateTitle: 'Selamat datang kembali',
  gateDescription: 'Pastikan ini akunmu sebelum membuka jurnal tidur.',
  syncInfo: 'Setiap perubahan jurnal dan profil disinkronkan otomatis ke akun ini.',
  signOut: 'Keluar',
  signOutInfo: 'Saat keluar, data akun dihapus dari perangkat ini (tetap aman di server).',
  deleteAccount: 'Hapus akun & semua data di server',
  deleteConfirm: 'Hapus akun dan SEMUA jurnal di server secara permanen? Tindakan ini tidak bisa dibatalkan.',
  deleted: 'Akun dihapus',
  deletedBody: 'Akun dan seluruh data Anda di server telah dihapus.',
  changePassword: 'Ubah kata sandi',
  currentPassword: 'Kata sandi sekarang',
  newPassword: 'Kata sandi baru',
  newPasswordHint: 'Minimal 8 karakter. Perangkat lain yang memakai akun ini akan otomatis keluar.',
  savePassword: 'Simpan kata sandi baru',
  passwordChanged: 'Kata sandi diubah',
  passwordChangedBody: 'Perangkat lain sudah dikeluarkan. Gunakan kata sandi baru saat masuk berikutnya.',
  errors: {
    invalid_credentials: 'Username atau kata sandi salah.',
    user_already_exists: 'Username ini sudah dipakai. Pilih yang lain, atau masuk.',
    invalid_username: 'Username harus 3–20 karakter: huruf kecil, angka, titik atau garis bawah.',
    weak_password: 'Kata sandi minimal 8 karakter.',
    rate_limited: 'Terlalu banyak percobaan masuk. Coba lagi 15 menit lagi.',
    wrong_password: 'Kata sandi sekarang salah.',
    same_password: 'Kata sandi baru harus berbeda dari yang sekarang.',
    network: 'Server tidak dapat dihubungi. Pastikan server sudah berjalan (docker compose up).',
  } as Record<string, string>,
};

const TEXT: Dict<typeof id> = {
  id,
  en: {
    trail: 'Account',
    kicker: 'Account',
    title: 'LelapTrack account',
    description: 'Sign in to keep your journal on the server and open it on other devices.',
    disabledTitle: 'Cloud accounts are not enabled',
    disabledBody:
      'This LelapTrack installation runs entirely on your device. Your journal is stored in this browser and never sent to a server. To move data to another device, use "Download backup" on the Profile page.',
    disabledAdmin: 'The site owner can enable accounts by running the server (docker compose up) and setting VITE_API_URL.',
    toProfile: 'Open Profile & backup',
    login: 'Sign in',
    register: 'Sign up',
    username: 'Username',
    usernameHint: '3–20 characters: lowercase letters, digits, dots or underscores.',
    usernameInvalid: 'Username must be 3–20 characters: lowercase letters, digits, dots or underscores.',
    password: 'Password',
    passwordHint: 'At least 8 characters.',
    capsLock: 'Caps Lock is on.',
    forgotHint: 'Forgot your password? Ask a LelapTrack admin for a temporary one, then change it yourself after signing in.',
    loginTitle: 'Welcome back',
    loginDescription: 'Sign in to open your journal on any device.',
    registerTitle: 'Create an account in 10 seconds',
    registerDescription: 'Just a username and password, no email. The account is ready right away.',
    needUsername: 'Enter your username first.',
    needPassword: 'Enter your password first.',
    ruleLength: '3–20 characters',
    ruleChars: 'Lowercase letters, digits, dots or underscores',
    strength: 'Password strength',
    strengthLevels: ['Too short', 'Okay', 'Strong'],
    or: 'or',
    continueLocal: 'Continue without an account',
    continueLocalHint: 'Your data stays on this device only.',
    openAdmin: 'Open the Admin panel',
    name: 'Display name (optional)',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
    tooShort: 'Password must be at least 8 characters.',
    submitLogin: 'Sign in',
    submitRegister: 'Create account',
    failed: 'Failed',
    signedInAs: (name) => `Signed in as ${name}`,
    activeAccount: 'Account active on this device',
    continueBody: "You're still signed in from your last visit. Carry on, or switch to another account.",
    continueAs: (name) => `Continue as ${name}`,
    switchAccount: 'Switch account',
    switchInfo: 'Switching signs this account out of this device, then you can sign in with another.',
    gateTitle: 'Welcome back',
    gateDescription: 'Make sure this is your account before opening your sleep journal.',
    syncInfo: 'Every journal and profile change syncs to this account automatically.',
    signOut: 'Sign out',
    signOutInfo: 'Signing out removes account data from this device (it stays safe on the server).',
    deleteAccount: 'Delete account & all server data',
    deleteConfirm: 'Permanently delete your account and ALL journal entries on the server? This cannot be undone.',
    deleted: 'Account deleted',
    deletedBody: 'Your account and all your data on the server were deleted.',
    changePassword: 'Change password',
    currentPassword: 'Current password',
    newPassword: 'New password',
    newPasswordHint: 'At least 8 characters. Other devices using this account will be signed out.',
    savePassword: 'Save new password',
    passwordChanged: 'Password changed',
    passwordChangedBody: 'Other devices were signed out. Use the new password next time you sign in.',
    errors: {
      invalid_credentials: 'Wrong username or password.',
      user_already_exists: 'This username is taken. Choose another one, or sign in.',
      invalid_username: 'Username must be 3–20 characters: lowercase letters, digits, dots or underscores.',
      weak_password: 'Password must be at least 8 characters.',
      rate_limited: 'Too many sign-in attempts. Try again in 15 minutes.',
      wrong_password: 'Your current password is wrong.',
      same_password: 'The new password must differ from the current one.',
      network: 'The server cannot be reached. Make sure it is running (docker compose up).',
    },
  },
};

interface AuthViewProps {
  user: UserProfile;
  logs: SleepLogEntry[];
  today: string;
  storage: StorageStatus;
  session: cloud.Session | null;
  onSignedIn: (username: string, isNew?: boolean) => void;
  onSignOut: () => void;
  onDeleteAccount: () => Promise<void>;
  onNavigate: (tab: ActiveTab) => void;
  /** Sign-in page shown without the app menu: no breadcrumb header. */
  bare?: boolean;
  onToast: TriggerToast;
  /** Bare page with a live session: go on to the Dashboard. */
  onContinue?: () => void;
  /** Use the app without an account; data stays in this browser. */
  onGuest?: () => void;
}

export const AuthView: React.FC<AuthViewProps> = ({ storage, session, onSignedIn, onSignOut, onDeleteAccount, onNavigate, onToast, bare = false, onContinue, onGuest }) => {
  const { lang } = useLocale();
  const t = TEXT[lang];
  const c = common[lang];
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [passwordFocus, setPasswordFocus] = useState(false);
  const [capsOn, setCapsOn] = useState(false);
  const [sad, setSad] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ username?: string; password?: string }>({});

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch (err) {
      const code = (err as { code?: string } | null)?.code ?? '';
      setError(t.errors[code] ?? (err instanceof Error ? err.message : String(err)));
      // The moon looks sad for a moment when signing in fails.
      setSad(true);
      window.setTimeout(() => setSad(false), 2600);
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = cloud.normalizeUsername(username);
    // Errors appear under each field in the app's language, not as the browser's own pop-ups.
    const errs: { username?: string; password?: string } = {};
    if (!normalized) errs.username = t.needUsername;
    else if (mode === 'register' && !cloud.USERNAME_PATTERN.test(normalized)) errs.username = t.usernameInvalid;
    if (!password) errs.password = t.needPassword;
    else if (mode === 'register' && password.length < 8) errs.password = t.tooShort;
    setFieldErrors(errs);
    setError('');
    if (errs.username || errs.password) {
      document.getElementById(errs.username ? 'auth-username' : 'auth-password')?.focus();
      return;
    }
    if (mode === 'register') {
      void run(async () => {
        await cloud.signUp(normalized, password, name.trim());
        onSignedIn(normalized, true);
      });
    } else {
      void run(async () => {
        await cloud.signIn(normalized, password);
        onSignedIn(normalized);
      });
    }
  };

  const shell = (children: React.ReactNode, title = t.title, description = t.description) => (
    <div className={`flex flex-col w-full pb-16 motion-safe:animate-page ${bare ? 'pt-6 sm:pt-10' : ''}`}>
      {!bare && (
        <PageHeader
          icon="cloud_sync"
          trail={['LelapTrack', t.trail]}
          status={<StorageChip status={storage} />}
          onBack={() => onNavigate('dashboard')}
          backLabel={c.back}
        />
      )}
      <PageTitle kicker={t.kicker} title={title} description={description} />
      <div className="max-w-[1440px] mx-auto w-full px-4 md:px-8 lg:px-12 pb-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        <div className="lg:col-span-7 motion-safe:animate-rise">{children}</div>
        <AuthAside cloud={cloud.cloudEnabled} className="lg:col-span-5 lg:sticky lg:top-28 motion-safe:animate-rise [animation-delay:90ms]" />
      </div>
    </div>
  );

  if (!cloud.cloudEnabled) {
    return shell(
      <Card className="p-6 sm:p-8 space-y-4">
        <div className="flex items-center gap-3">
          <Icon name="smartphone" className="text-[28px] text-brand" />
          <h2 className="font-display text-xl font-bold text-ink">{t.disabledTitle}</h2>
        </div>
        <p className="text-sm text-muted leading-relaxed">{t.disabledBody}</p>
        <p className="text-xs text-subtle">{t.disabledAdmin}</p>
        <Button variant="primary" icon="settings" onClick={() => onNavigate('profil')}>
          {t.toProfile}
        </Button>
      </Card>
    );
  }

  if (session && bare) {
    return shell(
      <Card className="p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-bio-2 to-circadian font-display text-2xl font-extrabold text-white uppercase">
            {(session.user.displayName || session.user.username).slice(0, 1)}
          </span>
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-wider font-semibold text-subtle">{t.activeAccount}</p>
            <h2 className="font-display text-xl font-bold text-ink break-all">{t.signedInAs(session.user.username)}</h2>
          </div>
        </div>
        <p className="text-sm text-muted">{t.continueBody}</p>
        <Button variant="primary" icon="arrow_forward" className="w-full" onClick={onContinue}>
          {t.continueAs(session.user.displayName || session.user.username)}
        </Button>
        <Button icon="switch_account" className="w-full" onClick={onSignOut}>
          {t.switchAccount}
        </Button>
        <p className="text-xs text-muted">{t.switchInfo}</p>
      </Card>,
      t.gateTitle,
      t.gateDescription,
    );
  }

  if (session) {
    return shell(
      <Card className="p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-3">
          <Icon name="cloud_done" className="text-[28px] text-ok" />
          <h2 className="font-display text-xl font-bold text-ink break-all">{t.signedInAs(session.user.username)}</h2>
        </div>
        <p className="text-sm text-muted">{t.syncInfo}</p>
        {session.user.role === 'admin' && (
          <Button variant="primary" icon="admin_panel_settings" className="w-full" onClick={() => onNavigate('admin')}>
            {t.openAdmin}
          </Button>
        )}
        <div className="space-y-2">
          <Button icon="logout" onClick={onSignOut} className="w-full">
            {t.signOut}
          </Button>
          <p className="text-xs text-muted">{t.signOutInfo}</p>
        </div>
        <ChangePasswordForm t={t} cancelLabel={c.cancel} onToast={onToast} />
        <div className="pt-5 border-t border-line">
          <Button
            variant="danger"
            icon="delete_forever"
            className="w-full"
            disabled={busy}
            onClick={() => {
              if (!window.confirm(t.deleteConfirm)) return;
              void run(async () => {
                await onDeleteAccount();
                onToast(t.deleted, t.deletedBody);
              });
            }}
          >
            {t.deleteAccount}
          </Button>
          {error && (
            <p role="alert" className="mt-3 text-xs text-danger font-semibold">
              {t.failed}: {error}
            </p>
          )}
        </div>
      </Card>
    );
  }

  const formBody = (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-1 p-1 rounded-full bg-soft border border-line" role="tablist">
        {(['login', 'register'] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            onClick={() => {
              setMode(m);
              setError('');
              setFieldErrors({});
            }}
            className={`p-3 rounded-full text-xs font-bold uppercase tracking-wider transition-colors ${mode === m ? 'bg-brand-2 text-white shadow-sm' : 'text-muted hover:text-ink hover:bg-soft-2'}`}
          >
            {m === 'login' ? t.login : t.register}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {mode === 'register' && (
          <Field id="auth-name" label={t.name}>
            <input id="auth-name" value={name} onChange={(e) => setName(e.target.value)} className={inputClass} autoComplete="nickname" maxLength={60} />
          </Field>
        )}
        <Field id="auth-username" label={t.username} error={fieldErrors.username} required>
          <input
            id="auth-username"
            type="text"
            required
            aria-invalid={fieldErrors.username ? true : undefined}
            aria-describedby={[fieldErrors.username && 'auth-username-error', mode === 'register' && 'auth-username-rules'].filter(Boolean).join(' ') || undefined}
            value={username}
            onChange={(e) => {
              setUsername(e.target.value);
              if (fieldErrors.username) setFieldErrors((f) => ({ ...f, username: undefined }));
            }}
            className={inputClass}
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            maxLength={20}
          />
          {mode === 'register' && <UsernameRules id="auth-username-rules" value={cloud.normalizeUsername(username)} t={t} />}
        </Field>
        <Field id="auth-password" label={t.password} hint={mode === 'register' ? t.passwordHint : t.forgotHint} error={fieldErrors.password} required>
          <div className="relative">
            <input
              id="auth-password"
              type={showPassword ? 'text' : 'password'}
              required
              minLength={mode === 'register' ? 8 : undefined}
              maxLength={200}
              aria-invalid={fieldErrors.password ? true : undefined}
              aria-describedby={[fieldErrors.password && 'auth-password-error', 'auth-password-hint'].filter(Boolean).join(' ')}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) setFieldErrors((f) => ({ ...f, password: undefined }));
              }}
              className={`${inputClass} pr-14`}
              autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
              onFocus={() => setPasswordFocus(true)}
              onBlur={() => {
                setPasswordFocus(false);
                setCapsOn(false);
              }}
              onKeyDown={(e) => setCapsOn(e.getModifierState('CapsLock'))}
              onKeyUp={(e) => setCapsOn(e.getModifierState('CapsLock'))}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              // Keep focus in the password field, so the moon keeps reacting.
              onMouseDown={(e) => e.preventDefault()}
              className="absolute right-1 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-lg text-subtle hover:text-ink"
              aria-label={showPassword ? t.hidePassword : t.showPassword}
              aria-pressed={showPassword}
            >
              <Icon name={showPassword ? 'visibility_off' : 'visibility'} />
            </button>
          </div>
          {capsOn && (
            <p role="status" className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-300">
              <Icon name="keyboard_capslock" className="text-[16px]" />
              {t.capsLock}
            </p>
          )}
          {mode === 'register' && <StrengthMeter value={password} t={t} />}
        </Field>

        {error && (
          <p role="alert" className="text-xs text-danger font-semibold">
            {error}
          </p>
        )}

        <Button type="submit" variant="primary" className="w-full" disabled={busy} icon={mode === 'login' ? 'login' : 'person_add'}>
          {mode === 'login' ? t.submitLogin : t.submitRegister}
        </Button>
      </form>

      <div className="flex items-center gap-3 text-xs text-subtle" aria-hidden="true">
        <span className="h-px flex-1 bg-line"></span>
        {t.or}
        <span className="h-px flex-1 bg-line"></span>
      </div>
      <div className="text-center">
        <button type="button" onClick={() => (onGuest ? onGuest() : onNavigate('dashboard'))} className="inline-flex min-h-11 items-center px-3 text-sm font-semibold text-brand underline-offset-4 hover:underline">
          {t.continueLocal}
        </button>
        <p className="mt-1 text-xs text-muted">{t.continueLocalHint}</p>
      </div>
    </div>
  );
  const title = mode === 'login' ? t.loginTitle : t.registerTitle;
  const description = mode === 'login' ? t.loginDescription : t.registerDescription;

  if (bare) {
    // The moon outside the window covers its eyes while a password is typed and peeks when it is shown.
    const typingPassword = passwordFocus || password.length > 0;
    const mood: MoonMood = busy ? 'happy' : sad ? 'sad' : typingPassword ? (showPassword ? 'peek' : 'closed') : 'open';
    return (
      <div className="relative z-[1] flex-1 grid lg:grid-cols-2 lg:items-center motion-safe:animate-page">
        <AuthWindowScene mood={mood} />
        <div className="flex items-start lg:items-center justify-center px-4 pb-12 pt-2 sm:px-10 lg:py-10">
          <div className="w-full max-w-[440px] rounded-[28px] bg-[#161b45]/90 sm:bg-white/[0.06] p-6 sm:p-8 ring-1 ring-white/15 backdrop-blur-md shadow-[0_30px_60px_-30px_rgba(0,0,0,0.8)]">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-bio">{t.kicker}</p>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-ink">{title}</h1>
            <p className="mt-2 text-muted">{description}</p>
            <div className="mt-7">{formBody}</div>
          </div>
        </div>
      </div>
    );
  }

  return shell(<Card className="p-6 sm:p-8">{formBody}</Card>, title, description);
};

type Text = (typeof TEXT)[keyof typeof TEXT];

/** The username rules, ticked off while typing. */
const UsernameRules: React.FC<{ id: string; value: string; t: Text }> = ({ id, value, t }) => {
  const rules = [
    { ok: value.length >= 3 && value.length <= 20, label: t.ruleLength },
    { ok: value.length > 0 && /^[a-z0-9._]+$/.test(value), label: t.ruleChars },
  ];
  return (
    <ul id={id} className="mt-1 space-y-1">
      {rules.map((r) => (
        <li key={r.label} className={`flex items-center gap-1.5 text-xs ${r.ok ? 'text-ok' : 'text-muted'}`}>
          <Icon name={r.ok ? 'check_circle' : 'radio_button_unchecked'} className="text-[16px]" />
          {r.label}
        </li>
      ))}
    </ul>
  );
};

/** A simple guide only: 8+ characters is the real rule, longer and more varied is better. */
function passwordLevel(pw: string): 0 | 1 | 2 {
  if (pw.length < 8) return 0;
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(pw)).length;
  return pw.length >= 12 || kinds >= 3 ? 2 : 1;
}

const StrengthMeter: React.FC<{ value: string; t: Text }> = ({ value, t }) => {
  if (!value) return null;
  const level = passwordLevel(value);
  const tone = ['bg-danger', 'bg-streak', 'bg-ok'][level];
  return (
    <div className="mt-1 flex items-center gap-3" aria-live="polite">
      <div className="flex flex-1 gap-1" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= level ? tone : 'bg-soft-2'}`}></span>
        ))}
      </div>
      <span className="text-xs font-semibold text-muted">
        <span className="sr-only">{t.strength}: </span>
        {t.strengthLevels[level]}
      </span>
    </div>
  );
};

/** Asks for the current password, so someone at an unlocked device cannot lock the owner out. */
const ChangePasswordForm: React.FC<{ t: (typeof TEXT)[keyof typeof TEXT]; cancelLabel: string; onToast: TriggerToast }> = ({ t, cancelLabel, onToast }) => {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!open) {
    return (
      <Button icon="key" className="w-full" onClick={() => setOpen(true)}>
        {t.changePassword}
      </Button>
    );
  }

  return (
    <form
      className="space-y-4 pt-5 border-t border-line"
      onSubmit={(e) => {
        e.preventDefault();
        if (next.length < 8) return setError(t.tooShort);
        setBusy(true);
        setError('');
        cloud
          .changePassword(current, next)
          .then(() => {
            setOpen(false);
            setCurrent('');
            setNext('');
            onToast(t.passwordChanged, t.passwordChangedBody, 'success');
          })
          .catch((err) => {
            const code = (err as { code?: string } | null)?.code ?? '';
            setError(t.errors[code] ?? (err instanceof Error ? err.message : String(err)));
          })
          .finally(() => setBusy(false));
      }}
    >
      <h3 className="font-display text-base font-bold text-ink">{t.changePassword}</h3>
      <Field id="current-password" label={t.currentPassword} required>
        <input
          id="current-password"
          type="password"
          required
          maxLength={200}
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
          className={inputClass}
          autoComplete="current-password"
        />
      </Field>
      <Field id="new-password" label={t.newPassword} hint={t.newPasswordHint} required>
        <input
          id="new-password"
          type="password"
          required
          minLength={8}
          maxLength={200}
          value={next}
          onChange={(e) => setNext(e.target.value)}
          className={inputClass}
          autoComplete="new-password"
        />
      </Field>
      {error && (
        <p role="alert" className="text-xs text-danger font-semibold">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" variant="primary" className="flex-1" disabled={busy} icon="lock_reset">
          {t.savePassword}
        </Button>
        <Button type="button" onClick={() => setOpen(false)} disabled={busy}>
          {cancelLabel}
        </Button>
      </div>
    </form>
  );
};
