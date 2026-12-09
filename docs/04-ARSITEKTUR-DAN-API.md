# Arsitektur & Rancangan API

Dokumen ini = **kondisi saat ini** + **rancangan endpoint yang perlu dibuat**, supaya backend dan frontend bisa bekerja paralel dengan kontrak yang sama.

## 1. Arsitektur saat ini

```
Browser (React SPA)  ──Axios /api, Bearer JWT──►  Laravel (routes/api.php)
        ▲                                              │ Eloquent
        │  routes/web.php: catch-all → view app.blade  ▼
        └──────────── Vite (resources/js) ─────────  MySQL/SQLite
```

- SPA di `resources/js` (entry `main.tsx`, routing `App.tsx`). `routes/web.php` mengembalikan `view('app')` untuk semua path selain `/api*`.
- Token JWT disimpan di `localStorage` (`lib/auth.ts`); interceptor Axios (`lib/api.ts`) menambah header dan memanggil `logout()` saat 401.
- Model memakai `id` internal (disembunyikan) + `uuid` publik untuk URL (`HasPublicUuid`, `getRouteKeyName() = uuid`).
- Pola CRUD acuan (salin pola ini): `ProvinceController` + `pages/Locations/Province/{index,form}.tsx`.

## 2. Model data (ringkas)

```
roles ─< users ─┬< addresses >─ villages >─ districts >─ cities >─ provinces
                ├─ carts ─< cart_items >─ product_variants
                ├< wishlists >─ products
                └< orders ─┬< order_items (snapshot) 
                           ├─ payments (1:1)
                           ├< order_status_logs
                           └─ vouchers (opsional)
categories (self-ref) ─< products ─┬< product_variants (size, warna, stok)
                                   ├< product_images
                                   └>< style_hints (pivot style_hint_products) >─ collections
size_charts ─< products     users ─< product_likes >─ products   (My Likes)
wishlists: user + product + product_variant (Wishlist)
menus >─< roles      faqs      settings (key/value: ongkir, masa bayar, prefix invoice)
```

Status pesanan (`OrderStatus`): `pending_payment → paid → processing → shipped → completed`, cabang `cancelled`/`expired`. Status bayar (`PaymentStatus`): `pending/paid/failed/expired`. Aturan transisi ada di `Order::canTransitionTo()`.

## 3. Endpoint yang sudah ada

| Method | Path | Auth | Keterangan |
|---|---|---|---|
| POST | `/api/login` | – | `{email,password}` → `{access_token,token_type,expires_in}` |
| GET | `/api/me` | JWT | user saat ini |
| POST | `/api/logout` · `/api/refresh` | JWT | |
| GET | `/api/roles` | JWT + role admin | dropdown role |
| apiResource | `/api/users` | JWT + role `superadmin`/`admin` (403 untuk pembeli) | `search`, `per_page` |
| apiResource | `/api/provinces` | JWT + role admin | `search`, `sort_by`, `sort_dir`, `per_page` |
| apiResource | `/api/cities` | JWT + role admin | |
| ~~GET~~ | ~~`/api/user`~~ | – | sisa template Sanctum, **sudah dihapus** |

### Katalog publik (sudah ada, Fase 1)

| Method | Path | Catatan |
|---|---|---|
| GET | `/api/products` | `q`, `category`, `min_price`, `max_price` (harga efektif = diskon bila ada), `in_stock` (0/1), `size`, `color`, `on_sale`, `is_new`, `is_featured`, `sort` (`newest`\|`price_asc`\|`price_desc`\|`name`), `page`, `per_page` (maks 48). Respons: `data[]`, `meta`, `links`, `facets{in_stock,out_of_stock}` |
| GET | `/api/products/{slug}` | `data` + `variants[]`, `images[]`, `size_chart`, `related[]` (hanya produk aktif, selain itu 404) |
| GET | `/api/categories` | pohon + `products_count` |
| GET | `/api/size-charts/{slug}` | tabel ukuran |


### Akun pembeli (sudah ada, Fase 2)

| Method | Path | Catatan |
|---|---|---|
| POST | `/api/register` | role `pembeli`, mengembalikan token + user (throttle) |
| GET | `/api/regions/provinces` · `/cities?province=` · `/districts?city=` | publik, uuid |
| GET/PATCH | `/api/account` · POST `/api/account/password` | nama, telepon, locale; ganti password cek `current_password` |
| apiResource | `/api/addresses` · POST `/api/addresses/{uuid}/default` | alamat pertama otomatis default; wilayah divalidasi konsisten |
| GET/POST/PATCH/DELETE | `/api/cart` · `/api/cart/items[/{uuid}]` · POST `/api/cart/items/{uuid}/move-to-wishlist` | respons `{data, summary{count,selected_count,subtotal}}`, validasi stok |
| GET/POST/DELETE | `/api/likes` (toggle per slug) · `/api/wishlist` (per varian uuid) | My Likes vs Wishlist |

### Checkout & pesanan (sudah ada, Fase 3)

| Method | Path | Catatan |
|---|---|---|
| POST | `/api/checkout/preview` | `{voucher_code?, buy_now?{variant_uuid,quantity}}` → item, subtotal, diskon, ongkir, total. Voucher salah → 422 `voucher_code` |
| POST | `/api/checkout` | + `address_uuid`. Membuat Order+Payment dalam satu transaksi, mengurangi stok, memakai voucher, mengosongkan item cart terpilih. Invoice `INV-YYMMDD-NNNNN`, VA 13 digit |
| GET | `/api/orders` · `/api/orders/{uuid}` · `/api/payments/{invoice}` | milik sendiri; pesanan lewat batas bayar otomatis `expired` saat dibuka |
| POST | `/api/orders/{uuid}/pay-simulate` `{outcome: paid\|failed}` · `/cancel` | simulasi demo; gagal/batal mengembalikan stok & kuota voucher |
| GET | `/api/track-order?invoice=` | publik, tanpa alamat/telepon/VA |
| CRUD | `/api/admin/{vouchers,size-charts,faqs,districts,villages,collections,style-hints}` (+ `/collections/{c}/cover`, `/style-hints/{h}/cover`), `GET/PUT /api/admin/settings` | admin konten (role admin/superadmin) |
| POST/GET/DELETE | `/api/admin/style-hints/{h}/video` | unggah (202, diproses queue) / status / hapus video Style Hit |
| POST | `/api/forgot-password` · `/api/reset-password` | reset password (throttle) |
| GET | `/api/admin/orders/export` · `/api/admin/dashboard/export?days=` | unduh CSV |
| GET | `/api/faqs` · `/api/vouchers/public` | halaman footer |

Perintah terjadwal: `php artisan orders:expire` (tiap 5 menit via scheduler; di lokal jalankan `php artisan schedule:work`).

### Admin (sudah ada, Fase 4) — `auth:api` + role `superadmin`/`admin`

| Method | Path | Catatan |
|---|---|---|
| GET | `/api/admin/dashboard/summary?days=` | omzet (item − diskon, tanpa ongkir), laba (omzet − modal), jumlah pesanan, unit terjual, per produk, seri harian, status, pesanan terbaru, stok menipis (≤5) |
| CRUD | `/api/admin/categories` · GET `/categories/options` | slug otomatis; hapus ditolak bila masih ada produk/sub-kategori |
| CRUD | `/api/admin/products` · GET `/products/options` | form memuat `variants[]` (uuid ada=ubah, baru=buat, hilang=hapus atau nonaktif bila sudah dipakai cart/order/wishlist); SKU otomatis; `cost_price ≤ price`; soft delete |
| POST/DELETE | `/api/admin/products/{uuid}/images[/{image}]` · POST `/images/{image}/primary` | upload `images[]` (jpg/png/webp ≤2 MB); perlu `php artisan storage:link` |
| GET | `/api/admin/orders?status=&search=` · `/orders/{uuid}` | detail memuat `next_statuses` |
| POST | `/api/admin/orders/{uuid}/transition` `{status, tracking_number?, note?}` | `processing`/`shipped` (resi wajib)/`completed`/`cancelled` (stok & voucher dikembalikan) sesuai `Order::canTransitionTo()` |

Rute frontend: storefront `/`, `/shop`, `/product/:slug`, `/cart`, …; admin `/admin/*` (Dashboard, users, location, profile).

## 4. Endpoint yang perlu dibuat (usulan kontrak)

Respons list memakai format paginasi Laravel (`data`, `current_page`, `last_page`, `total`), konsisten dengan yang sudah dipakai. Semua ID di URL = `uuid`, kecuali produk (`slug`). Jumlah uang = integer rupiah.

### Publik

| Method | Path | Catatan |
|---|---|---|
| POST | `/api/register` | `{name,email,password,password_confirmation,phone?}` → token, role `pembeli` |
| GET | `/api/products` | query: `q`, `category` (`apparel`/`accessories`), `min_price`, `max_price` (rentang Figma: ≤50k, 50–150k, 150–350k, 350k+), `in_stock` (**baru**), `size`, `color`, `on_sale`, `is_new`, `is_featured`, `sort=price_asc\|price_desc\|name`, `page`, `per_page` (sesuai scope `Product::filter/sort`) |
| GET | `/api/products/{slug}` | + `variants[]`, `images[]`, `related[]` |
| GET | `/api/categories` | tree |
| GET | `/api/products/best-sellers` | rekomendasi "sering dibeli" |
| GET | `/api/regions/provinces` · `/cities?province=` · `/districts?city=` | untuk form alamat |
| GET | `/api/size-charts/{slug}` | tabel ukuran (hoodie, tee, pants, ring, necklace) dari tabel `size_charts`; detail produk juga memuatnya lewat `sizeChart` |
| GET | `/api/faqs` · `/api/vouchers/public` · `/api/collections[/{slug}]` | halaman footer & Collections |
| GET | `/api/track-order?invoice=` | Track Orders (butuh auth atau nomor invoice) |

### Pembeli (`auth:api`)

| Method | Path |
|---|---|
| GET/PATCH | `/api/account` · POST `/api/account/password` |
| apiResource | `/api/addresses` · POST `/api/addresses/{uuid}/default` |
| GET/POST/PATCH/DELETE | `/api/cart` · `/api/cart/items[/{uuid}]` |
| GET/POST/DELETE | `/api/wishlist` · POST `/api/wishlist/{product}/toggle` |
| POST | `/api/checkout/preview` · `/api/checkout` (`{address_uuid, voucher_code?, items? \| buy_now:{variant,qty}}`) |
| GET | `/api/orders` · `/api/orders/{uuid}` · `/api/payments/{invoice}` (halaman Payment VA + hasil sukses/gagal) |
| POST | `/api/orders/{uuid}/pay-simulate` (hanya demo) |
| POST | `/api/vouchers/check` |
| GET/POST/DELETE | `/api/likes` · `/api/likes/{product}` (My Likes, tanpa varian) |
| GET/POST/DELETE | `/api/wishlist` (Wishlist berbasis varian) · POST `/api/cart/items/{uuid}/move-to-wishlist` |

Aturan harga checkout: `Subtotal − Diskon voucher + Ongkir = Total`; ongkir dari `Setting` (`shipping_flat_cost`, `free_shipping_min`). Detail di [06-KEPUTUSAN-DESAIN.md](06-KEPUTUSAN-DESAIN.md).

### Admin (`auth:api` + role `admin`/`superadmin`)

| Method | Path |
|---|---|
| apiResource | `/api/admin/categories` · `products` · `products/{p}/variants` · `collections` · `vouchers` · `faqs` |
| POST/DELETE | `/api/admin/products/{p}/images` |
| GET | `/api/admin/orders` · `/api/admin/orders/{uuid}` |
| POST | `/api/admin/orders/{uuid}/transition` `{status,note?,tracking_number?}` |
| GET | `/api/admin/dashboard/summary` · `/sales-by-product` · `/profit` (butuh `cost_price`) |
| apiResource | `/api/admin/districts` · `villages` |
| GET/PUT | `/api/admin/settings` |

## 5. Aturan bisnis penting (jangan terlewat)

1. **Stok**: kurangi stok di `placeOrder()` dalam transaksi + lock baris varian; kembalikan stok saat `cancelled`/`expired`.
2. **Snapshot**: nama, ukuran, warna, harga, gambar, dan alamat disalin ke `order_items`/`orders` — jangan join ke produk untuk riwayat.
3. **Harga**: gunakan `ProductVariant::unitPrice()` (ada `price_override`), bukan `Product::price`.
4. **Voucher**: `Voucher::isUsable()` + `incrementUsage()` (atomik, ada di model) saat order dibuat; `decrementUsage()` saat batal/kedaluwarsa.
5. **Kedaluwarsa**: `orders.expires_at` + command terjadwal.
6. **Otorisasi**: pembeli hanya boleh mengakses cart/order/alamat miliknya (`user_id = auth()->id()`); admin lewat middleware role.
7. **Validasi di server**: jangan percaya total/harga dari frontend.

## 6. Konvensi frontend yang disarankan

- Struktur baru: `pages/store/*` (publik/pembeli), `pages/admin/*` (pindahkan Users, Locations, Dashboard), `layout/StoreLayout.tsx` + `layout/AppLayout.tsx` (admin).
- State global: `AuthContext`, `CartContext`, `WishlistContext` (ada contoh `ThemeContext`, `SidebarContext`, `LanguageContext`).
- Panggilan API lewat `lib/api.ts`; tipe response di file `types.ts` per halaman (contoh: `pages/Users/types.ts`).
- Tampilan mengikuti Figma: lihat [05-DESAIN-FIGMA.md](05-DESAIN-FIGMA.md) untuk token, komponen, dan peta layar → route.
- Storefront (`/`, `/shop`, `/product/:slug`, `/cart`, `/payment/:invoice`, `/account/*`) memakai `StoreLayout` bertema Figma; panel admin tetap di bawah `/admin/*` dengan TailAdmin.
