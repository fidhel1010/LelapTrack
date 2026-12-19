# Notifikasi Push LelapTrack — Desain

- **Tanggal:** 19 Desember 2026
- **Status:** menunggu persetujuan
- **Ukuran:** proyek (server, database, service worker, dan UI Profil)

## 1. Maksud dan alasan

Saat ini pengingat LelapTrack (jam tidur, batas kafein, ringkasan mingguan) hanya muncul selama
tab LelapTrack terbuka, karena jadwalnya disimpan sebagai `setTimeout` di halaman
(`src/lib/reminders.ts`). Begitu tab ditutup, pengingat hilang, padahal pengingat tidur
justru dibutuhkan saat pengguna sedang tidak membuka aplikasi.

Fitur ini membuat **server** yang mengirim pengingat ke HP, laptop, atau perangkat lain
lewat Web Push, sehingga notifikasi tetap sampai walaupun website tidak dibuka. Notifikasi hanya
dikirim ke perangkat yang **pemiliknya sendiri sudah menyetujui**.

## 2. Sasaran, bukan sasaran, anti-sasaran

**Sasaran**

- Pengingat sampai ke perangkat walaupun LelapTrack tidak dibuka.
- Khusus pengguna yang masuk akun (keputusan pengguna). Satu akun bisa menerima di banyak perangkat.
- Persetujuan eksplisit per perangkat, bisa dicabut kapan saja.
- Tiga jenis pengingat yang sudah ada, dengan jam yang sama seperti sekarang, dihitung di zona
  waktu profil pengguna.

**Bukan sasaran (untuk versi ini)**

- Push untuk pengguna tanpa akun. Mereka tetap memakai pengingat lama di dalam tab.
- Jenis notifikasi baru (mis. "Catat tidurmu" di pagi hari) dan tombol aksi di dalam notifikasi.
- Email, SMS, atau aplikasi native.

**Anti-sasaran (gagal walaupun secara teknis "jalan")**

- Permintaan izin browser muncul tanpa diklik pengguna (mis. saat halaman dibuka).
- Notifikasi tetap datang setelah pengguna mematikannya atau keluar akun di perangkat itu.
- Notifikasi dobel (push dan pengingat tab bersamaan).
- Pengingat dikirim berjam-jam terlambat setelah server sempat mati.
- Data pengguna dikirim ke layanan pihak ketiga selain layanan push bawaan browser.
- Server bisa disuruh mengirim request ke alamat sembarang (SSRF lewat endpoint langganan palsu).

## 3. Batasan yang sudah ada

- **Server harus menyala 24 jam dengan HTTPS** di produksi. Kalau API hanya berjalan di Docker di
  laptop, notifikasi hanya terkirim selama laptop menyala. Untuk pengembangan, `localhost` sudah
  dianggap aman oleh browser.
- **iPhone/iPad:** Web Push hanya bisa dipakai kalau LelapTrack dipasang lewat "Tambahkan ke
  Layar Utama" (iOS/iPadOS 16.4+). Android dan browser desktop tidak perlu pemasangan, tapi di
  desktop browsernya harus tetap berjalan (boleh tanpa tab LelapTrack).
- **Service worker hanya didaftarkan di build produksi** (`src/main.tsx`). Uji push lokal memakai
  `bun run build && bun run preview`; `vite preview` meneruskan `/api` seperti `vite dev`.
- **Image API tidak memasang dependensi apa pun** dan hanya menyalin `server/` dan `db/`
  (`server/Dockerfile`). Server tidak bisa meng-import dari `src/`.
- **Role database API dibatasi:** layanan `migrate` memberi hak baca/tulis ke semua tabel setelah
  migrasi, jadi tabel baru otomatis bisa dipakai API tanpa langkah tambahan.
- `db/migrations/0001_init.sql` sedang punya perubahan yang belum di-commit; skema baru masuk ke
  file migrasi baru `0002_push.sql`.
- Profil disimpan server apa adanya (`parseProfile` tidak memvalidasi isinya), jadi penjadwal harus
  membaca profil secara defensif.
- Payload push dibatasi sekitar 4 KB, jadi isi notifikasi harus singkat.

## 4. Pendekatan

Pengguna memilih **khusus akun**, dan menyerahkan cara membangunnya kepada Claude.

### A. Cara mengirim push

1. **Implementasi sendiri memakai WebCrypto bawaan Bun** (tanda tangan VAPID ES256 + enkripsi
   `aes128gcm` RFC 8291), diuji dengan contoh resmi di RFC 8291 bagian 5. **Dipilih.** API tetap
   tanpa dependensi sesuai prinsip di Dockerfile. Kodenya kira-kira 150 baris untuk standar yang
   sudah stabil, dan kebenarannya bisa dibuktikan dengan vektor uji.
2. **Library `web-push` (v4.0.0).** Lebih sedikit kode yang harus dirawat sendiri, tapi image API
   harus mulai memasang dependensi, dan kompatibilitasnya dengan Bun belum dicek. Jadi **cadangan**
   kalau pilihan 1 ditolak oleh salah satu layanan push.
3. **Layanan pihak ketiga (OneSignal, Firebase SDK).** Ditolak: butuh akun pihak ketiga dan data
   pengguna keluar dari backend self-hosted.

### B. Siapa yang menjadwalkan

1. **Loop setiap menit di dalam proses API.** **Dipilih.** Satu container saja, memakai koneksi
   database yang sama. Logikanya ditaruh di modul terpisah supaya mudah dipindah nanti.
2. **Container `notifier` terpisah.** Isolasinya lebih baik, tapi menambah satu service lagi yang
   harus dirawat. Bisa dipakai nanti karena pengiriman dibuat aman dari kiriman ganda (lihat 5.5).
3. **Vercel Schedules memanggil endpoint.** Ditolak: database ada di Docker, bukan di Vercel, jadi
   ini menambah ketergantungan antara dua tempat.

## 5. Desain

### 5.1 Yang dilihat pengguna (Profil → Pengingat)

Bagian Pengingat mendapat kartu **"Notifikasi di perangkat ini"**. Isinya tergantung keadaan:

| Keadaan | Tampilan |
|---|---|
| Server belum diatur untuk push (tanpa kunci VAPID) | Kartu tidak tampil; perilaku lama tetap jalan |
| Tidak masuk akun | Pengingat lama dalam tab, plus ajakan "Masuk akun agar pengingat tetap sampai saat aplikasi ditutup" |
| Browser tidak mendukung push | Penjelasan singkat, tanpa tombol |
| iPhone/iPad dan LelapTrack belum dipasang | Panduan "Bagikan → Tambahkan ke Layar Utama", lalu buka dari ikon itu |
| Belum aktif | Tombol **"Aktifkan notifikasi di perangkat ini"** |
| Diblokir di browser | Cara membuka blokir lewat pengaturan browser (browser tidak mau bertanya ulang) |
| Aktif | Lencana "Aktif di perangkat ini", tombol **"Kirim notifikasi uji"** dan **"Matikan di perangkat ini"** |

Di bawahnya ada daftar **"Perangkat penerima"** untuk akun ini. Setiap baris berisi label perangkat
(mis. "iPhone · Safari", "Android · Chrome", "Mac · Chrome", "Windows · Edge"), tanggal aktif, tanda
"Perangkat ini", dan tombol **Hapus**.

Tiga sakelar pengingat yang sudah ada tetap dipakai. Sakelar itu menentukan jenis pengingat apa yang
dikirim ke **semua** perangkat penerima akun ini. Pengaturan itu disinkronkan lewat profil seperti
sekarang.

### 5.2 Aturan persetujuan

1. **Dua langkah.** Tombol "Aktifkan" membuka dialog penjelasan dari LelapTrack dulu. Dialog itu
   menyebut pengingat yang aktif beserta jamnya di zona waktu pengguna (mis. "Batas kafein 14.45
   WIB, Bersiap tidur 21.45 WIB, Ringkasan Minggu 19.00"). Isinya juga: notifikasi dikirim ke
   perangkat ini walaupun LelapTrack tidak dibuka, dan bisa dimatikan kapan saja. Ada tombol
   **"Izinkan"** dan **"Nanti saja"**. Permintaan izin resmi browser **hanya** muncul setelah
   pengguna mengklik "Izinkan".
2. **Tidak pernah bertanya sendiri.** Tidak ada permintaan izin saat halaman dibuka. Setelah "Nanti
   saja", dialog tidak muncul otomatis lagi.
3. **Sakelar pengingat** (untuk pengguna berakun di server yang push-nya aktif) selalu menyimpan
   pilihan ke profil dan menampilkan nilai profil, tidak lagi tergantung izin di perangkat ini. Jadi
   pengguna bisa mengatur pengingat untuk HP-nya dari laptop. Kalau perangkat ini belum aktif,
   menyalakan sakelar membuka dialog dua langkah yang sama. "Nanti saja" tetap menyimpan pilihan
   sakelar. Ini menggantikan perilaku sekarang yang langsung memanggil izin browser. *(Keputusan
   Claude.)*
4. **Per perangkat.** Server hanya mengirim ke perangkat yang mendaftar sendiri setelah pemiliknya
   setuju di perangkat itu.
5. **Matikan di perangkat ini:** langganan push di browser dibatalkan dan datanya dihapus dari server.
6. **Keluar akun:** langganan perangkat itu dihapus. Klien membatalkan langganan di browser, dan server
   menghapus langganan yang terikat ke sesi tersebut.
7. **Ganti kata sandi:** langganan dari sesi lain ikut dihapus, sejalan dengan aturan sekarang bahwa
   perangkat lain otomatis keluar.
8. **Masuk lagi** di perangkat yang dulu sudah setuju (ditandai `lelaptrack_push_optin` di
   localStorage) dan izin browsernya masih "granted": daftar ulang otomatis tanpa bertanya, karena
   persetujuan sudah diberikan di perangkat itu. Kalau izin browser sudah dicabut, tidak dilakukan
   apa-apa.
9. **Hapus akun:** semua langganan ikut terhapus (cascade).
10. **Langganan kedaluwarsa:** kalau layanan push menjawab 404 atau 410, langganan dihapus.
11. **Dihapus dari perangkat lain:** saat Profil dibuka, klien mengecek apakah id langganannya masih
    ada di daftar server. Kalau tidak ada, langganan di browser dibatalkan, tanda
    `lelaptrack_push_optin` dihapus, dan kartu kembali ke "Belum aktif". Penghapusan dari perangkat
    lain dihormati sebagai pencabutan izin. *(Keputusan Claude.)*
12. **Ketiga sakelar mati:** server tidak mengirim apa pun, tapi perangkatnya tetap terdaftar.

### 5.3 Data (`db/migrations/0002_push.sql`)

```sql
create table push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users (id) on delete cascade,
  session_hash text,               -- sesi yang terakhir mendaftarkan; untuk keluar akun / ganti sandi
  endpoint text not null unique,
  p256dh text not null,            -- kunci publik klien (base64url)
  auth text not null,              -- secret klien (base64url)
  label text not null default '',
  created_at timestamptz not null default now(),
  last_sent_at timestamptz
);
create index push_subscriptions_user_idx on push_subscriptions (user_id);

-- Satu baris per pengingat yang sudah dikirim; mencegah kiriman ganda.
create table push_deliveries (
  user_id uuid not null references users (id) on delete cascade,
  kind text not null,              -- 'bedtime' | 'caffeine' | 'weekly'
  local_date date not null,        -- tanggal di zona waktu pengguna saat jadwal jatuh
  sent_at timestamptz not null default now(),
  primary key (user_id, kind, local_date)
);
```

`session_hash` sengaja tidak memakai foreign key. Sesi yang kedaluwarsa tidak boleh menghentikan
notifikasi diam-diam; yang menghapus langganan hanya keluar akun dan ganti sandi. Baris
`push_deliveries` yang lebih tua dari 30 hari dibersihkan sekali sehari.

### 5.4 API

Semua endpoint yang mengubah data memakai `requireAppHeader` dan `requireUser`, dan semua query
dibatasi ke `user_id` pengguna yang masuk. Gaya mengikuti endpoint yang sudah ada, misalnya
penghapusan lewat `POST .../delete` seperti `/api/logs/delete`.

| Endpoint | Isi |
|---|---|
| `GET /api/push/config` | `{ enabled, publicKey }`; tanpa login |
| `POST /api/push/subscriptions` | `{ endpoint, keys: { p256dh, auth }, label }`. Upsert berdasarkan `endpoint` (perangkat yang pindah akun ikut pindah pemilik), set `session_hash` ke sesi ini, balas `{ id }` |
| `GET /api/push/subscriptions` | `[{ id, label, createdAt, lastSentAt }]` milik pengguna ini |
| `POST /api/push/subscriptions/delete` | `{ id }` |
| `POST /api/push/test` | `{ id }`. Mengirim notifikasi uji ke perangkat itu, paling sering sekali per 10 detik per pengguna |

Perubahan pada endpoint lama:

- `/api/auth/logout` menghapus langganan dengan `session_hash` sesi itu.
- `/api/auth/password` menghapus langganan milik pengguna dengan `session_hash` selain sesi ini.

Validasi langganan:

- `endpoint` harus `https:`, paling panjang 1.000 karakter, dan host-nya masuk daftar layanan push
  yang dikenal: `fcm.googleapis.com`, `updates.push.services.mozilla.com`, `web.push.apple.com`,
  `*.push.apple.com`, `*.notify.windows.com`. Ini yang mencegah SSRF.
- `p256dh` harus 65 byte dan `auth` 16 byte setelah base64url di-decode.
- `label` paling panjang 60 karakter.
- Paling banyak 10 perangkat per pengguna; kalau lebih, perangkat terlama dihapus.

### 5.5 Penjadwal (`server/push/scheduler.ts`)

- Berjalan setiap 60 detik, diselaraskan ke awal menit. Hanya aktif kalau kunci VAPID diatur.
- Mengambil pengguna yang punya minimal satu langganan, beserta profilnya. Profil dibaca secara
  defensif dengan nilai bawaan yang sama seperti `normalizeProfile` di klien:
  - zona waktu tidak valid → `Asia/Jakarta`
  - `wakeTimeAnchor` bukan HH:MM → `06:15`
  - `targetSleepHours` di luar 4–12 → `8`
  - bahasa selain `id`/`en` → `id`
  - sakelar notifikasi yang tidak ada → mati
- Jadwal, di zona waktu profil (sama dengan `App.tsx` sekarang):
  - `bedtime`: jam tidur yang disarankan − 45 menit
  - `caffeine`: jam tidur yang disarankan − 8 jam
  - `weekly`: Minggu 19.00
- **Jatuh tempo** kalau jam lokal sekarang ada di rentang `[jadwal, jadwal + 15 menit)` dan belum ada
  baris `push_deliveries` untuk `(user, kind, tanggal lokal)`. Server lebih dulu melakukan
  `insert ... on conflict do nothing returning`, dan hanya mengirim kalau insert berhasil. Hasilnya:
  tidak ada kiriman ganda walaupun ada dua proses, dan server yang baru menyala lagi tidak mengirim
  pengingat basi.
- Isi notifikasi: `{ title, body, tag, url }`.
  - Teksnya sama persis dengan `reminder*Title/Body` di `src/i18n/app.ts` (id/en), termasuk label
    zona seperti WIB/WITA/WIT.
  - `tag` sama dengan id pengingat sekarang (`lt-bedtime`, `lt-caffeine`, `lt-weekly`), jadi
    notifikasi baru menggantikan yang lama.
  - `url`: `bedtime` → `/?tab=kalkulator-siklus`, `caffeine` → `/?tab=dashboard`,
    `weekly` → `/?tab=histori`.
- TTL: 15 menit untuk `bedtime` dan `caffeine` (tidak ada gunanya datang terlambat), 6 jam untuk
  `weekly`.
- Pengiriman: paling banyak 10 request sekaligus, batas waktu 10 detik per request.
  - 404/410 → langganan dihapus.
  - 429/5xx → dicatat di log, tidak diulang (TTL sudah membatasi).
  - Berhasil → `last_sent_at` diperbarui.
- Rumus jam tidur yang disarankan disalin ke `server/push/schedule.ts`, karena image API tidak
  memuat `src/`. Teks notifikasi juga disalin ke `server/push/messages.ts`. Ada tes yang memastikan
  keduanya sama dengan versi klien (lihat 5.9).

### 5.6 Kunci VAPID dan konfigurasi

- Variabel baru di `.env`: `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (`mailto:` atau
  `https:`).
  - Ketiganya diisi → push aktif.
  - Ketiganya kosong → push mati: API tetap jalan, dan `/api/push/config` menjawab
    `enabled: false`.
  - Hanya sebagian diisi → API menolak menyala dengan pesan yang jelas, seperti aturan di
    `server/config.ts`.
- Skrip `bun server/push/vapid.ts` mencetak pasangan kunci baru untuk ditempel ke `.env`. Formatnya
  sama dengan library `web-push` (kunci publik 65 byte tanpa kompresi dan kunci privat 32 byte,
  keduanya base64url), jadi kunci tetap terpakai kalau nanti pindah ke pendekatan A2.
  *(Keputusan Claude.)*
- `docker-compose.yml` meneruskan ketiga variabel ke service `api`.
- `.env.example` dan README menjelaskan cara membuat kunci, plus peringatan bahwa mengganti kunci
  memutus semua langganan.
- Klien menyimpan kunci publik yang dipakai saat berlangganan. Kalau berbeda dengan
  `/api/push/config` dan izin masih "granted", klien berlangganan ulang otomatis.

### 5.7 Service worker (`public/sw.js`)

- `push`: baca payload JSON, lalu `showNotification(title, { body, tag, icon, badge, data: { url } })`.
  Kalau payload kosong atau rusak, tampilkan teks umum "LelapTrack".
- `notificationclick`: fokus ke jendela LelapTrack yang terbuka dan arahkan ke `data.url`, atau
  buka jendela baru. Hanya URL dari origin sendiri.
- `pushsubscriptionchange`: berlangganan ulang dengan kunci dari `/api/push/config`, lalu kirim
  langganan baru ke `POST /api/push/subscriptions` (memakai cookie dan header `X-LelapTrack`).

### 5.8 Klien

- `src/lib/push.ts`:
  - deteksi dukungan (`serviceWorker`, `PushManager`, `Notification`)
  - deteksi iPhone/iPad yang belum dipasang (bukan mode `standalone`)
  - label perangkat dari user agent
  - subscribe, unsubscribe, daftar perangkat, kirim uji, lewat helper `api()` di `src/lib/cloud.ts`
- Klien menyimpan `{ id, publicKey }` langganan perangkat ini di localStorage, untuk tanda
  "Perangkat ini" dan untuk mendeteksi pergantian kunci.
- `App.tsx`:
  - Pengguna yang masuk akun di server yang push-nya aktif **tidak pernah** mendapat pengingat
    `setTimeout` lama, walaupun izin browser "granted". Push menjadi satu-satunya jalur, supaya tidak
    dobel dan "Matikan di perangkat ini" benar-benar menghentikan notifikasi. *(Keputusan Claude.)*
  - Pengguna tanpa akun, atau server tanpa push, tetap memakai pengingat lama.
  - Sebelum keluar akun, klien membatalkan langganan di browser.
  - Setelah masuk, klien menjalankan aturan daftar ulang otomatis (5.2 no. 8).
- `ProfileView`: kartu dan dialog baru (mis. `src/components/profile/PushCard.tsx`) dengan teks
  id/en, mengikuti gaya UI dan animasi yang sudah ada. Catatan di `remindersNote` diperbarui.

### 5.9 Pengujian

**Tes otomatis server (`bun test`)**

- Enkripsi `aes128gcm` cocok dengan contoh RFC 8291 bagian 5. Fungsi enkripsi menerima salt dan
  pasangan kunci sementara sebagai parameter opsional, supaya bisa diuji dengan nilai tetap.
- JWT VAPID: header/klaim benar (`aud` = origin endpoint, `exp` ≤ 24 jam, `sub`), dan tanda tangan
  lolos verifikasi dengan kunci publik.
- Validasi langganan: host di luar daftar, `http:`, panjang kunci salah, dan label terlalu panjang
  ditolak.
- Penentuan jatuh tempo (fungsi murni):
  - berbagai zona waktu
  - jadwal yang melewati tengah malam (mis. tidur 00.30 → pengingat 23.45)
  - hanya hari Minggu untuk `weekly`
  - batas rentang 15 menit
  - profil rusak memakai nilai bawaan
- Kesamaan dengan klien:
  - `schedule.ts` sama dengan `recommendedSchedule` + `clockMinus` dari `src/lib/insights.ts`,
    untuk semua jam bangun (per 15 menit) × target 4–12 jam
  - `messages.ts` sama dengan teks di `src/i18n/app.ts`

**Tes otomatis klien**

- Helper `push.ts`: deteksi iOS dan label perangkat.
- `PushCard` menampilkan keadaan yang benar untuk setiap baris tabel 5.1.

**Uji manual**

- Di komputer: `docker compose up -d --build`, lalu `bun run build && bun run preview`. Aktifkan di
  Chrome, kirim notifikasi uji, tutup tab, lalu cek bahwa pengingat terjadwal tetap datang.
- Di HP sungguhan: butuh API dan situs yang bisa diakses lewat HTTPS dari HP (server staging atau
  tunnel). Uji Android Chrome dan iPhone yang sudah memasang PWA.

## 6. Diserahkan ke pembangun

- Teks persis UI baru (id/en), tata letak, dan animasi, mengikuti gaya yang sudah ada.
- Aturan label perangkat dari user agent, cukup untuk iPhone/iPad/Android/Mac/Windows/Linux dan
  Chrome/Safari/Firefox/Edge.
- Detail log server (format dan seberapa rinci).
- Kalau pilihan A1 ternyata ditolak salah satu layanan push saat uji manual, pindah ke A2
  (`web-push`), termasuk memasang dependensinya di Dockerfile.
