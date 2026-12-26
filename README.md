<img src="public/peakfinance-icon-brand%201.svg" alt="PeakFinance" width="120">

# PeakFinance  
### Elevate Your Money Management

PeakFinance adalah aplikasi **personal finance management** yang dirancang untuk membantu generasi muda mengelola keuangan mereka secara lebih terstruktur. Aplikasi ini membantu pengguna mencatat pemasukan dan pengeluaran, menganalisis pola belanja, serta membuat target tabungan agar kebiasaan finansial menjadi lebih sehat.

Proyek ini dikembangkan sebagai bagian dari **Capstone Project Coding Camp 2026 powered by DBS Foundation**.

---

## Project Information

- **Capstone ID** : CC26-PS079  
- **Theme** : The Financial Technology (Fintech) Revolution for the Younger Generation  
- **Project Name** : PeakFinance – Elevate Your Money Management  

---

## Background

Perkembangan **Financial Technology (Fintech)** membuat generasi muda semakin mudah mengakses layanan keuangan digital. Namun, kemudahan ini sering menyebabkan kurangnya kontrol terhadap pengeluaran.

Beberapa permasalahan yang sering terjadi:

- Pengeluaran tidak tercatat dengan baik  
- Tidak mengetahui kategori pengeluaran terbesar  
- Tidak memiliki target tabungan yang jelas  
- Tidak ada evaluasi terhadap kebiasaan finansial  

PeakFinance hadir sebagai solusi untuk membantu pengguna:

- Memahami kondisi keuangan mereka  
- Mengontrol pengeluaran  
- Membangun kebiasaan finansial yang lebih sehat

---

## Problem Statement

Bagaimana menciptakan solusi fintech yang mampu membantu generasi muda **mengontrol, menganalisis, dan memperbaiki perilaku keuangan mereka secara konsisten**, bukan hanya memberikan edukasi teoritis?

---

## Research Questions

1. Bagaimana merancang sistem yang dapat mengidentifikasi pola pengeluaran secara otomatis dan memberikan insight yang mudah dipahami?
2. Bagaimana mendorong perubahan perilaku melalui fitur target tabungan dan monitoring progres?
3. Bagaimana solusi ini dapat memberikan nilai strategis bagi perusahaan dalam meningkatkan engagement dan loyalitas pengguna muda?

---

# Features

Fitur utama yang dikembangkan dalam aplikasi PeakFinance:

- Pencatatan pemasukan dan pengeluaran
- Kategori pengeluaran terstruktur
- Analisis pengeluaran terbesar
- Target tabungan dan monitoring progres
- Dashboard ringkasan keuangan
- Financial health score sederhana
- Sistem insight / rekomendasi berbasis rule-based

---

# Out of Scope

Fitur berikut **tidak termasuk dalam cakupan proyek**:

- Integrasi langsung dengan bank atau e-wallet
- Sistem pembayaran real-time
- Machine learning kompleks
- Fitur investasi
- Sistem kredit digital

---

# Tech Stack

Beberapa teknologi yang digunakan dalam pengembangan aplikasi:

### Frontend
- HTML
- CSS
- Tailwind CSS
- JavaScript

### Backend
- JavaScript
- REST API

### Database
- MySQL

### Cloud & Backend Services
- Supabase (optional)
- Firebase (optional)

### Tools
- Figma (UI/UX Design)
- GitHub (Version Control)

---

# Project Scope

Tujuan utama proyek ini adalah menghasilkan **produk yang stabil, usable, dan relevan** sebagai fitur edukasi finansial yang dapat digunakan oleh perusahaan fintech untuk meningkatkan engagement pengguna muda.

Aplikasi difokuskan sebagai **financial awareness tool** yang membantu pengguna memahami pola pengeluaran mereka.

---

# Team Members

| Name | Role |
|-----|-----|
| Rafa Pradhana Ardiyanto | Project Manager |
| Muhammad Riva Nugraha | Backend Developer |
| Farid Achmad | Fullstack Developer / Quality Control |
| Intan Dwi Ramadhani | Frontend Developer |
| Dzaky Alvaro Wibisono | UI/UX Designer |
| Rahmantyo Fajr Syabani | Presentation & Design Support |

---

# Development Process

Proyek dikembangkan melalui beberapa tahap utama:

1. Project Planning  
2. UI/UX Design  
3. Backend & Database Development  
4. Frontend Development  
5. Integration & Testing  
6. Evaluation and Final Submission  

Monitoring progres dilakukan secara berkala melalui diskusi tim dan evaluasi mingguan untuk memastikan setiap milestone tercapai.

---

# Risk Management

Beberapa risiko yang diidentifikasi selama pengembangan proyek:

### Technical Risks
- Bug atau error pada fitur
- Integrasi frontend dan backend

Mitigasi:
- Code review
- Testing rutin
- Menggunakan teknologi yang familiar bagi tim

### Timeline Risks
- Keterlambatan pengerjaan fitur

Mitigasi:
- Pembagian milestone mingguan
- Fokus pada MVP terlebih dahulu

### Communication Risks
- Miss communication antar anggota tim

Mitigasi:
- Meeting rutin 2–3 kali seminggu
- Dokumentasi keputusan penting

---
## Installation

Clone Repository ke Lokal
```bash
git clone https://github.com/rafapradhana1716/PeakFinance.git
```

Masuk ke folder repository tersebut
```bash
cd PeakFinance
```
Atau bisa buka dengan Visual Studio Code

### Menjalankan aplikasi

1. Pasang Node.js 20.19+ atau 22.12+ dan jalankan `npm ci`.
2. Buat database MariaDB kosong dan impor `db-dump.sql` untuk instalasi baru. Untuk database yang sudah berisi data, gunakan migrasi.
3. Salin `.env.example` ke `.env` dan isi koneksi database. Buat `JWT_SECRET` unik di setiap lingkungan menggunakan password manager atau `node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"`. Simpan nilai tersebut di konfigurasi rahasia server. Penggantian secret mengakhiri sesi lama.
4. Jalankan `npm run migrate`, lalu `npm run dev`. Express dan Vite berbagi satu port.
5. Untuk produksi, jalankan `npm run build` dan gunakan `NODE_ENV=production` saat menjalankan `npm start`.

### Pengujian

Jalankan `npm test` untuk tes validasi dan DOM. Untuk menjalankan seluruh suite integrasi, tetapkan `PEAK_TEST_DB_PORT` ke port instance MariaDB uji di loopback. `PEAK_TEST_DB_USER` dan `PEAK_TEST_DB_PASSWORD` mengatur akun uji. Akun ini perlu izin membuat dan menghapus skema uji. Suite membuat database bernama acak, menjalankan migrasi serta permintaan HTTP, lalu membersihkan skemanya.

### Pembaruan instalasi yang sudah berjalan

Cadangkan database sebelum migrasi. Periksa username ganda dengan `SELECT username, COUNT(*) FROM users GROUP BY username HAVING COUNT(*) > 1`. Selesaikan duplikat bersama pemilik akun. Akun lama dengan username berbentuk email dapat masuk menggunakan email terdaftar. Migrasi akan berhenti jika masih ada duplikat. Migrasi menyelaraskan status target dengan nominal tersimpan dan membersihkan pilihan target yang sudah tidak valid.

Riwayat setoran lama yang terhubung ke target pengguna lain memerlukan rekonsiliasi oleh pengelola. Identifikasi dengan `SELECT t.id FROM transactions t JOIN savings_goals g ON g.id = t.savings_goal_id WHERE t.user_id <> g.user_id`. Pertahankan riwayat hingga pemilik dan nominal dapat dikonfirmasi.

Untuk deployment PM2, jalankan `bash deploy.sh`. Skrip memeriksa pengujian, build, dan migrasi sebelum reload. Untuk Vercel, atur secret di project dan environment yang sesuai, jalankan migrasi terhadap database tujuan sebelum merilis versi baru, lalu deploy ulang. Atur `DB_CONNECTION_LIMIT` berdasarkan batas koneksi database dibagi jumlah instance aplikasi yang dapat aktif bersamaan.

### Setup attachment transaksi

1. Jalankan `npm run migrate` untuk menyiapkan kolom lampiran.
2. Buat bucket Supabase Storage privat bernama `transaction-attachments` dengan batas 5 MB dan MIME `image/jpeg`, `image/png`, `image/webp`, `application/pdf`.
3. Isi `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, dan `SUPABASE_STORAGE_BUCKET` di `.env`. Service role key hanya boleh disimpan di server.

---

# License

This project was developed for educational purposes as part of the Coding Camp 2026 Capstone Project.
