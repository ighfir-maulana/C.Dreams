# C.Dreams — Status Proyek

> Audit per **8 Desember 2026** (diperbarui setelah membaca desain Figma, lihat [05-DESAIN-FIGMA.md](05-DESAIN-FIGMA.md)), berdasarkan `ManPro 01.pdf` (laporan Step 1), `TUGAS_IPPL_06.pdf` (class diagram → kode) dan isi repositori (7 commit, cabang `main`).

## 1. Ringkasan satu paragraf

C.Dreams (kelompok **Napping**) adalah website katalog + e-commerce fashion lokal untuk Gen Z, dengan peran Pembeli dan Admin. **Fondasi teknis sudah berdiri** (Laravel 13 + React/TypeScript + JWT, seluruh 25 migrasi dan 20-an model Eloquent), tetapi **fitur toko yang dilihat pembeli hampir belum ada**. Yang benar-benar berjalan end-to-end baru: login, CRUD User, CRUD Provinsi, CRUD Kota. Kode UI-nya masih berupa template admin **TailAdmin** (kalender, chart, UI elements demo) yang belum diganti dengan halaman C.Dreams. Perkiraan progres total: **±35–40%** (Fase 0 dan Fase 1 selesai).

## 2. Tech stack aktual (di kode)

| Lapisan | Dipakai | Catatan vs. rencana laporan |
|---|---|---|
| Backend | Laravel 13, PHP ≥ 8.3 | Sesuai |
| Auth | **JWT** (`php-open-source-saver/jwt-auth`, guard `api`) | Laporan Step 1 menyebut Sanctum, tetapi Tugas 06 memutuskan JWT. **Sanctum sudah dicabut** dari proyek (paket, config, migrasi, route) |
| DB | SQLite di `.env.example` | Rencana: **MySQL** (Laragon/XAMPP). Ganti di `.env` lokal |
| Frontend | React 19 + TypeScript + Vite 8 + Tailwind 4 + React Router 8 + Axios | Sesuai (SPA, di-serve lewat `routes/web.php` catch-all) |
| Template UI | TailAdmin (ApexCharts, FullCalendar, dll.) | Tidak disebut di laporan. Cocok untuk **panel admin** (Figma tidak memuat desain admin), tapi harus dipangkas. **Storefront pembeli harus dibuat dari nol** mengikuti Figma (font Montserrat, hitam-putih + merah), bukan gaya TailAdmin |
| Desain | Figma, [file C.dreams](https://www.figma.com/design/PpvqIS5VAqdkCPRxnzaGz0/C.dreams?node-id=0-1) | Hanya POV Customer desktop 1440 px (±126 frame, banyak variasi filter Shop). Tidak ada desain admin dan mobile |

## 3. Progres per modul (Rencana Step 1)

Legenda: ✅ jalan · 🟡 sebagian · ⬜ belum · ❌ tidak ada

| # | Modul Step 1 | DB (migrasi) | Model | API/Controller | UI | Status |
|---|---|:-:|:-:|:-:|:-:|---|
| 1 | Autentikasi (register, login, logout) | ✅ | ✅ | 🟡 login/me/logout/refresh ada; **register tidak ada** | 🟡 SignIn jalan; SignUp hanya template | 🟡 |
| 2 | Katalog produk (filter, search, sort) | ✅ | ✅ | ✅ `GET /api/products`, `/categories` | ✅ `/shop` (filter, sort, paginasi, mobile) | ✅ |
| 3 | Detail produk (foto, deskripsi, harga, ukuran) | ✅ | ✅ | ✅ `GET /api/products/{slug}` | ✅ `/product/:slug` (swatch warna, ukuran, size chart). Foto produk masih placeholder | ✅ |
| 4 | Rekomendasi produk | — | ✅ | 🟡 *You may also like* (per kategori) ada di detail; "sering dibeli" menunggu data pesanan | ✅ blok related di detail | 🟡 |
| 5 | Admin dashboard (penjualan per item, laporan untung) | — | — | ⬜ | 🟡 hanya template `Dashboard/Ecommerce` (data dummy); **belum ada desain di Figma** | ⬜ |
| – | Wishlist & My Likes | ✅ | ✅ | ✅ `/api/wishlist`, `/api/likes` | ✅ `/account/wishlist`, `/account/likes` | ✅ |
| – | Keranjang | ✅ | ✅ `Cart`, `CartItem` | ✅ `/api/cart` | ✅ `/cart` (checkout menunggu Fase 3) | ✅ |
| – | Checkout & pesanan | ✅ | ✅ `Order` (state machine), `Voucher`, `Payment` | ✅ `/api/checkout`, `/api/orders`, `/api/payments`, `/api/track-order`, `orders:expire` | ✅ `/checkout`, `/payment/:invoice`, `/account/orders`, `/track-order`, `/vouchers`, `/faq` | ✅ |
| – | Profil, alamat, riwayat pesanan | ✅ | ✅ | ⬜ stub (Address) | 🟡 template `UserProfiles`; desain Account/Change Name/Password/Addresses ada | ⬜ |
| – | Size chart per jenis produk (ada di Figma) | ❌ | ❌ | ⬜ | ❌ | ⬜ |
| – | Halaman statis & bantuan (About, Privacy, FAQ, Voucher, Track Orders, Collections) | ✅ (faqs, collections, vouchers) | ✅ | ⬜ | ❌ | ⬜ |
| – | Admin: kelola produk/kategori/koleksi/voucher/FAQ/pesanan | ✅ | ✅ | ⬜ stub | ❌ | ⬜ |

### Yang sudah jalan end-to-end (terverifikasi dari kode)

- **Storefront publik (Fase 1):** `/` Home, `/shop`, `/product/:slug` + API katalog publik. Admin kini di `/admin`.
- `POST /api/login`, `GET /api/me`, `POST /api/logout`, `POST /api/refresh` — [AuthController.php](../app/Http/Controllers/AuthController.php)
- Frontend: `ProtectedRoute` (cek expiry JWT, auto-logout), `useTokenRefresh`, interceptor Axios, halaman `/signin`
- CRUD User (`/api/users`, halaman `/users` dengan modal) — [UserController.php](../app/Http/Controllers/UserController.php)
- CRUD Provinsi & Kota (search, sort, paginasi, validasi, blokir hapus bila punya anak) — [ProvinceController.php](../app/Http/Controllers/ProvinceController.php), [CityController.php](../app/Http/Controllers/CityController.php), halaman `/location/province|city`
- `GET /api/roles` untuk dropdown
- Seeder: 3 role (superadmin, admin, pembeli), menu Dashboard & Users, 1 akun superadmin, 40 user dummy (env `local`)

### Sudah ada tapi belum terhubung

- **Model berisi logika bisnis lengkap** (bagus, tinggal dipanggil): `Product` (harga tampil, stok, scope), `ProductVariant` (stok), `Voucher` (validasi, diskon, kuota atomik), `Order` (transisi status + log), `Payment`, `CartItem`.
- **25 migrasi** mencakup seluruh entitas class diagram (kecuali `settings`).
- **16 controller stub** (`Product`, `Cart`, `Order`, `Voucher`, `Wishlist`, `Address`, `Category`, `Collection`, `Faq`, `District`, `Village`, dll.) — isinya method kosong `//`, dan **tidak ada satu pun yang didaftarkan di `routes/api.php`**.

## 4. Temuan masalah & ketidaksesuaian

> **Pembaruan Fase 0 (8 Des 2026):** temuan #1, #3, #4, #5, #6, #7, #10, dan #11 sudah ditangani dan **teruji** (`php artisan test` 8 lulus, `tsc` bersih, `npm run build` berhasil, `migrate:fresh --seed` berhasil). Sanctum sudah dicabut (bagian dari temuan tech stack). Tinggal #2 (register), #8, #9, #12, #13 (dijawab di [06-KEPUTUSAN-DESAIN.md](06-KEPUTUSAN-DESAIN.md)), dan #14.

Urut dari yang paling perlu diputuskan/diperbaiki.

| # | Temuan | Dampak | Saran |
|---|---|---|---|
| 1 | **Folder `C.Dreams/` di dalam repo adalah salinan identik seluruh proyek** (untracked; `diff -r` tidak menemukan beda). | Membingungkan, bisa ikut ter-commit | Hapus salinan itu (setelah memastikan tak ada yang bekerja di dalamnya) — ✅ Folder salinan dihapus (sudah diverifikasi identik). |
| 2 | **Tidak ada endpoint registrasi pembeli.** `SignUpForm.tsx` hanya template. Laporan Step 1 mensyaratkan register. | Pembeli tidak bisa daftar | Tambah `POST /api/register` (role `pembeli`) |
| 3 | **Dua sistem peran bentrok:** DB memakai `roles` (`superadmin/admin/pembeli`, `User::hasRole()`), sedangkan `UserRole` enum (`customer/admin`) dan class diagram memakai kolom `users.role`. | Dokumen ≠ kode | Pilih tabel `roles` (sudah dipakai), hapus/abaikan enum `UserRole`, perbarui class diagram — ✅ Enum `UserRole` dihapus; tabel `roles` jadi satu-satunya sumber peran. Class diagram perlu disesuaikan. |
| 4 | **Tidak ada middleware otorisasi per peran.** Semua route di grup `auth:api` bisa diakses user mana pun, termasuk pembeli yang memanggil `/api/users`. | **Celah keamanan** begitu pembeli bisa daftar | Buat middleware `role:admin,superadmin`, pasang pada route admin — ✅ Middleware `role:` (`EnsureRole`) dipasang pada route admin. |
| 5 | `UserController@store/update` tidak menerima/mengisi `role_id` dan `phone`, padahal `role_id` NOT NULL di migrasi → **create user dari UI akan error 500** (kecuali form mengirim role_id; validasi tidak meloloskannya). | Bug | Tambah `role_id` (exists:roles,id) & `phone` ke validasi — ✅ `role_id` dan `phone` kini divalidasi di `UserController`. |
| 6 | `.env.example` tidak memuat `JWT_SECRET` dan memakai SQLite. Login gagal sampai `php artisan jwt:secret` dijalankan. | Hambatan onboarding | Lihat [03-SETUP-LOKAL.md](03-SETUP-LOKAL.md); tambahkan ke `.env.example` — ✅ `.env.example` kini MySQL + `JWT_SECRET`/`JWT_TTL`; jalankan `php artisan jwt:secret`. |
| 7 | **Tabel `settings` & model `Setting`** (ongkir, dll.): ✅ migrasi + model sudah dibuat (Fase 0), nilai awal belum di-seed. `Region` diganti 4 tabel (province→city→district→village) — ini disengaja, tetapi tabel `districts`/`villages` baru punya migrasi, belum CRUD/seeder. | Checkout (ongkir) & alamat terhambat | Buat migrasi+model Setting; tentukan sumber data wilayah |
| 8 | Controller `Category/Product/Voucher/...` bukan di route sehingga Route Model Binding (uuid) belum teruji. `User` memakai `getRouteKeyName() = uuid`, perlu dipastikan model lain konsisten (trait `HasPublicUuid`). | — | Uji saat controller diisi |
| 9 | Tidak ada gambar produk/storage: `ProductImage.url()` butuh `php artisan storage:link` dan upload endpoint. | Katalog tanpa foto | Tambah upload di admin produk |
| 10 | Tes otomatis hanya `ExampleTest` bawaan. ✅ Diganti `RoleAccessTest` (5 tes) dan `SampleDataTest` (2 tes) + 1 tes bawaan; `php artisan test` lulus. Cakupan masih kecil. | Tidak ada jaring pengaman | Lihat strategi tes di [02-ROADMAP.md](02-ROADMAP.md) |
| 11 | ✅ Template dipangkas dan sidebar dirapikan (tersisa Dashboard, Users, Locations, User Profile). Sebelumnya: sidebar masih menu template (Calendar, Forms, Charts, UI Elements, Authentication…) dan menu `Menu`/`Role` di DB hanya Dashboard & Users. | UI tidak mencerminkan produk | Bersihkan template saat membuat menu admin C.Dreams |
| 12 | Nama kolom/field `User.locale`, `email_verified_at` (ada), `locale` (tidak ada di migrasi) — fitur dwibahasa EN/ID di Tugas 06 baru setengah (`i18n` ada, hanya locale `en`). | Kecil | Prioritas rendah |
| 13 | **Desain Figma vs rencana teknis:** ongkir/voucher/alamat tidak tampak di Cart & Payment, checkout tidak punya layar sendiri, size chart tidak ada di model, tidak ada desain mobile dan admin. Detail dan daftar keputusan di [05-DESAIN-FIGMA.md §6](05-DESAIN-FIGMA.md). | Menentukan bentuk `CheckoutService` dan skema | Putuskan di rapat tim sebelum Fase 3 |
| 14 | Kode laporan menyebut tabel `users` tanpa kolom `role` tetapi class diagram mencantumkan `PersonalAccessToken`, `Region` — dokumen perlu disinkronkan dengan implementasi (JWT, 4 tabel wilayah). | Konsistensi tugas | Update diagram bila diminta dosen |

## 5. Kesenjangan terhadap timeline Step 1

Timeline laporan: W1–2 persiapan & DB, W3–6 UI/Figma + form, W5–10 kode, W11–14 integrasi/testing, W15–16 perbaikan & presentasi.

- ✅ **Selesai/hampir:** 1 (persiapan), 2 (DB: ERD + migrasi + model), UI Figma (POV Customer lengkap dan sudah diuji ke 23 responden menurut laporan; file ada di Figma, ditautkan di [05-DESAIN-FIGMA.md](05-DESAIN-FIGMA.md)).
- 🟡 **Tertinggal:** Fase 0–4 selesai (katalog, akun, keranjang, likes, wishlist, checkout, pembayaran VA simulasi, Track Orders, admin kategori/produk/gambar/pesanan/dashboard laba). Fase 5: tes & dokumentasi selesai, tinggal deployment nyata, uji usability, foto asli. Masih kurang: admin Size Chart/Voucher/FAQ/Settings, halaman statis (About, Collections, Privacy), foto produk asli; 4b–4f (kode backend) baru sebagian kecil login saja; seeder produk & kategori (2d) belum ada.
- ⬜ **Belum dimulai:** 5a–5c (integrasi, testing, dokumentasi).

> Catatan: tanggal sistem hari ini 8 Des 2026; jika minggu 15–16 sudah dekat, gunakan **jalur MVP** di [02-ROADMAP.md](02-ROADMAP.md) §Prioritas.

## 6. Pembagian peran (dari laporan) dan kecocokannya dengan commit

| Anggota | Peran rencana | Aktivitas di git |
|---|---|---|
| Bezaliel (Liel) | Backend 1: arsitektur DB, auth, checkout, rekomendasi, deploy | Migrasi/model awal |
| Moch. Andy | Backend 2: produk/migrasi, keranjang/wishlist, API laporan | Cabang `andy`: isi model + migrate, MMC tabel |
| Ighfir | Frontend 1: state global, katalog, integrasi checkout | Terlibat Figma; belum ada halaman storefront |
| Niko | Frontend 2: komponen reusable, detail produk, admin dashboard | Terlibat Figma; belum ada halaman storefront |

(Pemetaan dari riwayat git di atas bersifat perkiraan; cek `git shortlog -sn` untuk angka sebenarnya.)
