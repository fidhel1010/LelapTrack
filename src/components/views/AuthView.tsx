import React, { useState } from 'react';
import { ActiveTab, SleepLogEntry, TriggerToast, UserProfile } from '../../types/index.ts';
import { Dict, useLocale } from '../../i18n/context.tsx';
import { common } from '../../i18n/common.ts';
import * as cloud from '../../lib/cloud.ts';
import { StorageChip, type StorageStatus } from '../StorageChip.tsx';
import { Button, Card, Field, Icon, PageHeader, PageTitle, inputClass } from '../ui.tsx';
import { AuthAside } from '../auth/AuthAside.tsx';

const id = {
  trail: 'Akun',
  kicker: 'Akun & sinkronisasi',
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
  passwordHint: 'Minimal 8 karakter. Simpan baik-baik: kata sandi tidak bisa diatur ulang lewat email.',
  name: 'Nama panggilan (opsional)',
  showPassword: 'Tampilkan kata sandi',
  hidePassword: 'Sembunyikan kata sandi',
  tooShort: 'Kata sandi minimal 8 karakter.',
  submitLogin: 'Masuk',
  submitRegister: 'Buat akun',
  failed: 'Gagal',
  signedInAs: (name: string) => `Masuk sebagai ${name}`,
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
    kicker: 'Account & sync',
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
    passwordHint: 'At least 8 characters. Keep it safe: passwords cannot be reset by email.',
    name: 'Display name (optional)',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
    tooShort: 'Password must be at least 8 characters.',
    submitLogin: 'Sign in',
    submitRegister: 'Create account',
    failed: 'Failed',
    signedInAs: (name) => `Signed in as ${name}`,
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
  onSignedIn: (username: string) => void;
  onSignOut: () => void;
  onDeleteAccount: () => Promise<void>;
  onNavigate: (tab: ActiveTab) => void;
  onToast: TriggerToast;
}

export const AuthView: React.FC<AuthViewProps> = ({ storage, session, onSignedIn, onSignOut, onDeleteAccount, onNavigate, onToast }) => {
  const { lang } = useLocale();
  const t = TEXT[lang];
  const c = common[lang];
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch (err) {
      const code = (err as { code?: string } | null)?.code ?? '';
      setError(t.errors[code] ?? (err instanceof Error ? err.message : String(err)));
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = cloud.normalizeUsername(username);
    if (mode === 'register') {
      if (!cloud.USERNAME_PATTERN.test(normalized)) return setError(t.usernameInvalid);
      if (password.length < 8) return setError(t.tooShort);
      void run(async () => {
        await cloud.signUp(normalized, password, name.trim());
        onSignedIn(normalized);
      });
    } else {
      void run(async () => {
        await cloud.signIn(normalized, password);
        onSignedIn(normalized);
      });
    }
  };

  const shell = (children: React.ReactNode) => (
    <div className="flex flex-col w-full pb-16 motion-safe:animate-page">
      <PageHeader
        icon="cloud_sync"
        trail={['LelapTrack', t.trail]}
        status={<StorageChip status={storage} />}
        onBack={() => onNavigate('dashboard')}
        backLabel={c.back}
      />
      <PageTitle kicker={t.kicker} title={t.title} description={t.description} />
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

  if (session) {
    return shell(
      <Card className="p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-3">
          <Icon name="cloud_done" className="text-[28px] text-ok" />
          <h2 className="font-display text-xl font-bold text-ink break-all">{t.signedInAs(session.user.username)}</h2>
        </div>
        <p className="text-sm text-muted">{t.syncInfo}</p>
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

  return shell(
    <Card className="p-6 sm:p-8 space-y-6">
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
            }}
            className={`p-3 rounded-full text-xs font-bold uppercase tracking-wider transition-colors ${mode === m ? 'bg-brand-2 text-white shadow-sm' : 'text-muted hover:text-ink hover:bg-soft-2'}`}
          >
            {m === 'login' ? t.login : t.register}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === 'register' && (
          <Field id="auth-name" label={t.name}>
            <input id="auth-name" value={name} onChange={(e) => setName(e.target.value)} className={inputClass} autoComplete="nickname" maxLength={60} />
          </Field>
        )}
        <Field id="auth-username" label={t.username} hint={mode === 'register' ? t.usernameHint : undefined} required>
          <input
            id="auth-username"
            type="text"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className={inputClass}
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            maxLength={20}
          />
        </Field>
        <Field id="auth-password" label={t.password} hint={mode === 'register' ? t.passwordHint : undefined} required>
          <div className="relative">
            <input
              id="auth-password"
              type={showPassword ? 'text' : 'password'}
              required
              minLength={mode === 'register' ? 8 : undefined}
              maxLength={200}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={`${inputClass} pr-12`}
              autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-2 top-2 p-1 text-subtle hover:text-ink"
              aria-label={showPassword ? t.hidePassword : t.showPassword}
              aria-pressed={showPassword}
            >
              <Icon name={showPassword ? 'visibility_off' : 'visibility'} />
            </button>
          </div>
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
    </Card>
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
