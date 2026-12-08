# Keputusan Desain & Sistem (hasil rapat 0.10)

Jawaban pemilik proyek atas 10 selisih di [05-DESAIN-FIGMA.md §6](05-DESAIN-FIGMA.md), diterjemahkan menjadi aturan sistem. Status: **Putus** = sudah jadi aturan; **Skema siap** = migrasi/model/seeder sudah ada; **Backlog** = tinggal dibangun.

| # | Topik | Keputusan | Status |
|---|---|---|---|
| 1 | Ongkir & voucher di Cart/Payment | Ditambahkan di UI sesuai desain sistem (lihat §1) | Putus · Selesai (Fase 3) |
| 2 | Checkout | Layar checkout dibuat sendiri antara Cart dan Payment (§2) | Putus · Selesai (Fase 3) |
| 3 | Wishlist vs My Likes | Dibedakan jadi dua fitur (§3) | Putus · Skema siap |
| 4 | Size chart | Tabel `size_charts` bersama, ditautkan ke produk (§4) | Putus · Skema siap · seed siap |
| 5 | Warna produk | Pemilih warna berbasis varian + kode warna (§5) | Putus · Skema siap |
| 6 | Track Orders & Voucher | Halaman baru sesuai gaya sistem (§6) | Putus · Selesai (Fase 3) |
| 7 | Bahasa | EN + ID, default ID (§7) | Dasar siap |
| 8 | Mobile | Storefront responsif mobile-first (§8) | Putus · Aturan siap |
| 9 | Data contoh | Seeder dari data Figma (§9) | Siap |
| 10 | Salah ketik desain | Dicatat, kode memakai ejaan benar (§10) | Putus |

## 1. Ongkir dan voucher

**Ongkir** (`Setting`, dapat diubah admin):
- `shipping_flat_cost` = Rp 20.000 (ongkir flat seluruh Indonesia untuk MVP).
- `free_shipping_min` = Rp 500.000. Subtotal di atas ini gratis ongkir (0 = fitur mati).
- Ongkir per wilayah (provinsi/kota) ditunda sampai data wilayah lengkap.

**Voucher:**
- Pembeli memasukkan kode di Cart/Checkout (field *Voucher code* + tombol *Apply*). Server menghitung diskon dengan `Voucher::isUsable()` dan `discountFor()`.
- Satu voucher per pesanan. Diskon dihitung dari subtotal, bukan ongkir.
- Ringkasan total menjadi: `Subtotal − Diskon + Ongkir = Total`. Baris Diskon dan Ongkir muncul di Cart, Checkout, dan Payment.
- Contoh data: `WELCOME10` (10%, maks. Rp 30.000, min. Rp 100.000) dan `HEMAT20K` (potongan Rp 20.000, min. Rp 200.000).
- Halaman **Voucher** (footer) menampilkan daftar voucher aktif beserta syaratnya.

## 2. Checkout

Alur: `Cart → Checkout → Payment (VA) → Success/Failed`.

Layar Checkout berisi tiga bagian:
1. **Alamat pengiriman:** pilih dari buku alamat atau tambah baru (komponen sama dengan *Change Addresses*).
2. **Ringkasan pesanan:** item, subtotal, voucher, ongkir, total.
3. **Tombol "Bayar":** membuat `Order` + `Payment` lewat `CheckoutService::placeOrder()`.

Tombol *Buy It Now* di Detail langsung ke Checkout dengan satu item (tanpa menyentuh keranjang).

## 3. Wishlist vs My Likes

| | **My Likes** | **Wishlist** |
|---|---|---|
| Tujuan | Menandai produk yang disukai (ringan) | Menyimpan pilihan yang ingin dibeli nanti |
| Ikon / tempat | Hati di `ProductCard` & Detail | Tombol *Save to Wishlist* / *Move to Wishlist* di Cart dan Detail |
| Yang disimpan | Produk saja | Produk **+ varian** (ukuran & warna) |
| Tabel | `product_likes (user_id, product_id)` | `wishlists (user_id, product_id, product_variant_id)` |
| Halaman | `/account/likes` (grid kartu produk) | `/account/wishlist` (daftar dengan tombol *Add to cart*) |
| Aksi di Cart | – | *Move to Wishlist* (menggantikan "Move to My Likes" di Figma) |

## 4. Strategi size chart

- Tabel `size_charts` (`slug`, `name`, `unit`, `columns` JSON, `rows` JSON) menampung satu panduan ukuran **per jenis** (hoodie, tee, pants, ring, necklace). Banyak produk memakai satu chart yang sama, sehingga tidak ada duplikasi.
- `products.size_chart_id` menautkan produk ke chart-nya. Produk tanpa chart tidak menampilkan tombol *Size Chart*.
- Detail produk memuat chart lewat relasi `Product::sizeChart()`, lalu ditampilkan di modal (desain Figma node `sizechart`).
- Admin mengelola chart di menu baru **Size Charts** (CRUD sederhana, editor tabel).
- Angka **hoodie** diambil dari Figma. Angka tee, pants, ring, dan necklace di seeder masih **sementara** dan harus diganti dengan ukuran asli.

## 5. Warna produk

- Warna adalah atribut **varian** (`color_name`, `color_hex`, dan baru `color_code`). Contoh: kode `08`, nama `Dark Gray`, hex `#4B4B4B`. Tampilannya `08 Dark Gray`, sama dengan Cart di Figma.
- Detail produk menampilkan **swatch** bulat per warna (dari `color_hex`) dan tombol ukuran. Kombinasi warna × ukuran yang `stock = 0` dinonaktifkan.
- Cart, pesanan, dan Payment menampilkan `Size : L · Colour : 08 Dark Gray` dari snapshot `order_items.size` dan `order_items.color`.
- Aturan kode: SKU = `CD-<NOMOR PRODUK 3 DIGIT>-<UKURAN>-<KODE WARNA>`, mis. `CD-001-L-08`.

## 6. Track Orders dan Voucher (halaman baru)

Mengikuti gaya sistem yang ada: latar `#F5F5F5`/putih, teks hitam, judul Montserrat SemiBold, tombol hitam, aksen merah hanya untuk peringatan.

- **Track Orders** (`/track-order`): input nomor invoice. Hasilnya berupa ringkasan pesanan dan **timeline** dari `OrderStatusLog` (Pending payment → Paid → Processing → Shipped → Completed), plus nomor resi bila ada. Pembeli yang login juga melihatnya di *Riwayat pesanan*.
- **Voucher** (`/vouchers`): kartu voucher (kode, deskripsi, syarat, masa berlaku) dengan tombol *Copy code*.

## 7. Bahasa

- Bahasa: **Indonesia (id)** dan **English (en)**. Bahasa awal = **id**, atau mengikuti pilihan terakhir pengguna, atau bahasa peramban bila didukung.
- File terjemahan: `resources/js/locales/{en,id}/common.json` (admin) dan `store.json` (storefront: nav, footer, Shop, Detail, Cart, Payment, Auth). Kunci yang belum diterjemahkan jatuh ke English.
- Tombol `EN`/`ID` di navbar mengganti bahasa; bendera ID sudah ditambahkan ke daftar bahasa admin.
- Kolom `users.locale` (default `id`) menyimpan preferensi bahasa akun.
- **Belum:** sebagian besar teks halaman admin (Users, Province, City) masih hard-coded Inggris/Indonesia campuran dan belum memakai `t()`. Konten produk (nama, deskripsi) tidak diterjemahkan.

## 8. Mobile friendly

Figma hanya 1440 px, jadi aturan responsif ditetapkan di sini:

| Breakpoint | Perilaku |
|---|---|
| < 640 px (mobile) | Navbar: logo + ikon cart + hamburger (menu SHOP/ABOUT/COLLECTIONS di drawer). Grid produk 2 kolom. Filter Shop jadi *bottom sheet*. Detail: galeri di atas, info di bawah, tombol *Add To Cart* menempel di bawah layar. Cart: item bertumpuk (kartu), ringkasan di bawah |
| 640–1023 px (tablet) | Grid 3 kolom, filter sebagai drawer samping |
| ≥ 1024 px | Mengikuti desain Figma (sidebar filter kiri, grid 3–4 kolom) |

Aturan kerja: tulis kelas Tailwind **mobile-first** (tanpa prefix = mobile, lalu `md:` dan `lg:`), target sentuh minimal 44 px, tanpa hover-only, uji di lebar 375 px. Tema admin sudah responsif bawaan TailAdmin.

## 9. Data contoh

`php artisan migrate:fresh --seed` mengisi:
- 2 kategori: **Apparel**, **Accessories**.
- 10 produk dari Figma dengan varian ukuran dan warna (stok contoh). Nama dan harga dari Figma: Gravity Acid-Washed Panel Hoodie 180.000, Alfavito Sweater 350.000, Faux Hoodie Raiwek 300.000, Army Bomber Jacket 200.000, Ballistic Canvas Overcoat 100.000, The Occult Sigil Oversized Tee 80.000, Mistic T Shirt 60.000 (promo 50.000, hanya contoh), The Occult Chained Pants 150.000, The Sterling Curb Chain 50.000. **Sterling Signet Ring** (70.000) saya tambahkan sendiri agar chart *ring* ada contohnya.
- 5 size chart, 4 pengaturan toko, 2 voucher, 3 FAQ.
- **Belum ada gambar produk.** Aset di Figma masih harus diunduh dan dimasukkan ke `storage/app/public/products`.

## 10. Kesalahan di desain (perbaikan)

| Temuan | Perbaikan di kode | Tindak lanjut di Figma (oleh perancang) |
|---|---|---|
| Logo tertulis **"C.DREAM"** | Seluruh teks/judul/title memakai **"C.Dreams"** | Perbarui komponen `logo` (`31:7`) |
| **"Pallete"** (frame *color pallete*, teks *COLOR PALETE*) | Token memakai nama `palette` | Ganti nama frame dan teks |
| Nomor invoice **11 digit** (`73773840820`) tidak punya format | Format baku: **`INV-YYMMDD-NNNNN`**, mis. `INV-261208-00001` (awalan dari `invoice_prefix`, nomor urut harian 5 digit) | Perbarui contoh di layar Payment |
| Nomor VA 8 digit (`53387704`) | Format baku VA simulasi: **13 digit** (`88` + 11 digit) | Perbarui contoh |

> Catatan: saya tidak mengubah file Figma. Perbaikan di tabel kanan perlu dilakukan di Figma oleh perancang.
