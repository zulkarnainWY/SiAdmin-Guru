# SiAdmin Guru — Frontend Vercel

Next.js 15 (App Router) + TypeScript + Tailwind CSS. Semua data lewat `callGas()` (`lib/gas.ts`) ke backend Google Apps Script. Supabase dipakai **hanya** untuk Auth (login, MFA, ganti sandi, sesi).

> **Status: kode belum pernah dijalankan.** Belum ada `npm install`, `next build`, atau uji di browser. Hanya pengecekan sintaks. Harapkan beberapa galat tipe saat build pertama; lihat bagian "Yang perlu Anda uji".

## 1. Menjalankan

```bash
npm install
cp .env.example .env.local   # isi 4 variabel
npm run dev
npm run typecheck            # jalankan sebelum deploy
npm audit                    # periksa kerentanan dependensi
```

Variabel lingkungan (semua `NEXT_PUBLIC_*`, jadi **publik**; jangan isi secret key/service role):

| Variabel | Isi |
|---|---|
| `NEXT_PUBLIC_GAS_URL` | URL web app GAS (`.../exec`) |
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key (`sb_publishable_...`) |
| `NEXT_PUBLIC_AUTH_EMAIL_DOMAIN` | Sama dengan `AUTH_EMAIL_DOMAIN` di backend |

Deploy: impor repo ke Vercel, isi 4 variabel di Settings → Environment Variables, lalu deploy. Di Supabase tambahkan domain Vercel ke Auth → URL Configuration.

## 2. Keamanan yang sudah dipasang

- `next.config.js`: HSTS, `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, dan CSP. **CSP dipasang sebagai `Content-Security-Policy-Report-Only`** dulu supaya tidak memblokir aplikasi secara diam-diam. Setelah konsol browser bersih dari pelanggaran, ganti key menjadi `Content-Security-Policy`. `script-src` masih memakai `'unsafe-inline'` (dibutuhkan Next.js tanpa nonce).
- Token Supabase dikirim di body (`Content-Type: text/plain` untuk menghindari preflight CORS). Tidak ada header kustom, tidak ada token di URL/log.
- Tidak ada kunci rahasia di kode. Tidak ada `dangerouslySetInnerHTML`.
- Kata sandi sementara hanya di memori (`lib/credStore.ts`), hilang saat halaman dimuat ulang. Tidak ditulis ke storage atau console.
- Pengecekan peran di klien hanya untuk tampilan; keputusan akses ada di GAS dan RLS.
- Sesi Supabase memakai penyimpanan bawaan (localStorage). Risikonya terkait XSS; karena itu CSP perlu diaktifkan penuh.

## 3. Peta layar (fitur Must)

| Route | Layar | Peran |
|---|---|---|
| `/login`, `/ganti-sandi` | Masuk (+ MFA TOTP), ganti sandi wajib | semua |
| `/` | Dashboard (guru/WK, KS/admin, siswa) | semua |
| `/perangkat-ajar` | Daftar + unggah dokumen/tautan | A, KS, G, WK |
| `/kalender` | Kalender akademik (bulan/daftar) + form agenda | semua; edit A, KS |
| `/jadwal` | Jadwal mengajar | semua |
| `/tujuan-pembelajaran` | TP per penugasan | G, WK |
| `/jurnal`, `/jurnal/[id]` | Daftar, form (`baru` atau id), buka kunci | A, KS, G, WK |
| `/presensi/[sessionId]`, `/presensi/rekap` | Input presensi, rekap | G, WK; rekap A, KS |
| `/catatan-sikap` | Catatan sikap | A, KS, G, WK |
| `/bank-soal`, `/bank-soal/[id]` | Bank soal, editor | A, KS, G, WK |
| `/kisi-kisi` | Kisi-kisi + cetak | A, KS, G, WK |
| `/penilaian`, `/penilaian/[id]/nilai` | Asesmen, input nilai | G, WK |
| `/buku-nilai`, `/analisis` | Buku nilai + bobot/KKM, analisis TP/butir | A, KS, G, WK |
| `/laporan`, `/laporan/cetak` | Pilih laporan, pratinjau A4, Excel | semua |
| `/siswa-saya` | Nilai, kehadiran, jadwal | S |
| `/wali-kelas` | Rekap kelas perwalian, usulan naik kelas | WK |
| `/admin/pengguna`, `/admin/pengguna/kartu` | Pengguna, impor CSV, kartu akun | A |
| `/admin/data-induk` | Tahun ajaran, kelas, mapel, siswa, penugasan, jadwal | A |
| `/admin/naik-kelas` | Batch naik kelas, pindah kelas | A (KS baca) |
| `/admin/arsip`, `/admin/audit`, `/admin/pengaturan` | Arsip, log audit, pengaturan + pemadatan | A (arsip: semua staf) |

Navigasi: tab atas = grup menu (klik membuka daftar halaman); rail ikon di kiri; bottom-nav di ponsel.

## 4. Asumsi bentuk data (PERLU DICOCOKKAN dengan Code.gs)

PRD tidak merinci isi `items[]` hampir semua action. Frontend mengasumsikan **camelCase**. Daftar field yang dipakai ada di `lib/types.ts` dan di tiap halaman. Yang paling berisiko:

- `auth.me` → `{ profile{id,fullName,username,role,nip}, mustChangePassword, isHomeroom, homeroomClassId, homeroomClassName?, activeYear{id,name}, activeSemester{id,term} }`
- `year.list` → tiap tahun membawa `semesters[]` (`id, term, isActive`), `isActive`, `isArchived`, `isCompacted`.
- `dashboard.summary` → kunci berbeda per peran (`todaySchedule`, `materialProgress`, `attendanceTrend`, `scoreDistribution`, `reminders`; `attendanceByClass`, `avgScoreBySubject`, `deadlines`, `compliance`; `myAttendance`, `myScores`).
- `attendance.session.get` → `{ session{...}, roster[{studentId,name,status,note}] }`; `attendance.sessionOpen` → `{ session{id} }`.
- `assessment.list` → `title, category, className, subjectName, assignmentId, date, maxScore, filled, total, analyzeItems, items[], blueprintId, itemCount`.
- `score.sheet` → `{ roster[{studentId,name,score,remedialScore,itemScores}] }`. Nilai efektif dihitung di klien sebagai maksimum (nilai, remedial).
- `gradebook.get` → `{ columns[], rows[{studentId,name,scores{},finalScore,status:'tuntas'|...}], classAvg }`; `gradeWeights.get` → `{ weights{formatif,sumatif,sts,sas,praktik,tugas}, kkm }`.
- `report.data` → `{ meta{title,subtitle}, columns[{key,label}], rows[], summary? }`.
- `document.list` → `quotaUsedMb`/`quotaMb` opsional; jika tidak ada, kuota terpakai tidak ditampilkan. `document.download` → `{ fileName, mimeType, contentBase64 }` atau `{ externalUrl }`.
- Status siswa: `aktif/lulus/pindah/nonaktif`; kategori asesmen: `formatif/sumatif/sts/sas/praktik/tugas`; jenis dokumen & kesulitan soal: lihat file terkait.

## 5. Celah kontrak API yang perlu diputuskan

1. **`promotion.batch.get` mensyaratkan `batchId`, tetapi tidak ada action untuk menemukan batch.** Frontend mengirim `batchId` dari `localStorage` (diisi saat admin membuat batch di peramban itu) atau dari `?batch=`; Wali Kelas dan Kepala Sekolah tidak punya ID itu. Disarankan backend membuat `batchId` opsional (mengembalikan batch aktif) atau menambah `promotion.batch.list`.
2. **`question.get` tidak ada.** Editor soal memakai data baris yang dikirim dari daftar (cache memori). Muat ulang di halaman editor menampilkan "Data tidak ditemukan".
3. **`transfer.history` butuh `studentId`**, jadi riwayat hanya tampil per siswa terpilih (desain menampilkan semua). Tidak ada action "batalkan pindah".
4. **Tidak ada `subject.delete`/hapus siswa** → tombol "Hapus Terpilih" di desain Data Induk tidak dibuat.
5. **`settings`** hanya memuat 9 field. Field desain "Pemerintah/Dinas", email sekolah, dan logo kanan tidak dibuat.
6. **Pemilih tahun ajaran di semua halaman baca (F-14)** belum ada; halaman memakai tahun/semester aktif. Tahun lampau hanya lewat `/admin/arsip`. `archive.get` diasumsikan menerima `page/pageSize` dan mengembalikan array di `items`/`rows`.
7. Filter **kesulitan** di Bank Soal dilakukan di klien (tidak ada di payload `question.list`). Filter Status di Manajemen Pengguna juga di klien.
8. Batas body `doPost` untuk unggah berkas belum diverifikasi (PRD 4.4). Klien membatasi 10 MB; turunkan konstanta `MAX_BYTES` di `perangkat-ajar/page.tsx` ke 5 MB bila perlu.

## 6. Penyimpangan dari desain Stitch

- Desain Stitch tidak konsisten antarhalaman (navbar, jumlah tab). Dibuat satu shell: tab grup menu + rail ikon + bottom-nav ponsel.
- Placeholder login memakai `rinawulandari` (bukan `rina.wulandari`) karena titik tidak valid pada aturan username.
- Presensi: kolom catatan hanya muncul untuk S/I/A (catatan untuk H tidak disimpan).
- Editor soal: chip "Draf Tersimpan Otomatis" tidak dibuat (kunci jawaban tidak disimpan di storage peramban).
- Jurnal: "Buka Kunci" hanya untuk admin (PRD: `journal.unlock` = A).
- Input nilai: "Unduh Templat" dan "Impor CSV" tidak dibuat (F-23 = Should). Ekspor Excel dibuat.
- Sapaan dashboard memakai nama depan tanpa "Bu/Pak" (jenis kelamin guru tidak ada di profil).
- Ditambahkan karena dibutuhkan alur PRD tetapi tidak ada di desain: langkah pendaftaran TOTP admin saat login pertama, "Akun Siswa per Kelas" (`createBulkStudents`), pemilih kelas di Catatan Sikap, tombol Simpan di Kisi-kisi dan Naik Kelas.
- Ikon memakai `lucide-react` (bukan Material Symbols) agar CSP tidak perlu mengizinkan Google Fonts. Font Inter lewat `next/font` (dimuat saat build).

## 7. Yang perlu Anda uji di Vercel

**Alur dasar**
1. Build lolos (`npm run typecheck && npm run build`). Perbaiki galat tipe yang muncul.
2. Login admin → muncul langkah QR/TOTP → verifikasi → masuk. Login ulang meminta kode 6 digit.
3. Login akun dengan sandi sementara → dipaksa ke `/ganti-sandi` → setelah simpan masuk dashboard.
4. Username berisi `@` ditolak; salah sandi menampilkan pesan generik.
5. Sesi kedaluwarsa (hapus sesi di Supabase atau tunggu) → diarahkan ke `/login?r=expired`.

**Koneksi GAS**
6. Tab Network: request POST ke GAS tidak memicu preflight OPTIONS dan respons terbaca (redirect ke `script.googleusercontent.com` + CORS). Jika diblokir, periksa deployment ("Siapa saja" dapat mengakses).
7. Konsol: tidak ada pelanggaran CSP (`Report-Only`). Jika bersih, aktifkan CSP penuh.

**Per peran**
8. Guru: dashboard → Isi Jurnal & Presensi → Buka Presensi → tandai H/S/I/A (cek status Tersimpan/Belum tersimpan), Semua Hadir, Selesai → jurnal Kirim.
9. Putuskan jaringan saat menandai presensi → muncul "Belum tersimpan. Ketuk untuk mencoba lagi."
10. Input nilai: nilai di luar rentang ditandai merah; Simpan Semua; muat ulang dan nilai tetap.
11. Buku Nilai: total bobot ≠ 100 menonaktifkan Simpan.
12. Admin: buat akun → kata sandi sementara tampil sekali → Cetak Kartu Akun (jangan muat ulang sebelumnya). Setel ulang sandi. Impor CSV pengguna & siswa.
13. Admin: arsipkan tahun (butuh aal2), buka arsip, ekspor lengkap, padatkan.
14. Siswa: hanya melihat data sendiri; Kepala Sekolah: semua tombol tulis tersembunyi/nonaktif.

**Cetak**
15. `/laporan/cetak`: pratinjau A4, header tabel berulang antar halaman, nomor halaman ("Halaman X dari Y" memakai `@page` margin box; Chrome terbaru saja). Buku Nilai harus landscape.

**Lain-lain**
16. Gunakan ponsel 360 px: bottom-nav, tombol presensi ≥ 44 px, tabel bisa digulir mendatar.
17. `xlsx@0.18.5` di npm punya advisori lama (tidak dipakai untuk membaca berkas pengguna di sini, hanya menulis). Pertimbangkan paket SheetJS resmi dari CDN-nya atau alternatif.
18. Versi dependensi di `package.json` ditulis dari ingatan dan belum diverifikasi: jalankan `npm install`, cek peringatan, lalu `npm audit`. Pastikan versi Next.js memuat patch keamanan terbaru.
