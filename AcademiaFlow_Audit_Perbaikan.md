# Audit Web AcademiaFlow — Daftar yang Harus Diperbaiki & Dikembangkan

**Web yang dites:** https://gdoc-inky.vercel.app
**Tanggal tes:** 29 November 2026
**Cara tes:** semua tombol diklik langsung di browser, pakai 3 persona demo: **Raka** (mahasiswa), **Nadia** (mahasiswa), dan **Dr. Sari** (dosen). Dicoba di tema gelap dan terang, bahasa EN dan ID. Setelah selesai, data demo sudah di-reset ke awal.

---

## Cara Membaca File Ini

Setiap temuan ditulis dengan format:

- **Masalahnya apa** → yang saya lihat waktu tes
- **Kenapa ini penting** → dampaknya ke juri atau pengguna
- **Perbaikan yang disarankan** → apa yang sebaiknya dibuat
- **Cara cek sudah benar** → langkah singkat untuk memastikan

**Tingkat prioritas:**

| Label | Arti |
|---|---|
| 🔴 **KRITIS** | Merusak ide utama produk. Juri pasti menemukan. Wajib diperbaiki sebelum rekam video. |
| 🟠 **PENTING** | Bikin produk terlihat setengah jadi atau tidak konsisten. Perbaiki kalau waktu cukup. |
| 🟡 **KECIL** | Detail rapi-rapi. Bagus kalau sempat. |

**Gambaran besar:** tampilan sudah bagus dan rapi. Yang paling bermasalah adalah **logika estafet** (siapa pegang apa, siapa boleh serahkan ke siapa) dan **hak akses per role**. Padahal dua hal itu justru inti dari produk ini.

---

# BAGIAN A — Logika Estafet (Baton) 🔴

Ini bagian paling penting. Konsep utama AcademiaFlow adalah: **satu sub-tugas = satu pemegang**, dan **serah-terima harus diterima** oleh orang berikutnya. Saat ini logikanya masih belum sesuai konsep itu.

---

### A1. 🔴 Menerima baton malah membuat progres mundur

**Masalahnya apa**
1. Login sebagai Nadia, buka Handovers, klik **Accept baton** untuk "ERD design".
2. Buka Group workspace.
3. Sub-tugas 2 "ERD design" (milik Raka, statusnya Selesai) **berubah** jadi "Holding baton" dengan pemegang **Nadia**.
4. Progres turun dari **2 of 5 done** menjadi **1 of 5 done**.
5. Sub-tugas 3 "SQL views" (milik Nadia) **tetap Waiting**.

**Kenapa ini penting**
Ini kebalikan dari tujuan produk. Saat orang menerima estafet, pekerjaan seharusnya **maju**, bukan mundur. Kalau juri mencoba alur ini saat demo, mereka langsung melihat bug di fitur paling utama.

**Perbaikan yang disarankan**
Saat Nadia menerima serah-terima dari Raka:
- Sub-tugas Raka (ERD design) → tetap **Done**, tidak berubah pemegang.
- Sub-tugas berikutnya milik Nadia (SQL views) → berubah dari **Waiting** ke **Holding**.
- Progres tetap **2 of 5 done**.
- Catat di timeline: "Nadia accepted ERD design from Raka".

Kalau Nadia **mengembalikan** (Return with note):
- Sub-tugas Raka kembali jadi **Holding** (dipegang Raka lagi), statusnya bisa diberi label "Returned".
- Raka mendapat notifikasi berisi alasan dari Nadia.
- Progres turun 1 (karena ERD belum selesai), dan ini wajar.

**Cara cek sudah benar**
Reset data → Nadia klik Accept → workspace harus menunjukkan 01 Done, 02 Done, 03 **Holding (Nadia)**, progres 2/5.

---

### A2. 🔴 Siapa saja bisa menyerahkan sub-tugas siapa saja

**Masalahnya apa**
- Sebagai Raka, di tabel sub-tugas ada tombol **Hand over** di sub-tugas 3 (milik Nadia), sub-tugas 4 (milik Bima), dan sub-tugas 5 (milik Larasati).
- Modal "Hand over the baton" bisa memilih **sub-tugas apa saja** dan **penerima siapa saja**.
- Default modal untuk Raka: menyerahkan sub-tugas 3 milik Nadia **kepada Nadia sendiri**.
- Saat Nadia membuka modal, penerima default-nya **Raka** (mundur ke belakang).

**Kenapa ini penting**
Kalau semua orang bisa menyerahkan pekerjaan orang lain, konsep "satu pemegang yang bertanggung jawab" jadi tidak berarti. Juri dari ITB pasti menanyakan: "Kalau Raka bisa menyerahkan tugas Bima, apa bedanya dengan Trello?"

**Perbaikan yang disarankan**
1. Tombol **Hand over** hanya muncul di baris sub-tugas yang **status Holding** dan **pemegangnya = user yang sedang login**.
2. Di modal Hand over:
   - **Sub-tugas dikunci** (tidak bisa dipilih), otomatis sub-tugas yang sedang dipegang.
   - **Penerima otomatis** = pemegang sub-tugas berikutnya di rantai. Boleh ada tombol kecil "Ganti penerima" kalau memang perlu, tapi tidak boleh ke diri sendiri, ke orang yang sudah selesai, atau ke orang di luar kelompok.
3. Tombol besar "Hand over baton" di kanan atas workspace:
   - Kalau user **memegang** baton → aktif.
   - Kalau user **tidak memegang** baton → disembunyikan, atau tampil abu-abu dengan keterangan "Kamu sedang tidak memegang estafet".
4. Tombol **Remind** (di baris yang terlambat) boleh tetap ada untuk semua anggota, karena mengingatkan teman itu wajar.

**Cara cek sudah benar**
Login Raka saat tidak memegang apa-apa → tidak ada tombol Hand over di mana pun. Login Nadia setelah accept → hanya baris SQL views yang punya tombol Hand over, dan penerimanya otomatis Larasati.

---

### A3. 🔴 Tombol "Mark done" melewati proses serah-terima

**Masalahnya apa**
Di panel detail sub-tugas ada tombol **Mark done** di samping "Hand over baton". Mahasiswa bisa menandai selesai tanpa ada yang menerima.

**Kenapa ini penting**
Janji utama produk adalah "handover must be accepted". Tombol ini membuat janji itu bisa dilewati dengan satu klik.

**Perbaikan yang disarankan**
- **Hapus tombol Mark done** untuk sub-tugas yang masih punya penerima berikutnya.
- Untuk **sub-tugas terakhir** di rantai (tidak ada penerima berikutnya), ganti dengan tombol **"Submit to lecturer"**. Artinya yang "menerima" pekerjaan terakhir adalah dosen.

---

### A4. 🔴 Kondisi awal data demo sudah janggal

**Masalahnya apa**
Saat data baru di-reset:
- Sub-tugas 1 **dan** sub-tugas 2 dipegang Raka.
- Activity menampilkan "Raka completed ERD design" **dan** "Raka handed over ERD design → Nadia (pending)" sekaligus. Kalau masih pending, berarti belum selesai diterima.
- Dashboard Raka: kartu "Estafet dipegang **0**", tapi kartu "Estafet Anda" menampilkan badge **"Memegang estafet"**.

**Kenapa ini penting**
Juri yang teliti akan bingung di menit pertama demo. Data awal adalah "panggung" untuk video, jadi harus masuk akal.

**Perbaikan yang disarankan**
Gunakan satu cerita yang konsisten (sama dengan desain dan proposal):

| # | Sub-tugas | Pemegang | Status awal | Tenggat |
|---|---|---|---|---|
| 1 | Requirements analysis | Laras | Done (diterima Raka 2 Des) | 3 Des |
| 2 | ERD design | Raka | **Handover pending → Nadia** (dikirim 5 Des 09:14) | 5 Des |
| 3 | Database schema & seed data | Nadia | Waiting | 10 Des |
| 4 | API endpoints | Bima | **Overdue** (cabang paralel, tidak aktif sejak 24 Nov) | 1 Des |
| 5 | Final report & slides | Laras | Waiting | 18 Des |

- Progres awal: **1 of 5 done**.
- Raka: "Estafet dipegang 0", "Menunggu diterima 1", dan badge-nya **"Menunggu Nadia"** (bukan "Memegang estafet").
- Activity: hapus "Raka completed ERD design". Cukup "Raka handed over ERD design → Nadia · 5 Des 09:14".

Setelah Nadia accept → progres jadi **2 of 5**, dan Nadia memegang sub-tugas 3. Ceritanya jadi jelas di video.

---

### A5. 🟠 Modal serah-terima muncul lagi sendiri

**Masalahnya apa**
Setelah menutup modal Hand over lalu pindah halaman, saat membuka Group workspace lagi lewat sidebar, modal **langsung terbuka sendiri**.

**Perbaikan yang disarankan**
Reset state "modal terbuka" ke `false` setiap kali halaman dibuka atau modal ditutup. Jangan simpan status modal di localStorage.

---

### A6. 🟠 Detail sub-tugas belum punya bukti (evidence)

**Masalahnya apa**
Panel detail sub-tugas hanya menampilkan status, deskripsi, pemegang, dan tenggat. Bukti hanya bisa diisi sebagai **satu link** di modal Hand over.

**Kenapa ini penting**
Kata "evidence trail" ada di tagline landing page. Juri ingin melihat **jejak bukti**, bukan sekadar satu link.

**Perbaikan yang disarankan**
Isi panel detail sub-tugas dengan:
1. **"Diterima dari"**: bukti dan catatan dari pemegang sebelumnya (misalnya erd-v3.png, catatan Raka).
2. **"Bukti kamu"**: daftar link/file yang sudah ditambahkan, plus tombol "+ Tambah bukti" (link GitHub PR, Figma, Drive). Upload file boleh nanti; link saja cukup untuk MVP.
3. **"Catatan untuk penerima berikutnya"**: kolom teks.
4. **"Riwayat"**: daftar kejadian dengan waktu (dibuat, diterima, bukti ditambah, diserahkan).
5. Tombol **Hand over** baru aktif kalau **minimal 1 bukti** sudah ada. Tampilkan keterangan kecil kalau belum: "Tambahkan minimal 1 bukti dulu".

---

### A7. 🟠 Alur "Return with note" perlu dipastikan lengkap

**Masalahnya apa**
Form pengembalian sudah ada dan bagus. Tapi belum jelas apa yang terjadi setelah "Confirm return".

**Perbaikan yang disarankan**
Setelah Nadia mengembalikan:
- Baton kembali ke **Raka** (status Holding, label "Returned").
- Raka dapat notifikasi: "Nadia mengembalikan ERD design: *[alasan]*".
- Di Handovers milik Raka muncul kartu "Dikembalikan" berisi alasan dan tombol "Perbaiki & kirim ulang".
- Timeline mencatat kejadian ini (penting untuk dosen).
- **Alasan wajib diisi** dengan pesan error yang terlihat jelas.

---

# BAGIAN B — Hak Akses per Role 🔴

### B1. 🔴 Dosen bisa masuk halaman mahasiswa dan melakukan aksi mahasiswa

**Masalahnya apa**
- Sebagai Dr. Sari, saya membuka `/student/workspace` langsung lewat URL.
- Halaman terbuka normal dengan sidebar dosen, dan ada tombol **Hand over baton** dan **Report inactive member** yang bisa dipakai.
- Pencarian ⌘K juga menawarkan "Student Dashboard (Raka)" dan "Incoming Handovers (Nadia)" kepada dosen.

**Kenapa ini penting**
Ini kelihatan seperti celah keamanan. Juri Technical Feasibility bisa menanyakan "bagaimana kalian membatasi akses per role?"

**Perbaikan yang disarankan**
1. Buat **penjaga halaman (route guard)**:
   - Mahasiswa yang membuka `/lecturer/*` → diarahkan ke `/student` dengan pesan "Halaman ini khusus dosen".
   - Dosen yang membuka `/student/*` → diarahkan ke `/lecturer`.
2. Pencarian ⌘K hanya menampilkan halaman milik role yang aktif.
3. Untuk keperluan demo, pindah role cukup lewat **persona switcher** di Settings atau tombol di landing page.
4. Dosen tetap boleh **melihat** workspace kelompok, tapi lewat halaman khusus dosen (detail kelompok) yang sifatnya hanya-baca. Lihat Bagian D2.

---

### B2. 🟠 Reminder dosen masuk ke notifikasi dosen sendiri

**Masalahnya apa**
Dr. Sari klik **Send reminder** di Team Orion. Lonceng notifikasi **milik Dr. Sari** bertambah jadi 2 dengan isi "Reminder sent…". Tidak terlihat bahwa Bima menerima apa-apa.

**Perbaikan yang disarankan**
- Notifikasi reminder masuk ke **anggota yang dituju** (Bima, atau seluruh kelompok).
- Dosen cukup mendapat **toast** "Pengingat terkirim ke Bima", tanpa notifikasi di lonceng sendiri.
- Tombol Send reminder sebaiknya punya pilihan: **"Ke Bima saja"** atau **"Ke seluruh kelompok"**.
- Cara cek: setelah dosen kirim reminder, ganti persona ke Raka, lalu lonceng Raka harus berisi "Dr. Sari mengirim pengingat ke Team Orion".

---

### B3. 🟠 Nama pelapor terlihat oleh dosen (privasi)

**Masalahnya apa**
Di Reports inbox tertulis **"Submitted by Raka Pratama"**.

**Kenapa ini penting**
Mahasiswa akan takut melapor kalau namanya bisa bocor. Di desain, janjinya laporan bersifat anonim ke sesama anggota.

**Perbaikan yang disarankan**
Pilih salah satu dan **tulis jelas** di form laporan:
- **Opsi 1 (disarankan):** dosen boleh tahu siapa pelapornya, tapi **anggota yang dilaporkan tidak**. Di form tulis: "Hanya dosen yang melihat laporan ini. Bima hanya tahu ada laporan, bukan siapa yang melapor."
- **Opsi 2:** anonim penuh. Tampilkan "Dilaporkan oleh anggota Team Orion".

Yang penting, **janji di form dan tampilan di inbox dosen harus sama**.

---

# BAGIAN C — Data Demo Tidak Konsisten 🟠

Juri akan memperhatikan angka. Kalau angka di satu halaman berbeda dengan halaman lain, kesannya produk belum dipikirkan matang.

### C1. 🟠 Kontribusi Bima 16% padahal tidak bekerja

**Masalahnya apa**
Bima: 0 handover, sub-tugas terlambat, tidak aktif 9 hari, tapi kontribusinya **16%**. Angka ini muncul di tab Contribution, inspeksi dosen, dan PDF.

**Perbaikan yang disarankan**
- Ubah rumus kontribusi jadi sederhana dan bisa dijelaskan: **"Kontribusi = sub-tugas yang sudah diterima orang berikutnya, ditimbang dengan bobot sub-tugas."** Pekerjaan yang belum diterima tidak dihitung.
- Dengan rumus ini, Bima = **0%**.
- Tampilkan penjelasan rumus di bawah judul tab Contribution (sudah ada kalimatnya, tinggal disesuaikan) dan di PDF.
- Contoh angka awal: Laras 40%, Raka 35%, Nadia 25%, Bima 0%. Setelah Nadia accept, angkanya ikut berubah sesuai rumus.

### C2. 🟠 Progres kelompok tidak ikut berubah

**Masalahnya apa**
Setelah chain berubah menjadi 1/5, halaman course dosen tetap menampilkan Team Orion **40%**.

**Perbaikan yang disarankan**
Progres kelompok di **semua halaman** (dashboard mahasiswa, course dosen, overview, PDF) harus dihitung dari data yang sama: **jumlah sub-tugas Done ÷ total sub-tugas**. Jangan pakai angka statis.

### C3. 🟠 Nama orang berbeda dari proposal dan desain

**Masalahnya apa**
Web: Nadia **Kusuma**, Bima **Santoso**, **Larasati Dewi**. Desain dan proposal: Nadia **Putri**, Bima **Saputra**, **Laras Ayu**.

**Perbaikan yang disarankan**
Pilih satu set nama dan pakai di **web, desain, proposal, dan video**. Saran: ikuti proposal (Nadia Putri, Bima Saputra, Laras Ayu), atau ubah proposal ikut web. Yang penting sama di semua tempat.

### C4. 🟠 Kelas punya 11 kelompok, tapi daftar hanya 3

**Masalahnya apa**
Header course menulis "11 groups", tapi tabel hanya berisi Team Orion, Atlas, dan Lyra.

**Perbaikan yang disarankan**
Tampilkan **ke-11 kelompok** (8 sisanya cukup berstatus "On track" dengan data sederhana), atau ubah angkanya jadi 3. Lebih baik 11, supaya terlihat seperti kelas sungguhan dan filter status ada gunanya.

### C5. 🟠 KPI dosen membingungkan

**Masalahnya apa**
"Groups on track **17 / 20**" adalah gabungan 2 mata kuliah, sementara "Needs attention" hanya dari IF2240. "Stalled 3" juga mencampur kelompok stalled dan overdue.

**Perbaikan yang disarankan**
- Pisahkan jelas: **On track**, **Stalled** (tidak ada serah-terima X hari), **Overdue** (ada sub-tugas lewat tenggat).
- Beri keterangan kecil "di semua mata kuliah" kalau memang gabungan.
- Pastikan jumlahnya cocok: on track + stalled + overdue = total kelompok.

### C6. 🟠 Activity mahasiswa menampilkan kelompok lain

**Masalahnya apa**
Di dashboard Raka muncul "Putri Ananda handed over Normalization proof → Kevin Tan · Team Lyra". Raka bukan anggota Team Lyra.

**Perbaikan yang disarankan**
Feed aktivitas mahasiswa hanya menampilkan kejadian dari **kelompok miliknya**. Aktivitas semua kelompok hanya boleh terlihat oleh dosen.

### C7. 🟡 Tugas baru masuk ke "Recent handovers"

**Masalahnya apa**
Setelah dosen membuat tugas baru, muncul "Dr. Sari published assignment Midterm Relay Project" di kotak **Recent handovers**.

**Perbaikan yang disarankan**
Ganti judul kotak jadi **"Recent activity"**, atau pisahkan: kotak serah-terima hanya berisi serah-terima.

### C8. 🟡 Kode mata kuliah berbeda dari desain

Web: Software Engineering **SE3101**. Desain: **IF2250**. Samakan.

---

# BAGIAN D — Fitur Dosen yang Kurang 🟠

### D1. 🟠 Menu "Assignments" langsung membuka form "buat baru"

**Masalahnya apa**
- Klik menu Assignments → langsung masuk wizard **New group assignment**.
- Membuka `/lecturer/assignments` lewat URL → **404 "This baton got lost"**.
- Tidak ada halaman untuk melihat **semua tugas** dan **semua kelompok** sekaligus.

**Kenapa ini penting**
Di video, adegan dosen yang paling kuat adalah: "dosen melihat 11 kelompok sekaligus, langsung tahu mana yang macet". Halaman ini belum ada.

**Perbaikan yang disarankan**
Buat halaman **Assignments (daftar)** di `/lecturer/assignments`:
1. Daftar tugas: judul, mata kuliah, tenggat, ringkasan status kelompok (misalnya "8 on track · 2 stalled · 1 overdue"), jumlah laporan terbuka.
2. Klik satu tugas → **Assignment overview** berisi **tabel semua kelompok**:
   - Kolom: nama kelompok, anggota, rantai mini, pemegang saat ini, serah-terima terakhir, status, laporan.
   - Filter: All / On track / Stalled / Overdue / Ada laporan.
   - Klik baris → detail kelompok (D2).
3. Tombol **"+ New group assignment"** ada di pojok kanan atas halaman daftar, bukan sebagai menu.

### D2. 🟠 Detail kelompok untuk dosen terlalu sedikit

**Masalahnya apa**
Panel "Lecturer inspection" hanya menampilkan rantai baton dan persentase kontribusi. Tombol **"View"** di Needs attention malah membuka halaman course, bukan kelompoknya.

**Kenapa ini penting**
Nilai jual utama untuk dosen di proposal adalah **"pengganti lembar kontribusi manual"**. Dosen perlu bukti yang bisa dibaca, bukan sekadar persen.

**Perbaikan yang disarankan**
Buat halaman penuh **Detail kelompok** (`/lecturer/groups/team-orion`) berisi:
1. **Rantai baton** (hanya-baca), sub-tugas terlambat diberi tanda.
2. **Tabel kontribusi**: anggota, % kontribusi, sub-tugas diterima, serah-terima tepat waktu, jumlah dikembalikan, aktivitas terakhir.
3. **Timeline lengkap**: semua kejadian (dibuat, diserahkan, diterima, dikembalikan, terlambat, pengingat), bisa difilter per anggota.
4. **Laporan terbuka** (kalau ada) di panel kanan, dengan tombol:
   - Kirim pengingat ke Bima
   - **Pindahkan sub-tugas** ke anggota lain (reassign)
   - Tandai sudah ditangani
5. Tombol **Export PDF** dan **Send reminder** di atas.
6. Catatan kecil: "Dosen tidak bisa mengubah bukti yang diunggah mahasiswa."

Tombol **"View"** di dashboard dan **"Inspect"** di course page diarahkan ke halaman ini.

### D3. 🟠 Reports inbox belum lengkap

**Masalahnya apa**
Kartu laporan hanya berisi nama yang dilaporkan, pelapor, satu kalimat, tombol "Mark resolved" dan "Send warning nudge".

**Perbaikan yang disarankan**
Tambahkan:
- **Fakta otomatis**: sedang memegang apa, terlambat berapa hari, aktivitas terakhir kapan.
- **Log aktivitas** anggota yang dilaporkan (diambil otomatis dari timeline).
- Tombol **Buka kelompok** dan **Pindahkan sub-tugas**.
- Kolom **Catatan pribadi dosen**.
- Tab **Open / Handled**. Laporan yang sudah ditangani pindah ke tab Handled, tidak hilang.
- Ganti nama tombol "Send warning nudge" jadi **"Kirim pengingat"** supaya konsisten.

### D4. 🟠 Wizard tugas baru tidak punya validasi

**Masalahnya apa**
- Judul kosong tetap bisa lanjut ke step 2 dan dipublikasikan.
- Setelah publish, judulnya otomatis jadi **"Midterm Relay Project"** (bukan isian dosen).
- Setelah publish, dosen dikembalikan ke dashboard, bukan ke tugas yang baru dibuat.

**Perbaikan yang disarankan**
1. **Judul wajib diisi**. Tampilkan pesan merah di bawah kolom: "Judul tugas wajib diisi".
2. **Tanggal tenggat** tidak boleh di masa lalu.
3. Yang dipublikasikan harus **persis sesuai isian** dosen.
4. Setelah publish → arahkan ke **Assignment overview** tugas tersebut, dengan toast "Tugas dipublikasikan ke 11 kelompok".
5. Step 2 sebaiknya menampilkan **pratinjau kelompok** (siapa masuk kelompok mana).
6. Step 3 tambahkan aturan inti yang terkunci: **"Penerima wajib menerima serah-terima"** (selalu aktif, tidak bisa dimatikan) dan **"Mahasiswa boleh melaporkan anggota tidak aktif"**.

### D5. 🟡 Form "Create a course" terlalu sederhana

**Perbaikan yang disarankan**
- Tambahkan kolom **Semester** (misalnya Ganjil 2026/2027).
- Setelah dibuat, tampilkan **kode kelas** besar (misalnya DB24X7) dengan tombol **Salin kode** dan **Salin link undangan**. Ini penting karena mahasiswa bergabung lewat kode.
- Validasi: nama dan kode wajib diisi.

---

# BAGIAN E — Fitur Mahasiswa yang Kurang 🟠

### E1. 🟠 Form "Report inactive member" terlalu sederhana

**Masalahnya apa**
Isinya hanya dropdown anggota + kolom alasan.

**Perbaikan yang disarankan**
1. Setelah memilih anggota, tampilkan **fakta otomatis**: "Memegang API endpoints · terlambat 4 hari · aktivitas terakhir 24 Nov".
2. Pilihan alasan (centang): Tidak ada progres · Tidak membalas chat · Tidak datang rapat · Lainnya.
3. Detail **minimal 30 karakter**, dengan penghitung karakter.
4. Kotak **"Akan dilampirkan otomatis: log aktivitas Bima"**.
5. Catatan privasi yang jelas (lihat B3).
6. Daftar anggota hanya berisi teman sekelompok, **bukan diri sendiri**.

### E2. 🟠 Dashboard mahasiswa belum sesuai kondisi user

**Perbaikan yang disarankan**
- Kartu **"Estafet Anda"** menyesuaikan kondisi:
  - Sedang memegang → "Kamu memegang: *SQL views* · tenggat 10 Des" + tombol **Buka tugas**.
  - Menunggu diterima → "Menunggu Nadia menerima *ERD design*" + tombol **Ingatkan Nadia**.
  - Ada serah-terima masuk → "Raka mengirim *ERD design* ke kamu" + tombol **Tinjau**.
  - Tidak ada apa-apa → "Belum giliran kamu. Berikutnya: *Final report* setelah Nadia."
- Angka di kartu KPI harus cocok dengan kartu Estafet Anda (lihat A4).

### E3. 🟡 "Join a course" perlu dicek

Pastikan:
- Kode benar → muncul pratinjau mata kuliah, lalu tombol Gabung.
- Kode salah → pesan "Kode tidak ditemukan, cek ke dosen".
- Setelah gabung → mata kuliah muncul di My courses.

---

# BAGIAN F — Bahasa EN / ID 🟠

### F1. 🟠 Mode Bahasa Indonesia baru diterjemahkan sebagian

**Masalahnya apa**
Saat memilih **ID**, yang berubah hanya **sidebar** dan **kartu KPI** dashboard. Yang masih bahasa Inggris:
- Dashboard: "Activity", kolom "Group / Course / Assignment / Progress / Action", "Open workspace", "Open", "steps".
- Seluruh halaman **Handovers** ("Incoming handovers", "No pending handovers for you", "Waiting on teammates").
- Seluruh halaman **Group workspace** (Relay chain, Sub-tasks, Contribution, Activity, status, tombol).
- Halaman **My courses**, **Thesis**, **Settings**.
- Semua **modal** (Hand over, Report, Return).
- Semua **toast** ("Switched active user…", "Accepted baton…").
- Seluruh halaman **dosen**.
- **Landing page**.

**Kenapa ini penting**
Fitur dua bahasa termasuk yang kalian janjikan. Juri yang mencoba tombol ID akan langsung melihat halaman campur bahasa.

**Perbaikan yang disarankan**
1. Kumpulkan **semua teks** ke satu file kamus (misalnya `en.json` dan `id.json`). Jangan ada teks yang ditulis langsung di komponen.
2. Format tanggal mengikuti bahasa: EN "5 Dec 2026", ID "5 Des 2026".
3. Istilah yang disarankan (pakai konsisten):

| English | Indonesia |
|---|---|
| Baton / Relay chain | Estafet / Rantai estafet |
| Hand over baton | Serahkan estafet |
| Accept baton | Terima estafet |
| Return with note | Kembalikan dengan catatan |
| Holding | Dipegang |
| Waiting | Menunggu |
| Handover pending | Menunggu diterima |
| Done | Selesai |
| Overdue | Terlambat |
| Returned | Dikembalikan |
| Sub-tasks | Sub-tugas |
| Contribution | Kontribusi |
| Activity | Aktivitas |
| Report inactive member | Laporkan anggota tidak aktif |
| Send reminder | Kirim pengingat |
| Group workspace | Ruang kelompok |
| Demo data | Data demo |

4. Cara cek: pilih ID, buka **setiap halaman dan setiap modal**. Tidak boleh ada kata bahasa Inggris tersisa, kecuali nama produk dan nama file.

---

# BAGIAN G — Tampilan & Kenyamanan 🟡

### G1. 🟡 Sidebar ikut ter-scroll di dashboard
Saat dashboard di-scroll ke bawah, sidebar ikut naik dan tulisan "Beranda" tertimpa top bar. Sidebar sebaiknya **diam di tempat** (sticky/fixed) dan hanya konten kanan yang ter-scroll.

### G2. 🟡 Pesan error memakai tooltip bawaan browser
Contoh: "Please fill out this field" (bahasa Inggris, gaya browser). Ganti dengan **pesan merah kecil di bawah kolom**, yang ikut berubah bahasa.

### G3. 🟡 Data demo bisa rusak kalau juri mengacak-acak
Data tersimpan di localStorage. Kalau juri mencoba banyak hal, kondisi berikutnya sudah berantakan.

**Saran:**
- Tombol kecil **"Reset demo"** di top bar (di samping label "Demo data").
- Atau **reset otomatis** setiap kali tombol demo di landing page diklik.

### G4. 🟡 Landing page perlu sedikit penjelasan
- Tombol "Demo Incoming Handover (Nadia)" kurang jelas untuk orang baru. Ubah jadi **"Coba sebagai Nadia — terima estafet"** atau beri keterangan kecil di bawahnya.
- Tambahkan bagian singkat **"Cara kerja"** (4 langkah) dan **"Yang kami dengar di lapangan"** (kutipan asli wawancara ITB, beri tanda "diterjemahkan").
- Tambahkan bagian **Scope**: "Tersedia sekarang: tugas kelompok · Berikutnya: bimbingan TA".

### G5. 🟡 Tampilan di HP belum dicek
Belum saya tes. Minimal pastikan landing page, dashboard mahasiswa, dan halaman Handovers rapi di lebar 390px (sidebar berubah jadi menu bawah atau tombol menu).

### G6. 🟡 Aksesibilitas dasar
- Semua tombol ikon (lonceng, tema, pencarian, tutup) punya label yang bisa dibaca screen reader.
- Status jangan hanya dibedakan warna. Sudah ada teks, pertahankan.
- Bisa dipakai dengan keyboard (Tab, Enter, Esc). Esc sudah berfungsi menutup modal, bagus.

---

# BAGIAN H — Yang Sudah Bagus (Pertahankan) ✅

- **Tampilan** tenang, rapi, monokrom + amber, tidak terasa "AI slop". Tema gelap dan terang sama-sama bagus.
- **Tombol demo per role** di landing page dan **persona switcher** di Settings sangat memudahkan juri.
- Alur **Nadia menerima / mengembalikan** dengan kolom catatan sudah terasa nyata.
- **Toast** konfirmasi sudah ada di banyak aksi.
- Label **"Demo data"** dan halaman **Thesis "Phase 2 · Coming soon"** sudah sesuai aturan handbook.
- **Export PDF** dengan pratinjau sudah berfungsi.
- **Pencarian ⌘K** dan halaman **404 "This baton got lost"** memberi kesan produk yang matang.

---

# BAGIAN I — Urutan Kerja yang Disarankan

Deadline semifinal: **Senin 30 Nov 2026, 23:59 WIB**. Fokus ke yang terlihat di video dulu.

### Tahap 1 — Wajib sebelum rekam video (± 3–4 jam)
| No | Pekerjaan | Bagian |
|---|---|---|
| 1 | Rapikan data awal demo (cerita Raka → Nadia, nama, angka) | A4, C1, C3 |
| 2 | Perbaiki logika Accept dan Return | A1, A7 |
| 3 | Batasi tombol Hand over hanya untuk pemegang, kunci penerima | A2 |
| 4 | Hapus "Mark done" | A3 |
| 5 | Progres dihitung otomatis di semua halaman | C2 |

### Tahap 2 — Untuk adegan dosen di video (± 3–4 jam)
| No | Pekerjaan | Bagian |
|---|---|---|
| 6 | Halaman Assignments (daftar + overview 11 kelompok) | D1, C4 |
| 7 | Halaman detail kelompok (timeline, kontribusi, laporan) | D2 |
| 8 | Reminder ke anggota yang benar, laporan dengan privasi jelas | B2, B3, D3 |

### Tahap 3 — Kalau masih ada waktu
| No | Pekerjaan | Bagian |
|---|---|---|
| 9 | Route guard per role | B1 |
| 10 | Bukti di detail sub-tugas | A6 |
| 11 | Terjemahan ID lengkap | F1 |
| 12 | Validasi wizard & form laporan | D4, E1 |
| 13 | Rapi-rapi tampilan | G1–G6 |

### Tahap 4 — Setelah semifinal (persiapan Final 19 Des)
- Backend nyata (Supabase): login, database, realtime untuk serah-terima antar 2 browser.
- Notifikasi email untuk serah-terima dan pengingat.
- Tautan bukti GitHub commit.
- Mulai fase 2: bimbingan TA dengan tautan persetujuan dosen tanpa login.

---

# BAGIAN J — Skenario Tes Ulang (Checklist)

Jalankan ini setelah perbaikan. Reset data dulu sebelum mulai.

**Skenario 1 — Alur serah-terima (inti video)**
- [ ] Raka: dashboard menunjukkan "Menunggu Nadia menerima ERD design". Progres 1/5.
- [ ] Raka: tidak ada tombol Hand over di sub-tugas milik orang lain.
- [ ] Nadia: Handovers berisi 1 serah-terima dari Raka, dengan bukti dan catatan.
- [ ] Nadia klik Accept: sub-tugas 2 tetap Done, sub-tugas 3 jadi Holding (Nadia), progres 2/5.
- [ ] Raka mendapat notifikasi "Nadia menerima ERD design".
- [ ] Nadia: tombol Hand over hanya ada di SQL views / schema, dan penerimanya otomatis orang berikutnya.
- [ ] Hand over tidak bisa tanpa bukti dan catatan.

**Skenario 2 — Pengembalian**
- [ ] Nadia klik Return dengan alasan kosong: muncul error.
- [ ] Nadia mengisi alasan dan mengembalikan: baton kembali ke Raka, Raka dapat notifikasi berisi alasan.

**Skenario 3 — Dosen**
- [ ] Dashboard: angka KPI cocok dengan isi tabel.
- [ ] Assignments: muncul daftar tugas, klik tugas → 11 kelompok dengan filter.
- [ ] Klik Team Orion: timeline lengkap, Bima 0%, laporan terbuka.
- [ ] Send reminder ke Bima: lonceng **Bima** bertambah, bukan lonceng dosen.
- [ ] Export PDF: angka sama dengan halaman.
- [ ] Wizard: judul kosong tidak bisa lanjut, hasil publish sesuai isian.

**Skenario 4 — Hak akses**
- [ ] Mahasiswa membuka `/lecturer`: diarahkan kembali.
- [ ] Dosen membuka `/student/workspace`: diarahkan kembali.

**Skenario 5 — Bahasa & tema**
- [ ] Mode ID: semua halaman dan modal berbahasa Indonesia, tanggal "5 Des 2026".
- [ ] Tema terang dan gelap: semua halaman terbaca jelas.

**Skenario 6 — Konsistensi dengan proposal & video**
- [ ] Nama orang, judul tugas, tanggal, dan persentase sama dengan yang ditulis di proposal.
- [ ] Fitur yang ditandai "Selesai" di tabel progres proposal benar-benar berfungsi di web.
