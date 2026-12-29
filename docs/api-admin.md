# API Admin, PIC Sekolah, Scratch, rapor, dan sertifikat

Semua di bawah `/api/v1`, memakai cookie sesi + header `X-CSRF-TOKEN` (lihat `src/lib/api.js`).
Balasan berhasil memuat `message`. Balasan gagal: 403 bukan haknya, 404 id tidak ada, 409 bentrok (sudah ada, kuota penuh, kursus tidak aktif), 422 `{message, errors}`, 423 terkunci (rapor sudah terbit).

## Kursus dan peserta (Admin)

| Endpoint | Isi permintaan |
|---|---|
| `GET /admin/kursus/{id}/detail` | – |
| `PUT /admin/kursus/{id}/dokumen` | link silabus dan RPP |
| `GET /admin/kursus/{id}/peserta` | – |
| `GET /admin/kursus/{id}/kandidat` | `q`, `sekolah_id`, `page`; hanya siswa yang belum terdaftar |
| `POST /admin/kursus/{id}/peserta` | `{user_ids: [1, 2]}` |
| `POST /admin/kursus/{id}/peserta/baru` | `name`, `nis?`, `email?`, `password?`, `sekolah_id?`, `jenjang_id?`, `kelas_id?`, `paksa?` |
| `PUT` / `DELETE /admin/kursus/{id}/peserta/{user}` | status dan data siswa |
| `GET /admin/pengajuan-peserta`, `POST …/proses` | setujui atau tolak pengajuan PIC |

- Kuota diperiksa di dalam transaksi, jadi dua admin yang menambah bersamaan tidak melewati batas. Kuota 0 berarti tanpa batas.
- `peserta/baru` menjawab 409 dengan `code: "kembar"` bila ada nama yang sama di sekolah itu. Kirim lagi dengan `paksa: true` untuk tetap membuat.
- NIS unik per sekolah.

## Akun Scratch

| Endpoint | Isi permintaan |
|---|---|
| `GET /admin/scratch-akun` | `q`, `status` (`stok`, `terpakai`), `page` |
| `POST /admin/scratch-akun` | `{username, password}` |
| `POST /admin/scratch-akun/impor` | multipart `file` (CSV/Excel) atau `teks`; kolom username, password, siswa |
| `GET /admin/scratch-akun/{id}/password` | – |
| `DELETE /admin/scratch-akun/{id}` | hanya akun yang tidak dipakai |
| `PUT /admin/siswa/{user}/scratch` | `{mode: "stok", akun_id}` atau `{mode: "manual", username, password?}` |
| `GET /peserta/scratch` | akun milik murid yang login |

Password dienkripsi dengan `APP_KEY`. Jika `APP_KEY` diganti, password lama tidak bisa dibaca lagi.

## PIC Sekolah (hanya siswa sekolahnya sendiri)

| Endpoint | Isi permintaan |
|---|---|
| `GET /sekolah/kursus` | – |
| `GET /sekolah/kursus/{id}/peserta` | – |
| `GET /sekolah/kursus/{id}/kandidat` | `q`, `page` |
| `POST /sekolah/kursus/{id}/pengajuan` | `{user_ids, catatan?}` |
| `DELETE /sekolah/pengajuan/{id}` | hanya yang masih menunggu |
| `PUT /sekolah/peserta/{user}/scratch` | `{username, password?}`; PIC tidak bisa membaca password |

`LMS_PIC_AUTO_ENROLL=true` membuat siswa langsung terdaftar tanpa persetujuan Admin.

## Jumlah baris per halaman

Semua daftar berhalaman mengembalikan 8 baris (`App\Support\Tabel::PER_HALAMAN`). Frontend memakai angka yang sama
di `src/components/Halaman.jsx`; ubah keduanya bersamaan.

## Absensi dan nilai

| Endpoint | Isi permintaan |
|---|---|
| `GET /admin/r/absensi`, `GET /admin/absensi/export` | nama, rentang tanggal, status, jenis, peran, kursus, sekolah |
| `GET /admin/absensi/{id}` | – ; satu catatan absensi: check-in, lokasi, foto, jadwal, ringkasan pertemuan, dan rekap orangnya |
| `GET /admin/rekap-absensi/orang` | `peran` (`siswa`, `mentor`), `q`, `sekolah_id`, `course_id`, `dari`, `sampai`, `page`; satu baris per orang |
| `GET /admin/rekap-absensi/orang/{user}` | – ; jumlah per status, per kursus/kegiatan, dan `belum` (pertemuan lewat yang belum diabsen fasilitator) |
| `GET /admin/rekap-absensi/orang/{user}/riwayat` | `course_id`, `status`, `jenis`, `dari`, `sampai`, `page` |
| `GET /admin/laporan-nilai/{kursus}` | – |
| `PUT /admin/laporan-nilai/{kursus}/nilai-massal` | `{nilai: [{peserta_id, meeting_id, creativity_score, design_score, program_score}]}` |
| `GET /admin/laporan-nilai/{kursus}/excel`, `…/pdf` | – |

Nilai 0–100 atau `null` (belum dinilai). Rata-rata dihitung dari nilai yang terisi.

## Rapor

| Endpoint | Isi permintaan |
|---|---|
| `GET` / `PUT /admin/eraport/batch/{id}/entry/{entry}` | isi manual satu siswa |
| `POST …/entry/{entry}/otomatis` | kembali ke rekap otomatis |
| `GET …/entry/{entry}/preview` | PDF pratinjau |
| `GET` / `POST` / `DELETE …/entry/{entry}/lampiran` | PDF rapor, multipart `file` |
| `GET …/impor/contoh` | template CSV berisi peserta batch |
| `POST …/impor` | multipart `file` (CSV/Excel), `simpan` 0/1, `lewati` 0/1 |
| `POST …/publish` | `{abaikan_absensi?: true}` |

Impor dengan `simpan=0` hanya memeriksa: `{baris: [{no, nama, data, error, info}], siap, salah}`. Setiap baris dicocokkan dengan ID/NIS, nama, sekolah, NPSN, jenjang, kelas, dan semester. Sel kosong tidak mengubah nilai lama. Nilai di dalam PDF tidak dibaca.

## Sertifikat

| Endpoint | Isi permintaan |
|---|---|
| `GET /admin/sertifikat`, `…/opsi`, `…/kandidat` | daftar, pilihan formulir, calon penerima |
| `POST /admin/sertifikat/terbitkan` | `course_id` atau `activities_id`, `user_ids`, `template_id?`, `judul?`, `tanggal_terbit`, `penandatangan`, `jabatan_penandatangan?`, `khusus?` (nama/kode per siswa) |
| `PUT /admin/sertifikat/{id}`, `POST …/cabut`, `POST …/terbit-ulang` | – |
| `GET /admin/sertifikat/contoh` | PDF contoh sebelum terbit |
| `GET` / `POST /admin/sertifikat/template` | multipart `nama`, `background` (JPG/PNG), `fields` (JSON), `aktif` |
| `POST` / `DELETE /admin/sertifikat/template/{id}` | ubah / hapus; yang sudah dipakai tidak bisa dihapus |
| `GET /peserta/sertifikat`, `…/{id}/file` | milik murid yang login |
| `GET /sertifikat/verify/{token}` | publik, tujuan kode QR |

Elemen template: `{id, jenis: "teks" | "qr", teks, x, y, w, ukuran, warna, rata, tebal, spasi, sebaris}`. `x`, `y`, `w` dalam persen halaman, `ukuran` dan `spasi` dalam pt.
Isian yang tersedia: `{{nama_siswa}}`, `{{kode_sertifikat}}`, `{{kursus}}`, `{{tanggal}}`, `{{periode}}`, `{{sekolah}}`, `{{penandatangan}}`, `{{jabatan}}`.

## Database

Migrasi `2026_12_29_100000_create_enrollment_scratch_certificate_tables` hanya menambah:

- tabel `enrollment_requests` (pengajuan PIC) dan `certificate_templates`;
- kolom `certificates.template_id`, `projects.link_scratch`, `users.nis`, `sekolah.npsn`, `eraport_entries.lampiran_path` dan `lampiran_nama`;
- `student_scratch_credentials.user_id` boleh kosong (akun stok) dan password dienkripsi.
