# Ezy's Quest

Aplikasi Android bergaya RPG untuk Ezy: kuis Cambridge Stage 8 (Maths, Science, English), tantangan fisik, XP, level, koin, dan toko hadiah. Orang tua menjadi admin yang menyetujui tantangan fisik dan penukaran hadiah.

Dibuat dengan Expo (React Native, Expo Router) dan Supabase.

## Fitur pilot

- **Anak:** beranda dengan level, XP, koin, streak, dan 3 quest harian; 90 soal pilihan ganda (9 topik); tantangan fisik dengan penghitung, timer, atau catatan jarak; toko hadiah.
- **Orang tua:** ringkasan mingguan, persetujuan tantangan fisik dan penukaran hadiah, menambah atau menyembunyikan tantangan dan hadiah, melihat bank soal dan kunci jawaban.
- **Mode demo:** tanpa kunci Supabase, aplikasi berjalan dengan data di HP saja dan bisa masuk sebagai anak atau orang tua.

## Aturan game

Ada di `src/lib/rules.ts` (dengan tes di `src/lib/rules.test.ts`):

- Kuis: 10 XP dan 1 koin per jawaban benar, bonus 20 XP jika skor 80% ke atas.
- Tantangan fisik: XP dan koin sesuai tantangan, masuk setelah orang tua menyetujui.
- Bonus harian 50 XP dan 15 koin: 2 kuis dan 1 tantangan fisik yang disetujui di hari yang sama.
- Masa trial sampai 31 Desember 2026. Mulai 1 Januari 2027 aplikasi hanya menghitung aktivitas sejak tanggal itu (`src/lib/season.ts`); data trial tidak dihapus. Quest pertama berjalan 1 sampai 10 Januari.
- Level mulai dari 0 dan naik setiap 500 XP. Gelar: Pemula (0 sampai 4), Penjelajah (5 sampai 9), Ksatria (10 sampai 14), Legenda (15+).
- Soal kuis bisa di-skip. Soal yang di-skip muncul lagi di akhir, dan stage baru selesai setelah semuanya terjawab.
- Kuis tersimpan otomatis di HP setelah setiap jawaban. Keluar lalu masuk lagi melanjutkan soal, jawaban salah, dan koin yang sama. Koin masuk saldo saat stage selesai.
- Target fitness berlaku per minggu dan kumulatif. Target penuh memberi 80 koin, sebagian target memberi sebagian, untuk semua challenge. Quest fitness selesai kalau minimal 1 target tercapai. XP tetap penuh per sesi.
- Streak menghitung akhir pekan berturut-turut, bukan hari. Skill mulai berkurang setelah 8 hari tanpa latihan. Pengingat hanya muncul hari Sabtu dan Minggu.
- Penukaran hadiah menahan koin sampai disetujui; jika ditolak, koin kembali.

## Menjalankan

```sh
npm install
npx expo start
```

Tes dan typecheck:

```sh
npm test
npm run typecheck
```

## Menyambungkan Supabase

1. Buat project di supabase.com.
2. Di SQL Editor, jalankan `supabase/schema.sql`.
3. Di Authentication > Users, buat dua user: satu untuk orang tua, satu untuk Ezy.
4. Ganti dua email di `supabase/setup-family.sql`, lalu jalankan.
5. Jalankan setiap file di `supabase/migrations/` sesuai urutan nomornya (misalnya `002_profile.sql` untuk profil, skill dan equipment). File ini aman dijalankan ulang.
6. Buat `.env.local` berisi:

   ```
   EXPO_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=kunci-publishable-atau-anon
   ```

Jangan pernah memasukkan kunci `service_role` atau secret key ke aplikasi.

## Build APK

Build lewat EAS (perlu akun Expo):

```sh
npx eas-cli@latest build -p android --profile preview
```

## Bank soal

`src/data/questions.json` berisi soal yang ditulis sendiri mengikuti kerangka Cambridge Lower Secondary Stage 8, bukan soal resmi Cambridge.
