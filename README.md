# C.Dreams

Toko online fashion (streetwear) — proyek mata kuliah IPPL, Telkom University Surabaya (kelompok Napping).
Laravel 13 (API + JWT) dan React 19 + TypeScript (SPA) dengan Tailwind 4.

- **Storefront** `/` — katalog, filter, detail + size chart, keranjang, My Likes, Wishlist, checkout (voucher + ongkir), pembayaran Virtual Account (simulasi), riwayat & Track Orders, bahasa ID/EN, responsif mobile.
- **Admin** `/admin` — dashboard omzet/laba, kategori, produk (varian, stok, gambar), pesanan (ubah status + resi), user, wilayah. Template TailAdmin.

## Mulai cepat

Prasyarat: PHP ≥ 8.3, Composer 2, Node ≥ 20, MySQL (atau SQLite untuk uji cepat).

```powershell
composer install
npm install
copy .env.example .env
php artisan key:generate
php artisan jwt:secret
php artisan migrate --seed
php artisan storage:link
npm run build        # atau: npm run dev
php artisan serve
```

Buka `http://127.0.0.1:8000`. Panduan lengkap + troubleshooting Windows/Laragon: [docs/03-SETUP-LOKAL.md](docs/03-SETUP-LOKAL.md). Deploy publik gratis: [docs/08-DEPLOY-ORACLE.md](docs/08-DEPLOY-ORACLE.md).

## Akun demo (hanya lokal)

| Peran | Email | Password |
|---|---|---|
| Superadmin | `superadmin@example.com` | `password123` (lihat `database/seeders/UserSeeder.php`) |
| Pembeli | daftar sendiri di `/register` | — |

Voucher contoh: `WELCOME10` (10%, maks. Rp 30.000, min. Rp 100.000) dan `HEMAT20K` (Rp 20.000, min. Rp 200.000).
Ganti password superadmin dan matikan simulasi bayar (`PAYMENT_SIMULATION=false`) sebelum dipakai di luar demo.

## Perintah

| Perintah | Fungsi |
|---|---|
| `php artisan test` | 59 feature test (auth, katalog, cart, checkout, voucher, expiry, admin) |
| `npx tsc --noEmit -p tsconfig.app.json` | cek tipe frontend |
| `php artisan migrate:fresh --seed` | reset DB + data contoh (10 produk Figma, gambar placeholder) |
| `php artisan orders:expire` | kedaluwarsakan pesanan belum dibayar (dijadwalkan tiap 5 menit) |
| `php artisan schedule:work` | scheduler untuk lokal |

## Dokumentasi

Seluruh dokumen ada di [docs/](docs/README.md): status, roadmap, setup, arsitektur & API, peta desain Figma, keputusan desain, serta ERD/deployment/pengujian.
