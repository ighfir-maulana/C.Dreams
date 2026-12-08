# ERD, Deployment, dan Pengujian

## 1. ERD final (sesuai migrasi)

```mermaid
erDiagram
    roles ||--o{ users : "punya"
    users ||--o{ addresses : ""
    users ||--o| carts : ""
    users ||--o{ orders : ""
    users ||--o{ wishlists : ""
    users ||--o{ product_likes : ""
    provinces ||--o{ cities : ""
    cities ||--o{ districts : ""
    districts ||--o{ villages : ""
    addresses }o--|| provinces : ""
    addresses }o--|| cities : ""
    addresses }o--|| districts : ""
    categories ||--o{ categories : "parent"
    categories ||--o{ products : ""
    size_charts ||--o{ products : ""
    products ||--o{ product_variants : "size x warna x stok"
    products ||--o{ product_images : ""
    products ||--o{ product_likes : ""
    carts ||--o{ cart_items : ""
    cart_items }o--|| product_variants : ""
    wishlists }o--|| product_variants : ""
    orders ||--|{ order_items : "snapshot"
    orders ||--|| payments : "VA"
    orders ||--o{ order_status_logs : "timeline"
    orders }o--o| vouchers : ""
    order_items }o--o| product_variants : ""
    products {
        int price
        int sale_price
        int cost_price "modal, untuk laporan laba"
    }
    order_items {
        int unit_price
        int unit_cost "snapshot modal"
        int quantity
    }
    orders {
        string order_number "INV-YYMMDD-NNNNN"
        string status "pending_payment..expired"
        int subtotal
        int discount_total
        int shipping_cost
        int grand_total
        datetime expires_at
    }
```

Tabel pendukung: `settings` (ongkir, batas bayar, prefix invoice), `faqs`, `menus`, `collections`, `style_hints` (belum dipakai UI).

## 2. Class diagram → kode

| Kelas pada diagram | Implementasi |
|---|---|
| User / Role | `App\Models\User`, `Role`; middleware `EnsureRole` (`role:superadmin,admin`) |
| Product, ProductVariant, Category | model + `Admin\ProductController`, `CategoryController`; harga efektif `Product::displayPrice()` |
| Cart, CartItem | `CartController` (stok divalidasi, hanya milik sendiri) |
| Order, OrderItem, OrderStatusLog | `Order::canTransitionTo()/transitionTo()` (state machine), snapshot di `order_items` |
| Payment | VA 13 digit; `CheckoutService::simulatePayment()` (demo) |
| Voucher | `isUsable()`, `discountFor()`, `incrementUsage()/decrementUsage()` atomik |
| — (layanan) | `App\Services\CheckoutService`: `lines`, `totals`, `placeOrder`, `release`, `simulatePayment` |

Aturan total: **Subtotal − Diskon + Ongkir**. Laba dashboard = Σ(item − modal) − diskon, tanpa ongkir.

## 3. Deployment

Target: VPS/hosting PHP 8.3 + MySQL, atau demo lokal (Laragon).

1. `.env` produksi: `APP_ENV=production`, `APP_DEBUG=false`, `APP_URL=https://…`, kredensial MySQL, `JWT_SECRET` (`php artisan jwt:secret`), **`PAYMENT_SIMULATION=false`** bila tidak ada demo.
2. `composer install --no-dev --optimize-autoloader`, `npm ci && npm run build`.
3. `php artisan migrate --force`; seed awal hanya bila perlu (`RoleSeeder`, `SettingSeeder`, … — **ganti password superadmin**).
4. `php artisan storage:link` (gambar produk), pastikan `storage/` dan `bootstrap/cache/` dapat ditulis.
5. `php artisan optimize` (cache config, route, view).
6. Cron tiap menit: `* * * * * cd /path && php artisan schedule:run >> /dev/null 2>&1` (menjalankan `orders:expire`).
7. Arahkan document root ke `public/`; semua path non-`/api` dilayani SPA oleh `routes/web.php`.

> Pembayaran masih **simulasi**. Integrasi payment gateway sungguhan (mis. Midtrans/Xendit) belum ada; ganti isi `CheckoutService::simulatePayment()` dengan webhook gateway.

## 4. Pengujian

### Otomatis — `php artisan test` (49 tes, hijau)

| File | Cakupan |
|---|---|
| `RoleAccessTest` | pembeli/tamu ditolak di API admin |
| `CatalogApiTest` | filter, sort, stok, harga efektif, 404 produk nonaktif |
| `BuyerAccountTest` | register, login, profil, password, alamat, wilayah |
| `CartLikesWishlistTest` | cart + stok, Likes vs Wishlist, kepemilikan |
| `CheckoutOrderTest` | preview, ongkir gratis, voucher, order + snapshot, stok, simulasi, batal, expiry, Track Orders, simulasi bisa dimatikan |
| `AdminPanelTest` | kategori, produk + varian, gambar, alur status + resi, batal, dashboard |
| `SampleDataTest` | seeder |

### Manual — daftar uji alur lengkap (5.3)

Jalankan di lebar desktop **dan** 375 px, bahasa ID dan EN.

1. Tamu: Home → Shop (filter stok/kategori/harga, sort, paging) → Detail (warna, ukuran, Size Chart) → *Add To Cart* mengarah ke `/login`.
2. Register → keranjang → ubah qty, hapus, *Move to Wishlist* → My Likes (hati) dan Wishlist berbeda.
3. Account: ubah profil, ganti password, tambah alamat (provinsi → kota → kecamatan).
4. Checkout: voucher `WELCOME10`, ongkir (gratis ≥ Rp 500.000), *Pay now* → halaman VA dengan hitung mundur.
5. Simulasi bayar → status *Paid*; ulangi dengan *failed* dan *cancel* (stok kembali).
6. Track Orders (tanpa login) dengan nomor invoice; Riwayat pesanan di akun.
7. Admin `/signin`: dashboard, tambah produk (varian + gambar), ubah pesanan paid → processing → shipped (resi) → completed.
8. Pembeli membuka `/admin` → dialihkan ke `/`.

Usability dengan responden (target seperti 23 responden sebelumnya) dilakukan tim di luar kode.

### Temuan yang sudah diperbaiki selama Fase 0–5
Enum case tidak cocok dengan model; Sanctum sisa template; SKU seeder bentrok; URL gambar absolut (`localhost` vs `127.0.0.1`) memblokir gambar → kini relatif; simulasi bayar bisa dimatikan untuk produksi.

### Keterbatasan yang diketahui
- Foto produk masih placeholder SVG; angka size chart selain hoodie masih sementara.
- Admin sudah punya CRUD Voucher, Size Chart, FAQ, District/Village, Collections, Style Hits, dan Settings (56 tes hijau).
- Teks admin kini memakai namespace i18n `admin` (EN/ID). Semua halaman admin sudah diterjemahkan, kecuali kartu bawaan template di `components/UserProfile/*` (Meta/Address, masih placeholder TailAdmin berbahasa Inggris).
- Belum ada reset password, email notifikasi, dan payment gateway sungguhan.
- Respons API belum dites untuk beban banyak pengguna; dashboard menghitung di memori (cukup untuk skala tugas).
