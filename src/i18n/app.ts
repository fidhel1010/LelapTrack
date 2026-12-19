import type { Dict } from './context.tsx';

type AppText = {
  nav: Record<'dashboard' | 'jurnal-harian' | 'kalkulator-siklus' | 'histori' | 'profil', string>;
  homeAria: string;
  mainNav: string;
  notifications: string;
  notificationsEmpty: string;
  noticeMissingTitle: string;
  noticeMissingBody: string;
  noticeMissingAction: string;
  noticeBedtimeTitle: string;
  noticeBedtimeBody: (bed: string, wake: string, cycles: number, tz: string) => string;
  noticeConsistencyTitle: (score: number) => string;
  noticeConsistencyBody: string;
  noticeDebtTitle: string;
  noticeDebtBody: (duration: string) => string;
  userMenu: string;
  guest: string;
  profileSettings: string;
  account: string;
  signIn: string;
  signOut: string;
  openMenu: string;
  closeMenu: string;
  footerTagline: string;
  footerDisclaimer: string;
  footerSource: string;
  savedTitle: string;
  savedBody: (date: string, duration: string) => string;
  sampleLoadedTitle: string;
  sampleLoadedBody: string;
  sampleRemovedTitle: string;
  sampleRemovedBody: string;
  profileSavedTitle: string;
  profileSavedBody: string;
  syncErrorTitle: string;
  syncErrorBody: string;
  signedInTitle: string;
  signedInBody: (email: string) => string;
  unsyncedSignOut: string;
  signedOutTitle: string;
  signedOutBody: string;
  reminderBedtimeTitle: string;
  reminderBedtimeBody: (bed: string, tz: string) => string;
  reminderCaffeineTitle: string;
  reminderCaffeineBody: (bed: string, tz: string) => string;
  reminderWeeklyTitle: string;
  reminderWeeklyBody: string;
  permissionDeniedTitle: string;
  permissionDeniedBody: string;
  permissionUnsupportedBody: string;
  reminderOnTitle: string;
  reminderOnBody: (time: string, tz: string) => string;
  dataClearedTitle: string;
  dataClearedBody: string;
  importDoneTitle: string;
  importDoneBody: (count: number, skipped: number) => string;
};

export const appText: Dict<AppText> = {
  id: {
    nav: {
      dashboard: 'Dashboard',
      'jurnal-harian': 'Jurnal Harian',
      'kalkulator-siklus': 'Kalkulator Siklus',
      histori: 'Histori',
      profil: 'Profil',
    },
    homeAria: 'LelapTrack, kembali ke Dashboard',
    mainNav: 'Navigasi utama',
    notifications: 'Pemberitahuan',
    notificationsEmpty: 'Tidak ada pemberitahuan.',
    noticeMissingTitle: 'Jurnal hari ini belum diisi',
    noticeMissingBody: 'Catat tidur semalam selagi masih ingat.',
    noticeMissingAction: 'Isi jurnal',
    noticeBedtimeTitle: 'Jam tidur yang disarankan malam ini',
    noticeBedtimeBody: (bed, wake, cycles, tz) =>
      `Masuk tempat tidur pukul ${bed} ${tz} untuk ${cycles} siklus utuh dan bangun ${wake} ${tz}.`,
    noticeConsistencyTitle: (score) => `Skor konsistensi 7 hari: ${score}/100`,
    noticeConsistencyBody: 'Dihitung dari variasi jam tidur dan jam bangun Anda.',
    noticeDebtTitle: 'Kurang tidur pekan ini',
    noticeDebtBody: (d) => `Rata-rata durasi Anda ${d} di bawah target per malam.`,
    userMenu: 'Menu pengguna',
    guest: 'Pengguna',
    profileSettings: 'Profil & Pengaturan',
    account: 'Akun & Sinkronisasi',
    signIn: 'Masuk / Daftar',
    signOut: 'Keluar',
    openMenu: 'Buka menu',
    closeMenu: 'Tutup menu',
    footerTagline: 'Jurnal tidur & kalkulator siklus 90 menit',
    footerDisclaimer: 'Alat bantu pencatatan, bukan perangkat medis.',
    footerSource: 'Kode sumber',
    savedTitle: 'Jurnal tersimpan',
    savedBody: (date, dur) => `Catatan tidur ${date} (${dur}) berhasil disimpan.`,
    sampleLoadedTitle: 'Data contoh dimuat',
    sampleLoadedBody: 'Data contoh 28 hari ditambahkan. Hapus kapan saja dari Dashboard atau Profil.',
    sampleRemovedTitle: 'Data contoh dihapus',
    sampleRemovedBody: 'Hanya entri yang Anda buat sendiri yang tersisa.',
    profileSavedTitle: 'Perubahan disimpan',
    profileSavedBody: 'Preferensi profil Anda telah diperbarui.',
    syncErrorTitle: 'Sinkronisasi gagal',
    syncErrorBody: 'Perubahan tetap tersimpan di perangkat ini. Akan dikirim otomatis saat koneksi kembali.',
    signedInTitle: 'Berhasil masuk',
    signedInBody: (email) => `Data Anda kini tersinkron ke akun ${email}.`,
    unsyncedSignOut: 'Ada perubahan yang belum tersimpan di cloud dan akan hilang jika Anda keluar sekarang. Tetap keluar?',
    signedOutTitle: 'Anda telah keluar',
    signedOutBody: 'Data akun dihapus dari perangkat ini dan tetap aman di cloud.',
    reminderBedtimeTitle: 'Bersiap tidur',
    reminderBedtimeBody: (bed, tz) => `45 menit lagi jam tidur Anda (${bed} ${tz}). Redupkan lampu dan jauhkan layar.`,
    reminderCaffeineTitle: 'Batas kafein',
    reminderCaffeineBody: (bed, tz) => `Hindari kafein mulai sekarang agar bisa tidur pukul ${bed} ${tz}.`,
    reminderWeeklyTitle: 'Ringkasan mingguan siap',
    reminderWeeklyBody: 'Buka LelapTrack untuk melihat dan mencetak laporan tidur pekan ini.',
    permissionDeniedTitle: 'Notifikasi diblokir',
    permissionDeniedBody:
      'Izinkan notifikasi untuk situs ini di pengaturan browser, atau gunakan tombol "Tambah ke kalender".',
    permissionUnsupportedBody: 'Browser ini tidak mendukung notifikasi. Gunakan tombol "Tambah ke kalender".',
    reminderOnTitle: 'Pengingat aktif',
    reminderOnBody: (time, tz) =>
      `Pengingat muncul pukul ${time} ${tz} selama LelapTrack terbuka di browser. Untuk pengingat saat aplikasi tertutup, tambahkan ke kalender.`,
    dataClearedTitle: 'Semua data dihapus',
    dataClearedBody: 'Jurnal tidur Anda telah dikosongkan.',
    importDoneTitle: 'Impor selesai',
    importDoneBody: (n, s) => `${n} entri diimpor${s ? `, ${s} entri tidak valid dilewati` : ''}.`,
  },
  en: {
    nav: {
      dashboard: 'Dashboard',
      'jurnal-harian': 'Daily Journal',
      'kalkulator-siklus': 'Cycle Calculator',
      histori: 'History',
      profil: 'Profile',
    },
    homeAria: 'LelapTrack, back to Dashboard',
    mainNav: 'Main navigation',
    notifications: 'Notifications',
    notificationsEmpty: 'No notifications.',
    noticeMissingTitle: "Today's journal is empty",
    noticeMissingBody: "Log last night's sleep while you still remember it.",
    noticeMissingAction: 'Log now',
    noticeBedtimeTitle: 'Suggested bedtime tonight',
    noticeBedtimeBody: (bed, wake, cycles, tz) =>
      `Get into bed at ${bed} ${tz} for ${cycles} complete cycles and wake at ${wake} ${tz}.`,
    noticeConsistencyTitle: (score) => `7-day consistency score: ${score}/100`,
    noticeConsistencyBody: 'Based on how much your bed and wake times vary.',
    noticeDebtTitle: 'Short on sleep this week',
    noticeDebtBody: (d) => `Your average is ${d} below your nightly target.`,
    userMenu: 'User menu',
    guest: 'User',
    profileSettings: 'Profile & Settings',
    account: 'Account & Sync',
    signIn: 'Sign in / Sign up',
    signOut: 'Sign out',
    openMenu: 'Open menu',
    closeMenu: 'Close menu',
    footerTagline: 'Sleep journal & 90-minute cycle calculator',
    footerDisclaimer: 'A journaling aid, not a medical device.',
    footerSource: 'Source code',
    savedTitle: 'Journal saved',
    savedBody: (date, dur) => `Sleep entry for ${date} (${dur}) saved.`,
    sampleLoadedTitle: 'Sample data loaded',
    sampleLoadedBody: '28 days of sample data added. Remove it any time from the Dashboard or Profile.',
    sampleRemovedTitle: 'Sample data removed',
    sampleRemovedBody: 'Only the entries you created remain.',
    profileSavedTitle: 'Changes saved',
    profileSavedBody: 'Your profile preferences were updated.',
    syncErrorTitle: 'Sync failed',
    syncErrorBody: 'Your changes are still stored on this device. They will be sent automatically when you are back online.',
    signedInTitle: 'Signed in',
    signedInBody: (email) => `Your data now syncs to ${email}.`,
    unsyncedSignOut: 'Some changes are not saved to the cloud yet and will be lost if you sign out now. Sign out anyway?',
    signedOutTitle: 'Signed out',
    signedOutBody: 'Account data was removed from this device and remains safe in the cloud.',
    reminderBedtimeTitle: 'Time to wind down',
    reminderBedtimeBody: (bed, tz) => `Bedtime in 45 minutes (${bed} ${tz}). Dim the lights and put screens away.`,
    reminderCaffeineTitle: 'Caffeine cut-off',
    reminderCaffeineBody: (bed, tz) => `Avoid caffeine from now on to fall asleep at ${bed} ${tz}.`,
    reminderWeeklyTitle: 'Weekly summary ready',
    reminderWeeklyBody: "Open LelapTrack to view and print this week's sleep report.",
    permissionDeniedTitle: 'Notifications blocked',
    permissionDeniedBody: 'Allow notifications for this site in your browser settings, or use "Add to calendar".',
    permissionUnsupportedBody: 'This browser does not support notifications. Use "Add to calendar" instead.',
    reminderOnTitle: 'Reminder on',
    reminderOnBody: (time, tz) =>
      `You will be reminded at ${time} ${tz} while LelapTrack is open in a browser tab. For reminders when it is closed, add it to your calendar.`,
    dataClearedTitle: 'All data deleted',
    dataClearedBody: 'Your sleep journal is now empty.',
    importDoneTitle: 'Import complete',
    importDoneBody: (n, s) => `${n} entries imported${s ? `, ${s} invalid entries skipped` : ''}.`,
  },
};
