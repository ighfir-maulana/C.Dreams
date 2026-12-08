# C.Dreams — Roadmap & Backlog

Disusun dari audit di [01-STATUS-PROYEK.md](01-STATUS-PROYEK.md) dan desain di [05-DESAIN-FIGMA.md](05-DESAIN-FIGMA.md). Alur utama desain: **Home → Shop → Detail → Size Chart → Cart → Payment VA**. Ukuran: **S** ≤ ½ hari, **M** ≈ 1 hari, **L** 2–3 hari. Pembagian PIC mengikuti peran di laporan Step 1 (Liel = Backend 1, Andy = Backend 2, Ighfir = Frontend 1, Niko = Frontend 2) — silakan ubah sesuai kesepakatan tim.

## Prioritas: jalur MVP

Tujuan MVP = pembeli bisa **daftar → lihat katalog → lihat detail → keranjang → checkout → lihat pesanan**, dan admin bisa **kelola produk & pesanan + lihat laporan**. Semua di luar itu (koleksi/style hint, voucher, FAQ, wishlist, i18n, track order lanjutan) ditaruh setelah MVP.

```
Fase 0  Bersih-bersih & fondasi        (±2 hari)
Fase 1  Katalog publik                 (±1 minggu)   ← modul 2,3,4 laporan
Fase 2  Akun pembeli + keranjang  ✅ selesai   ← modul 1 + wishlist/cart
Fase 3  Checkout & pesanan             (±1 minggu)
Fase 4  Admin: produk, pesanan, dashboard  ✅ selesai  ← modul 5
Fase 5  Integrasi, testing, dokumentasi (minggu 11–16 timeline)
Fase 6  Nilai tambah (setelah MVP)
```

## Fase 0 — Bersih-bersih & fondasi

**Status (8 Des 2026): selesai dan teruji.** `composer install`, `npm install`, `migrate:fresh --seed`, `php artisan test` (8 tes lulus), `tsc --noEmit`, dan `npm run build` semuanya berhasil. Pengecualian: 0.8 (kebijakan cabang) sengaja dilewati atas permintaan pemilik proyek ("kerjakan sendiri"). Keputusan desain 0.10 ada di [06-KEPUTUSAN-DESAIN.md](06-KEPUTUSAN-DESAIN.md).

| ID | Tugas | Ukuran | PIC |
|---|---|:-:|---|
| 0.1 ✅ | Hapus folder salinan `C.Dreams/` (untracked) di dalam repo | S | Siapa pun |
| 0.2 ✅ | Setup lokal sesuai [03-SETUP-LOKAL.md](03-SETUP-LOKAL.md); tambahkan `JWT_SECRET` & contoh MySQL di `.env.example` — `.env.example` kini MySQL + `JWT_SECRET` | S | Liel |
| 0.3 ✅ | Auth = **JWT saja**. Paket Sanctum dicabut (`composer remove`), `config/sanctum.php` dan migrasi `personal_access_tokens` dihapus. Terpasang: dependensi PHP/JS lengkap + `laravel/boost` (dev). `php artisan boost:install` belum dijalankan (interaktif dan menulis ulang `CLAUDE.md`/`AGENTS.md`) | S | Liel |
| 0.4 ✅ | Putuskan peran: pakai tabel `roles`. Hapus `app/Enums/UserRole.php` atau sinkronkan — enum dihapus | S | Liel |
| 0.5 ✅ | Middleware `role:` (mis. `EnsureRole`) + pasang di route admin; pisahkan route publik / pembeli / admin di `routes/api.php` — `EnsureRole` + alias `role`; route admin dijaga | M | Liel |
| 0.6 ✅ | Perbaiki `UserController` (tambah `role_id`, `phone`) | S | Andy |
| 0.7 ✅ | Migrasi + model `Setting` (key/value; mis. `shipping_cost`, `order_expiry_hours`) — migrasi + model `Setting` (seeder nilai awal belum) | S | Andy |
| 0.8 ⏭ | Kebijakan cabang Git — **dilewati**, dikerjakan sendiri oleh pemilik proyek | S | – |
| 0.10 ✅ | Rapat keputusan desain — hasil di [06-KEPUTUSAN-DESAIN.md](06-KEPUTUSAN-DESAIN.md). Skema (size chart, likes, wishlist varian, kode warna, locale) dan seeder data contoh sudah dibuat | S | Semua |
| 0.11 ✅ | Pasang font **Montserrat** + token warna Figma (`#F5F5F5 #FFFFFF #000000 #1F1F1F #FF0000 #808080 #A1A1A1`) sebagai tema Tailwind khusus storefront — token `cd-*` + font Montserrat di `app.css` | S | Ighfir |
| 0.9 ✅ | Template TailAdmin dipangkas: Calendar, Charts, Forms, Tables, UI Elements, Blank, serta komponen pendukungnya dihapus (±60 file). Sidebar & route disesuaikan. Dashboard `Ecommerce` dipertahankan untuk dijadikan dashboard admin. Link sidebar *District* belum punya halaman. Juga memperbaiki `tsconfig.app.json` (alias `@/` dan `include` salah) | M | Niko |

### Tambahan dari keputusan desain (lihat [06](06-KEPUTUSAN-DESAIN.md))

| ID | Tugas | Ukuran |
|---|---|:-:|
| D.1 | `CheckoutService`: subtotal − diskon voucher + ongkir (`Setting`) dalam satu transaksi; invoice `INV-YYMMDD-NNNNN`, VA simulasi 13 digit | L |
| D.2 | Layar Checkout (alamat, ringkasan, voucher, ongkir) + baris Diskon/Ongkir di Cart & Payment | L |
| D.3 | Fitur **My Likes** (`product_likes`, `/account/likes`) dan **Wishlist** berbasis varian (`/account/wishlist`), tombol *Move to Wishlist* di Cart | M |
| D.4 | Admin **Size Charts** (CRUD + editor tabel) dan modal Size Chart di Detail | M |
| D.5 | Pemilih warna (swatch) + ukuran berbasis varian di Detail; nonaktifkan kombinasi stok 0 | M |
| D.6 | Halaman **Track Orders** dan **Voucher** (gaya sistem) | M |
| D.7 | Terapkan `t()` ke halaman admin yang masih hard-coded; simpan `users.locale`; terjemahan konten statis | M |
| D.8 | Responsif mobile-first untuk seluruh storefront (aturan di 06 §8) | L (tersebar) |
| D.9 | Unduh aset gambar produk dari Figma + isi `product_images` di seeder | S |
| D.10 | Ganti angka size chart sementara (tee, pants, ring, necklace) dengan ukuran asli | S |

## Fase 1 — Katalog publik (Modul 2, 3, 4)

**Backend** (route publik, tanpa auth):

| ID | Tugas | Ukuran | PIC |
|---|---|:-:|---|
| 1.1 ✅ | `CategorySeeder` (hierarki) + `ProductSeeder` (±20 produk dengan varian size/warna, gambar contoh) — *item 2d timeline* — 10 produk dari Figma (`ProductSeeder`), kategori, size chart | M | Andy |
| 1.2 ✅ | `GET /api/products` — pakai scope `active/search/filter/sort`, paginasi; Resource JSON (harga tampil, gambar utama, stok) — `GET /api/products`: q, category, min/max_price (harga efektif), **in_stock**, size, color, sort, paginasi + `facets` | M | Andy |
| 1.3 ✅ | `GET /api/products/{slug}` — detail + varian + gambar + `related()` ("You may also like") — `GET /api/products/{slug}` + varian, size chart, related | M | Andy |
| 1.4 ✅ | `GET /api/categories` (tree) — `GET /api/categories` | S | Andy |
| 1.5 | Rekomendasi sesuai laporan: "produk yang sering dibeli" — mulai dari `featured`/`related`, lalu agregasi `order_items` (`SUM(quantity)` per produk) setelah ada data pesanan | M | Liel |
| 1.6 | `storage:link` + upload gambar produk (bagian dari 4.x) | S | Andy |

**Frontend** (buat layout storefront terpisah dari `AppLayout` admin):

| ID | Tugas | Ukuran | PIC |
|---|---|:-:|---|
| 1.7 ✅ | `StoreLayout`: `Navbar` (SHOP · ABOUT · COLLECTIONS · EN · CART · user, search overlay) + `Footer` hitam (HELP/CUSTOMER/PRODUK/kontak) sesuai Figma + routing publik di `App.tsx` — `StoreLayout`, `Navbar` (EN/ID, burger mobile), `Footer` | M | Ighfir |
| 1.8 ✅ | Komponen reusable (node Figma ada di §3 dokumen 05): `ProductCard` (+ varian diskon, ikon hati), `FilterSidebar`, `SortSelect`, `Pagination`, `QuantityInput`, `SizeSelector`, `Button`, `Alert`, `Modal` — `ProductCard`, `Pagination`, `SizeChartModal`, filter di Shop | M | Niko |
| 1.9 ✅ | Halaman Home: hero, marquee "Trends are fleeting but culture is timeless", grid *Products* + *View All* — hero + marquee + produk unggulan (foto hero belum ada) | M | Ighfir |
| 1.10 ✅ | Halaman Shop (`/shop`): Availability (in/out of stock), Category (Apparel/Accessories), Price (4 rentang tetap), search, sort, paginasi, state di URL query — filter Availability/Category/Price/search/sort/paginasi di URL; drawer filter di mobile | L | Ighfir |
| 1.12 ✅ | Backend: tambah filter `in_stock` ke `Product::scopeFilter` + hitungan stok per filter — filter `in_stock` + facet count | S | Andy |
| 1.13 ✅ | Size chart: simpan per jenis (hoodie, pants, tee, ring, necklace) lalu tampilkan lewat modal di Detail — `size_charts` + endpoint `/api/size-charts/{slug}` + modal | M | Andy / Niko |
| 1.11 ✅ | Halaman Detail (`/product/:slug`): thumbnail galeri, Details, ukuran + *Size Chart*, qty, **Add To Cart** / **Buy It Now**, deskripsi, *You May Also Like* (4 produk). Ada 3 varian layout: apparel, pants, accessories — galeri, swatch warna, ukuran per warna, stok, qty, Size Chart modal, related. Tombol Add to Cart/Buy Now baru memvalidasi ukuran (aksi sebenarnya di Fase 2) | L | Niko |

## Fase 2 — Akun pembeli, keranjang, wishlist (Modul 1 + F-04/F-15) ✅ SELESAI

> Selesai 8 Des 2026: register/login storefront, `AuthContext`, Cart, My Likes vs Wishlist (berbasis varian), Account (profil, password, alamat). 32 tes lulus. Checkout masih dinonaktifkan di Cart sampai Fase 3.

| ID | Tugas | Ukuran | PIC |
|---|---|:-:|---|
| 2.1 ✅ | `POST /api/register` (role `pembeli`, auto-login → token) + throttle | S | Liel |
| 2.2 ✅ | UI Sign In / Sign Up versi C.Dreams (ganti template); redirect: admin → `/admin`, pembeli → `/` | M | Niko |
| 2.3 ✅ | `AuthContext` global (user, token, role) menggantikan pembacaan `localStorage` tersebar | M | Ighfir |
| 2.4 ✅ | API Cart: `GET /cart`, `POST /cart/items`, `PATCH /cart/items/{uuid}` (qty, selected), `DELETE`; validasi stok via `ProductVariant::hasStock()` | M | Andy |
| 2.5 ✅ | `CartContext` + halaman Cart: tabel item, qty, hapus, *Delete All*, *Move to My Likes*, total, *You May Also Like*, badge counter | L | Ighfir |
| 2.6 ✅ | API Wishlist (disebut **My Likes** di desain): toggle ikon hati di `ProductCard`, daftar, pindah dari/ke keranjang | M | Andy / Niko |
| 2.7 ✅ | API & halaman Account: Change Name, Change Password | M | Liel / Niko |
| 2.8 ✅ | API & halaman Change Addresses / Edit-add Addresses (butuh data wilayah, lihat 3.1) | M | Andy / Niko |

## Fase 3 — Checkout & pesanan (F-05…F-09, F-12) ✅ SELESAI

> Selesai 8 Des 2026. Catatan: 3.4 dibuat sederhana (simulasi VA langsung di `CheckoutService`, tanpa interface `PaymentGateway`; pisahkan bila nanti memakai gateway sungguhan). 3.1 memakai data wilayah contoh (3 provinsi); CRUD District/Village admin masuk Fase 4. 41 tes lulus.

| ID | Tugas | Ukuran | PIC |
|---|---|:-:|---|
| 3.1 ✅ | Data wilayah: pilih sumber (seed dari dataset wilayah Indonesia, atau cukup provinsi+kota+kecamatan untuk MVP); CRUD `District`/`Village` + endpoint publik berantai `provinces → cities → districts` | M | Andy |
| 3.2 ✅ | `CheckoutService`: `preview()` (subtotal, ongkir dari `Setting`, voucher) dan `placeOrder()` dalam **satu transaksi DB**: kunci baris varian, `decrementStock`, snapshot ke `order_items`/alamat, buat `Payment`, log status awal | L | Liel |
| 3.3 ✅ | "Buy It Now" (checkout satu produk tanpa cart) memakai service yang sama | S | Liel |
| 3.4 ✅ | Pembayaran simulasi: `PaymentGateway` interface + `SimulatedVirtualAccountGateway` (buat nomor VA, endpoint "simulasikan bayar" untuk demo) | M | Liel |
| 3.5 ✅ | Job/command terjadwal `orders:expire` (pesanan lewat `expires_at` → `expired`, stok & kuota voucher dikembalikan) + daftarkan di `routes/console.php` | M | Liel |
| 3.6 ✅ | UI: tombol *Check Out* di Cart → halaman **Payment With A Virtual Account** (invoice, data pembeli, rincian, kode VA, nominal, batas waktu merah) → **Payment-Success / Failed**. Letak pilih alamat/voucher menunggu keputusan 0.10 | L | Ighfir |
| 3.7 ✅ | Riwayat pesanan & **Track Orders** (status, timeline dari `OrderStatusLog`, resi); layar belum didesain | M | Niko |

## Fase 4 — Admin (Modul 5 + F-13/F-14/F-20) ✅ SELESAI

> Selesai 9 Des 2026. Keputusan laba: kolom `products.cost_price` + snapshot `order_items.unit_cost` (migrasi `2026_12_09_000000`). Pesanan lama (sebelum migrasi) bermodal 0, jadi labanya tampak 100%. 4.5 dibuat sederhana: menu admin masih ditulis di `AppSidebar.tsx`, belum dari tabel `menus`. Belum dikerjakan: admin Size Chart, Voucher, FAQ, District/Village, Settings (ongkir). 48 tes lulus.

Bisa dikerjakan paralel sejak Fase 0 selesai; pola halaman sudah ada (lihat CRUD Province/City & Users).

| ID | Tugas | Ukuran | PIC |
|---|---|:-:|---|
| 4.1 ✅ | CRUD Kategori (API + halaman) | S | Andy / Niko |
| 4.2 ✅ | CRUD Produk + varian (size, warna, stok, SKU) + upload banyak gambar + set gambar utama + soft delete | L | Andy / Niko |
| 4.3 ✅ | Kelola Pesanan: daftar + filter status, detail, ubah status via `Order::transitionTo()` (paid → processing → shipped + input resi → completed / cancel) | L | Liel / Niko |
| 4.4 ✅ | **Dashboard admin** (inti Modul 5): total penjualan, jumlah terjual **per item**, **laporan keuntungan** per produk/periode, produk terlaris, pesanan terbaru — ganti data dummy `Dashboard/Ecommerce` | L | Andy / Niko |
| 4.6 ✅ | Karena **tidak ada desain admin di Figma**, buat wireframe singkat untuk Dashboard, Produk, Pesanan sebelum coding (boleh langsung memakai komponen TailAdmin) | S | Niko |
| 4.5 ✅ | Menu sidebar dari tabel `menus` sesuai role (seeder menu admin baru) | S | Ighfir |

> **Keputusan yang harus diambil untuk laporan keuntungan:** skema sekarang hanya menyimpan `price`/`unit_price` (harga jual). Untuk *keuntungan* perlu **harga modal**. Tambahkan kolom `cost_price` di `products` (atau `product_variants`) dan snapshot `unit_cost` di `order_items`. Tanpa ini, dashboard hanya bisa menampilkan *omzet*, bukan *keuntungan*. Putuskan sebelum membuat migrasi order_items final.

## Fase 5 — Integrasi, testing, dokumentasi (5a–5c)

> Status 9 Des 2026: **5.1, 5.2, 5.4 selesai** (49 tes hijau, `ExampleTest` unit bawaan tetap lulus, README + ERD + class mapping di [07](07-ERD-DEPLOYMENT-PENGUJIAN.md)). **5.3** daftar uji manual sudah ditulis dan alur utama sudah dicoba lewat browser, uji usability responden menunggu tim. **5.5** langkah deployment didokumentasikan dan `migrate:fresh --seed` + `schedule:list` diverifikasi, hosting sungguhan belum dilakukan. **5.6** seeder gambar placeholder SVG (`ProductImageSeeder`) siap; foto produk asli belum ada.

| ID | Tugas | Ukuran |
|---|---|:-:|
| 5.1 ✅ | Feature test backend (PHPUnit, `RefreshDatabase`): auth, katalog filter, cart stok, checkout (stok berkurang, voucher), expire, hak akses admin vs pembeli | L |
| 5.2 ✅ | Perbaiki/hapus `ExampleTest` bawaan (route `/` merender SPA) | S |
| 5.3 🟡 | Uji manual alur lengkap + ulang uji usability (target seperti 23 responden sebelumnya) | M |
| 5.4 ✅ | Dokumentasi: update README (setup + akun demo), diagram class sesuai implementasi, ERD final | M |
| 5.5 🟡 | Deployment (Liel): hosting/VPS atau demo lokal; `npm run build`, `php artisan optimize`, scheduler/cron | M |
| 5.6 🟡 | Persiapan presentasi + data demo yang meyakinkan (seeder produk bergambar) | M |

## Fase 6 — Setelah MVP

> Update 2: reset password (`/forgot-password`, `/reset-password`, email via `MAIL_MAILER`), email status pesanan (`OrderStatusNotification`), ekspor CSV (pesanan + laporan penjualan), analitik per kategori/rata-rata pesanan/pelanggan baru, menu Beranda + dropdown bahasa, foto produk & hero dari Figma (`database/seeders/images`, `public/images`), dan perbaikan overflow mobile sudah selesai.

> Update: admin Voucher/Size Chart/FAQ/District/Village/Collections/Style Hits/Settings, halaman storefront Collections + Style Hits, dan i18n admin (sebagian) sudah selesai.

Voucher (admin + pakai di checkout; halaman *Voucher* di footer), Collections & *Styles Hits* (outfit items), About, Privacy Policy, FAQ, tampilan **mobile/responsif** (belum didesain), i18n EN/ID penuh (toggle EN sudah di navbar), reset password & email notifikasi, size chart, ekspor CSV, grafik analitik tambahan.

## Definition of Done (usulan)

1. Endpoint punya validasi + otorisasi sesuai role.
2. Ada minimal 1 feature test untuk jalur utama.
3. UI dicek di lebar mobile (target pengguna Gen Z → mobile-first) dan dark/light tidak rusak.
4. PR lolos review, `npm run build` dan `php artisan test` hijau.
5. Dokumen `docs/` ikut diperbarui bila ada keputusan baru.
