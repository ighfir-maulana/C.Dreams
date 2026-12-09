# Setup Lokal C.Dreams

> Langkah ini sudah dijalankan dan diverifikasi pada 8 Des 2026 (Windows + Laragon, PHP 8.3.30, Composer 2.9, Node + npm, DB SQLite untuk uji).

## Prasyarat

- PHP **≥ 8.3** (+ ekstensi `pdo_mysql`/`pdo_sqlite`, `mbstring`, `openssl`, `fileinfo`)
- Composer 2
- Node.js ≥ 20 + npm
- MySQL (Laragon/XAMPP) — sesuai rencana laporan. SQLite juga bisa untuk uji cepat.

## Catatan Windows/Laragon

- Jika PHP/Composer belum ada di PATH, tambahkan (versi folder menyesuaikan):
  ```powershell
  $env:Path = "C:\laragon\bin\php\php-8.3.30-Win32-vs16-x64;C:\laragon\bin\composer;" + $env:Path
  ```
- **Aktifkan ekstensi `zip`** di `php.ini` Laragon (`extension=zip`). Tanpa ini `composer install` sangat lambat karena mengunduh lewat git. Alternatif sekali jalan: `php -d extension=zip C:\laragon\bin\composer\composer.phar install`.
- Jika Composer mencoba `git@github.com:` dan gagal ("Host key verification failed"), jalankan dengan `GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=url.https://github.com/.insteadOf GIT_CONFIG_VALUE_0=git@github.com:`.

## Langkah

```powershell
git clone https://github.com/GreenParfait/C.Dreams.git
cd C.Dreams
composer install
npm install
copy .env.example .env
php artisan key:generate
php artisan jwt:secret
```

> `.env.example` sekarang default **MySQL** (`DB_DATABASE=cdreams`) dan memuat `JWT_SECRET=` kosong yang diisi perintah di atas.

`php artisan jwt:secret` menulis `JWT_SECRET` ke `.env` — **wajib**, tanpa ini login gagal.

### Pakai MySQL (disarankan)

Buat database `cdreams` di phpMyAdmin, lalu di `.env`:

```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=cdreams
DB_USERNAME=root
DB_PASSWORD=
```

### Migrasi & data awal

```powershell
php artisan migrate --seed
```

Seeder juga mengisi **data contoh dari Figma**: 2 kategori, 10 produk beserta varian, 5 size chart, pengaturan toko, 2 voucher, dan 3 FAQ (detail di [06-KEPUTUSAN-DESAIN.md §9](06-KEPUTUSAN-DESAIN.md)). Gambar produk belum ada.

Seeder juga mengisi data wilayah contoh (`RegionSeeder`: Jawa Timur, DKI Jakarta, Jawa Barat) untuk form alamat. Pembeli baru didaftarkan lewat `/register`.

Seeder membuat 3 role (`superadmin`, `admin`, `pembeli`), menu awal, akun **superadmin@example.com** (password ada di `database/seeders/UserSeeder.php`, hanya untuk pengembangan — **ganti sebelum deploy**), dan 40 user dummy bila `APP_ENV=local`.

### Menjalankan

Dua terminal:

```powershell
php artisan serve
```

```powershell
npm run dev
```

Buka `http://localhost:8000` → diarahkan ke `/signin`.

## Perintah berguna

| Perintah | Fungsi |
|---|---|
| `php artisan migrate:fresh --seed` | Reset DB + isi ulang |
| `php artisan route:list --path=api` | Lihat endpoint API |
| `php artisan test` | Jalankan tes |
| `vendor/bin/pint` | Format kode PHP |
| `npm run build` | Build produksi (wajib sebelum tes yang merender `/`) |
| `php artisan storage:link` | **Wajib** agar gambar produk yang diunggah admin tampil |
| `php artisan schedule:work` | Menjalankan scheduler lokal (`orders:expire` tiap 5 menit) |

## Alur kerja Git tim

1. `git pull origin main`
2. Buat/gunakan cabang pribadi atau per-fitur (`andy`, `liel`, `feat/katalog`).
3. Commit kecil dengan pesan jelas → push → buka Pull Request ke `main`.
4. Minimal satu anggota lain me-review sebelum merge.
5. Jangan commit `.env`, `vendor/`, `node_modules/`, atau file PDF tugas.

## Masalah umum

| Gejala | Penyebab / solusi |
|---|---|
| Login selalu 500 / "Secret is not set" | Jalankan `php artisan jwt:secret` |
| Halaman putih di `/` | `npm run dev` belum jalan atau belum `npm run build` |
| `SQLSTATE ... Unknown database` | Database belum dibuat / `DB_DATABASE` salah |
| 401 setelah beberapa waktu | TTL JWT 60 menit (`JWT_TTL`); frontend auto-refresh via `useTokenRefresh` |
| 403 "Anda tidak memiliki akses" di API | Route admin kini hanya untuk role `superadmin`/`admin` (middleware `role:`) |

## Gambar webp dan video Style Hits

- Semua gambar yang diunggah admin otomatis diubah ke **.webp** (kualitas 90, sisi terpanjang maks 2000 px) oleh `App\Support\ImageStore` (GD). Gambar lama di database: `php artisan media:convert-webp`.
- Video Style Hits dikompres di belakang layar oleh **ffmpeg** (mp4 H.264, maks 720 px, tanpa suara, maks 15 detik, + poster webp). Butuh:
  1. `ffmpeg` terpasang dan ada di PATH (atau isi `FFMPEG_BIN` di `.env`),
  2. worker antrean berjalan: `php artisan queue:work` (tabel `jobs` dibuat oleh `php artisan migrate`).
- File mentah disimpan sementara di disk private lalu dihapus; database hanya menyimpan path dan status (`pending|processing|ready|failed`).
