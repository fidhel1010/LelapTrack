---
name: lelaptrack-db-docker-migration
description: Migrate LelapTrack's database and backend data layer from Supabase to self-hosted Docker (PostgreSQL or self-hosted Supabase stack) with safe schema/data export, env separation, RLS/extension checks, and minimal-diff refactors.
---

# LelapTrack Database to Docker Migration Skill

Gunakan skill ini saat memindahkan database dan integrasi backend **LelapTrack** dari Supabase ke container **Docker** (baik PostgreSQL murni via Docker Compose maupun stack Supabase self-hosted).

## Prinsip Audit & Target
- **Audit dulu sebelum edit**: Inventaris seluruh pemanggilan SDK (`@supabase/supabase-js`, REST/RPC), `DATABASE_URL` / pooler URL, env vars (`SUPABASE_URL`, `ANON_KEY`, `SERVICE_ROLE_KEY`), migrasi SQL, seed, dan fitur non-DB (Auth, RLS, Storage, Realtime, Edge Functions).
- **Pilih mode target secara eksplisit**:
  - **PostgreSQL Docker murni**: Lepas dari ekosistem Supabase; ganti client/auth/storage dengan driver/ORM standar + adapter lokal.
  - **Self-hosted Supabase Docker**: Pertahankan kompatibilitas skema, policy, dan API lokal.

## Komponen Docker & Konfigurasi
- Sediakan `docker-compose.yml` dengan `healthcheck`, named volume persistent, `restart: unless-stopped`, dan network terisolasi.
- Pisahkan konfigurasi lokal/dev vs production di `.env.example`; validasi env saat startup dan larang hardcode kredensial.
- Sesuaikan host/port (`localhost`, `host.docker.internal`, nama service) serta dokumentasi setup di `README.md`.

## Kompatibilitas Skema, Data & Keamanan
- **Ekstensi**: Cek ekstensi aktif di Supabase (misal `uuid-ossp`, `pgcrypto`, `pgvector`, `postgis`) agar image Docker mendukung.
- **RLS & Roles**: Verifikasi dampak policy RLS serta role `authenticated`, `anon`, dan `service_role` sebelum memutus koneksi Supabase.
- **Backup & Restore**: Sertakan alur dump skema/data (`pg_dump` / migration SQL), restore ke volume Docker, dan langkah rollback.

## Aturan Refactor Aman (Claude Code)
- Jangan ubah logika bisnis, kontrak routing tab (`?tab=...`), atau UI/UX kecuali diperlukan untuk kompatibilitas koneksi/error handling.
- Sajikan diff rapi, ringkasan perubahan per file, serta perintah smoke test (koneksi, migrasi, dan query dasar).