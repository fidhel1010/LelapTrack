import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import React from 'react';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import App from './App.tsx';
import { normalizeProfile } from './lib/entries.ts';

function setup(profile: Record<string, unknown> = {}) {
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
    expect(screen.getByText('Entri terakhir')).toBeTruthy();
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
    fireEvent.click(screen.getByRole('button', { name: 'Simpan jurnal' }));

    expect(await screen.findByText('Jurnal tersimpan')).toBeTruthy();
    expect(await screen.findByText('Entri terakhir')).toBeTruthy();
    const stored = JSON.parse(localStorage.getItem('lelaptrack_logs')!);
    expect(stored).toHaveLength(1);
    expect(stored[0].durationMinutes).toBe(480);
  });

  test('same bed and wake time is rejected', async () => {
    window.history.replaceState(null, '', '/?tab=jurnal-harian');
    setup();
    fireEvent.change(await screen.findByLabelText(/Jam mulai tidur/), { target: { value: '07:00' } });
    fireEvent.change(screen.getByLabelText(/Jam bangun \(/), { target: { value: '07:00' } });
    fireEvent.click(screen.getByRole('button', { name: 'Simpan jurnal' }));
    expect(await screen.findByText('Jam tidur dan jam bangun tidak boleh sama.')).toBeTruthy();
    expect(localStorage.getItem('lelaptrack_logs')).toBe('[]');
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
    await screen.findByText('Entri terakhir');
    act(() => {
      window.history.pushState(null, '', '/?tab=histori');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(await screen.findByText('Log jurnal')).toBeTruthy();
    // Default 30 days: 28 sample entries
    expect(screen.getByText('28 entri')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Periode'), { target: { value: '7d' } });
    expect(await screen.findByText('6 entri')).toBeTruthy(); // sample ends yesterday

    const table = screen.getByRole('table');
    const deleteButtons = within(table).getAllByRole('button', { name: /^Hapus / });
    fireEvent.click(deleteButtons[0]);
    expect(await screen.findByText('5 entri')).toBeTruthy();
  });

  test('backup export/import buttons and honest privacy text are on the profile page', async () => {
    window.history.replaceState(null, '', '/?tab=profil');
    setup();
    expect(await screen.findByRole('button', { name: 'Unduh cadangan (JSON)' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Pulihkan dari cadangan' })).toBeTruthy();
    expect(screen.getByText(/tanpa enkripsi/)).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/AES-256|Terenkripsi 256/);
  });

  test('profile wake time 07:00 gives a 23:15 suggested bedtime', async () => {
    window.history.replaceState(null, '', '/?tab=profil');
    setup({ wakeTimeAnchor: '07:00', targetSleepHours: 8 });
    expect(await screen.findByText(/Saran jam tidur 23:15 WIB/)).toBeTruthy();
  });

  test('new users get a start card with actions and a locked badge vault on the profile', async () => {
    window.history.replaceState(null, '', '/?tab=profil');
    setup();
    const start = await screen.findByRole('region', { name: 'Mulai rekam malam pertamamu' });
    expect(within(start).getByRole('button', { name: 'Muat data contoh' })).toBeTruthy();
    expect(screen.getByText('Catatan pertama')).toBeTruthy();
    expect(screen.getAllByText('Terkunci')).toHaveLength(6);
    expect(screen.getByText(/bukan pengukuran biometrik|Indeks kesiapan butuh minimal 3 malam/)).toBeTruthy();

    fireEvent.click(within(start).getByRole('button', { name: 'Catat tidur' }));
    expect(window.location.search).toContain('tab=jurnal-harian');
  });

  test('sleep window simulator suggests wake times and saves one through the profile form', async () => {
    window.history.replaceState(null, '', '/?tab=profil');
    setup({ wakeTimeAnchor: '07:00', targetSleepHours: 8 });
    const sim = await screen.findByRole('region', { name: 'Sleep Window Simulator' });
    expect(within(sim).getByRole('button', { name: 'Sudah jadi jam bangun biasa' }).hasAttribute('disabled')).toBe(true);
    expect(screen.queryByRole('region', { name: 'Perubahan profil' })).toBeNull();

    // Bedtime 23:15 + 15 min latency + 4 cycles = 05:30
    fireEvent.click(within(sim).getByRole('button', { name: 'Bangun 05:30 WIB, 4 siklus' }));
    fireEvent.click(within(sim).getByRole('button', { name: 'Jadikan jam bangun biasa (05:30 WIB)' }));

    const bar = await screen.findByRole('region', { name: 'Perubahan profil' });
    expect(within(bar).getByText('Ada perubahan yang belum disimpan.')).toBeTruthy();
    expect(screen.getByText(/Saran jam tidur 21:45 WIB/)).toBeTruthy();

    fireEvent.click(within(bar).getByRole('button', { name: 'Simpan perubahan' }));
    expect(await screen.findByText('Perubahan disimpan')).toBeTruthy();
    expect(JSON.parse(localStorage.getItem('lelaptrack_user')!).wakeTimeAnchor).toBe('05:30');
    expect(screen.queryByRole('region', { name: 'Perubahan profil' })).toBeNull();
  });

  test('account portal is honest when cloud sync is not configured', async () => {
    window.history.replaceState(null, '', '/?tab=portal');
    setup();
    expect(await screen.findByText('Akun cloud belum diaktifkan')).toBeTruthy();
  });
});
