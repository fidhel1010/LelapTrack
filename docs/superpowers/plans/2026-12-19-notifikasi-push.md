# Notifikasi Push LelapTrack — Rencana Pengerjaan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Server LelapTrack mengirim tiga pengingat yang sudah ada (bersiap tidur, batas kafein,
ringkasan mingguan) lewat Web Push ke setiap perangkat yang pemiliknya setujui, walaupun website
tidak dibuka. Fitur ini khusus pengguna berakun.

**Architecture:**
- **Server:** modul baru `server/push/` di API Bun.
  - Kriptografi VAPID dan `aes128gcm` memakai WebCrypto bawaan, tanpa dependensi.
  - Validasi langganan dengan daftar host layanan push.
  - Jadwal sebagai fungsi murni per zona waktu profil.
  - Penjadwal per menit di dalam proses API, aman dari kiriman ganda lewat tabel
    `push_deliveries`.
- **Klien:**
  - Service worker menangani `push`.
  - Hook `usePushDevice` mengelola langganan perangkat ini.
  - Profil mendapat kartu status, dialog persetujuan dua langkah, dan daftar perangkat.

**Tech Stack:** Bun 1.4 (`Bun.serve`, `bun:test`, `SQL`), WebCrypto, PostgreSQL 17, React 19,
Testing Library + happy-dom, Service Worker + Push API.

**Spec:** `docs/superpowers/specs/2026-12-19-notifikasi-push-design.md`. Baca spec ini bersama rencana ini.

**Sebelum mulai:** working tree `main` berisi perubahan pengguna yang belum di-commit, antara lain di
`server/index.ts` dan `db/migrations/0001_init.sql`. Minta pengguna meng-commit atau menyimpan
perubahan itu dulu, supaya commit tugas-tugas ini tidak tercampur dengan pekerjaan mereka.

## Global Constraints

- Image API tidak memasang dependensi npm, dan kode di `server/` tidak boleh meng-import dari
  `src/`. File tes di `server/` boleh.
- Kriptografi push hanya memakai `crypto.subtle` dan `Buffer` bawaan Bun.
- Format kunci VAPID:
  - publik: P-256 tanpa kompresi, 65 byte, diawali `0x04`, base64url
  - privat: 32 byte, base64url
  - `VAPID_SUBJECT` diawali `mailto:` atau `https://`
  - klaim JWT `exp` = sekarang + 12 jam
- Host push yang diizinkan, persis: `fcm.googleapis.com`, `updates.push.services.mozilla.com`,
  `web.push.apple.com`, ditambah akhiran `.push.apple.com` dan `.notify.windows.com`. Endpoint
  wajib `https:`, tanpa port, dan paling panjang 1.000 karakter.
- Batas langganan:
  - `p256dh` 65 byte dan `auth` 16 byte setelah di-decode
  - `label` dipotong ke 60 karakter
  - paling banyak 10 langganan per pengguna (terlama dihapus)
  - notifikasi uji paling sering sekali per 10 detik per pengguna
- Jadwal di zona waktu profil:
  - `bedtime` = jam tidur yang disarankan − 45 menit
  - `caffeine` = jam tidur yang disarankan − 480 menit
  - `weekly` = Minggu 19:00
  - jatuh tempo selama 15 menit sejak jadwalnya
- TTL: 900 detik untuk `bedtime`/`caffeine`, 21.600 detik untuk `weekly`. Paling banyak 10 kiriman
  sekaligus, batas waktu 10 detik per kiriman. Baris `push_deliveries` yang lebih tua dari 30 hari
  dihapus sekali sehari.
- Nilai bawaan profil yang rusak: zona waktu `Asia/Jakarta`, bangun `06:15`, target `8` (sah bila
  4–12), bahasa `id`, sakelar yang tidak ada dianggap mati.
- Tag dan URL notifikasi:

  | Tag | URL |
  |---|---|
  | `lt-bedtime` | `/?tab=kalkulator-siklus` |
  | `lt-caffeine` | `/?tab=dashboard` |
  | `lt-weekly` | `/?tab=histori` |
  | `lt-test` | `/?tab=profil` |

- Kunci localStorage: `lelaptrack_push` (`{ id, publicKey }`) dan `lelaptrack_push_optin` (`'1'`).
- Permintaan izin browser (`Notification.requestPermission`) hanya boleh dipanggil dari klik tombol
  "Izinkan" di dialog persetujuan. Tidak pernah saat halaman dimuat.
- Semua endpoint push yang mengubah data memakai `requireAppHeader` + `requireUser`, dan semua query
  dibatasi `user_id`. Jika `config.vapid` null, endpoint itu menjawab `503 push_disabled`.
- Setiap teks UI baru punya versi `id` dan `en` (pola `Dict<T>` di `src/i18n/context.tsx`).
- Commit hanya file yang disebut di tugas itu (`git commit -m "…" -- <paths>`).

## Review Focus

1. **Izin dicabut lewat pengaturan browser setelah aktif.** Kartu harus menampilkan "Diblokir" atau
   "Belum aktif", bukan "Aktif", walaupun id langganan masih tersimpan. → tes di Tugas 9
   (`pushStatus`).
2. **Keluar akun saat offline.** Perangkat ini harus tetap berhenti menerima notifikasi: langganan
   browser dibatalkan *sebelum* request logout, jadi gagalnya request tidak menghalangi. → tes di
   Tugas 10.
3. **Perangkat dihapus dari HP/laptop lain.** Saat dibuka lagi, perangkat itu kembali "Belum aktif"
   dan tanda opt-in dihapus, sehingga tidak mendaftar ulang otomatis. → tes di Tugas 9
   (`reconcile`, `shouldResume`).
4. **Profil diubah di tengah hari** (jam bangun digeser saat jendela pengingat terbuka). Pengingat
   jenis yang sama tidak boleh terkirim dua kali di tanggal lokal yang sama. → tes di Tugas 6.
5. **iPhone/iPad di Safari biasa** (belum dipasang, `PushManager` tidak ada). Harus muncul panduan
   "Tambahkan ke Layar Utama", bukan "Browser tidak mendukung". → tes di Tugas 9
   (`detectPushSupport`).

---

## Struktur file

| File | Tanggung jawab |
|---|---|
| `server/push/crypto.ts` | base64url, kunci VAPID, header Authorization VAPID, enkripsi `aes128gcm` |
| `server/push/vapid.ts` | CLI pembuat kunci (`bun server/push/vapid.ts`) |
| `server/push/subscription.ts` | Validasi body langganan dan daftar host |
| `server/push/schedule.ts` | Membaca profil, jam tidur disarankan, label zona, pengingat jatuh tempo |
| `server/push/messages.ts` | Teks notifikasi id/en |
| `server/push/send.ts` | Satu kiriman HTTP ke layanan push; `mapLimit` |
| `server/push/store.ts` | Semua SQL push |
| `server/push/scheduler.ts` | Tick per menit dan loop penjadwal |
| `server/config.ts` | Konfigurasi `vapid` |
| `server/index.ts` | Endpoint `/api/push/*`, perubahan logout/sandi, start penjadwal |
| `db/migrations/0002_push.sql` | Tabel `push_subscriptions` dan `push_deliveries` |
| `public/sw.js` | Event `push`, `notificationclick`, `pushsubscriptionchange` |
| `src/lib/push.ts` | Helper murni dan pemanggil API push di klien |
| `src/hooks/usePushDevice.ts` | State langganan perangkat ini |
| `src/components/profile/PushCard.tsx` | Kartu status dan daftar perangkat |
| `src/components/profile/PushConsentDialog.tsx` | Dialog persetujuan dua langkah |
| `src/components/views/ProfileView.tsx`, `src/App.tsx` | Merangkai semuanya |

---

### Task 1: Kriptografi Web Push

**Files:**
- Create: `server/push/crypto.ts`, `server/push/vapid.ts`
- Test: `server/push/crypto.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export interface VapidKeys { publicKey: string; privateKey: string; subject: string }
  export const b64u: (bytes: Uint8Array) => string;
  export const fromB64u: (text: string) => Uint8Array;
  export function generateVapidKeys(): Promise<{ publicKey: string; privateKey: string }>;
  /** Returns `vapid t=<jwt>, k=<publicKey>`. */
  export function vapidAuthorization(endpoint: string, keys: VapidKeys, now?: Date): Promise<string>;
  /** RFC 8291 aes128gcm body: header (salt, rs=4096, keyid=as_public) + one record. */
  export function encryptPayload(
    plaintext: Uint8Array,
    target: { p256dh: string; auth: string },
    fixed?: { salt: Uint8Array; localKeys: { publicKey: string; privateKey: string } }
  ): Promise<Uint8Array>;
  ```

- [ ] **Step 1: Write the failing tests**

```ts
import { describe, expect, test } from 'bun:test';
import { b64u, encryptPayload, fromB64u, generateVapidKeys, vapidAuthorization } from './crypto.ts';

// RFC 8291 §5 (https://www.rfc-editor.org/rfc/rfc8291#section-5); verified with Bun 1.4.4.
const RFC = {
  plaintext: 'When I grow up, I want to be a watermelon',
  asPublic: 'BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8',
  asPrivate: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw',
  uaPublic: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4',
  auth: 'BTBZMqHH6r4Tts7J_aSIgg',
  salt: 'DGv6ra1nlYgDCS1FRnbzlw',
  body:
    'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN',
};

describe('push crypto', () => {
  test('encrypts the RFC 8291 example byte for byte', async () => {
    const out = await encryptPayload(
      new TextEncoder().encode(RFC.plaintext),
      { p256dh: RFC.uaPublic, auth: RFC.auth },
      { salt: fromB64u(RFC.salt), localKeys: { publicKey: RFC.asPublic, privateKey: RFC.asPrivate } }
    );
    expect(b64u(out)).toBe(RFC.body);
  });

  test('a fresh encryption has header + plaintext + delimiter + tag', async () => {
    const out = await encryptPayload(new Uint8Array(10), { p256dh: RFC.uaPublic, auth: RFC.auth });
    expect(out.length).toBe(16 + 4 + 1 + 65 + 10 + 1 + 16);
  });

  test('generated keys use the web-push format', async () => {
    const { publicKey, privateKey } = await generateVapidKeys();
    expect(fromB64u(publicKey).length).toBe(65);
    expect(fromB64u(publicKey)[0]).toBe(4);
    expect(fromB64u(privateKey).length).toBe(32);
  });

  test('VAPID header carries a verifiable ES256 token for the endpoint origin', async () => {
    const pair = await generateVapidKeys();
    const now = new Date('2026-12-19T00:00:00Z');
    const header = await vapidAuthorization('https://fcm.googleapis.com/fcm/send/abc', { ...pair, subject: 'mailto:admin@example.com' }, now);
    const [, jwt, k] = header.match(/^vapid t=([^,]+), k=(.+)$/)!;
    expect(k).toBe(pair.publicKey);
    const [h, c, sig] = jwt.split('.');
    expect(JSON.parse(Buffer.from(h, 'base64url').toString())).toEqual({ typ: 'JWT', alg: 'ES256' });
    expect(JSON.parse(Buffer.from(c, 'base64url').toString())).toEqual({
      aud: 'https://fcm.googleapis.com',
      exp: now.getTime() / 1000 + 12 * 3600,
      sub: 'mailto:admin@example.com',
    });
    const key = await crypto.subtle.importKey('raw', fromB64u(pair.publicKey), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    const ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, fromB64u(sig), new TextEncoder().encode(`${h}.${c}`));
    expect(ok).toBe(true);
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `bun test server/push/crypto.test.ts`
Expected: FAIL, `Cannot find module './crypto.ts'`.

- [ ] **Step 3: Implement `server/push/crypto.ts`**

Impor kunci privat EC sebagai JWK `{ kty: 'EC', crv: 'P-256', x: pub[1..33], y: pub[33..65], d }`.
Cara ini dipakai untuk ECDH (`deriveBits`) dan ECDSA (`sign`). `generateVapidKeys` membuat
pasangan ECDSA P-256, lalu mengekspor publik `raw` dan `d` dari JWK privat.
`vapidAuthorization` menandatangani `b64u(header).b64u(claims)` dengan
`{ name: 'ECDSA', hash: 'SHA-256' }`; WebCrypto sudah menghasilkan format `r||s` 64 byte yang
dibutuhkan JWS.

Algoritma `encryptPayload` (urutan ini sudah dibuktikan cocok dengan RFC):

```text
ua_public = fromB64u(p256dh)        auth_secret = fromB64u(auth)
as keys   = fixed.localKeys, or a fresh ECDH P-256 pair (export raw public)
ecdh      = ECDH deriveBits(256) with ua_public
ikm       = HKDF-SHA256(salt=auth_secret, ikm=ecdh, info="WebPush: info\0" || ua_public || as_public, 32 bytes)
salt      = fixed.salt, or 16 random bytes
cek       = HKDF-SHA256(salt, ikm, "Content-Encoding: aes128gcm\0", 16)
nonce     = HKDF-SHA256(salt, ikm, "Content-Encoding: nonce\0", 12)
cipher    = AES-GCM(cek, iv=nonce).encrypt(plaintext || 0x02)
return      salt || 00 00 10 00 || 0x41 || as_public || cipher
```

`server/push/vapid.ts` (`if (import.meta.main)`) mencetak tiga baris berikut untuk ditempel ke `.env`:

```text
VAPID_PUBLIC_KEY=<publicKey>
VAPID_PRIVATE_KEY=<privateKey>
VAPID_SUBJECT=mailto:you@example.com
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `bun test server/push/crypto.test.ts && bun server/push/vapid.ts`
Expected: 4 pass, lalu tiga baris `VAPID_…=` tercetak.

- [ ] **Step 5: Commit**

```bash
git add server/push/crypto.ts server/push/vapid.ts server/push/crypto.test.ts
git commit -m "Add Web Push crypto (VAPID + aes128gcm) on WebCrypto" -- server/push/crypto.ts server/push/vapid.ts server/push/crypto.test.ts
```

---

### Task 2: Konfigurasi VAPID

**Files:**
- Modify: `server/config.ts`, `server/server.test.ts`, `docker-compose.yml`, `.env.example`

**Interfaces:**
- Consumes: `VapidKeys`, `fromB64u` (Task 1)
- Produces: `Config.vapid: VapidKeys | null`

- [ ] **Step 1: Write the failing tests** di `describe('config')`, `server/server.test.ts`

```ts
const PUB = 'BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8';
const PRIV = 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw';
const DB = { DATABASE_URL: 'postgres://u:p@db:5432/x' };

test('push is off without VAPID keys', () => {
  expect(loadConfig(DB).vapid).toBeNull();
});
test('accepts a complete VAPID set', () => {
  expect(loadConfig({ ...DB, VAPID_PUBLIC_KEY: PUB, VAPID_PRIVATE_KEY: PRIV, VAPID_SUBJECT: 'mailto:a@b.id' }).vapid)
    .toEqual({ publicKey: PUB, privateKey: PRIV, subject: 'mailto:a@b.id' });
});
test('refuses a partial or malformed VAPID set', () => {
  expect(() => loadConfig({ ...DB, VAPID_PUBLIC_KEY: PUB })).toThrow(/must be set together/);
  expect(() => loadConfig({ ...DB, VAPID_PUBLIC_KEY: 'abc', VAPID_PRIVATE_KEY: PRIV, VAPID_SUBJECT: 'mailto:a@b.id' })).toThrow(/VAPID_PUBLIC_KEY/);
  expect(() => loadConfig({ ...DB, VAPID_PUBLIC_KEY: PUB, VAPID_PRIVATE_KEY: PRIV, VAPID_SUBJECT: 'admin' })).toThrow(/VAPID_SUBJECT/);
});
```

Juga ubah tes `'accepts a postgres URL and fills in defaults'` supaya objek yang diharapkan berisi
`vapid: null`.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `bun test server/server.test.ts`
Expected: FAIL pada keempat tes config di atas.

- [ ] **Step 3: Implement di `server/config.ts`**

Tambah field `vapid: VapidKeys | null` ke `Config`. Masalah dikumpulkan ke `problems` dengan teks
persis berikut:

| Kondisi | Teks |
|---|---|
| Hanya sebagian variabel terisi | `VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY and VAPID_SUBJECT must be set together (or all left empty)` |
| Kunci publik bukan 65 byte diawali `0x04` | `VAPID_PUBLIC_KEY must be a base64url P-256 public key (create one with: bun server/push/vapid.ts)` |
| Kunci privat bukan 32 byte | `VAPID_PRIVATE_KEY must be a base64url 32-byte private key` |
| Subject tidak cocok `/^(mailto:\S+@\S+\|https:\/\/\S+)$/` | `VAPID_SUBJECT must start with mailto: or https://` |

- [ ] **Step 4: Teruskan variabel ke Docker dan dokumentasikan**

- Di `docker-compose.yml`, service `api` → `environment`, tambahkan
  `VAPID_PUBLIC_KEY: ${VAPID_PUBLIC_KEY:-}`, dan baris yang sama untuk `VAPID_PRIVATE_KEY` dan
  `VAPID_SUBJECT`.
- Di `.env.example`, tambahkan blok "Optional: push notifications". Isinya: perintah
  `bun server/push/vapid.ts`, ketiga variabel kosong, dan peringatan bahwa mengganti kunci memutus
  semua langganan.

- [ ] **Step 5: Run the tests to verify they pass**

Run: `bun test server/server.test.ts`
Expected: PASS semua.

- [ ] **Step 6: Commit**

```bash
git commit -m "Read optional VAPID keys from the environment" -- server/config.ts server/server.test.ts docker-compose.yml .env.example
```

---

### Task 3: Validasi langganan

**Files:**
- Create: `server/push/subscription.ts`
- Test: `server/push/subscription.test.ts`

**Interfaces:**
- Consumes: `HttpError` (`server/validate.ts`), `fromB64u` (Task 1)
- Produces:
  ```ts
  export const MAX_SUBSCRIPTIONS_PER_USER = 10;
  export interface SubscriptionInput { endpoint: string; p256dh: string; auth: string; label: string; oldEndpoint: string | null }
  export function isAllowedPushEndpoint(endpoint: string): boolean;
  /** Body: { endpoint, keys: { p256dh, auth }, label?, oldEndpoint? } */
  export function parseSubscription(body: unknown): SubscriptionInput;
  /** Body: { id } where id is a UUID. */
  export function parseSubscriptionId(body: unknown): string;
  ```

- [ ] **Step 1: Write the failing tests**

```ts
const P256 = 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4';
const AUTH = 'BTBZMqHH6r4Tts7J_aSIgg';
const sub = (endpoint: string, extra = {}) => ({ endpoint, keys: { p256dh: P256, auth: AUTH }, ...extra });

test('accepts the known push services', () => {
  for (const url of [
    'https://fcm.googleapis.com/fcm/send/x',
    'https://updates.push.services.mozilla.com/wpush/v2/x',
    'https://web.push.apple.com/x',
    'https://api.push.apple.com/x',
    'https://wns2-sg2p.notify.windows.com/w/?token=x',
  ]) expect(isAllowedPushEndpoint(url)).toBe(true);
});
test('refuses anything that could reach other hosts', () => {
  for (const url of [
    'http://fcm.googleapis.com/x',
    'https://169.254.169.254/latest',
    'https://fcm.googleapis.com.evil.com/x',
    'https://evil.push.apple.com.attacker.net/x',
    'https://fcm.googleapis.com:8443/x',
    'https://localhost/x',
    'not a url',
  ]) expect(isAllowedPushEndpoint(url)).toBe(false);
  expect(code(() => parseSubscription(sub('https://169.254.169.254/x')))).toBe('push_endpoint_not_allowed');
});
test('checks key sizes, endpoint length and trims the label', () => {
  expect(code(() => parseSubscription(sub(`https://fcm.googleapis.com/${'a'.repeat(1000)}`)))).toBe('bad_request');
  expect(code(() => parseSubscription({ endpoint: 'https://fcm.googleapis.com/x', keys: { p256dh: P256.slice(0, 80), auth: AUTH } }))).toBe('bad_request');
  expect(code(() => parseSubscription({ endpoint: 'https://fcm.googleapis.com/x', keys: { p256dh: P256, auth: 'AAAA' } }))).toBe('bad_request');
  expect(parseSubscription(sub('https://fcm.googleapis.com/x', { label: 'x'.repeat(61) })).label).toHaveLength(60);
  expect(parseSubscription(sub('https://fcm.googleapis.com/x')).oldEndpoint).toBeNull();
  expect(code(() => parseSubscription(sub('https://fcm.googleapis.com/x', { oldEndpoint: 'https://evil.test/x' })))).toBe('push_endpoint_not_allowed');
});
test('subscription ids are UUIDs', () => {
  expect(parseSubscriptionId({ id: '3f1c2b9e-6a8d-4c1e-9b7a-2d4e6f8a0b1c' })).toBe('3f1c2b9e-6a8d-4c1e-9b7a-2d4e6f8a0b1c');
  expect(code(() => parseSubscriptionId({ id: "1' or '1'='1" }))).toBe('bad_request');
});
```

Helper `code()` disalin dari `server/server.test.ts`.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `bun test server/push/subscription.test.ts`
Expected: FAIL, module tidak ditemukan.

- [ ] **Step 3: Implement `server/push/subscription.ts`**

- Error tidak sah memakai `HttpError(400, 'bad_request', …)`.
- Host yang tidak diizinkan memakai `HttpError(400, 'push_endpoint_not_allowed')`.
- Host dicocokkan persis dengan daftar, atau dengan `endsWith` untuk akhiran yang diawali titik.
- `url.port` harus kosong.
- Pola UUID: `/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i`.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `bun test server/push/subscription.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git commit -m "Validate push subscriptions against known push services" -- server/push/subscription.ts server/push/subscription.test.ts
```

---

### Task 4: Jadwal dan teks pengingat

**Files:**
- Create: `server/push/schedule.ts`, `server/push/messages.ts`
- Test: `server/push/schedule.test.ts`

**Interfaces:**
- Produces:
  ```ts
  // schedule.ts
  export type ReminderKind = 'bedtime' | 'caffeine' | 'weekly';
  export const DUE_WINDOW_MINUTES = 15;
  export interface ReminderProfile {
    timezone: string; wakeTimeAnchor: string; targetSleepHours: number; language: 'id' | 'en';
    bedtime: boolean; caffeine: boolean; weekly: boolean;
  }
  export interface DueReminder { kind: ReminderKind; localDate: string; tag: string; url: string; ttlSeconds: number; bedtime: string }
  export function readReminderProfile(raw: unknown): ReminderProfile;
  export function recommendedBedtime(wakeAnchor: string, targetHours: number): string; // "HH:MM"
  export function timezoneLabel(tz: string): string;
  export function dueReminders(profile: ReminderProfile, now: Date): DueReminder[];
  // messages.ts
  export interface PushMessage { title: string; body: string; tag: string; url: string }
  export function reminderMessage(due: DueReminder, lang: 'id' | 'en', tzLabel: string): PushMessage;
  export function testMessage(lang: 'id' | 'en'): PushMessage;
  ```

- [ ] **Step 1: Write the failing tests**

Profil uji: bangun `06:15`, target 8 → 5 siklus → jam tidur `22:30`. Pengingat tidur jatuh pukul
21:45 WIB (14:45Z) dan batas kafein pukul 14:30 WIB (07:30Z). 20 Desember 2026 adalah hari Minggu.

```ts
import { recommendedSchedule } from '../../src/lib/insights.ts';
import { appText } from '../../src/i18n/app.ts';
import { TIMEZONE_OPTIONS, timezoneLabel as clientLabel } from '../../src/lib/timezone.ts';

const p = (o: Partial<ReminderProfile> = {}): ReminderProfile => ({
  timezone: 'Asia/Jakarta', wakeTimeAnchor: '06:15', targetSleepHours: 8, language: 'id',
  bedtime: true, caffeine: true, weekly: true, ...o,
});
const kinds = (now: string, o = {}) => dueReminders(p(o), new Date(now)).map((d) => `${d.kind}@${d.localDate}`);

test('bedtime reminder is due for 15 minutes from its time', () => {
  expect(kinds('2026-12-18T14:44:59Z')).toEqual([]);
  expect(kinds('2026-12-18T14:45:00Z')).toEqual(['bedtime@2026-12-18']);
  expect(kinds('2026-12-18T14:59:59Z')).toEqual(['bedtime@2026-12-18']);
  expect(kinds('2026-12-18T15:00:00Z')).toEqual([]);
  expect(kinds('2026-12-18T07:30:00Z')).toEqual(['caffeine@2026-12-18']);
});
test('weekly summary only on Sunday 19:00', () => {
  expect(kinds('2026-12-20T12:00:00Z')).toEqual(['weekly@2026-12-20']);
  expect(kinds('2026-12-19T12:00:00Z')).toEqual([]);
});
test('a window that crosses midnight keeps the date it started on', () => {
  // wake 08:20, target 8 -> bed 00:35 -> reminder 23:50 WIB; 00:02 WIB on the 19th is still due for the 18th
  expect(kinds('2026-12-18T17:02:00Z', { wakeTimeAnchor: '08:20', caffeine: false })).toEqual(['bedtime@2026-12-18']);
});
test('uses the profile timezone and skips switched-off reminders', () => {
  expect(kinds('2026-12-18T12:45:00Z', { timezone: 'Asia/Jayapura' })).toEqual(['bedtime@2026-12-18']);
  expect(kinds('2026-12-18T14:45:00Z', { bedtime: false })).toEqual([]);
});
test('due reminders carry tag, url and ttl', () => {
  expect(dueReminders(p(), new Date('2026-12-18T14:45:00Z'))[0]).toEqual({
    kind: 'bedtime', localDate: '2026-12-18', tag: 'lt-bedtime', url: '/?tab=kalkulator-siklus', ttlSeconds: 900, bedtime: '22:30',
  });
});
test('broken profiles fall back to the app defaults', () => {
  expect(readReminderProfile(null)).toEqual(p({ bedtime: false, caffeine: false, weekly: false }));
  expect(readReminderProfile({ timezone: 'Mars/Base', targetSleepHours: 13, wakeTimeAnchor: '6am', language: 'fr' }))
    .toEqual(p({ bedtime: false, caffeine: false, weekly: false }));
  expect(readReminderProfile({ notifications: { circadianBedtimeWindow: true } }).bedtime).toBe(true);
});
test('bedtime formula matches the app', () => {
  for (let w = 0; w < 1440; w += 15)
    for (let t = 4; t <= 12; t += 0.5) {
      const wake = `${String(Math.floor(w / 60)).padStart(2, '0')}:${String(w % 60).padStart(2, '0')}`;
      expect(recommendedBedtime(wake, t)).toBe(recommendedSchedule(wake, t).bedtime);
    }
});
test('timezone labels and texts match the app', () => {
  for (const { value } of TIMEZONE_OPTIONS) expect(timezoneLabel(value)).toBe(clientLabel(value));
  const due = dueReminders(p(), new Date('2026-12-18T14:45:00Z'))[0];
  for (const lang of ['id', 'en'] as const) {
    expect(reminderMessage(due, lang, 'WIB')).toEqual({
      title: appText[lang].reminderBedtimeTitle, body: appText[lang].reminderBedtimeBody('22:30', 'WIB'), tag: 'lt-bedtime', url: '/?tab=kalkulator-siklus',
    });
  }
  expect(testMessage('id')).toEqual({ title: 'Notifikasi LelapTrack aktif', body: 'Pengingat akan muncul di perangkat ini walaupun LelapTrack tidak dibuka.', tag: 'lt-test', url: '/?tab=profil' });
  expect(testMessage('en')).toEqual({ title: 'LelapTrack notifications are on', body: 'Reminders will appear on this device even when LelapTrack is closed.', tag: 'lt-test', url: '/?tab=profil' });
});
```

Tambahkan juga pemeriksaan teks `caffeine` dan `weekly` dengan pola yang sama.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `bun test server/push/schedule.test.ts`
Expected: FAIL, module tidak ditemukan.

- [ ] **Step 3: Implement `schedule.ts` dan `messages.ts`**

- `recommendedBedtime`: siklus = `clamp(round(target*60/90), 3, 6)`, lalu
  jam tidur = `wake − siklus*90 − 15` (mod 1440).
- `timezoneLabel` meniru `src/lib/timezone.ts`: peta WIB/WITA/WIT, selain itu
  `timeZoneName: 'short'`.
- `dueReminders`: untuk tiap jenis yang aktif dengan jadwal `t` (menit),
  `diff = (menitLokalSekarang − t + 1440) % 1440`. Jatuh tempo bila `diff < 15`.
  `localDate` dan hari (untuk `weekly`) diambil dari waktu lokal `now − diff menit`, memakai
  `Intl.DateTimeFormat` dengan `timeZone`.
- `messages.ts` menyalin teks dari `src/i18n/app.ts` baris 110–115 dan 176–181.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `bun test server/push/schedule.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git commit -m "Compute due push reminders per profile timezone" -- server/push/schedule.ts server/push/messages.ts server/push/schedule.test.ts
```

---

### Task 5: Mengirim satu push

**Files:**
- Create: `server/push/send.ts`
- Test: `server/push/send.test.ts`

**Interfaces:**
- Consumes: `encryptPayload`, `vapidAuthorization`, `VapidKeys` (Task 1); `PushMessage` (Task 4)
- Produces:
  ```ts
  export type SendResult = 'sent' | 'gone' | 'failed';
  export interface StoredSubscription { id: string; endpoint: string; p256dh: string; auth: string }
  export type SendFn = (sub: StoredSubscription, message: PushMessage, ttlSeconds: number, keys: VapidKeys) => Promise<SendResult>;
  export const SEND_CONCURRENCY = 10;
  export const SEND_TIMEOUT_MS = 10_000;
  export function sendPush(sub: StoredSubscription, message: PushMessage, ttlSeconds: number, keys: VapidKeys, fetchFn?: typeof fetch): Promise<SendResult>;
  export function mapLimit<T>(items: T[], limit: number, fn: (item: T) => Promise<void>): Promise<void>;
  ```

- [ ] **Step 1: Write the failing tests**

```ts
const keys = { ...(await generateVapidKeys()), subject: 'mailto:a@b.id' };
const sub = { id: 's1', endpoint: 'https://fcm.googleapis.com/fcm/send/x', p256dh: P256, auth: AUTH };
const msg = { title: 'T', body: 'B', tag: 'lt-test', url: '/?tab=profil' };
const fakeFetch = (status: number | Error, seen: Request[] = []) =>
  (async (input: RequestInfo, init?: RequestInit) => {
    seen.push(new Request(input, init));
    if (status instanceof Error) throw status;
    return new Response(null, { status });
  }) as typeof fetch;

test('posts an encrypted body with Web Push headers', async () => {
  const seen: Request[] = [];
  expect(await sendPush(sub, msg, 900, keys, fakeFetch(201, seen))).toBe('sent');
  const req = seen[0];
  expect(req.method).toBe('POST');
  expect(req.url).toBe(sub.endpoint);
  expect(req.headers.get('TTL')).toBe('900');
  expect(req.headers.get('Content-Encoding')).toBe('aes128gcm');
  expect(req.headers.get('Authorization')).toMatch(/^vapid t=.+, k=/);
  expect((await req.arrayBuffer()).byteLength).toBeGreaterThan(86);
});
test('maps push service answers', async () => {
  expect(await sendPush(sub, msg, 900, keys, fakeFetch(404))).toBe('gone');
  expect(await sendPush(sub, msg, 900, keys, fakeFetch(410))).toBe('gone');
  expect(await sendPush(sub, msg, 900, keys, fakeFetch(429))).toBe('failed');
  expect(await sendPush(sub, msg, 900, keys, fakeFetch(new Error('offline')))).toBe('failed');
});
test('mapLimit never runs more than the limit at once', async () => {
  let running = 0, peak = 0;
  await mapLimit(Array.from({ length: 25 }, (_, i) => i), 10, async () => {
    peak = Math.max(peak, ++running);
    await Bun.sleep(5);
    running--;
  });
  expect(peak).toBe(10);
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `bun test server/push/send.test.ts`
Expected: FAIL, module tidak ditemukan.

- [ ] **Step 3: Implement `server/push/send.ts`**

- Body: `encryptPayload(TextEncoder(JSON.stringify(message)))`.
- Header: `TTL`, `Content-Encoding: aes128gcm`, `Content-Type: application/octet-stream`,
  `Urgency: normal`, `Authorization`.
- `signal: AbortSignal.timeout(SEND_TIMEOUT_MS)`.
- Status 2xx → `sent`, 404/410 → `gone`, selain itu atau exception → `failed`.
- Log `console.warn` hanya berisi status dan host, jangan path endpoint (path-nya berisi token).

- [ ] **Step 4: Run the tests to verify they pass**

Run: `bun test server/push/send.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git commit -m "Send one Web Push message with VAPID" -- server/push/send.ts server/push/send.test.ts
```

---

### Task 6: Tabel, penyimpanan, dan penjadwal

**Files:**
- Create: `db/migrations/0002_push.sql`, `server/push/store.ts`, `server/push/scheduler.ts`
- Test: `server/push/scheduler.test.ts`

**Interfaces:**
- Consumes: `dueReminders`, `readReminderProfile`, `timezoneLabel`, `ReminderKind` (Task 4);
  `reminderMessage` (Task 4); `sendPush`, `mapLimit`, `SendFn`, `StoredSubscription`,
  `SEND_CONCURRENCY` (Task 5); `SubscriptionInput`, `MAX_SUBSCRIPTIONS_PER_USER` (Task 3)
- Produces:
  ```ts
  // store.ts
  export interface PushTarget { userId: string; profile: unknown; subscriptions: StoredSubscription[] }
  export interface PushStore {
    targets(): Promise<PushTarget[]>;                       // users with ≥1 subscription + their profile data
    claimDelivery(userId: string, kind: ReminderKind, localDate: string): Promise<boolean>; // insert … on conflict do nothing returning
    markSent(subscriptionId: string): Promise<void>;
    remove(subscriptionId: string): Promise<void>;
    pruneDeliveries(): Promise<void>;                       // sent_at < now() - interval '30 days'
  }
  export interface PushDevice { id: string; label: string; createdAt: string; lastSentAt: string | null }
  export interface PushAccountStore {
    save(userId: string, sessionHash: string, input: SubscriptionInput): Promise<string>; // returns id
    list(userId: string): Promise<PushDevice[]>;
    get(userId: string, id: string): Promise<StoredSubscription | null>;
    delete(userId: string, id: string): Promise<void>;
    deleteForSession(sessionHash: string): Promise<void>;
    deleteOtherSessions(userId: string, keepSessionHash: string): Promise<void>;
  }
  export function createPushDb(sql: SQL): PushStore & PushAccountStore;
  // scheduler.ts
  export function runPushTick(store: PushStore, keys: VapidKeys, now: Date, send?: SendFn): Promise<{ sent: number; removed: number }>;
  export function startPushScheduler(store: PushStore, keys: VapidKeys): () => void; // returns stop()
  ```

- [ ] **Step 1: Write the failing tests** dengan store di memori dan `send` palsu

Konstanta `P256`/`AUTH` diambil dari Task 3, dan `keys` dibuat seperti di Task 5.

```ts
function memoryStore(targets: PushTarget[]) {
  const claimed = new Set<string>();
  const removed: string[] = [];
  const store: PushStore = {
    targets: async () => targets.map((t) => ({ ...t, subscriptions: t.subscriptions.filter((s) => !removed.includes(s.id)) })),
    claimDelivery: async (u, k, d) => !claimed.has(`${u}|${k}|${d}`) && !!claimed.add(`${u}|${k}|${d}`),
    markSent: async () => {},
    remove: async (id) => void removed.push(id),
    pruneDeliveries: async () => {},
  };
  return { store, removed };
}
const profile = { timezone: 'Asia/Jakarta', wakeTimeAnchor: '06:15', targetSleepHours: 8, language: 'id',
  notifications: { circadianBedtimeWindow: true, caffeineCutoff: false, weeklyReport: false } };
const subs = [{ id: 'a', endpoint: 'https://fcm.googleapis.com/a', p256dh: P256, auth: AUTH },
              { id: 'b', endpoint: 'https://web.push.apple.com/b', p256dh: P256, auth: AUTH }];

test('sends a due reminder once to every device', async () => {
  const { store } = memoryStore([{ userId: 'u1', profile, subscriptions: subs }]);
  const calls: string[] = [];
  const send: SendFn = async (s, m) => (calls.push(`${s.id}:${m.tag}`), 'sent');
  await runPushTick(store, keys, new Date('2026-12-18T14:45:00Z'), send);
  await runPushTick(store, keys, new Date('2026-12-18T14:46:00Z'), send);
  expect(calls.sort()).toEqual(['a:lt-bedtime', 'b:lt-bedtime']);
});
test('a moved schedule does not send the same reminder twice that day', async () => {
  const target = { userId: 'u1', profile: { ...profile }, subscriptions: [subs[0]] };
  const { store } = memoryStore([target]);
  let count = 0;
  const send: SendFn = async () => (count++, 'sent');
  await runPushTick(store, keys, new Date('2026-12-18T14:45:00Z'), send);
  target.profile = { ...profile, wakeTimeAnchor: '06:25' }; // reminder moves to 21:55 WIB
  await runPushTick(store, keys, new Date('2026-12-18T14:55:00Z'), send);
  expect(count).toBe(1);
});
test('drops devices the push service no longer knows', async () => {
  const { store, removed } = memoryStore([{ userId: 'u1', profile, subscriptions: subs }]);
  const result = await runPushTick(store, keys, new Date('2026-12-18T14:45:00Z'), async (s) => (s.id === 'a' ? 'gone' : 'sent'));
  expect(removed).toEqual(['a']);
  expect(result).toEqual({ sent: 1, removed: 1 });
});
test('sends nothing when every reminder is off', async () => {
  const off = { ...profile, notifications: {} };
  const { store } = memoryStore([{ userId: 'u1', profile: off, subscriptions: subs }]);
  let count = 0;
  await runPushTick(store, keys, new Date('2026-12-18T14:45:00Z'), async () => (count++, 'sent'));
  expect(count).toBe(0);
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `bun test server/push/scheduler.test.ts`
Expected: FAIL, module tidak ditemukan.

- [ ] **Step 3: Tulis `db/migrations/0002_push.sql`** persis seperti SQL di spec bagian 5.3.

- [ ] **Step 4: Implement `store.ts` dan `scheduler.ts`**

`save`:
- Bila `oldEndpoint` ada dan milik `userId`: `update … set endpoint, p256dh, auth, session_hash`
  pada baris itu, sehingga id dan label tetap.
- Selain itu: `insert … on conflict (endpoint) do update set user_id, session_hash, p256dh, auth, label`.
- Setelahnya, hapus baris pengguna itu di luar 10 terbaru (`order by created_at desc`).

`targets`: `select` dari `push_subscriptions` join `profiles` (pengguna tanpa profil dilewati),
lalu dikelompokkan per `user_id`.

`runPushTick`:
1. Untuk tiap target, baca profil dengan `readReminderProfile`.
2. Untuk tiap hasil `dueReminders`, panggil `claimDelivery`. Kalau `false`, lewati.
3. Kirim ke semua langganan pengguna dengan `mapLimit(…, SEND_CONCURRENCY, …)`.
4. Hasil `sent` → `markSent`; hasil `gone` → `remove`.

`startPushScheduler`:
- Timeout pertama sampai awal menit berikutnya, lalu `setInterval` 60 detik.
- `pruneDeliveries` setiap 24 jam.
- Setiap tick dibungkus try/catch dan error dicatat lewat `console.error`.

- [ ] **Step 5: Run the tests to verify they pass**

Run: `bun test server/push/scheduler.test.ts`
Expected: PASS.

- [ ] **Step 6: Verifikasi migrasi dan hak akses**

Run: `docker compose up -d --build && docker compose exec db psql -U lelaptrack -d lelaptrack -c "\dp push_*"`
Expected: kedua tabel ada, dan `lelaptrack_api` punya `arwd` di keduanya.

- [ ] **Step 7: Commit**

```bash
git commit -m "Store push subscriptions and schedule reminders every minute" -- db/migrations/0002_push.sql server/push/store.ts server/push/scheduler.ts server/push/scheduler.test.ts
```

---

### Task 7: Endpoint API

**Files:**
- Modify: `server/index.ts`

**Interfaces:**
- Consumes: `createPushDb` (Task 6), `parseSubscription`, `parseSubscriptionId` (Task 3),
  `sendPush` (Task 5), `testMessage` (Task 4), `readReminderProfile` (Task 4),
  `startPushScheduler` (Task 6), `config.vapid` (Task 2)
- Produces (dipakai Task 8–10):

  | Endpoint | Jawaban |
  |---|---|
  | `GET /api/push/config` | `{ enabled: boolean, publicKey: string \| null }` |
  | `POST /api/push/subscriptions` | `{ id }` |
  | `GET /api/push/subscriptions` | `{ devices: PushDevice[] }` |
  | `POST /api/push/subscriptions/delete` (`{ id }`) | `{ ok: true }` |
  | `POST /api/push/test` (`{ id }`) | `{ ok: true }` · `404 not_found` · `429 rate_limited` · `410 push_gone` (baris dihapus) · `502 push_failed` |

  Semua endpoint push selain `config` menjawab `503 push_disabled` bila `config.vapid` null.

- [ ] **Step 1: Tambah endpoint** dengan pola yang sudah ada (`handle`, `requireAppHeader`,
  `requireUser`, `body`, `json`).
  - Hash sesi untuk `save` = `hashToken(readToken(req)!)`.
  - Batas uji memakai `Map<userId, lastMs>` di memori, sekali per 10 detik.
  - Teks uji memakai bahasa dari profil pengguna (`select data from profiles` →
    `readReminderProfile(...).language`).

- [ ] **Step 2: Ubah logout dan ganti sandi**
  - `/api/auth/logout`: panggil `pushDb.deleteForSession(hashToken(token))` sebelum sesi dihapus.
  - `/api/auth/password`: setelah transaksi, panggil
    `pushDb.deleteOtherSessions(user.id, hashToken(readToken(req)!))`.

- [ ] **Step 3: Jalankan penjadwal**
  - `const stopPush = config.vapid ? startPushScheduler(pushDb, config.vapid) : () => {}`.
  - Panggil `stopPush()` di handler SIGINT/SIGTERM sebelum `server.stop()`.
  - Log satu baris saat start: `Push notifications on` atau
    `Push notifications off (no VAPID keys)`.

- [ ] **Step 4: Verifikasi tipe dan tes**

Run: `bun run lint && bun test server`
Expected: tanpa error tipe, semua tes server PASS.

- [ ] **Step 5: Verifikasi manual ke API yang berjalan**

Isi kunci dari `bun server/push/vapid.ts` ke `.env`, lalu `docker compose up -d --build api`.
Dengan `curl -c/-b cookie.txt -H 'X-LelapTrack: 1'`:
1. `signup` → `GET /api/push/config` mengembalikan `enabled: true`.
2. `POST /api/push/subscriptions` dengan endpoint `https://fcm.googleapis.com/fcm/send/fake` dan
   kunci dari contoh RFC → `{ id }`.
3. `GET /api/push/subscriptions` → 1 perangkat.
4. `POST /api/push/subscriptions` dengan endpoint `https://169.254.169.254/x` →
   `400 push_endpoint_not_allowed`.
5. `POST /api/auth/logout` → `GET` lagi setelah login → 0 perangkat.

- [ ] **Step 6: Commit**

```bash
git commit -m "Add push subscription endpoints and start the reminder scheduler" -- server/index.ts
```

---

### Task 8: Service worker

**Files:**
- Modify: `public/sw.js`
- Test: `test/sw.test.ts` (jangan di `public/`, karena isinya ikut tersalin ke `dist`)

**Interfaces:**
- Consumes: payload `PushMessage` (Task 4), `GET /api/push/config` dan
  `POST /api/push/subscriptions` dengan `oldEndpoint` (Task 7)

- [ ] **Step 1: Write the failing tests**

Muat `public/sw.js` dengan
`new Function('self', 'caches', 'fetch', code)(fakeSelf, fakeCaches, fakeFetch)`.
- `fakeSelf` menyimpan handler `addEventListener`, dan berisi
  `registration.showNotification` (mock), `registration.pushManager.subscribe` (mock),
  `clients.matchAll` / `clients.openWindow` (mock), serta
  `location.origin = 'https://lelap.test'`.
- Event palsu: `{ data: { json() {…} }, notification: { data, close() {} }, waitUntil(p) { pending.push(p) } }`.
- Tunggu `Promise.all(pending)` sebelum assert.

Tes:
- `'push shows the payload'` → `showNotification('Bersiap tidur', { body: 'B', tag: 'lt-bedtime', icon: '/icons/icon-192.png', badge: '/icons/icon-192.png', data: { url: '/?tab=kalkulator-siklus' } })`.
- `'broken payload still shows a notification'` (`json()` melempar) →
  `showNotification('LelapTrack', { tag: 'lt', icon: '/icons/icon-192.png', badge: '/icons/icon-192.png', data: { url: '/' } })`.
- `'click focuses an open window and navigates it'` → `client.focus` dan
  `client.navigate('/?tab=histori')` dipanggil.
- `'click with no window opens one'` → `openWindow('/?tab=histori')`.
- `'click never leaves the origin'` (`data.url = 'https://evil.example/'`) → `openWindow('/')`.
- `'pushsubscriptionchange re-subscribes and reports the old endpoint'`:
  - `fakeFetch` menjawab config `{ enabled: true, publicKey: PUB }`
  - `pushManager.subscribe` dipanggil dengan `{ userVisibleOnly: true, applicationServerKey: PUB }`
  - POST ke `/api/push/subscriptions` dengan header `X-LelapTrack: 1`,
    `credentials: 'same-origin'`, dan body berisi `oldEndpoint`

- [ ] **Step 2: Run the tests to verify they fail**

Run: `bun test test/sw.test.ts`
Expected: FAIL. Handler `push` belum ada, dan klik masih membuka `'/'`.

- [ ] **Step 3: Implement di `public/sw.js`**

- Pemeriksaan origin: `new URL(url, self.location.origin).origin === self.location.origin`, dan
  `navigate` dipakai hanya bila ada di objek client.
- Body `pushsubscriptionchange`:
  `{ endpoint, keys: sub.toJSON().keys, label: '', oldEndpoint: event.oldSubscription?.endpoint ?? null }`.
  Label kosong tidak menimpa label lama, karena `save` memperbarui baris lama di tempat (Task 6).

- [ ] **Step 4: Run the tests to verify they pass**

Run: `bun test test/sw.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git commit -m "Show pushed reminders from the service worker" -- public/sw.js test/sw.test.ts
```

---

### Task 9: Pustaka push di klien

**Files:**
- Create: `src/lib/push.ts`
- Modify: `src/lib/cloud.ts` (ekspor `api` yang sudah ada, tanpa mengubah perilakunya)
- Test: `src/lib/push.test.ts`

**Interfaces:**
- Consumes: `api` (cloud.ts), `ReminderPermission` (`src/lib/reminders.ts`), endpoint Task 7
- Produces:
  ```ts
  export type PushSupport = 'supported' | 'needs-install' | 'unsupported';
  export interface PushEnv { hasServiceWorker: boolean; hasPushManager: boolean; hasNotification: boolean; userAgent: string; maxTouchPoints: number; standalone: boolean }
  export function currentPushEnv(): PushEnv;
  export function detectPushSupport(env: PushEnv): PushSupport;
  export function deviceLabel(userAgent: string, maxTouchPoints?: number): string;
  export type PushStatus = 'unavailable' | 'unsupported' | 'needs-install' | 'denied' | 'inactive' | 'active';
  export function pushStatus(i: { available: boolean; support: PushSupport; permission: ReminderPermission; storedId: string | null }): PushStatus;
  export interface PushDevice { id: string; label: string; createdAt: string; lastSentAt: string | null }
  export interface StoredPush { id: string; publicKey: string }
  export const PUSH_KEY = 'lelaptrack_push';
  export const PUSH_OPTIN_KEY = 'lelaptrack_push_optin';
  export function readStoredPush(): StoredPush | null;
  export function writeStoredPush(value: StoredPush | null): void;
  export function hasOptIn(): boolean;
  export function setOptIn(on: boolean): void;
  export function reconcile(stored: StoredPush | null, devices: PushDevice[], serverKey: string): 'ok' | 'removed' | 'rekey';
  export function shouldResume(i: { optIn: boolean; permission: ReminderPermission; available: boolean; support: PushSupport; stored: StoredPush | null }): boolean;
  export function fetchPushConfig(): Promise<{ enabled: boolean; publicKey: string | null }>;
  export function subscribeThisDevice(publicKey: string): Promise<StoredPush>; // pushManager.subscribe + POST + writeStoredPush
  export function unsubscribeBrowser(): Promise<void>;                         // pushManager unsubscribe + writeStoredPush(null); never throws
  export function listDevices(): Promise<PushDevice[]>;
  export function removeDevice(id: string): Promise<void>;
  export function sendTestPush(id: string): Promise<'sent' | 'gone' | 'failed'>;
  ```

- [ ] **Step 1: Write the failing tests**

```ts
const UA = {
  iphoneSafari: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1',
  iphoneChrome: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1',
  androidChrome: 'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
  macSafari: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15',
  macChrome: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  winEdge: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0',
  linuxFirefox: 'Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0',
};
const env = (o: Partial<PushEnv>): PushEnv => ({ hasServiceWorker: true, hasPushManager: true, hasNotification: true, userAgent: UA.macChrome, maxTouchPoints: 0, standalone: false, ...o });

test('iPhone and iPad need the app installed first', () => {
  expect(detectPushSupport(env({ userAgent: UA.iphoneSafari, hasPushManager: false, hasNotification: false }))).toBe('needs-install');
  expect(detectPushSupport(env({ userAgent: UA.macSafari, maxTouchPoints: 5, hasPushManager: false }))).toBe('needs-install'); // iPadOS
  expect(detectPushSupport(env({ userAgent: UA.iphoneSafari, standalone: true }))).toBe('supported');
  expect(detectPushSupport(env({ userAgent: UA.macSafari }))).toBe('supported');
  expect(detectPushSupport(env({ hasPushManager: false }))).toBe('unsupported');
});
test('device labels', () => {
  expect(deviceLabel(UA.iphoneSafari)).toBe('iPhone · Safari');
  expect(deviceLabel(UA.iphoneChrome)).toBe('iPhone · Chrome');
  expect(deviceLabel(UA.androidChrome)).toBe('Android · Chrome');
  expect(deviceLabel(UA.macSafari, 5)).toBe('iPad · Safari');
  expect(deviceLabel(UA.macChrome)).toBe('Mac · Chrome');
  expect(deviceLabel(UA.winEdge)).toBe('Windows · Edge');
  expect(deviceLabel(UA.linuxFirefox)).toBe('Linux · Firefox');
  expect(deviceLabel('curl/8')).toBe('Browser');
});
test('status follows the browser permission, not just the stored id', () => {
  const base = { available: true, support: 'supported' as const, storedId: 'id-1' };
  expect(pushStatus({ ...base, permission: 'granted' })).toBe('active');
  expect(pushStatus({ ...base, permission: 'denied' })).toBe('denied');
  expect(pushStatus({ ...base, permission: 'default' })).toBe('inactive');
  expect(pushStatus({ ...base, permission: 'granted', storedId: null })).toBe('inactive');
  expect(pushStatus({ ...base, permission: 'granted', available: false })).toBe('unavailable');
  expect(pushStatus({ ...base, permission: 'granted', support: 'needs-install' })).toBe('needs-install');
});
test('a device removed elsewhere is treated as switched off', () => {
  const devices = [{ id: 'a', label: 'x', createdAt: '2026-12-19T00:00:00Z', lastSentAt: null }];
  expect(reconcile({ id: 'b', publicKey: 'K' }, devices, 'K')).toBe('removed');
  expect(reconcile({ id: 'a', publicKey: 'OLD' }, devices, 'K')).toBe('rekey');
  expect(reconcile({ id: 'a', publicKey: 'K' }, devices, 'K')).toBe('ok');
  expect(reconcile(null, devices, 'K')).toBe('ok');
});
test('re-registers after sign-in only with an earlier opt-in and a granted permission', () => {
  const base = { optIn: true, permission: 'granted' as const, available: true, support: 'supported' as const, stored: null };
  expect(shouldResume(base)).toBe(true);
  expect(shouldResume({ ...base, optIn: false })).toBe(false);
  expect(shouldResume({ ...base, permission: 'default' })).toBe(false);
  expect(shouldResume({ ...base, stored: { id: 'a', publicKey: 'K' } })).toBe(false);
});
test('stored state lives under the documented keys', () => {
  writeStoredPush({ id: 'a', publicKey: 'K' });
  setOptIn(true);
  expect(JSON.parse(localStorage.getItem('lelaptrack_push')!)).toEqual({ id: 'a', publicKey: 'K' });
  expect(localStorage.getItem('lelaptrack_push_optin')).toBe('1');
  setOptIn(false);
  expect(hasOptIn()).toBe(false);
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `bun test src/lib/push.test.ts`
Expected: FAIL, module tidak ditemukan.

- [ ] **Step 3: Implement `src/lib/push.ts` dan ekspor `api` dari `cloud.ts`**

- Perangkat iOS: UA berisi `iPhone|iPad|iPod`, atau `Macintosh` dengan `maxTouchPoints > 1`.
- `standalone` = `matchMedia('(display-mode: standalone)').matches || navigator.standalone === true`.
- `sendTestPush` memetakan `ApiError` dengan kode `push_gone` → `'gone'` dan `push_failed` →
  `'failed'`.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `bun test src/lib/push.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git commit -m "Add client push helpers" -- src/lib/push.ts src/lib/push.test.ts src/lib/cloud.ts
```

---

### Task 10: Hook perangkat dan perakitan di App

**Files:**
- Create: `src/hooks/usePushDevice.ts`
- Modify: `src/App.tsx`
- Test: `src/hooks/usePushDevice.test.ts`

**Interfaces:**
- Consumes: semua ekspor Task 9; `requestNotificationPermission` (`src/lib/reminders.ts`)
- Produces:
  ```ts
  export interface PushDeviceState {
    available: boolean;              // cloud on + signed in + server push enabled
    status: PushStatus;
    devices: PushDevice[];
    thisDeviceId: string | null;
    enable(): Promise<PushStatus>;   // call only from the consent dialog's "Izinkan" click
    disable(): Promise<void>;        // this device: removeDevice + unsubscribeBrowser + setOptIn(false)
    remove(id: string): Promise<void>; // any device; this device → disable()
    test(): Promise<'sent' | 'gone' | 'failed'>;
    forgetOnSignOut(): Promise<void>;  // unsubscribeBrowser, keeps the opt-in flag
  }
  export function usePushDevice(signedIn: boolean, permission: ReminderPermission, onPermission: (p: ReminderPermission) => void): PushDeviceState;
  /** Sign-out order used by App: forget the browser subscription, then sign out; the first must not depend on the second. */
  export async function signOutWithPush(forget: () => Promise<void>, signOut: () => Promise<void>): Promise<void>;
  ```

- [ ] **Step 1: Write the failing test** (Review Focus 2)

```ts
test('the browser subscription is dropped even when signing out fails offline', async () => {
  const order: string[] = [];
  await expect(
    signOutWithPush(async () => void order.push('forget'), async () => { order.push('signOut'); throw new Error('network'); })
  ).rejects.toThrow('network');
  expect(order).toEqual(['forget', 'signOut']);
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `bun test src/hooks/usePushDevice.test.ts`
Expected: FAIL, module tidak ditemukan.

- [ ] **Step 3: Implement `usePushDevice` dan `signOutWithPush`**

Saat `signedIn` berubah menjadi `true`:
1. `fetchPushConfig()`. Bila `enabled`, ambil `listDevices()`.
2. `reconcile`:
   - `'removed'` → `unsubscribeBrowser()` + `setOptIn(false)`
   - `'rekey'` → `unsubscribeBrowser()` lalu `subscribeThisDevice(serverKey)`
3. Lalu, bila `shouldResume` → `subscribeThisDevice`.

Saat `signedIn` `false`: `available = false` dan daftar perangkat dikosongkan.

`enable()`:
1. `requestNotificationPermission()` → `onPermission`.
2. Bila `granted`: `subscribeThisDevice`, `setOptIn(true)`, ambil ulang daftar perangkat.

Kalau pemanggilan API gagal, status tidak berubah dan errornya dilempar ke pemanggil, yang
menampilkan toast.

- [ ] **Step 4: Rakit di `src/App.tsx`**

- `const push = usePushDevice(!!session, permission, setPermission)`.
- Efek pengingat (baris ~244): setelah `cancelAllReminders('lt-')`, tambahkan
  `if (push.available) return;`, dan tambahkan `push.available` ke dependensi.
- `setReminder`: bila `push.available`, simpan profil (`setUser` + `recordChange(markProfile)`) dan
  `return true` tanpa meminta izin. Jalur lama tetap dipakai bila push tidak tersedia.
- `handleSignOut`: ganti `await cloud.signOut()` dengan
  `await signOutWithPush(push.forgetOnSignOut, cloud.signOut)`.
- `handleDeleteAccount`: panggil `push.forgetOnSignOut()` dan `setOptIn(false)` sebelum
  `cloud.deleteAccount()`.
- Teruskan `push` ke `ProfileView` sebagai prop baru `push`. Komponen memakainya di Task 11, tapi
  tipe prop-nya sudah ditambahkan di sini.

- [ ] **Step 5: Run checks**

Run: `bun test src/hooks/usePushDevice.test.ts && bun run lint && bun test src/App.test.tsx`
Expected: PASS. Tes App lama tetap hijau, karena di tes `cloudEnabled` false sehingga
`push.available` false.

- [ ] **Step 6: Commit**

```bash
git commit -m "Track this device's push subscription and drop in-tab reminders when push is on" -- src/hooks/usePushDevice.ts src/hooks/usePushDevice.test.ts src/App.tsx src/components/views/ProfileView.tsx
```

---

### Task 11: UI Profil — kartu, dialog persetujuan, daftar perangkat

**Files:**
- Create: `src/components/profile/PushCard.tsx`, `src/components/profile/PushConsentDialog.tsx`
- Modify: `src/components/views/ProfileView.tsx`
- Test: `src/components/profile/PushCard.test.tsx`

**Interfaces:**
- Consumes: `PushDeviceState` (Task 10), `Button`, `Badge`, `Card`, `Icon`, `Toggle` (`src/components/ui.tsx`)
- Produces:
  ```ts
  export const PushCard: React.FC<{ push: PushDeviceState; onRequestEnable: () => void; onToast: TriggerToast }>;
  export const PushConsentDialog: React.FC<{
    open: boolean;
    reminders: { label: string; time: string }[]; // only the switched-on ones, times already in the user's timezone
    tzLabel: string;
    onAllow: () => void;
    onLater: () => void;
  }>;
  ```

Teks wajib (id / en). Tes mencarinya persis:

| Fungsi | id | en |
|---|---|---|
| Tombol aktifkan | Aktifkan notifikasi di perangkat ini | Turn on notifications on this device |
| Tombol uji | Kirim notifikasi uji | Send a test notification |
| Tombol matikan | Matikan di perangkat ini | Turn off on this device |
| Hapus perangkat | Hapus | Remove |
| Penanda | Perangkat ini | This device |
| Dialog: setuju | Izinkan | Allow |
| Dialog: tunda | Nanti saja | Not now |
| Panduan iPhone/iPad | Tambahkan ke Layar Utama | Add to Home Screen |

- [ ] **Step 1: Write the failing tests** (render dengan `LocaleProvider` bahasa `id`)

`renderCard(push, onRequestEnable?)` dan `renderDialog(props)` adalah helper kecil di file tes yang
membungkus komponen dengan `LocaleProvider`.

```ts
const fakePush = (o: Partial<PushDeviceState> = {}): PushDeviceState => ({
  available: true, status: 'inactive', devices: [], thisDeviceId: null,
  enable: mock(async () => 'active' as const), disable: mock(async () => {}), remove: mock(async () => {}),
  test: mock(async () => 'sent' as const), forgetOnSignOut: mock(async () => {}), ...o,
});

test('inactive: asks the app first, never the browser directly', () => {
  const push = fakePush();
  const onRequestEnable = mock(() => {});
  renderCard(push, onRequestEnable);
  fireEvent.click(screen.getByRole('button', { name: 'Aktifkan notifikasi di perangkat ini' }));
  expect(onRequestEnable).toHaveBeenCalledTimes(1);
  expect(push.enable).not.toHaveBeenCalled();
});
test('active: test and turn-off buttons, device list with this-device marker', () => {
  renderCard(fakePush({ status: 'active', thisDeviceId: 'a', devices: [
    { id: 'a', label: 'iPhone · Safari', createdAt: '2026-12-19T00:00:00Z', lastSentAt: null },
    { id: 'b', label: 'Mac · Chrome', createdAt: '2026-12-18T00:00:00Z', lastSentAt: null },
  ] }));
  expect(screen.getByRole('button', { name: 'Kirim notifikasi uji' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Matikan di perangkat ini' })).toBeTruthy();
  expect(screen.getByText('Perangkat ini')).toBeTruthy();
  expect(screen.getAllByRole('button', { name: /Hapus/ })).toHaveLength(2);
});
test('denied, unsupported and needs-install offer no enable button', () => {
  for (const status of ['denied', 'unsupported', 'needs-install'] as const) {
    const { unmount } = renderCard(fakePush({ status }));
    expect(screen.queryByRole('button', { name: 'Aktifkan notifikasi di perangkat ini' })).toBeNull();
    if (status === 'needs-install') expect(screen.getByText(/Tambahkan ke Layar Utama/)).toBeTruthy();
    unmount();
  }
});
test('consent dialog lists the reminders and only "Izinkan" allows', () => {
  const onAllow = mock(() => {}), onLater = mock(() => {});
  renderDialog({ open: true, reminders: [{ label: 'Batas kafein', time: '14.30' }], tzLabel: 'WIB', onAllow, onLater });
  expect(screen.getByRole('dialog')).toBeTruthy();
  expect(screen.getByText(/Batas kafein/)).toBeTruthy();
  expect(screen.getByText(/14\.30 WIB/)).toBeTruthy();
  fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
  fireEvent.click(screen.getByRole('button', { name: 'Nanti saja' }));
  expect(onLater).toHaveBeenCalledTimes(2);
  expect(onAllow).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Izinkan' }));
  expect(onAllow).toHaveBeenCalledTimes(1);
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `bun test src/components/profile/PushCard.test.tsx`
Expected: FAIL, module tidak ditemukan.

- [ ] **Step 3: Implement kedua komponen**

- Dialog: `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, fokus awal di tombol
  "Nanti saja", dan `Escape` → `onLater`. Kalimat pembukanya menjelaskan bahwa notifikasi datang
  walaupun LelapTrack tidak dibuka, dan bisa dimatikan kapan saja.
- Daftar perangkat menampilkan label (fallback "Perangkat tanpa nama" / "Unnamed device") dan
  tanggal mulai dengan `formatDate`.
- Hasil uji ditampilkan lewat `onToast`: `sent` → success, `gone` → warning, `failed` → error.
- Gaya mengikuti kartu Profil yang sudah ada (ikon, lencana, animasi halus, responsif), dan
  menghormati `usePrefersReducedMotion`.

- [ ] **Step 4: Rakit di `ProfileView.tsx`**

- Bila `push.status !== 'unavailable'`, tampilkan `<PushCard>` di atas sakelar.
- Bila `cloudAvailable && !signedIn`, tampilkan ajakan "Masuk akun agar pengingat tetap sampai saat
  aplikasi ditutup" / "Sign in so reminders arrive even when the app is closed", dengan tombol ke
  tab `portal`.
- Sakelar:
  - `checked = push.available ? user.notifications[kind] : user.notifications[kind] && permission === 'granted'`
  - `onChange` memanggil `onSetReminder`. Bila nilai baru `true`, `push.available`, dan
    `push.status === 'inactive'`, buka dialog.
- Dialog: daftar dibangun dari sakelar yang aktif, memakai deskripsi yang sudah ada
  (`savedRec`, `savedTz`).
  - `onAllow` → `push.enable()`, lalu toast sesuai status hasilnya.
  - `onLater` → tutup.
- Badge izin lama dan `remindersNote` hanya tampil bila `!push.available`. Bila push tersedia,
  tampilkan catatan baru: "Notifikasi dikirim server ke perangkat yang Anda setujui, walaupun
  LelapTrack tidak dibuka." / "The server sends reminders to devices you approved, even when
  LelapTrack is closed."

- [ ] **Step 5: Run checks**

Run: `bun test src/components && bun test src/App.test.tsx && bun run lint`
Expected: PASS semua.

- [ ] **Step 6: Commit**

```bash
git commit -m "Add push consent dialog and device list to the profile" -- src/components/profile/PushCard.tsx src/components/profile/PushConsentDialog.tsx src/components/profile/PushCard.test.tsx src/components/views/ProfileView.tsx
```

---

### Task 12: Dokumentasi dan uji menyeluruh

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Perbarui README**

- Tambah bagian "Notifikasi push (opsional)":
  - cara membuat kunci (`bun server/push/vapid.ts`) dan mengisinya di `.env`
  - syarat HTTPS dan server yang menyala 24 jam
  - iPhone wajib "Tambahkan ke Layar Utama" (iOS 16.4+)
  - mengganti kunci memutus semua langganan
- Ubah "Catatan pengingat": pengguna tanpa akun tetap memakai pengingat tab, pengguna berakun
  memakai push.

- [ ] **Step 2: Jalankan semua pemeriksaan**

Run: `bun run check`
Expected: lint, semua tes, dan build lulus.

- [ ] **Step 3: Uji manual di komputer**

`docker compose up -d --build`, lalu `bun run build && bun run preview`. Di Chrome:
1. Daftar akun, lalu buka Profil → Pengingat → Aktifkan → dialog → Izinkan → izinkan di browser.
2. Kirim notifikasi uji. Notifikasi muncul, dan diklik membuka tab Profil.
3. Set jam bangun supaya pengingat tidur jatuh 2 menit lagi, tutup semua tab LelapTrack (browser
   tetap jalan). Notifikasi muncul.
4. Matikan di perangkat ini. Daftar perangkat kosong, dan tidak ada notifikasi berikutnya.

- [ ] **Step 4: Uji di HP sungguhan**

Butuh API dan situs yang bisa diakses lewat HTTPS dari HP (server staging atau tunnel). Ulangi
langkah 3 di Android Chrome dan di iPhone yang sudah memasang PWA. Catat hasilnya di PR. Kalau
salah satu layanan push menolak kiriman, pindah ke pendekatan A2 (`web-push`) sesuai spec bagian 6.

- [ ] **Step 5: Commit**

```bash
git commit -m "Document push notification setup" -- README.md
```
