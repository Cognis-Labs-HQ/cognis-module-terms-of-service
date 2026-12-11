# Penggunaan

Baca dokumen hukum yang diterbitkan dan berikan persetujuan tegas untuk versi yang berlaku.

## Prasyarat

Teks hukum publik dapat dibaca tanpa masuk. Persetujuan milik akun yang masuk; penerbitan dan laporan seluruh akun memerlukan akses administrator.

## Contoh

**Membaca dan menyetujui dokumen terbit**

1. Buka Ketentuan Layanan, Kebijakan Privasi, atau EULA melalui tautan footer yang diterbitkan. Tautan menampilkan teks terbaru; tautan yang tidak ada dapat berarti dokumen belum diterbitkan.
2. Saat Cognis meminta persetujuan baru, buka setiap dokumen wajib. Pengguna lama dapat melihat perbandingan dengan versi yang pernah disetujui jika tersedia.
3. Centang semua kotak wajib lalu kirim persetujuan saat daring. Menolak akan keluar dari akun; membaca dokumen atau menutup panduan tidak mencatat persetujuan.

**Meninjau dokumen hukum saat mendaftar**

1. Isi formulir pendaftaran lalu pilih Buat Akun. Jika ada dokumen hukum yang diterbitkan, Cognis membuka dialog persetujuan sebelum membuat akun.
2. Buka tautan setiap dokumen, baca versi terkini, lalu centang kotaknya jika Anda setuju. Anda dapat melanjutkan setelah semua kotak dicentang.
3. Pilih Kirim untuk meneruskan pendaftaran, atau Batal untuk kembali ke formulir tanpa membuat akun.

**Menyusun, meninjau, dan menerbitkan sebagai administrator**

1. Buka bagian Hukum di Administration. Pilih Tambah untuk dokumen yang belum diterbitkan, atau sunting Markdown yang ada.
2. Gunakan Tulis dan Pratinjau untuk meninjau teks. Pratinjau tidak menerbitkannya.
3. Pilih Simpan dari menu perubahan tertunda saat siap menerbitkan. Tindakan ini membuat versi dokumen dan menghitung ulang status persetujuan. Buang memulihkan teks terbit atau menutup editor baru yang belum disimpan.
4. Buka pelacak kepatuhan dokumen terbit. Cari akun, pilih Semua, Disetujui, atau Tertunda, lalu bandingkan Versi Disetujui dengan Versi Terbaru. Dokumen yang belum terbit tidak memerlukan laporan persetujuan.

Administrator dapat membaca dokumen dan pengguna dapat membaca status persetujuannya:

```sh
cognisctl modules:terms-of-service:documents
cognisctl modules:terms-of-service:consent
```

Perintah tersebut hanya membaca status, bukan menerbitkan atau menyetujui dokumen.

## Hasil yang Diharapkan

Persetujuan mencatat penerimaan akun terhadap versi terbitan yang tepat. Versi wajib baru memerlukan persetujuan baru; tutorial atau pratinjau tidak menyetujui atau menerbitkan atas nama pengguna.

## Pemecahan Masalah

Persetujuan wajib memerlukan pemeriksaan server daring. Jika akses luring ditolak, sambungkan kembali dan tinjau persyaratan terbaru; teks tersimpan saja bukan bukti persetujuan.
