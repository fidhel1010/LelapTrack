---
name: lelaptrack-frontend-design
description: Redesign and polish UI/UX for web apps (especially sleep/health dashboards and profile views) with distinct night/circadian aesthetics, Bento Grids, modern UI frameworks, micro-interactions, and safe refactors.
---

# LelapTrack Frontend Design Skill

Gunakan skill ini saat merombak tampilan antarmuka web (seperti **LelapTrack** pada `?tab=profil`) agar tidak terlihat polos, generik, atau membosankan.

## Prinsip Visual & Estetika
- **Tema Malam / Circadian**: Prioritaskan mode gelap dengan kedalaman lapisan (`#0B1020` / `#0F172A` untuk canvas, `#162036` untuk card, border tipis `rgba(255, 255, 255, 0.08)`), radial glow lembut di header, aksen indigo/lavender (`#6366F1` / `#A78BFA`), dan amber (`#F59E0B`) untuk streak/badge.
- **Tipografi & Keterbacaan**: Gunakan `tabular-nums` pada angka metrik/durasi/jam, kontras teks minimal AA, dan hierarki ukuran yang tegas.
- **Anti-Polos**: Hindari tumpukan form datar tanpa ruang napas; gunakan shadow/border tipis dan ritme spasi yang konsisten.

## Stack & Framework Modern (Adaptif)
- Sesuaikan dengan stack repo yang sudah ada; hindari instalasi framework ganda yang saling tumpang tindih.
- **Styling & Tokens**: Gunakan **Tailwind CSS** + CSS variables (design tokens) untuk konsistensi warna, radius, dan spacing.
- **Komponen UI** *(jika React/Next.js)*: Utamakan **shadcn/ui** (atau Radix primitives) untuk Card, Badge, Tabs, Dialog, dan Slider/Time input yang rapi.
- **Motion & Micro-interactions** *(jika React)*: Gunakan **Framer Motion** untuk transisi tab, animasi progress ring, dan hover lift ringan (wajib menghormati `prefers-reduced-motion`).
- **Ikon & Visualisasi Data**: Gunakan **Lucide Icons** untuk ikon konsisten dan **Recharts** / **Chart.js** untuk sparkline atau mini bar chart durasi tidur.

## Struktur Layout Profil (Bento Grid)
1. **Hero Header**: Avatar + progress ring target tidur, badge status konsistensi/streak, dan aksi edit cepat.
2. **Kartu Metrik (3–4 item)**: Rata-rata durasi tidur, sleep consistency score + mini bar, streak terpanjang, kualitas tidur dominan.
3. **Gamifikasi Ringan**: Badge *unlocked* vs *locked* beserta petunjuk cara membuka agar pengguna terdorong mengeksplorasi tab lain.
4. **Jadwal Tidur Ideal Interaktif**: Kontrol jam tidur & bangun dengan kalkulasi otomatis durasi dan estimasi siklus tidur.
5. **Eksplorasi & Empty State**: Banner CTA menuju tab statistik/riwayat; empty state selalu menyertakan ajakan aksi (bukan teks "belum ada data" saja).

## Interaksi & Responsivitas
- Micro-interactions ringan (`transform` / `border-color` / `transition` singkat, hormati `prefers-reduced-motion`).
- Indikator tab aktif yang jelas (pill/underline/glow) dan layout responsif desktop-to-mobile.

## Aturan Refactor Aman (Claude Code)
- **Jangan ubah kontrak data/logic** (auth, penyimpanan DB/Firebase, routing `?tab=...`, validasi form) kecuali diminta eksplisit.
- Audit dulu komponen, token CSS/Tailwind, state tab, dan dependensi `package.json` sebelum mengedit atau menambah paket.
- Berikan ringkasan perubahan per file, diff rapi, serta catatan pengecekan responsif/kontras.