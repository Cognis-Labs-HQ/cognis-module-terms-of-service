# Dokumentasi dan Kontrak Host

**Cabang Fitur:** feature-documentation-core-alignment

## Struktur Panduan Kontributor Bersama

Panduan kontributor mengikuti acuan X SSO yang telah digabungkan, dengan persyaratan khusus modul di bagian tersendiri. Kerangka penulisan dan validasi dokumentasi memakai struktur yang sama untuk setiap jenis dokumen. Format XML memakai indentasi empat spasi tanpa mengubah nilai terjemahan. Validasi metadata rute mewajibkan keterangan jalur dan akses secara eksplisit; pemeriksaan keamanan khusus modul yang sudah ada tetap dipertahankan.

## Templat Penulisan per Jenis

Kerangka kontributor menyebut README, USAGE, dan TECHNICAL pada judul serta petunjuk penulisan yang terlihat. Setiap bagian menjelaskan pembaca dan isi yang diperlukan. Validasi menolak penanda penulisan yang belum diisi dalam dokumen terbit, termasuk komentar dan contoh kode; pengujian juga menolak petunjuk berulang atau untuk jenis dokumen yang keliru.

## Dokumentasi Khusus Modul

Tampilan Info, Penggunaan, dan Teknis menjelaskan tugas, penyiapan, antarmuka publik, dan batas operasional modul ini dalam empat bahasa. Penggunaan memuat prosedur dan hasil; Teknis mencantumkan kolom administrator, sintaks perintah terpasang, dan sumber milik modul. Tautan Marketplace menuju bundel yang sama. Validasi menolak teks pengisi dan membandingkan kolom serta perintah dengan manifes dan registrasi CLI sebenarnya.

## Dokumentasi terstruktur

Info, Penggunaan, dan Teknis menjadi keluarga dokumen terlokalisasi lengkap yang dideklarasikan manifes modul. Pengantar pengguna, prosedur praktis, serta kontrak API/konfigurasi memiliki tampilan terpisah. Pemeriksaan ketat susunan, referensi, dan nama berkas berjalan dalam pengujian mandiri serta CI. Tautan sumber mengikuti cabang bawaan; label tautan changelog memakai referensi komit singkat.

## Diagnostik gateway

Diagnostik runtime memakai gerbang logging host beserta kebijakan keluarannya. Laporan perintah memakai aliran terminal, dan pemeriksaan konsol native mencakup JavaScript modul, alias, serta akses terhitung. Kepemilikan penyedia, otorisasi, dan identitas penyelesaian tutorial tetap dipertahankan.

## Nama binding deskriptif

Validasi nama berbasis pohon sintaks memindai sumber JavaScript dan TypeScript, perkakas, pengujian, dan fixture tanpa daftar pengecualian lama atau pengecualian per berkas. Pemeriksaan mencakup binding waktu jalan, label parameter tanda tangan, anggota privat, serta nama tipe dan metode gabungan milik komponen. Bentuk singkat lazim tetap sah sebagai nama langsung seperti `db`, `this.db`, `args`, dan LDAP `dn`. Nama gabungan memperluas singkatan selain satuan ukuran, termasuk nama dari upstream: `DatabaseExecutor`, `KeyringDatabaseExecutor`, `createDatabaseExecutor`, `baseDistinguishedName`, dan `registerStaticDirectory`. Singkatan tidak jelas, pengganti bernomor, dan penggunaan binding yang diabaikan menggagalkan validasi. `_` yang tidak digunakan dan tidak diekspor, `id`, serta penghitung aritmetika `i`/`j`/`k` mempertahankan peran yang ditentukan. Parameter tipe generik, nama dependensi/platform kanonis, dan kunci muatan publik mempertahankan kontraknya. Deklarasi API, impor, ekspor, dan pemanggil milik komponen memakai nama yang konsisten; alias yang hanya mengganti nama, termasuk alias tipe, menggagalkan validasi. Fixture regresi melindungi perbedaan nama langsung/gabungan dan API platform kanonis. Manual teknis terlokalisasi, petunjuk kontribusi, versi modul, berkas kunci, dan hash paket diselaraskan. Token satuan ukuran seperti `ms`, `sec`, `px`, `rad`, dan `deg` tetap disingkat dalam nama gabungan; perluasan nama waktu dan piksel dikembalikan ke bentuk seperti `INVITE_EXPIRY_MS`, `timeoutMs`, dan `widthPx`. Fixture regresi menegakkan pengecualian satuan tanpa mengizinkan kata tetangga yang tidak jelas.

## Komit

- [c9a4fd5](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/commit/c9a4fd5465026bd64703dc4203e50be347204f72)
- [bb97b11](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/commit/bb97b11a9e404d6e6ae371276e26300984c068b7)
- [1afd987](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/commit/1afd987ea2619d325592284ad3c767de8de11fec)
- [fb8b2c4](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/commit/fb8b2c4f834613cff0b840c880e0e9051cf1e005)
- [3195902](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/commit/31959026c4ee832b9aff777c853ca41babbc0a81)
- [335b990](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/commit/335b990711b7c4fa16ea884143ffaa483e9982e2)
- [db7cf98](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/commit/db7cf981d2b9138cbf611bdda6d4a44cde666cb9)
- [6e3ffac](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/commit/6e3ffacc70d8d8343a32e601c38625f0a8b25e7b)
- [5f753fa](https://github.com/Cognis-Labs-HQ/cognis-module-terms-of-service/commit/5f753fa0e17b767646fb6e41bf280ccd87c345f6)
