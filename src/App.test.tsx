import { afterEach, beforeEach, describe, expect, setDefaultTimeout, test } from 'bun:test';
import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import App from './App.tsx';
import { LocaleProvider } from './i18n/context.tsx';
import { normalizeProfile } from './lib/entries.ts';

// Pages are loaded lazily and can take several seconds on a busy machine; Bun's default 5 s cut tests off.
setDefaultTimeout(20000);

function setup(profile: Record<string, unknown> = {}, { welcomeSeen = true } = {}) {
  // Most tests start in the app; the front page for new visitors has its own test.
  if (welcomeSeen) localStorage.setItem('lelaptrack_welcome_seen', 'true');
  // The bare link always opens the front page, so app tests start on an explicit tab.
  if (welcomeSeen && !window.location.search) window.history.replaceState(null, '', '/?tab=dashboard');
  localStorage.setItem(
    'lelaptrack_user',
    JSON.stringify(normalizeProfile({ language: 'id', timezone: 'Asia/Jakarta', ...profile } as any))
  );
  return render(<App />);
}

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, '', '/');
  (window as any).confirm = () => true;
});

afterEach(() => cleanup());

describe('LelapTrack app', () => {
  test('new users see an empty state instead of fake data', async () => {
    setup();
    expect(await screen.findByText('Mulai jurnal tidur Anda')).toBeTruthy();
    expect(screen.queryByText('Dimas Pratama')).toBeNull();
  });

  test('sample data can be loaded and removed', async () => {
    setup();
    fireEvent.click(await screen.findByRole('button', { name: 'Coba dengan data contoh' }));
    expect(await screen.findByText(/Anda sedang melihat data contoh/)).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Semalam' })).toBeTruthy();
    // The recap names a sleep type, a verdict and what to try next.
    const recap = screen.getByRole('region', { name: 'Rekap tidurmu' });
    expect(within(recap).getByText('Tipe tidurmu')).toBeTruthy();
    expect(within(recap).getByText(/^(Singa|Beruang|Serigala|Lumba-lumba)$/)).toBeTruthy();
    expect(within(recap).getByText(/^(Optimal|Hampir optimal|Belum optimal)$/)).toBeTruthy();
    expect(within(recap).getAllByRole('listitem').length).toBeGreaterThanOrEqual(2);
    fireEvent.click(screen.getByRole('button', { name: 'Hapus data contoh' }));
    expect(await screen.findByText('Mulai jurnal tidur Anda')).toBeTruthy();
  });

  test('saving a journal entry stores it and shows it on the dashboard', async () => {
    setup();
    fireEvent.click(await screen.findByRole('button', { name: 'Catat tidur pertama' }));
    expect(window.location.search).toContain('tab=jurnal-harian');

    const bed = (await screen.findByLabelText(/Jam mulai tidur/)) as HTMLInputElement;
    fireEvent.change(bed, { target: { value: '23:00' } });
    fireEvent.change(screen.getByLabelText(/Jam bangun \(/), { target: { value: '07:00' } });
    // Two Save buttons: the summary card's (desktop) and the bar pinned above the tab bar (phones).
    fireEvent.click(screen.getAllByRole('button', { name: 'Simpan jurnal' })[0]);

    expect(await screen.findByText('Jurnal tersimpan')).toBeTruthy();
    expect(await screen.findByRole('heading', { name: 'Semalam' })).toBeTruthy();
    // One night is not enough for a recap yet.
    expect(screen.getByText('Catat 2 malam lagi untuk melihat rekapmu')).toBeTruthy();
    const stored = JSON.parse(localStorage.getItem('lelaptrack_logs')!);
    expect(stored).toHaveLength(1);
    expect(stored[0].durationMinutes).toBe(480);
  });

  test('same bed and wake time is rejected', async () => {
    window.history.replaceState(null, '', '/?tab=jurnal-harian');
    setup();
    fireEvent.change(await screen.findByLabelText(/Jam mulai tidur/), { target: { value: '07:00' } });
    fireEvent.change(screen.getByLabelText(/Jam bangun \(/), { target: { value: '07:00' } });
    // Two Save buttons: the summary card's (desktop) and the bar pinned above the tab bar (phones).
    fireEvent.click(screen.getAllByRole('button', { name: 'Simpan jurnal' })[0]);
    expect(await screen.findByText('Jam tidur dan jam bangun tidak boleh sama.')).toBeTruthy();
    expect(localStorage.getItem('lelaptrack_logs')).toBe('[]');
  });

  test('a quick triple save stores one entry, and impossible nights are refused', async () => {
    window.history.replaceState(null, '', '/?tab=jurnal-harian');
    setup();
    fireEvent.change(await screen.findByLabelText(/Jam mulai tidur/), { target: { value: '06:00' } });
    fireEvent.change(screen.getByLabelText(/Jam bangun \(/), { target: { value: '05:59' } });
    fireEvent.change(screen.getByLabelText(/Tanggal bangun/), { target: { value: '1900-01-01' } });
    const save = screen.getAllByRole('button', { name: 'Simpan jurnal' })[0];
    fireEvent.click(save);
    expect(await screen.findByText(/lebih dari 16 jam/)).toBeTruthy();
    expect(screen.getByText('Tanggal paling lama satu tahun yang lalu.')).toBeTruthy();
    expect(localStorage.getItem('lelaptrack_logs')).toBe('[]');

    fireEvent.change(screen.getByLabelText(/Jam mulai tidur/), { target: { value: '23:00' } });
    fireEvent.change(screen.getByLabelText(/Jam bangun \(/), { target: { value: '06:30' } });
    fireEvent.change(screen.getByLabelText(/Tanggal bangun/), { target: { value: new Date().toISOString().slice(0, 10) } });
    const form = document.getElementById('entry-form') as HTMLFormElement;
    fireEvent.submit(form);
    fireEvent.submit(form);
    fireEvent.submit(form);
    expect(await screen.findByText('Jurnal tersimpan')).toBeTruthy();
    expect(JSON.parse(localStorage.getItem('lelaptrack_logs')!)).toHaveLength(1);
  });

  test('language toggle switches the interface to English', async () => {
    setup();
    await screen.findByText('Mulai jurnal tidur Anda');
    fireEvent.click(screen.getByRole('button', { name: 'Switch to English' }));
    expect(await screen.findByText('Start your sleep journal')).toBeTruthy();
    expect(document.documentElement.lang).toBe('en');
  });

  test('dark mode toggle sets the class on <html>', async () => {
    setup({ theme: 'light' });
    await screen.findByText('Mulai jurnal tidur Anda');
    fireEvent.click(screen.getByRole('button', { name: 'Mode gelap' }));
    await act(async () => {});
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });

  test('history filters by period and deletes entries', async () => {
    setup();
    fireEvent.click(await screen.findByRole('button', { name: 'Coba dengan data contoh' }));
    await screen.findByRole('heading', { name: 'Semalam' });
    act(() => {
      window.history.pushState(null, '', '/?tab=histori');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    // Histori is loaded lazily; the first load can take a moment on a busy machine.
    expect(await screen.findByText('Log jurnal', undefined, { timeout: 5000 })).toBeTruthy();
    // Default 30 days: 28 sample entries
    expect(screen.getByText('28 entri')).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: '7 hari terakhir' }));
    expect(await screen.findByText('6 entri')).toBeTruthy(); // sample ends yesterday

    const table = screen.getByRole('table');
    const deleteButtons = within(table).getAllByRole('button', { name: /^Hapus / });
    fireEvent.click(deleteButtons[0]);
    expect(await screen.findByText('5 entri')).toBeTruthy();
  });

  test('backup export/import buttons and honest privacy text are on the profile page', async () => {
    window.history.replaceState(null, '', '/?tab=profil');
    setup();
    fireEvent.click(await screen.findByRole('tab', { name: 'Pengaturan' }));
    expect(await screen.findByRole('button', { name: 'Unduh cadangan (JSON)' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Pulihkan dari cadangan' })).toBeTruthy();
    expect(screen.getByText(/tanpa enkripsi/)).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/AES-256|Terenkripsi 256/);
  });

  test('profile wake time 07:00 gives a 23:15 suggested bedtime', async () => {
    window.history.replaceState(null, '', '/?tab=profil');
    setup({ wakeTimeAnchor: '07:00', targetSleepHours: 8 });
    fireEvent.click(await screen.findByRole('tab', { name: 'Pengaturan' }));
    expect(await screen.findByText(/Saran jam tidur 23:15 WIB/)).toBeTruthy();
    // the settings tab is remembered
    expect(localStorage.getItem('lelaptrack_profile_view')).toBe('settings');
  });

  test('new users get a start card with actions and a locked badge vault on the profile', async () => {
    window.history.replaceState(null, '', '/?tab=profil');
    setup();
    const start = await screen.findByRole('region', { name: 'Mulai rekam malam pertamamu' });
    expect(within(start).getByRole('button', { name: 'Muat data contoh' })).toBeTruthy();
    expect(screen.getByText('Catatan pertama')).toBeTruthy();
    expect(screen.getAllByText('Terkunci')).toHaveLength(6);
    // a single invitation: no empty readiness card next to the start card
    expect(screen.queryByText(/Indeks kesiapan butuh minimal 3 malam/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Catatan pertama/ }));
    expect(screen.getByText(/Catat satu malam di Jurnal Harian/)).toBeTruthy();

    fireEvent.click(within(start).getByRole('button', { name: 'Catat tidur' }));
    expect(window.location.search).toContain('tab=jurnal-harian');
  });

  test('profile changes show the save bar and a typed word guards deleting all entries', async () => {
    window.history.replaceState(null, '', '/?tab=profil');
    setup({ wakeTimeAnchor: '07:00', targetSleepHours: 8 });
    fireEvent.click(await screen.findByRole('tab', { name: 'Pengaturan' }));
    expect(screen.queryByRole('region', { name: 'Perubahan profil' })).toBeNull();

    fireEvent.change(screen.getByLabelText(/Jam bangun biasa/), { target: { value: '05:30' } });
    const bar = await screen.findByRole('region', { name: 'Perubahan profil' });
    expect(within(bar).getByText('Ada perubahan yang belum disimpan.')).toBeTruthy();
    expect(screen.getByText(/Saran jam tidur 21:45 WIB/)).toBeTruthy();

    fireEvent.click(within(bar).getByRole('button', { name: 'Simpan perubahan' }));
    expect(await screen.findByText('Perubahan disimpan')).toBeTruthy();
    expect(JSON.parse(localStorage.getItem('lelaptrack_user')!).wakeTimeAnchor).toBe('05:30');
    expect(screen.queryByRole('region', { name: 'Perubahan profil' })).toBeNull();

    // load sample data, then the delete button stays off until HAPUS is typed
    fireEvent.click(screen.getByRole('button', { name: 'Muat data contoh' }));
    const del = await screen.findByRole('button', { name: 'Hapus semua entri' });
    expect(del.hasAttribute('disabled')).toBe(true);
    fireEvent.change(screen.getByLabelText('Ketik HAPUS untuk konfirmasi'), { target: { value: 'hapus' } });
    expect(del.hasAttribute('disabled')).toBe(false);
  });

  test('first-time visitors see the front page and can go straight into the app', async () => {
    setup({}, { welcomeSeen: false });
    expect(await screen.findByText('Setiap menu, dijelaskan singkat')).toBeTruthy();
    // The menu names on the front page are the app's own.
    for (const name of ['Dashboard', 'Jurnal Harian', 'Kalkulator Siklus', 'Histori', 'Profil']) {
      expect(screen.getByRole('heading', { name })).toBeTruthy();
    }
    fireEvent.click(screen.getAllByRole('button', { name: 'Mulai sekarang' })[0]);
    expect(await screen.findByText('Mulai jurnal tidur Anda')).toBeTruthy();
    expect(localStorage.getItem('lelaptrack_welcome_seen')).toBe('true');
  });

  test('the bare link opens the front page even for returning visitors', async () => {
    localStorage.setItem('lelaptrack_welcome_seen', 'true');
    localStorage.setItem('lelaptrack_user', JSON.stringify(normalizeProfile({ language: 'id', timezone: 'Asia/Jakarta' } as any)));
    render(<App />);
    expect(await screen.findByText('Setiap menu, dijelaskan singkat')).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button', { name: 'Mulai sekarang' })[0]);
    expect(await screen.findByText('Mulai jurnal tidur Anda')).toBeTruthy();
    expect(window.location.search).toContain('tab=dashboard');
  });

  test('quick activity log records a coffee for today and can undo it', async () => {
    setup();
    fireEvent.click(await screen.findByRole('button', { name: 'Catat Kopi' }));
    expect(await screen.findByText(/Kopi tercatat pukul \d\d:\d\d/)).toBeTruthy();
    const today = screen.getByRole('region', { name: 'Aktivitas hari ini' });
    expect(within(today).getByText('Kopi')).toBeTruthy();
    const stored = JSON.parse(localStorage.getItem('lelaptrack_activities')!);
    expect(stored).toHaveLength(1);
    expect(stored[0].kind).toBe('coffee');

    const checklist = screen.getByRole('region', { name: 'Mulai di sini' });
    expect(within(checklist).getByText('1 dari 3 selesai')).toBeTruthy();

    fireEvent.click(within(today).getByRole('button', { name: /^Hapus Kopi pukul/ }));
    expect(await within(today).findByText(/Belum ada aktivitas hari ini/)).toBeTruthy();
  });

  test('the tour walks through the dashboard and closes', async () => {
    setup();
    fireEvent.click(await screen.findByRole('button', { name: 'Mulai tur 1 menit' }));
    const dialog = await screen.findByRole('dialog', { name: 'Mulai di sini' });
    expect(within(dialog).getByText(/langkah 1 dari/)).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Berikutnya' }));
    expect(await screen.findByRole('dialog', { name: 'Catat aktivitas cepat' })).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: 'Catat aktivitas cepat' })).toBeNull();
  });

  test('the admin panel is not reachable without the server', async () => {
    window.history.replaceState(null, '', '/?tab=admin');
    setup();
    expect(await screen.findByText('Panel admin butuh server')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Panel admin' })).toBeNull();
  });

  test('account portal is honest when cloud sync is not configured', async () => {
    window.history.replaceState(null, '', '/?tab=portal');
    setup();
    expect(await screen.findByText('Akun cloud belum diaktifkan')).toBeTruthy();
  });

  test('sign-in page has no app menu', async () => {
    // Came from the Dashboard; "Kembali" returns there.
    window.history.replaceState(null, '', '/?tab=dashboard');
    window.history.pushState(null, '', '/?tab=portal');
    setup();
    expect(await screen.findByText('Akun cloud belum diaktifkan')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Kalkulator Siklus/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Kembali' }));
    expect(await screen.findByRole('button', { name: /Kalkulator Siklus/ })).toBeTruthy();
  });
});
