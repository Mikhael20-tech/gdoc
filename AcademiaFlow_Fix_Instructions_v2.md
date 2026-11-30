# AcademiaFlow — Instruksi Perbaikan untuk AI Agent (v2)

> **Untuk AI agent:** kamu bekerja di proyek web **AcademiaFlow** (Next.js, deploy di https://gdoc-inky.vercel.app). Data demo disimpan di **localStorage**. Ada 3 persona: **Raka** (student), **Nadia** (student), **Dr. Sari** (lecturer).
>
> Kerjakan tugas di bawah **sesuai urutan prioritas**. Setiap tugas punya: masalah, penyebab dugaan, yang harus dilakukan, dan **kriteria selesai** (acceptance criteria). Jangan anggap tugas selesai sebelum semua kriteria selesai terpenuhi.
>
> **Aturan umum:**
> - Jangan mengubah alur yang sudah benar (lihat bagian "Jangan Diubah" di bawah).
> - Jangan menambah fitur baru di luar daftar ini.
> - Semua teks baru wajib masuk ke kamus EN dan ID, tidak ada teks yang ditulis langsung di komponen.
> - Setelah semua selesai, jalankan **Checklist Tes Akhir** di bagian paling bawah dan laporkan hasilnya.

---

## Jangan Diubah (sudah benar, pertahankan)

- Logika Accept: sub-tugas pengirim tetap **Done**, sub-tugas penerima berikutnya berubah **Waiting → Holding**, progres naik.
- Logika Return: alasan wajib, baton kembali ke pengirim dengan status **Returned**, pengirim dapat notifikasi berisi alasan, pengirim bisa kirim ulang.
- Tombol **Hand over** hanya muncul untuk pemegang. Modal mengunci sub-tugas dan penerima ("Next in chain"). Catatan dan evidence link wajib diisi.
- Tombol **Mark done** sudah dihapus. Jangan dikembalikan.
- Data awal: Laras (Done) → Raka (Handover pending → Nadia) → Nadia (Waiting) → Bima (Overdue, paralel) → Laras (Waiting).
- Reminder dosen tidak masuk ke lonceng dosen.
- Halaman Assignments, Group detail, Reports inbox, validasi wizard, tombol **Reset demo**.

---

## PRIORITAS 1 — KRITIS (wajib, kerjakan pertama)

### TUGAS 1. Perbaiki penjaga role (route guard) saat refresh / buka URL langsung

**Masalah yang terlihat**
1. Persona Dr. Sari aktif → buka langsung `/lecturer/assignments` atau `/lecturer/reports` (atau tekan F5 di halaman dosen) → aplikasi pindah ke **`/student`** dan menampilkan **dashboard mahasiswa** dengan sidebar dosen. Toast yang muncul salah: "Redirected to lecturer dashboard".
2. Setelah itu, klik menu sidebar tidak berpindah halaman (macet). Hanya bisa keluar lewat landing page → "Demo as Lecturer".
3. Persona Nadia aktif → buka `/lecturer` → toast "This page is restricted to lecturers" muncul, tetapi **isi dashboard dosen tetap tampil** dan tidak ada redirect.

**Penyebab dugaan**
Guard membaca role **sebelum** persona selesai dimuat dari localStorage (masalah hydration). Saat render pertama, role bernilai default (`student`), jadi guard mengambil keputusan yang salah. Kemungkinan juga ada dua guard (di layout dan di halaman) yang saling bertabrakan sehingga terjadi loop redirect.

**Yang harus dilakukan**
1. Buat satu sumber kebenaran untuk persona (store/context) dengan flag **`hydrated: boolean`**.
   - `hydrated = false` saat server render dan render pertama.
   - Set `hydrated = true` setelah persona dibaca dari localStorage di `useEffect`.
2. Buat **satu** komponen guard, misalnya `RoleGuard({ allow: 'student' | 'lecturer' })`, dipasang di layout `/student/*` dan `/lecturer/*`. Hapus logika guard lain yang tersebar di halaman.
3. Perilaku guard:
   - Jika `hydrated === false` → render **skeleton/loading kosong**. **Jangan** redirect, **jangan** render isi halaman.
   - Jika `hydrated === true` dan role cocok → render halaman.
   - Jika `hydrated === true` dan role **tidak** cocok → `router.replace()` ke dashboard role yang benar (`/student` atau `/lecturer`), **jangan render isi halaman yang dilarang**, dan tampilkan toast yang sesuai:
     - Student ke halaman dosen: "Halaman ini khusus dosen" / "This page is for lecturers only".
     - Lecturer ke halaman mahasiswa: "Halaman ini khusus mahasiswa" / "This page is for students only".
   - Pastikan redirect hanya dijalankan **satu kali** (hindari loop), misalnya dengan guard pada `useEffect` yang bergantung pada `[hydrated, role, pathname]`.
4. Halaman yang tidak butuh role (`/`, `/settings`, `/404`) tidak memakai guard. `/settings` boleh diakses kedua role.
5. Pencarian ⌘K hanya menampilkan halaman milik role aktif.
6. Pindah persona (di Settings atau landing) harus langsung memperbarui store dan localStorage, lalu `router.replace()` ke dashboard role baru.

**Kriteria selesai**
- [ ] Dr. Sari aktif, tekan F5 di `/lecturer/assignments` → tetap di `/lecturer/assignments`, isinya halaman Assignments.
- [ ] Dr. Sari aktif, ketik langsung `/lecturer/reports`, `/lecturer/groups/g-orion`, `/lecturer/assignments/new` → semua terbuka normal.
- [ ] Dr. Sari aktif, ketik `/student/workspace` → diarahkan ke `/lecturer`, toast "khusus mahasiswa", isi workspace **tidak pernah** tampil (walau sekejap).
- [ ] Nadia aktif, ketik `/lecturer` → diarahkan ke `/student`, toast "khusus dosen", dashboard dosen **tidak pernah** tampil.
- [ ] Raka aktif, F5 di `/student/workspace` → tetap di workspace.
- [ ] Setelah redirect, semua menu sidebar berfungsi normal (tidak macet).
- [ ] Tidak ada error hydration di console.

---

## PRIORITAS 2 — PENTING (kerjakan setelah Prioritas 1)

### TUGAS 2. Samakan perhitungan kontribusi di semua halaman

**Masalah**
- Tab **Contribution** mahasiswa menampilkan **Laras 40%, Raka 35%, Nadia 25%, Bima 0%** (angka statis).
- Group detail dosen menampilkan **Laras 53%, Raka 47%, Nadia 0%, Bima 0%** (dihitung).
- Rumus yang tertulis: "Contribution = sub-tasks accepted by the next holder, weighted by sub-task scope. Unaccepted or overdue work is counted as 0%." Dengan rumus ini, di kondisi awal Nadia seharusnya **0%**.

**Yang harus dilakukan**
1. Buat **satu fungsi** `computeContribution(group)` di satu file utilitas, dipakai oleh: tab Contribution mahasiswa, group detail dosen, Export PDF, tabel Students di course page, dan ringkasan apa pun yang menampilkan persen kontribusi.
2. Rumus:
   - Setiap sub-tugas punya `weight` (bobot). Default: semua bobot 1, atau tentukan bobot di data seed.
   - Sub-tugas dihitung **hanya jika** statusnya **Done** dan sudah **diterima** oleh pemegang berikutnya (atau sub-tugas terakhir yang sudah diserahkan ke dosen).
   - Kontribusi anggota = jumlah bobot sub-tugas yang dihitung milik anggota ÷ total bobot semua sub-tugas yang dihitung × 100.
   - Jika belum ada sub-tugas yang dihitung → semua 0%, tampilkan teks "Belum ada pekerjaan yang diterima".
   - Pembulatan supaya total tepat 100% (sesuaikan selisih pembulatan ke nilai terbesar).
3. Kolom "Handovers" = jumlah serah-terima milik anggota yang **sudah diterima**. Ubah label jadi "Accepted handovers" / "Serah terima diterima".
4. "Avg hold" untuk anggota tanpa serah-terima diterima tampilkan "—", jangan angka seperti "120h".

**Kriteria selesai**
- [ ] Kondisi awal (setelah Reset demo): halaman mahasiswa dan dosen menunjukkan angka **sama persis**.
- [ ] Setelah Nadia accept ERD design: angka berubah di **kedua** halaman dan di PDF, tetap sama satu sama lain.
- [ ] Bima tetap 0%.
- [ ] Total selalu 100% (atau semua 0% jika belum ada yang diterima).

---

### TUGAS 3. Ganti 8 kelompok dummy dengan data realistis

**Masalah**
Team Vega, Nova, Sirius, Draco, Cygnus, Aquila, Perseus, Hydra memiliki anggota "Vega, Vega, Vega" dan di detailnya "Vega Lead / Vega Backend / Vega Docs", tanpa baton chain dan timeline kosong.

**Yang harus dilakukan**
1. Setiap kelompok dummy diberi **3–4 anggota dengan nama orang Indonesia yang realistis** dan unik (tidak dipakai di kelompok lain). Contoh:
   - Team Vega: Fajar Hidayat, Dina Kartika, Yoga Prasetyo, Salsa Amelia
   - Team Nova: Rizky Ananda, Putri Maharani, Bagas Wicaksono, Intan Permata
   - Team Sirius: Aldi Firmansyah, Nabila Zahra, Dimas Arya, Citra Lestari
   - Team Draco: Hendra Gunawan, Tiara Sari, Fikri Ramadhan, Wulan Agustina
   - Team Cygnus: Galih Saputro, Annisa Rahma, Reza Pahlevi, Maya Puspita
   - Team Aquila: Ilham Maulana, Sekar Ayu, Teguh Santoso, Rani Oktaviani
   - Team Perseus: Yusuf Hakim, Dewi Anggraini, Arif Budiman, Lala Safitri
   - Team Hydra: Kevin Wijaya, Melati Indah, Bayu Nugroho, Fitri Handayani
   - Pastikan nama di Team Atlas dan Team Lyra juga lengkap 4 orang dan realistis.
2. Setiap kelompok dummy punya **5 sub-tugas** yang sama strukturnya dengan Team Orion (judul boleh sama), dengan status yang cocok dengan progres yang ditampilkan:
   - progres 60% → 3 Done, 1 Holding, 1 Waiting
   - progres 70–80% → 4 Done, 1 Holding
   - progres 90% → 4 Done, 1 Handover pending
   - Hitung progres dari sub-tugas (jangan angka statis). Sesuaikan angka di tabel supaya cocok dengan rumus "Done ÷ 5".
3. Setiap kelompok dummy punya **3–5 event timeline** (dibuat, diserahkan, diterima) dengan tanggal antara 26 Nov – 5 Des 2026.
4. Detail kelompok dummy harus menampilkan baton chain, kontribusi (dari fungsi Tugas 2), dan timeline, sama seperti Team Orion.
5. Kelompok **Stalled** (Atlas) dan **Overdue** (Lyra) harus punya data yang mendukung statusnya (Atlas: serah-terima terakhir 29 Nov; Lyra: 2 sub-tugas lewat tenggat).

**Kriteria selesai**
- [ ] Tidak ada nama berulang seperti "Vega, Vega, Vega" di mana pun.
- [ ] Klik "Detail" di setiap kelompok membuka halaman lengkap dengan chain, kontribusi, dan timeline.
- [ ] Progres setiap kelompok = Done ÷ 5 dan cocok dengan chain.
- [ ] Ringkasan "8 on track · 1 stalled · 2 overdue" cocok dengan jumlah status di tabel.

---

### TUGAS 4. Perbaiki KPI dashboard dosen

**Masalah**
Label "Across all courses" tetapi total hanya **11** (kelompok IF2240), padahal IF2250 punya 9 kelompok.

**Yang harus dilakukan (pilih salah satu, saran: opsi A)**
- **Opsi A:** tambahkan filter/selektor mata kuliah di atas KPI (default: "IF2240 · Database Systems"). Label "Needs attention" dan KPI mengikuti mata kuliah terpilih.
- **Opsi B:** jumlahkan kedua mata kuliah (11 + 9 = 20) dan pastikan "Needs attention" juga mencakup keduanya.

**Kriteria selesai**
- [ ] On track + Stalled + Overdue = total kelompok yang ditampilkan.
- [ ] Label sesuai isi (tidak ada "Across all courses" kalau hanya 1 mata kuliah).

---

### TUGAS 5. Lengkapi terjemahan Bahasa Indonesia

**Masalah (masih bahasa Inggris saat mode ID)**
- Ringkasan status: "8 on track · 1 stalled · 2 overdue".
- Filter dan badge status: "On track".
- Deskripsi masalah kelompok: "API endpoints overdue (Bima)", "No handover for 6 days", "2 sub-tasks overdue".
- Nama bulan: "Dec" (harus "Des"), "Nov" sudah benar.
- Kemungkinan juga: toast, isi notifikasi, event timeline, teks seed (deskripsi sub-tugas tidak wajib diterjemahkan, tapi label sistem wajib).

**Yang harus dilakukan**
1. Cari semua string yang ditulis langsung di komponen dan data seed yang merupakan **label sistem**, pindahkan ke kamus `en`/`id`.
2. Deskripsi masalah kelompok dibuat dari **template** dengan parameter, bukan teks jadi. Contoh:
   - `issue.overdue`: EN "{task} overdue ({name})" / ID "{task} terlambat ({name})"
   - `issue.stalled`: EN "No handover for {days} days" / ID "Tidak ada serah terima selama {days} hari"
   - `issue.multiOverdue`: EN "{count} sub-tasks overdue" / ID "{count} sub-tugas terlambat"
   - `summary`: EN "{a} on track · {b} stalled · {c} overdue" / ID "{a} lancar · {b} macet · {c} terlambat"
3. Format tanggal memakai `Intl.DateTimeFormat` dengan locale `en-GB` / `id-ID` (hasil: "5 Dec 2026" / "5 Des 2026").
4. Event timeline dan notifikasi juga dibuat dari template (aktor, aksi, objek), supaya ikut berubah bahasa.
5. Istilah wajib konsisten:

| EN | ID |
|---|---|
| On track | Lancar |
| Stalled | Macet |
| Overdue | Terlambat |
| Holding baton | Memegang estafet |
| Handover pending | Menunggu diterima |
| Waiting | Menunggu |
| Done | Selesai |
| Returned | Dikembalikan |
| Accept baton | Terima estafet |
| Return with note | Kembalikan dengan catatan |
| Hand over baton | Serahkan estafet |
| Send reminder | Kirim pengingat |
| Contribution | Kontribusi |
| Accepted handovers | Serah terima diterima |

**Kriteria selesai**
- [ ] Mode ID: buka setiap halaman (landing, dashboard mahasiswa, workspace semua tab, handovers, my courses, settings, thesis, dashboard dosen, courses, assignments, group detail, reports, wizard 3 langkah, semua modal, notifikasi, toast) → tidak ada label sistem berbahasa Inggris.
- [ ] Tanggal tampil "5 Des 2026" di mode ID.
- [ ] Pindah EN ↔ ID tidak perlu reload halaman.

---

## PRIORITAS 3 — KECIL (kerjakan kalau waktu cukup)

### TUGAS 6. Ganti label kartu "Pending review" di dashboard mahasiswa
- Saat user **mengirim** dan menunggu: label "Waiting for acceptance" / "Menunggu diterima".
- Saat user **menerima** serah-terima masuk: label "To review" / "Perlu ditinjau".
- Pisahkan jadi dua angka jika perlu: "Incoming" dan "Sent, waiting".

**Kriteria:** Raka di kondisi awal → "Menunggu diterima: 1", "Perlu ditinjau: 0". Nadia di kondisi awal → "Perlu ditinjau: 1".

### TUGAS 7. Perbaiki panel detail sub-tugas yang tertutup top bar
- Drawer detail harus mulai **di bawah** top bar (top offset = tinggi top bar), atau punya `z-index` di atas top bar dengan header sendiri.
- Judul sub-tugas dan tombol tutup (✕) harus selalu terlihat.

**Kriteria:** buka Detail di layar 1142×698 dan 1440×900 → judul dan ✕ terlihat penuh.

### TUGAS 8. Perbaiki bentuk jamak
- "1 handovers" → "1 handover". Gunakan fungsi plural (`Intl.PluralRules` atau kunci kamus `one`/`other`).
- Bahasa Indonesia tidak perlu bentuk jamak ("1 serah terima", "2 serah terima").

### TUGAS 9. Tombol Hand over di detail sub-tugas
- Saat Evidence trail masih kosong, tombol "Hand over baton" di drawer tetap boleh membuka modal (karena modal mewajibkan evidence link), **atau** tampil nonaktif dengan teks kecil "Tambahkan minimal 1 bukti dulu". Pilih salah satu dan buat konsisten.
- Evidence yang ditambah di drawer harus otomatis terisi di kolom evidence link modal Hand over.

### TUGAS 10. Data dosen di landing & dashboard konsisten
- "Software Engineering IF2250 · 36 students · 9 groups" → pastikan angka sama di semua tempat (Dashboard, Courses, Assignments).

---

## Checklist Tes Akhir (jalankan setelah semua tugas)

Mulai dari **Reset demo**, lalu jalankan berurutan. Laporkan setiap baris: ✅ lulus / ❌ gagal + keterangan.

**A. Alur estafet (inti video)**
1. [ ] Landing → "Demo as Student (Raka)" → dashboard: "Waiting for Nadia to accept ERD design", progres 20%.
2. [ ] Workspace Raka: tidak ada tombol Hand over; tombol kanan atas "Not holding a baton".
3. [ ] Landing → "Demo as Nadia" → Handovers: 1 serah-terima dari Raka.
4. [ ] Nadia klik Return tanpa alasan → error inline. Isi alasan → baton kembali ke Raka.
5. [ ] Raka: notifikasi berisi alasan, status Returned, bisa Hand over lagi (catatan wajib).
6. [ ] Nadia Accept → ERD Done, sub-tugas 3 Holding (Nadia), progres 2/5 = 40%.
7. [ ] Kontribusi di tab mahasiswa = kontribusi di detail dosen = isi PDF.

**B. Dosen**
8. [ ] Landing → "Demo as Lecturer" → KPI cocok dengan tabel Needs attention.
9. [ ] Assignments → 11 kelompok dengan nama anggota realistis; filter Lancar / Macet / Terlambat / Ada laporan berfungsi.
10. [ ] Detail Team Orion dan minimal 2 kelompok dummy → chain, kontribusi, timeline lengkap.
11. [ ] Send reminder → toast di dosen; ganti ke Raka → lonceng Raka berisi pengingat.
12. [ ] Reports → Mark handled pindah ke tab Handled.
13. [ ] Wizard → judul kosong ditolak; tugas baru muncul di Assignments.

**C. Hak akses & refresh**
14. [ ] Dr. Sari: F5 di `/lecturer/assignments`, `/lecturer/reports`, `/lecturer/groups/g-orion` → tetap di halaman itu.
15. [ ] Dr. Sari: buka `/student/workspace` → diarahkan ke `/lecturer`, isi mahasiswa tidak pernah tampil.
16. [ ] Nadia: buka `/lecturer` → diarahkan ke `/student`, isi dosen tidak pernah tampil.
17. [ ] Setelah redirect, sidebar berfungsi normal.

**D. Bahasa & tema**
18. [ ] Mode ID di semua halaman dan modal: tidak ada label sistem bahasa Inggris, tanggal "Des".
19. [ ] Tema terang dan gelap: semua teks terbaca, tidak ada elemen yang hilang.

**E. Teknis**
20. [ ] Console browser bersih dari error (terutama hydration error) di semua halaman.
21. [ ] `npm run build` sukses tanpa error TypeScript/lint.
22. [ ] Deploy ulang ke Vercel, ulangi tes 1, 6, 14, 15 di URL produksi.

---

## Format Laporan yang Diminta dari AI Agent

Setelah selesai, tulis laporan singkat:

1. **Daftar file yang diubah** + satu kalimat alasan per file.
2. **Hasil Checklist Tes Akhir** (22 baris, ✅/❌).
3. **Hal yang belum selesai atau perlu keputusan manusia** (jika ada).
4. **Catatan untuk pengungkapan AI di proposal**: tool/agent yang dipakai dan bagian mana yang dikerjakan.
