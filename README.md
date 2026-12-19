# LelapTrack

Jurnal tidur dan kalkulator siklus 90 menit. Catat jam tidur, jam bangun, dan rasa segar
setiap pagi; LelapTrack menghitung siklus, skor konsistensi jadwal, selisih terhadap target,
dan pengaruh kebiasaan malam (kafein, layar, olahraga, kondisi kamar) terhadap rasa segar Anda.

*Sleep journal & 90-minute cycle calculator. Interface available in Indonesian and English.*

> LelapTrack adalah alat bantu pencatatan, bukan perangkat medis.

## Fitur

- **Dashboard** — ringkasan 7 hari (konsistensi, durasi, siklus, kesegaran, latensi, selisih
  target), entri terakhir, saran jam tidur malam ini, dan laporan mingguan yang bisa dicetak / disimpan sebagai PDF.
- **Jurnal harian** — input dengan validasi (jam sama, tanggal masa depan, tanggal ganda) dan
  perhitungan langsung.
- **Kalkulator siklus** — jam tidur dari jam bangun, atau sebaliknya; pengingat browser dan
  ekspor ke kalender (`.ics`).
- **Histori** — periode 7/30/90 hari, minggu & bulan ini; grafik tren, jendela tidur–bangun,
  dan dampak kebiasaan; pencarian, edit, hapus, ekspor CSV.
- **Profil** — target tidur, jam bangun, zona waktu, bahasa, tema terang/gelap, pengingat,
  cadangan & pemulihan JSON, data contoh.
- **PWA** — bisa dipasang sebagai aplikasi dan dibuka offline.
- **Akun (opsional)** — username + kata sandi, sinkronisasi antarperangkat lewat API sendiri
  dan PostgreSQL di Docker.

## Menjalankan

Butuh [Bun](https://bun.sh) (atau Node.js 20+ dengan npm).

```bash
bun install
bun run dev        # http://localhost:3000
bun run test       # unit + component tests
bun run lint       # type check
bun run build      # produksi ke dist/
bun run check      # lint + test + build sekaligus
```

## Penyimpanan data

Tanpa konfigurasi apa pun, semua data disimpan di `localStorage` browser — tidak dikirim ke
server dan **tidak dienkripsi**. Pengguna dapat mengunduh dan memulihkan cadangan JSON dari
halaman Profil.

### Mengaktifkan akun & sinkronisasi (Docker)

Butuh [Docker Desktop](https://www.docker.com/products/docker-desktop/).

1. Salin `.env.example` menjadi `.env`, lalu isi `POSTGRES_PASSWORD` dan `API_DB_PASSWORD`
   (buat masing-masing dengan `openssl rand -hex 24`). Biarkan `VITE_API_URL=/api`.
2. Jalankan database dan API:
   ```bash
   docker compose up -d --build
   ```
   Service `migrate` menjalankan `db/migrations/*.sql` lebih dulu, baru kemudian API menyala.
3. Jalankan aplikasi seperti biasa (`bun run dev`). Vite meneruskan `/api` ke API di port 8787.

| Service | Isi | Port (hanya `127.0.0.1`) |
|---|---|---|
| `db`      | PostgreSQL 17, data di volume `lelaptrack_db-data` | 5432 |
| `migrate` | Sekali jalan setiap `up`: migrasi skema + menyiapkan role `lelaptrack_api` | – |
| `api`     | `server/index.ts` (Bun): akun, sesi cookie httpOnly, profil, jurnal | 8787 |
| `backup`  | `pg_dump` saat start lalu setiap 24 jam ke `./backups`, simpan 7 hari | – |

API terhubung sebagai role `lelaptrack_api` yang hanya boleh membaca dan mengubah baris di
tabel aplikasi; ia tidak bisa membuat, mengubah, atau menghapus tabel. Migrasi dan backup
memakai pemilik database (`lelaptrack`).

Perintah berguna:

```bash
docker compose ps                         # status + healthcheck
docker compose logs -f api                # log API
docker compose exec db psql -U lelaptrack -d lelaptrack   # buka database
docker compose down                       # hentikan (data tetap ada)
docker compose down -v                    # hentikan DAN hapus semua data (backup di ./backups tetap ada)
```

### Backup & restore

File backup ada di folder `backups/` (tidak masuk git). Backup manual kapan saja:

```bash
docker compose exec db pg_dump -U lelaptrack -d lelaptrack -Fc > backups/manual-$(date +%Y%m%d-%H%M%S).dump
```

Restore (menimpa isi database dengan isi file backup; API dihentikan dulu):

```bash
docker compose stop api
docker compose exec -T db pg_restore -U lelaptrack -d lelaptrack --clean --if-exists --no-owner < backups/NAMA-FILE.dump
docker compose up -d migrate api          # memasang ulang hak akses role API
```

Catatan:

- Kata sandi tidak bisa diatur ulang lewat email (akun tidak memakai email), tetapi bisa diubah
  di halaman Akun selama masih masuk. Setelah diubah, perangkat lain otomatis keluar.
- Backup tersimpan di komputer yang sama dengan database. Salin isi `backups/` ke tempat lain
  (mis. drive eksternal) agar tetap aman bila komputer rusak.
- Untuk produksi, API dan database harus berjalan di server yang bisa diakses situs, dengan
  HTTPS dan `COOKIE_SECURE=true`. Situs di Vercel lalu meneruskan `/api` ke server itu.
- `supabase/migrations/` adalah skema lama (Supabase), disimpan untuk rollback.

## Struktur

```
src/
  App.tsx              state, routing (?tab=), sinkronisasi, pengingat
  components/          Navbar, Footer, Toast, ui.tsx (komponen dasar)
  components/views/    Dashboard, LogEntry, Calculator, History, Profile, Auth
  i18n/                konteks bahasa + kamus bersama
  lib/                 insights (statistik), entries, backup, csv, ics, report,
                       reminders, notices, timezone, cloud (klien API)
  utils/circadian.ts   rumus siklus 90 menit
  data/sampleData.ts   generator data contoh
public/                ikon, manifest, service worker, gambar OG
server/                API (Bun) + Dockerfile
db/migrations/         skema PostgreSQL
supabase/migrations/   skema lama Supabase (untuk rollback)
```

## Catatan pengingat

Pengingat memakai Notification API dan hanya muncul selama LelapTrack terbuka di sebuah tab.
Untuk alarm yang tetap berbunyi saat aplikasi ditutup, gunakan tombol **Tambah ke kalender**.
