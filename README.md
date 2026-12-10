# Kudu - Kuliah Dulu

<div align="center">
  <img width="400" height="200" alt="Trakteer Leaderboard" src="https://github.com/RyyzDev/kudu/releases/download/v1.4.3/leaderboardtrakteer.png" />
  <br><br>
  <table>
    <tr>
      <td align="center">
        <b>Homepage</b><br><br>
        <img width="190" alt="Homepage Screen Visual" src="https://github.com/RyyzDev/kudu/releases/download/v1.4.3/homepage.jpeg" />
      </td>
      <td align="center">
        <b>Academic Module</b><br><br>
        <img width="190" alt="Academic Module Screen Visual" src="https://github.com/RyyzDev/kudu/releases/download/v1.4.3/akademik.jpeg" />
      </td>
      <td align="center">
        <b>E-Letter Module</b><br><br>
        <img width="190" alt="E-Letter Module Screen Visual" src="https://github.com/RyyzDev/kudu/releases/download/v1.4.3/e-letter.jpeg" />
      </td>
      <td align="center">
        <b>Layanan FST Module</b><br><br>
        <img width="190" alt="Layanan FST Module Screen Visual" src="https://github.com/RyyzDev/kudu/releases/download/v1.4.3/threadzfst.jpeg" />
      </td>
    </tr>
  </table>
</div>


## 📖 Latar Belakang

Pernahkah kamu merasa lelah karena harus melompat dari satu portal web kampus ke web lainnya hanya untuk mengecek informasi yang seharusnya bisa diakses di satu tempat? Belum lagi masalah sesi (*session*) yang sangat cepat habis. Baru ditinggal sebentar, web sudah meminta kita untuk mengetik ulang NIM dan *password*. Rutinitas *login* yang berulang-ulang ini tentu sangat menguras waktu dan bikin capek.

Berangkat dari rasa frustrasi tersebut, **Kudu (Kuliah Dulu)** lahir. 

Kudu dirancang sebagai "Pusat Kendali Akademik" di genggamanmu, mengatasi kerumitan sistem kampus dengan dua pilar utama:

✨ **Silent Login (Regenerasi Sesi Tanpa Henti)**
**Cukup Sekali Login** Tidak ada lagi cerita "Logout secara otomatis". Ketika sesi login web akademik kedaluwarsa di latar belakang, Kudu akan secara otomatis dan senyap melakukan regenerasi sesi (re-login) dalam hitungan milidetik *sebelum* notifikasi error muncul di layar. Kamu bisa membuka aplikasi kapan saja dan langsung melihat datamu tanpa hambatan.

🎯 **Centralized & Curated (Terpusat & Esensial)**
Kudu menyatukan layanan akademik yang berserakan menjadi satu ekosistem yang kohesif. Kami membuang semua "fitur pajangan" yang jarang dipakai di web aslinya, dan hanya menyisakan fitur-fitur esensial yang *benar-benar* dibutuhkan oleh mahasiswa sehari-hari (seperti Jadwal, KRS, dan Nilai). Lebih cepat, lebih bersih, dan langsung pada intinya.

---

## 🚀 Instalasi & Download (Khusus Android)

Saat ini, Kudu tersedia secara eksklusif untuk perangkat **Android** dalam format `.apk`. 

Kamu tidak perlu melakukan *build* atau kompilasi kode sendiri untuk mencoba aplikasinya. Cukup unduh file APK terbaru yang telah di-generate oleh server Expo melalui tombol di bawah ini:

<div align="center">
  
[![Download APK](https://img.shields.io/badge/Download%20APK%20Disini!-white?style=for-the-badge&logo=abdownloadmanager)](https://github.com/RyyzDev/kudu/releases/download/v1.4.3/KUliah-DUlu-v1.4.3-Alpha.apk)

</div>

**Langkah Instalasi APK:**
1. Klik tombol **Download APK** di atas.
2. Setelah file `.apk` selesai diunduh, buka file tersebut.
3. Jika muncul peringatan keamanan, masuk ke **Pengaturan (Settings)** HP kamu dan aktifkan izin **"Install from Unknown Sources"** (Instal dari Sumber Tidak Dikenal).
4. Lanjutkan instalasi hingga selesai, dan Kudu siap digunakan!

---

## 🏗️ Arsitektur Aplikasi
Kudu adalah aplikasi *mobile* React Native yang menggunakan pendekatan **Client-Side Scraping** (memindahkan logika *Backend-For-Frontend* murni ke sisi klien). 

Aplikasi ini **tidak menggunakan backend atau server perantara**. Semua request ke sistem *Single Sign-On* (SSO), manajemen sesi, hingga *parsing* data HTML (KRS, Jadwal Kuliah, dll) dilakukan secara langsung dari dalam *smartphone* pengguna (React Native ➔ Portal Akademik Kampus).

**Keuntungan Arsitektur Ini:**
- **Anti Blokir (Bypass Rate-Limiting):** Karena *request* dikirim dari *IP Address* seluler/WiFi pengguna masing-masing, aplikasi tidak akan terkena pemblokiran massal (IP Ban) oleh sistem *firewall* kampus.
- **Tanpa Biaya Infrastruktur:** Bebas biaya server/hosting (Zero-Infrastructure).
- **Keamanan Data Mutlak:** Privasi maksimal karena tidak ada server penengah yang memproses atau mengintip data pengguna.

## 🛠️ Stack Teknologi
- **Framework**: React Native (Expo SDK 58, React 19.3, RN 0.88.1) + Expo Router
- **Styling**: NativeWind (Tailwind CSS)
- **Scraping Engine**: `cheerio`
- **Networking & Bridge**: Axios + Persistent WebView Bridge (Layanan FST & LMS SSO)
- **File & Media**: `expo-file-system`, `expo-sharing`, `expo-image-picker`, `expo-document-picker`
- **Data Security**: `expo-secure-store`
- **CI/CD & Builds**: Expo Application Services (EAS) + GitHub Actions automated workflow

---

## 🔒 Alur Data Sensitif (NIM, Password & Sesi)
Mengingat Kudu berinteraksi langsung dengan Portal Akademik dan SSO Kampus, aplikasi didesain dengan ketat terkait penanganan data sensitif:

1. **Login SSO & Quarantine Loop:** 
   Saat pengguna menekan tombol login, NIM dan Password yang diketikkan akan diubah menjadi *payload* (POST request) dan dikirim **langsung** ke server `sso.uinjkt.ac.id`. Aplikasi memanfaatkan `fetch` Native dengan *redirect manual* untuk merunut alur karantina SSO yang rumit secara otomatis hingga sukses memperoleh tiket masuk (`PHPSESSID`).
2. **Penyimpanan Kredensial On-Device:**
   Agar fitur *Silent Login* (pemulihan sesi) bisa berjalan, NIM dan Password disimpan secara diam-diam dan aman menggunakan **`expo-secure-store`**. Teknologi ini mengenkripsi data tersebut dan menyimpannya di brankas perangkat keras (*Android Keystore* atau *iOS Keychain*).
3. **Pemulihan Sesi (Axios Interceptors):**
   Jika di tengah penggunaan aplikasi (misal saat membuka jadwal KRS) sesi akademik pengguna tiba-tiba mati, *Axios Interceptor* akan langsung mendeteksinya. Secara otomatis di balik layar, aplikasi mengambil kredensial dari brankas, melakukan *login* ulang, dan memuat data KRS tanpa memberikan jeda *error* kepada pengguna.
4. **Isolasi Cookie & Sesi:**
   Semua *cookies* dan sesi diamankan secara lokal di perangkat dan diisolasi per modul tanpa terpapar ke server pihak ketiga.

---

## 🛡️ Kebijakan Privasi (Privacy Policy)

**Privasi Anda adalah Hak Mutlak dan Prioritas Utama Kudu.**

- **Kerahasiaan Mutlak (No Middleman):** Kudu pada dasarnya hanyalah sebuah *"Peramban Otomatis (Browser)"*. Kudu **TIDAK PERNAH** mengirimkan, menyadap, mencadangkan, atau merekam NIM, Password, maupun riwayat Akademik Anda ke server pihak ketiga mana pun milik pembuat aplikasi. Semua data Anda hanya bepergian dari HP Anda menuju Server Kampus (End-to-End).
- **Penyimpanan Lokal:** Segala bentuk *cache* dan kredensial sepenuhnya diamankan secara lokal di dalam HP Anda. Jika Anda menekan tombol "Logout", menghapus data aplikasi, atau melakukan *Uninstall*, seluruh kredensial Anda akan musnah secara permanen dari perangkat.
- **Open Source Transparency:** Kudu dibangun secara transparan (*open-source*), sehingga mahasiswa atau ahli IT kampus dapat melakukan audit secara mandiri pada kode jaringan aplikasi untuk memastikan tidak ada pencurian data di belakang layar.
- **Izin Aplikasi Minimalis:** Kudu menjunjung tinggi prinsip keamanan *Zero-Trust*. Izin galeri hanya diminta secara situasional saat Anda memilih foto untuk diunggah ke Layanan FST, dan akses internet digunakan murni untuk komunikasi langsung ke server kampus.

---

## 🚀 Panduan Pengembangan (Development)

Aplikasi dibangun menggunakan Expo SDK 58 dengan arsitektur Hermes engine.

### Prasyarat
- Node.js (v20+)
- pnpm (direkomendasikan) atau npm
- Android Studio / Emulator Android

### Langkah Instalasi Pengembangan
```bash
# 1. Klon Repositori dan Install dependensi
pnpm install

# 2. Jalankan Server Dev
npx expo start -c
```

---

## 🔮 Rencana Pengembangan Selanjutnya (Roadmap)

Kudu dirancang untuk terus berkembang menyesuaikan kebutuhan mahasiswa. Berikut adalah beberapa fitur dan proyeksi teknologi dalam agenda pengembangan:

*   **📖 Integrasi Web LMS:** *(Selesai di v1.1.0)* Integrasi native Moodle UIN Jakarta dengan Google SSO, ringkasan tugas & deadline, serta daftar mata kuliah.
*   **🏛️ Integrasi Web Layanan FST:** *(Selesai)* Feed sosial media FST (ThreadzFST), filter Mengikuti/Untuk Anda, postingan media galeri, komentar, like, pencarian civitas, profil pengguna, serta Pembubuhan TTD Digital & Document Integrity native lengkap dengan preview & unduh PDF.
*   **📄 Integrasi E-Letter PDF Viewer:** *(Selesai di v1.3.0)* Pratinjau langsung berkas surat PDF dan unduh ke penyimpanan lokal.
*   **📚 Informasi Matakuliah Ditawarkan:** *(Selesai)* Daftar kelas semester aktif per program studi, filter Wajib/Pilihan, pencarian cepat, dan detail kelas langsung dari tab KRS.
*   **📱 Implementasi Widget Android:** Pengalaman akses cepat (*at-a-glance*) melalui Home Screen HP untuk melihat jadwal kuliah hari ini tanpa perlu membuka aplikasi.
*   **🤖 Automasi Agentic AI untuk WAR KRS:** *(Segera Hadir)* Pemanfaatan *agentic automation* pintar untuk membantu mahasiswa dalam proses pemilihan/pengambilan mata kuliah (KRS) dengan lebih presisi, efisien, dan otomatis.
*   **🚀 Peningkatan Berkelanjutan:** Optimasi performa, caching cerdas, dan antarmuka Neobrutalisme yang responsif.

---

## 📝 Catatan Rilis & Changelog

### [v1.4.0] - 2026-11-30
#### Added
- **Layanan FST — Pembubuhan TTD Digital (Document Integrity)**:
  - Integrasi native daftar dokumen (`src/app/layanan-fst-ttd.tsx`), upload & pengaturan posisi TTD interaktif di PDF (`src/app/layanan-fst-ttd-create.tsx`), detail dokumen (`src/app/layanan-fst-ttd-detail.tsx`), countersign (`src/app/layanan-fst-ttd-countersign.tsx`), dan verifikasi PDF.
  - Pratinjau (preview) PDF langsung di dalam aplikasi sebelum unduh/bagikan untuk PDF aktif maupun seluruh versi pada History Versi melalui komponen reusable `PdfPreviewModal` dan WebView bridge biner base64.
- **Akademik — Informasi Matakuliah Ditawarkan & Catatan Keamanan Tagihan**:
  - Tombol **Informasi Matakuliah Ditawarkan** di bawah kartu profil pada tab KRS menuju halaman khusus (`src/app/matkul-ditawarkan.tsx`) lengkap dengan picker Program Studi, pencarian matkul/kode/dosen/kelas, filter Wajib/Pilihan (`W`/`P`), accordion Paket Semester, modal detail kelas, pull-to-refresh, dan cache 5 menit.
  - Tombol floating **Agentic AI War KRS** di pojok kanan bawah halaman Matakuliah Ditawarkan menuju halaman preview (`src/app/agentic-war-krs.tsx`) dengan overlay `PoliceLineOverlay` *Segera Hadir*.
  - Banner catatan keamanan pembayaran pada tab Tagihan untuk memastikan pengecekan nomor tagihan langsung dari web resmi.
- **Beranda, Kotak Saran & Dukungan**:
  - Footer beranda dipin di atas panel navigasi Android dan dipecah 70% **Traktir Kopi** + 30% **Kotak Saran** (membuka app email ke `fachriakbarkutubi@gmail.com` dengan subject `Request Fitur New/Update`).
  - Popup dukungan bintang GitHub (`GitHubStarModal`) setiap kelipatan 5x aplikasi dibuka menuju repositori `https://github.com/RyyzDev/kudu`.

#### Fixed
- **Timeout Detail Dokumen Layanan FST**: Memindahkan `LayananFstBackgroundSyncer` ke root layout (`LayananFstGlobalBridge` di `src/app/_layout.tsx`) di luar `<Stack>` agar Android `react-native-screens` tidak men-detach `WebView` dari Window saat membuka halaman turunan.

### [v1.3.0] - 2026-11-15
#### Added
- **Integrasi Penuh Layanan FST UIN Jakarta**:
  - Arsitektur persistent background bridge WebView dengan penanganan Cloudflare Turnstile token clearance tanpa reload/unmount.
  - Tab Sosial Media FST dengan segmented filter "Untuk Anda" (`/pages/sosmed`) dan "Mengikuti" (`/pages/sosmed?tab=following`).
  - Halaman pembuatan postingan khusus (`src/app/layanan-fst-create.tsx`) dilengkapi pemilihan foto dari galeri (`expo-image-picker`), preview gambar, dan pengaturan visibilitas publik/internal.
  - Halaman detail postingan/utasan (`src/app/layanan-fst-post.tsx`) dengan header Neobrutalisme ukuran sedang (`size="md"`), input komentar balasan, toggle like, dan share link.
  - Halaman Profil Pengguna (`src/app/layanan-fst-user.tsx`) menampilkan foto profil, nama, handle, badge prodi/role, statistik (postingan, pengikut, mengikuti), toggle follow/unfollow, serta daftar postingan publik.
  - Integrasi navigasi profil dari hasil pencarian modal (`LayananFstUserSearchModal`), card rekomendasi teman, dan tap avatar penulis utasan.
  - Komponen `HyperlinkText` untuk mendeteksi teks URL `https://` secara otomatis dan membuka browser eksternal ketika diklik.
  - Komponen `PoliceLineOverlay` dengan pita silang diagonal Neobrutalisme bertuliskan "SEGERA HADIR" pada tab Marketplace dan Chat.
- **E-Letter PDF Viewer & Downloader**:
  - Pratinjau berkas surat PDF secara native dalam aplikasi via `ELetterPdfModal`.
  - Fitur simpan langsung berkas surat ke folder Downloads perangkat dan bagikan via `expo-sharing`.
- **Infrastruktur & CI/CD**:
  - Upgrade ke **Expo SDK 58.0.25**, React Native 0.88.1, React 19.3.0, dan Hermes JS Engine.
  - Workflow GitHub Actions otomatis (`.github/workflows/eas-build.yml`) untuk build EAS Android APK dan publish ke GitHub Releases.
  - Migrasi manajemen paket ke `pnpm` dengan `pnpm-lock.yaml`.

### [v1.2.1] - 2026-11-14
#### Added & Changed
- Implementasi cache in-memory 5 menit untuk data akademik (KRS, Jadwal Kuliah, Nilai Transkrip).
- Fitur Pull-to-Refresh untuk memaksa pembaruan data real-time.
- Optimasi konsumsi data dan pengurangan beban request ke server kampus.

### [v1.2.0] - 2026-11-13
#### Added & Changed
- Isolasi kredensial multi-modul (Portal Akademik, LMS Moodle, Layanan FST) di Secure Store.
- Optimasi silent login dengan mekanisme interceptor yang lebih tangguh saat sesi habis.
- Fitur pencarian mata kuliah pada modul LMS.

### [v1.1.0] - 2026-11-12
#### Added
- Integrasi native LMS Moodle UIN Jakarta dengan autentikasi Google SSO.
- Modul profil akademik dan perbaikan alur otentikasi login.

### [v1.0.0] - 2026-11-10
#### Initial Release
- Rilis perdana Kudu (Kuliah Dulu): SSO Portal Akademik UIN Jakarta.
- Fitur Jadwal Kuliah, Kartu Rencana Studi (KRS), Transkrip Nilai, dan Silent Session Recovery.
