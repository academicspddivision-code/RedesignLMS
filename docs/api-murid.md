# API halaman murid (Materi & Tugas)

Semua di bawah `/api/v1`, memakai cookie sesi + header `X-CSRF-TOKEN` (lihat `src/lib/api.js`).
Rute 1–5 hanya untuk murid (role 3) yang terdaftar di kursusnya: selain itu 403, id tidak ada 404, input salah 422 `{message, errors}`.

| # | Endpoint | Isi permintaan |
|---|---|---|
| 1 | `GET /courses` | – |
| 2 | `GET /courses/{id}/overview` | – |
| 3 | `GET /courses/{id}/curriculum` | – |
| 4 | `PATCH /materials/{id}/progress` (alias `/modules/{id}/progress`) | `{"completed": true}` |
| 5 | `POST /assignments/{id}/submissions` | tugas: multipart `file?`, `link?`, `notes?`; kuis: `{"answers": {"1": 2}}` |
| 6 | `POST /facilitator/classes/{courseId}/meetings/{meetingId}/materials` | Admin / Fasilitator pemilik kelas, multipart `judul`, `tipe` (`file`, `link`, `teks`), `file` / `url` / `teks`, `catatan?` |
| 7 | `GET` / `POST /classes/{id}/materials` | seperti 6; `meeting_id?` kosong = materi umum |

## Overview

```json
{ "id": 1, "title": "…", "description": "…", "mentor": "…", "category": "…", "program": "…", "level": "…",
  "has_certificate": false,
  "documents": [{ "label": "RPP", "kind": "drive", "name": "RPP", "file_url": "…", "embed_url": "…" }],
  "meetings": [{ "id": 9, "number": 1, "title": "…", "description": "…", "date": "28 Des 2026", "goal": "…" }] }
```

`documents` kosong: tombol "Buka RPP / Silabus" menampilkan toast.

## Curriculum

```json
{ "course_id": 1,
  "progress": { "completed": 0, "total": 1, "percent": 0 },
  "meetings": [{ "id": 9, "number": 1, "title": "Pengenalan Algoritma", "date": "28 Des 2026",
    "materials": [{ "id": 5, "title": "…", "type": "slide", "description": "…", "html": "<p>Bahan bacaan</p>",
      "completed": false, "completed_at": null, "attachments": [{ "name": "…", "url": "…" }],
      "parts": [{ "kind": "slide", "name": "pertemuan-1.pptx", "file_url": "/storage/…pptx", "embed_url": null,
        "status": "ready", "pdf_url": null,
        "slides": [{ "index": 1, "image_url": "/storage/…/slide-1.jpg", "title": "…", "text": ["…"], "notes": null }] }] }],
    "assignments": [{ "id": 3, "meeting_id": 9, "meeting_number": 1, "title": "…", "description": "…", "type": "tugas",
      "deadline": "2027-01-04T23:59:00+07:00", "overdue": false, "file_url": null, "status": "belum",
      "questions": null, "submission": null }],
    "attachments": [] }],
  "project": null }
```

- `parts[].kind`: `slide`, `pdf`, `video`, `image`, `file`, `drive`, `youtube`, `zoom`, `link`. Hanya `slide` punya `status`, `slides`, `pdf_url`.
- `assignments[].status`: `belum`, `dikumpulkan`, `dinilai`.
- `questions` (kuis pilihan ganda): `[{id, text, options[]}]`, tanpa kunci. Setelah dikirim, `submission.answers` = `[{question_id, answer, correct, explanation}]`.
- `submission`: `{id, file_url, file_name, link, notes, score, feedback, submitted_at, answers}`.
- `{"id": 0, "title": "Materi Umum"}`: materi yang tidak terikat pertemuan.

## Slide

| `status` | Arti | Yang tampil |
|---|---|---|
| `processing` | sedang dikonversi | teks slide + "Slide sedang diproses", dicek ulang tiap 4 detik |
| `ready` | selesai | `slides[].image_url`; bila tidak ada gambar, `pdf_url` |
| `text` | konversi gagal atau tidak ada mesin | teks slide |
| `failed` | tidak ada yang bisa ditampilkan (mis. `.ppt` lama tanpa mesin) | pesan + tombol unduh |

File asli selalu bisa diunduh lewat `file_url`. `processing` yang lebih dari 10 menit dianggap gagal.

Konversi berjalan setelah unggah lewat `php artisan slides:convert {lesson}`; `--all` untuk materi yang sudah ada.
Pengaturan di `config/slides.php`: `SLIDES_ENGINE` (`auto`, `libreoffice`, `powerpoint`, `none`), `SLIDES_RUN` (`background`, `queue`),
`SOFFICE_PATH`, `PDFTOPPM_PATH`, `SLIDES_TIMEOUT`. Di server Linux pasang LibreOffice dan `poppler-utils`; tanpa poppler hasilnya PDF.

## Progress dan pengumpulan

- Progress membalas `{ok, material_id, completed, completed_at, progress}`; `progress` langsung dipakai untuk Total Progress.
- Pengumpulan membalas 201 `{ok, message, data}`; `data` = satu objek `assignments[]` yang baru.
- Tugas boleh dikirim ulang (mengganti yang lama). File maks. 10 MB: SB3, ZIP, PDF, Word, PowerPoint, Excel, PNG, JPG.
- Kuis pilihan ganda hanya sekali; pengiriman kedua 409.
- Materi dari mentor/admin: dokumen maks. 10 MB, video MP4/WebM maks. 50 MB.

## Contoh Pertemuan 1

- Tanpa server: `/app/materi-tugas?demo=1` (`src/lib/demoPertemuan.js`).
- Dengan database: `php artisan db:seed --class=DemoPertemuanSeeder`.
