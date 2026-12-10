# Referensi Teknis

Modul dokumen hukum menerbitkan Markdown berversi dan mencatat persetujuan tegas setiap akun atas kumpulan dokumen terbit terbaru. Integrasinya mencakup pendaftaran, penegakan persetujuan saat masuk, halaman hukum publik, dan laporan administrator.

## Antarmuka

Halaman Composer publik adalah `/terms-of-service`, `/privacy-policy`, dan `/eula`, dengan slug tetap `terms-of-service`, `privacy-policy`, dan `eula`. Rute HTTP berakar di `/api/v1/modules/terms-of-service`:

| Metode dan akhiran          | Akses dan hasil                                                                     |
| --------------------------- | ----------------------------------------------------------------------------------- |
| `GET /public`               | Indeks publik yang hanya memuat dokumen terbit.                                     |
| `GET /public/:slug`         | Markdown terbaru untuk publik; `404 not_published` bila tidak ada.                  |
| `GET /documents`            | Indeks dokumen terbaru untuk administrator.                                         |
| `PUT /documents/:slug`      | Penerbitan administrator dengan `{markdown}` tidak kosong, maksimal 1 000 000 byte. |
| `GET /consent`              | Status persetujuan akun yang masuk.                                                 |
| `POST /consent`             | Persetujuan `{accepted: true, versions: {slug: hash}}`.                             |
| `GET /consent-report/:slug` | Laporan kepatuhan akun untuk administrator.                                         |
| `GET /consent-diff/:slug`   | Perbandingan versi yang disetujui akun dengan versi terbaru.                        |

Persetujuan harus mencakup seluruh versi terbit saat ini. Kumpulan salah bentuk atau tidak lengkap menghasilkan `400`; versi usang menghasilkan konflik. Versi historis yang tidak tersedia menghasilkan status perbandingan eksplisit, bukan perbedaan kosong.

Endpoint perbandingan persetujuan menjalankan alur publik `terms-of-service:consentDiff` dengan urutan tahap `validate`, `execute`, dan `present`. ID hook milik modul adalah `terms-of-service:consentDiff.validate`, `terms-of-service:consentDiff.execute`, dan `terms-of-service:consentDiff.present`.

### Sintaks perintah terpasang

```text
cognisctl modules:terms-of-service:documents
cognisctl modules:terms-of-service:consent
```

## Konfigurasi

Tidak ada formulir preferensi modul. Administrator menulis tiga dokumen tetap di bagian Hukum. Simpan menerbitkan versi tidak berubah melalui `docs:versionStore`; Pratinjau hanya merender draf. `db:executor` menyimpan persetujuan di `terms_of_service_consents`. Dokumen dan persetujuan bertahan saat nonaktif/mulai ulang; pencopotan menghapusnya hanya dengan `deleteContent`.

Pendaftaran memerlukan `auth:onboarding`, beserta kontrak host untuk perbedaan dokumen, akses akun, tautan footer, dan kebijakan luring. Manifes menyatakan semua kebutuhan; kontrak wajib yang tidak tersedia menggagalkan bootstrap.

## Perilaku

### Penerbitan dan pembacaan

Composer mengelola tata letak dan navigasi judul. Pembaca anonim mendapat bingkai dokumen tanpa kontrol akun; pengguna masuk mendapat shell biasa. Footer hanya memuat dokumen terbit. `?view=changes` meminta perbandingan versi yang disetujui akun dengan terbaru melalui `ui:documentDiff`.

Editor memisahkan Markdown tertunda dari teks terbit. Simpan menerbitkan, Buang memulihkan; menutup/menghapus editor memakai perlindungan perubahan dan tidak menghapus versi terbit yang tidak berubah. Laporan menyediakan pencarian akun, filter Semua/Disetujui/Tertunda, halaman sepuluh baris, serta hash disetujui/terbaru. Penerbitan menghitung ulang laporan; laporan terlihat diperbarui tiap lima detik.

### Persetujuan dan pendaftaran

Penegakan menggunakan sesi akun yang terverifikasi melalui `session:isAuthenticated` dan memeriksa setiap dokumen terbit secara mandiri saat autentikasi dan penyegaran latar depan lima detik. Dialog tunggal menampilkan dokumen tertunda, menonaktifkan kirim hingga seluruh kotak dipilih, dan mencatat semua versi terbit. Menolak memakai logout host. Halaman hukum publik tidak membuka dialog ini. Saat dokumen hukum telah diterbitkan, modul memeriksa persetujuan tamu pada tahap `checkRequirements` di `share:loadContent`. Revisi ditentukan oleh versi dokumen dan identitas tautan. Modul memiliki dialog lokal melalui `share:respondToContentRequirement` dan memvalidasi revisi yang dikirim sebelum konten dapat dibuka. Dialog persetujuan tamu menyediakan panduan untuk membaca dokumen, menerima dan membuka item bersama. Target dan tindakan bantuan terikat pada dialog yang sedang terbuka.

Tombol Buat akun membuka dialog persetujuan sebelum akun dibuat. Dialog menautkan setiap dokumen yang diterbitkan dan hanya mencatat versi yang telah ditinjau dan disetujui. Pendaftaran hanya menyumbangkan `terms-of-service:consent:status` dan `terms-of-service:consent:record` melalui kontrak `auth:onboarding` versi satu. Auth menyediakan akun terverifikasi dan memeriksa cakupan/umur kredensial. Modul memeriksa otoritas di sekitar pekerjaan asinkron; alur persiapan hanya memvalidasi, bukan mencatat persetujuan. Penerbitan dan persetujuan bukan transaksi lintas penyimpanan: penerbitan bersamaan dapat segera memerlukan persetujuan lagi. Respons hilang tidak membuktikan penulisan selesai.

### Akses luring dan siklus hidup

Snapshot persetujuan terkonfirmasi server dicakup per akun. Versi diketahui yang belum disetujui memblokir konten luring dan pemutaran antrean; persetujuan tidak dapat diberikan luring. Kegagalan cache mencabut izin luring tanpa menghentikan pemeriksaan daring. Pemulihan mengautentikasi dan memperbarui kebijakan sebelum pemutaran. Endpoint biasa yang sementara tidak tersedia dicatat lalu diperiksa ulang; kegagalan terjemahan tetap diteruskan, bukan melewati penegakan.

Nonaktif melepas hook, footer, dan polling. Penghapusan akun menghapus persetujuannya. Panduan pengguna/administrator mencakup pembacaan, penyuntingan/pratinjau tertunda, dan data kepatuhan yang ada tanpa menyetujui atau menerbitkan untuk pengguna.

Setelah server menerima persetujuan, modul menampilkan konfirmasi untuk akun dan tamu. Panduan tamu bersifat opsional. Tindakan persetujuan tetap tersedia jika panduan gagal dimulai.

Tamu dan pengguna yang masuk memakai dialog persetujuan wajib dan kotak centang dokumen yang sama. Tamu dapat membuka item bersama setelah mengirim persetujuan.

## Keamanan

Penerbitan dan laporan seluruh akun memerlukan administrator; Markdown publik dapat dibaca anonim. Identitas persetujuan sesi berasal dari klaim, onboarding dari konteks operasi Auth, bukan ID akun klien. Persetujuan harus tegas dan mencakup versi terbaru yang persis. Pencabutan kredensial dan penulisan basis data terpisah; pembatalan terlambat tidak membatalkan tulisan yang sudah dikomit. Log tidak memuat isi dokumen atau kredensial. Diagnostik peramban dan galat terlokalisasi memakai kemampuan host.

## Referensi

- [manifest.json](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/blob/HEAD/manifest.json)
- [bootstrap.js](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/blob/HEAD/bootstrap.js)
- [Cognis](https://github.com/Cognis-Labs-HQ/Cognis/blob/HEAD/src/docs/modules/external/TECHNICAL.en.md)

- [api/routes/documents/index.js](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/blob/HEAD/api/routes/documents/index.js)
- [api/consent/onboarding.js](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/blob/HEAD/api/consent/onboarding.js)
- [api/store.js](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/blob/HEAD/api/store.js)
- [cli/index.js](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/blob/HEAD/cli/index.js)

- [Standar modul dan dokumentasi host](https://github.com/Cognis-Labs-HQ/Cognis/blob/HEAD/src/docs/standard/TECHNICAL.id.md)
