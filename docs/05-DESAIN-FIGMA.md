# Desain Figma → Peta Implementasi

**File:** [C.dreams di Figma](https://www.figma.com/design/PpvqIS5VAqdkCPRxnzaGz0/C.dreams?node-id=0-1) (file key `PpvqIS5VAqdkCPRxnzaGz0`)

Dibaca pada 8 Des 2026 lewat Figma MCP. Isi dokumen ini diambil dari struktur file, teks di layar, dan screenshot alur utama. Layar lain belum saya lihat satu per satu. Untuk detail piksel, buka node-nya langsung di Figma.

## 1. Isi file

| Halaman Figma | Isi |
|---|---|
| **POV CUSTOMER** (`0:1`) | ±126 frame desktop 1440 px: seluruh layar sisi pembeli. Sebagian besar adalah **variasi state halaman Shop** (kombinasi filter) |
| **Style Guide + Components** (`23:619`) | Tombol (primary/secondary), logo, ikon Google Material, referensi visual, template kartu produk, input stok, palet warna, font, dan **alur utama 6 langkah** (node `1330:2071`) |
| **Poster** (`1194:1790`) | Materi poster (tidak relevan untuk kode) |

> **Tidak ada desain untuk admin.** Seluruh file hanya berisi POV Customer. Panel admin memang akan memakai template TailAdmin yang sudah ada di repo (CRUD Users/Provinsi/Kota). Itu sah dipakai, tapi Admin Dashboard (laporan penjualan/keuntungan) perlu sketsa sendiri.

## 2. Design tokens

| Token | Nilai | Catatan |
|---|---|---|
| Font | **Montserrat** (SemiBold dipakai di judul, ukuran H3 = 32 px, line-height 1.4) | Belum dimuat di `resources/css/app.css`; perlu ditambahkan (Google Fonts atau `@fontsource/montserrat`) |
| Latar | `#F5F5F5`, `#FFFFFF` | Variabel Figma: `baground-color` |
| Teks / aksen gelap | `#000000`, `#1F1F1F` | `#1F1F1F` = variabel `secondary-color`. Tombol utama dan footer berwarna hitam |
| Aksen | `#FF0000` (merah) | Dipakai di batas waktu bayar, tombol hapus, dan ikon alert |
| Abu-abu | `#808080`, `#A1A1A1` | Teks sekunder/placeholder |
| Layout | 1440 px, header 64 px, footer 294 px (hitam) | Hanya versi desktop. **Tidak ada desain mobile**, padahal target pengguna Gen Z |

Rencana pemakaian: daftarkan warna dan font ini sebagai tema Tailwind 4 (`@theme` di `app.css`) khusus layout toko, supaya tidak bentrok dengan warna admin TailAdmin.

## 3. Komponen yang harus dibuat

| Komponen | Sumber Figma | Dipakai di |
|---|---|---|
| `Navbar` (logo, SHOP · ABOUT · COLLECTIONS, EN, CART, ikon user, search overlay) | `navigation` (`1852:*`), `search-overlay` | Semua halaman |
| `Footer` (HELP: FAQ/Payment/Privacy Policy · CUSTOMER: Voucher/Track Orders · PRODUK: Apparel/Accessories · C.Dreams: sosial + kontak) | `footer` | Semua halaman |
| `ProductCard` (foto, nama, harga, ikon hati, varian *diskon*) | `card-product`, `card`, `card-diskon`, `love-like` | Home, Shop, Detail, Cart |
| `Button` primary/secondary, `QuantityInput`, `SizeSelector` | `button`, `input-stok`, `button-cart` | Detail, Cart |
| `FilterSidebar` (search, Availability, Category, Price) | `shop-*` | Shop |
| `SizeChartModal` | `sizechart`, `hoodie-chart`, `Pants-chart`, `ring-chart`, `necklake-chart`, `tshirt-chart` | Detail |
| `Alert` sukses/error | `succes-alert`, `error-alert` | Form |
| `Pagination` (`‹ 1 2 3 … 9 ›`), `SortSelect` | `shop-1` | Shop |
| Teks bergerak (marquee "Trends are fleeting but culture is timeless") | `Text-Moving` | Home |

## 4. Layar → route → data

| Layar Figma (frame) | Route usulan | Data / API yang dibutuhkan | Status backend |
|---|---|---|---|
| **Home** (`1007:991`) | `/` | Hero, daftar produk unggulan ("PRODUCTS" + tombol *View All*) | model `is_featured` ada, API belum |
| **Shop** (`shop-*`, ±40 state) | `/shop` | Produk + filter (lihat §5), sort, pagination | scope ada, API belum |
| **Detail produk** (`detail-produk-*`, `detail-pants-*`, `detail-produk-acc-*`) | `/product/:slug` | Galeri thumbnail, nama, harga, *Details* (spesifikasi), pilih ukuran, qty, **Add To Cart**, **Buy It Now**, deskripsi, **You May Also Like** (4 produk) | model ada, API belum |
| **Size chart** (modal) | modal di detail | Tabel ukuran per jenis (hoodie, pants, t-shirt, ring, necklace) | **belum dimodelkan** |
| **Cart** (`1855:10346`) | `/cart` | Tabel item, qty, hapus, *Delete All*, *Move to My Likes*, subtotal/total, *You May Also Like* | model ada, API belum |
| **Payment** (`598:815`) | `/payment/:invoice` | ID invoice, nama, telepon, email, rincian transaksi, nomor VA, nominal, batas waktu | model `Payment` ada |
| **Payment-Success / Failed** | `/payment/:invoice/result` | Status pembayaran | enum ada |
| **Login / Sign in** (`492:721` / `492:725`) | `/login`, `/register` | Email, password, konfirmasi password | login ada, **register belum** |
| **Account**, **Change Name**, **Change Password**, **Change Addresses**, **Edit/add Addresses** | `/account/*` | Profil, ganti password, buku alamat | belum |
| **Collections page**, **Collections and drops**, **styles hits 1–6** | `/collections`, `/collections/:slug` | Koleksi + *Style Hits* (padanan outfit) | model `Collection`/`StyleHint` ada |
| **About**, **Privacy policy** | `/about`, `/privacy-policy` | Konten statis | – |
| Footer: **FAQ**, **Voucher**, **Track Orders**, **Payment** | `/faq`, `/vouchers`, `/track-order`, `/help/payment` | FAQ, daftar voucher, lacak pesanan via nomor/resi | model ada |

## 5. Aturan yang tersirat dari desain Shop

- **Availability:** In Stock / Out of Stock (dengan jumlah). Ada state "shop out of stock" yang menampilkan hasil kosong atau produk habis. API perlu parameter `in_stock`.
- **Category:** hanya **Apparel** dan **Accessories** (dua kategori induk).
- **Price:** empat rentang tetap, yaitu `≤ 50.000`, `50.000–150.000`, `150.000–350.000`, `350.000+`. Frontend memetakannya ke `min_price`/`max_price`.
- **Sort by**, **Search**, dan **pagination** ada di halaman yang sama.
- Kombinasi Availability × Category × Price menghasilkan banyak frame di Figma. Itu satu halaman dengan state yang berbeda, **bukan** 40 halaman.

## 6. Selisih desain vs. rencana teknis

> **Semua poin di bawah sudah diputuskan** pemilik proyek. Lihat [06-KEPUTUSAN-DESAIN.md](06-KEPUTUSAN-DESAIN.md). Tabel ini dipertahankan sebagai catatan temuan awal.

| # | Selisih | Dampak |
|---|---|---|
| 1 | **Desain belum menampilkan ongkir dan voucher** di Cart/Payment: Subtotal = Total. Class diagram punya `shipping_cost`, `Voucher`, dan alamat. | Putuskan: ongkir flat/gratis? Di mana voucher dimasukkan (footer menyebut halaman *Voucher*)? |
| 2 | **Checkout tidak punya layar sendiri.** Alur: Cart → *Check Out* → langsung halaman Payment VA. Alamat dikelola di Account. | `CheckoutService` tetap dipakai, tetapi pemilihan alamat harus muncul entah di Cart atau di Account. Perlu keputusan UX |
| 3 | **Wishlist disebut "My Likes"** (ikon hati). Tidak ada halaman daftar like di frame yang saya baca. | Halaman *My Likes* mungkin perlu didesain, atau dibuat sederhana sebagai grid `ProductCard` |
| 4 | **Size chart** per jenis produk ada di desain, tapi tidak ada di model data. | Opsi MVP: simpan JSON `size_chart` di `categories` atau file statis per tipe |
| 5 | **Warna produk:** Cart menampilkan `Colour : 08 Dark Gray`, tapi pemilih warna tidak terlihat di Detail pada screenshot. | Cek `detail-produk-*`. Skema varian (`color_name`) sudah siap |
| 6 | **Track Orders** dan **Voucher** ada di footer, tetapi layarnya tidak saya temukan. | Perlu didesain atau disederhanakan |
| 7 | **Bahasa:** toggle `EN` di navbar. `react-i18next` sudah ada di repo, tetapi baru locale `en`. | Fase 6 |
| 8 | Hanya **desktop 1440**. Tidak ada tampilan mobile. | Tentukan perilaku responsif sendiri (minimal grid 1–2 kolom, menu hamburger) |
| 9 | Data contoh di desain (mis. *Gravity Acid-Washed Panel Hoodie* Rp 180.000, *Ballistic Canvas Overcoat*, *Alfavito Sweater*, *Army Bomber Jacket*) | Bisa dipakai sebagai **bahan seeder produk** agar demo mirip prototipe |
| 10 | Kemungkinan salah ketik di desain: logo "C.DREAM", font "Pallete", nomor invoice 11 digit. | Cek ulang sebelum presentasi |

## 7. Alur utama yang sudah diuji (Style Guide, node `1330:2071`)

`Home → Shop → Detail Produk → Size Chart → Cart → Payment (Virtual Account)`

Urutan inilah yang menentukan prioritas **MVP storefront**. Lihat [02-ROADMAP.md](02-ROADMAP.md).
