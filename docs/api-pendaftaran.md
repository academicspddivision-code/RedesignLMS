# Kontrak API Pendaftaran Akun

Dipakai oleh halaman `/app/signup` (`src/pages/SignUp.jsx`). Dokumen ini untuk pengembang backend Laravel.
Kedua endpoint bersifat publik (tanpa login) dan berada di bawah `/api/v1`.

## Peran

| Pilihan di halaman | Nilai `role` | Dashboard setelah login |
| --- | --- | --- |
| Mentor | `guru` | Guru / Fasilitator |
| Murid | `siswa` | Siswa |
| PIC Sekolah | `sekolah` | Sekolah |

Backend harus menolak nilai `role` selain ketiganya, terutama `admin`.

## GET /api/v1/register/options

Mengisi pilihan sekolah, jenjang, dan kelas.

```json
{
  "sekolah": [{ "id": 1, "nama": "SD Contoh", "jenjangId": 1 }],
  "jenjang": [{ "id": 1, "nama": "SD" }],
  "kelas": [{ "id": 1, "nama": "Kelas 1", "jenjangId": 1 }]
}
```

`sekolah[].jenjangId` boleh `null`.

## POST /api/v1/register

Permintaan memakai sesi Laravel dan header `X-CSRF-TOKEN`. Token diambil dari field `csrf` pada `GET /api/v1/me`,
jadi endpoint itu harus mengembalikan `csrf` juga untuk pengunjung yang belum login.

### Field semua peran

| Field | Wajib | Aturan |
| --- | --- | --- |
| `role` | ya | `guru`, `siswa`, atau `sekolah` |
| `name` | ya | minimal 3 karakter |
| `email` | ya | format email, unik |
| `noWhatsapp` | ya | `^(\+62\|62\|0)8[0-9]{7,12}$` |
| `password` | ya | minimal 8 karakter, ada huruf dan angka |
| `password_confirmation` | ya | sama dengan `password` |

### Field tambahan per peran

| Peran | Field | Wajib | Keterangan |
| --- | --- | --- | --- |
| `siswa` | `sekolahId` | salah satu | id sekolah dari daftar |
| `siswa` | `asalSekolah` | salah satu | teks, dikirim bila sekolah tidak ada di daftar |
| `siswa` | `jenjangId` | ya | id jenjang |
| `siswa` | `kelasId` | tidak | id kelas pada jenjang tersebut |
| `guru` | `bidangPengajaran` | ya | teks |
| `guru` | `instansi` | tidak | teks |
| `sekolah` | `namaSekolah` | ya | teks |
| `sekolah` | `jenjangId` | ya | id jenjang |
| `sekolah` | `jabatan` | tidak | teks |
| `sekolah` | `alamatSekolah` | tidak | teks |

Field opsional yang kosong tidak dikirim.

### Berhasil (201)

```json
{ "message": "Pendaftaran berhasil.", "user": { "email": "nama@email.com", "role": "siswa" } }
```

### Validasi gagal (422)

Format standar Laravel. Nama key harus sama dengan nama field di atas agar pesan muncul di kolom yang tepat.

```json
{ "message": "Data tidak valid.", "errors": { "email": ["Email sudah terdaftar."] } }
```

## Yang harus dilakukan backend

- Simpan password dalam bentuk hash.
- Buat akun dengan `approval_status = pending`.
- Tolak login selama akun belum disetujui, dengan `message` yang menjelaskan alasannya.
- Batasi jumlah permintaan (throttle) pada `POST /register`.
- Tampilkan pendaftar di `GET /api/v1/admin/pendaftar`, yang dipakai halaman admin Persetujuan Akun
  (`src/pages/PersetujuanAkun.jsx`) untuk menyetujui atau menolak akun.

## Lupa password

Dipakai oleh `/app/lupa-password` dan `/app/reset-password`. Publik, masing-masing dibatasi 6 permintaan per menit.

- `POST /api/v1/forgot-password`: `{ "email" }`. Mengirim tautan `/app/reset-password?token=...&email=...` ke email.
  Jawabannya sama untuk email yang terdaftar maupun tidak. `503` bila email gagal dikirim.
- `POST /api/v1/reset-password`: `{ "token", "email", "password", "password_confirmation" }`.
  `422` dengan `errors.token` bila tautan salah, sudah dipakai, atau kedaluwarsa.

## Verifikasi email

Dipakai oleh `/app/verifikasi-email`, yang terbuka saat akun yang belum terverifikasi login.

- `POST /api/v1/email/verification-notification`: perlu login, dibatasi 6 per menit. Mengirim tautan verifikasi (berlaku 60 menit).
  `verified: true` bila akun sudah terverifikasi, `422` bila email akun bukan email asli, `503` bila gagal dikirim.
- `GET /verify-email/{id}/{hash}`: tautan di email, tidak perlu login. Menuju `/app/dashboard` bila sudah login,
  `/app/login?verifikasi=ok` bila belum, atau `/app/verifikasi-email?tautan=tidak-berlaku` bila salah atau kedaluwarsa.

`GET /login`, `/verify-email`, `/forgot-password`, dan `/reset-password/{token}` dialihkan ke halaman `/app/...` selama `LMS_SPA_DEFAULT=true`.
