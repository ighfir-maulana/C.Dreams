# Deploy C.Dreams ke Oracle Cloud (Always Free)

Hasil akhir: situs bisa dibuka publik di `https://<nama>.duckdns.org` dengan HTTPS otomatis. Satu VM menjalankan empat container Docker:

| Container | Isi |
|---|---|
| `app` | FrankenPHP (Caddy + PHP 8.3). Melayani web dan API, mengurus sertifikat HTTPS, dan menjalankan migrasi tiap start. |
| `worker` | `queue:work`, yang mengompres video Style Hits dengan ffmpeg. |
| `scheduler` | `schedule:work`, yang membatalkan pesanan kedaluwarsa tiap 5 menit. |
| `db` | MySQL 8.4. Datanya tersimpan di volume, jadi aman walau container dibuat ulang. |

Berkas yang dipakai: `docker/Dockerfile`, `docker/Caddyfile`, `docker/php.ini`, `docker/entrypoint.sh`, `docker-compose.yml`, `.env.production.example`. Susunan ini sudah diuji di Docker lokal: web, API, login admin, seeder, gambar webp, dan unggah video sampai berstatus `ready` semuanya berjalan.

Tanda `<...>` berarti nilai yang Anda isi sendiri.

---

## Langkah 0 — Push kode ke GitHub

Server akan mengambil kode dari GitHub, jadi commit dan push semua perubahan dulu (termasuk folder `docker/` dan `docker-compose.yml`):

```powershell
git add -A
git commit -m "Add Docker production deployment"
git push origin main
```

Kalau repo **private**, buat token di GitHub: Settings → Developer settings → Personal access tokens → Fine-grained, dengan akses *Contents: Read-only* ke repo ini. Token ini dipakai sebagai password saat `git clone` di Langkah 5.

## Langkah 1 — Buat domain gratis (DuckDNS)

1. Buka https://www.duckdns.org dan login (GitHub/Google).
2. Isi subdomain, misalnya `cdreams-napping`, lalu klik **add domain**.
3. Biarkan dulu. Kolom IP diisi setelah VM punya IP publik (Langkah 2).

## Langkah 2 — Buat VM di Oracle Cloud

1. Login ke https://cloud.oracle.com, lalu buka menu ☰ → **Compute → Instances → Create instance**.
2. **Name**: `cdreams`.
3. **Image and shape → Edit**:
   - Image: **Canonical Ubuntu 24.04**.
   - Shape: **Ampere → VM.Standard.A1.Flex**. Isi **2 OCPU dan 12 GB RAM**, yang masih dalam jatah gratis. Cek label *Always Free-eligible*.
   - Kalau muncul *Out of capacity*, coba Availability Domain lain atau ulangi di jam lain (biasanya pagi/malam).
   - Jangan memilih VM.Standard.E2.1.Micro (1 GB RAM). Ukuran itu terlalu kecil untuk build aplikasi ini.
4. **Networking**: biarkan *Create new virtual cloud network* dan pastikan **Assign a public IPv4 address** aktif.
5. **Add SSH keys → Generate a key pair for me**, lalu klik **Download private key**. Simpan file `.key` di `C:\Users\<anda>\.ssh\cdreams.key`. File ini tidak bisa diunduh ulang.
6. **Boot volume**: 50 GB (default) sudah cukup.
7. Klik **Create**. Tunggu status **Running**, lalu salin **Public IP address**.
8. Kembali ke DuckDNS: isi kolom *current ip* subdomain Anda dengan IP tadi dan klik **update ip**.

## Langkah 3 — Buka port 80 & 443 di firewall Oracle

1. Di halaman instance, klik nama **Virtual cloud network** (subnet), lalu **Security** → *Default Security List* (pada konsol lama: **Security Lists**).
2. **Add Ingress Rules**. Buat dua aturan:

| Source CIDR | IP Protocol | Destination Port |
|---|---|---|
| `0.0.0.0/0` | TCP | `80` |
| `0.0.0.0/0` | TCP | `443` |

   Port 22 (SSH) sudah terbuka secara default.

## Langkah 4 — Masuk ke server lewat SSH

Di PowerShell komputer Anda:

```powershell
icacls "$env:USERPROFILE\.ssh\cdreams.key" /inheritance:r /grant:r "$($env:USERNAME):R"
```

```powershell
ssh -i "$env:USERPROFILE\.ssh\cdreams.key" ubuntu@<IP-PUBLIK>
```

Ketik `yes` saat ditanya fingerprint. Semua perintah berikutnya dijalankan **di dalam server** (prompt `ubuntu@cdreams:~$`).

## Langkah 5 — Siapkan server

```bash
# Update sistem + firewall internal Ubuntu milik Oracle (wajib, selain Security List)
sudo apt update && sudo apt -y upgrade
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT
sudo netfilter-persistent save

# Docker
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker ubuntu
exit
```

Login ulang dengan perintah SSH yang sama supaya grup `docker` aktif, lalu ambil kodenya:

```bash
docker --version
git clone https://github.com/ighfir-maulana/C.Dreams.git cdreams
cd cdreams
```

Repo private akan meminta username (username GitHub) dan password (isi dengan token dari Langkah 0).

## Langkah 6 — Isi file `.env`

```bash
cp .env.production.example .env
nano .env
```

Ubah baris berikut:

```ini
APP_URL=https://cdreams-napping.duckdns.org
SERVER_NAME=cdreams-napping.duckdns.org
DB_PASSWORD=<huruf-dan-angka-saja>
DB_ROOT_PASSWORD=<huruf-dan-angka-saja-lainnya>
```

Gunakan **huruf dan angka saja** untuk password database. Karakter `$` atau `#` bisa merusak pembacaan file. Simpan di nano dengan `Ctrl+O`, `Enter`, lalu keluar dengan `Ctrl+X`.

Buat `APP_KEY` dan `JWT_SECRET` secara otomatis:

```bash
sed -i "s|^APP_KEY=.*|APP_KEY=base64:$(openssl rand -base64 32)|" .env
sed -i "s|^JWT_SECRET=.*|JWT_SECRET=$(openssl rand -hex 32)|" .env
grep -E "APP_KEY|JWT_SECRET" .env
```

## Langkah 7 — Build & jalankan

```bash
docker compose up -d --build
```

Build pertama makan waktu sekitar 5–10 menit (npm, composer, dan ekstensi PHP). Cek statusnya:

```bash
docker compose ps
```

Tunggu sampai `app` dan `db` berstatus **healthy**, dan `worker` serta `scheduler` berstatus **Up**. Lalu isi data awal (**hanya sekali**, saat pertama deploy):

```bash
docker compose exec app php artisan db:seed --force
```

## Langkah 8 — Buka situsnya

Buka `https://cdreams-napping.duckdns.org`. Sertifikat HTTPS dibuat otomatis dalam 1–2 menit pertama.

Admin ada di `/signin` dengan akun `superadmin@example.com` / `password123`. **Segera ganti passwordnya** lewat menu profil, karena akun ini kini bisa diakses publik.

Periksa juga bahwa:

- Halaman toko dan gambar produk tampil.
- Upload gambar produk di admin tersimpan sebagai `.webp`.
- Upload video di Marketing → Style Hits berubah dari *processing* ke *ready* dalam beberapa detik.

---

## Perawatan

| Keperluan | Perintah (di folder `~/cdreams`) |
|---|---|
| Update setelah push kode baru | `git pull && docker compose up -d --build` |
| Lihat log | `docker compose logs -f app` (atau `worker`) |
| Restart semua | `docker compose restart` |
| Masuk artisan | `docker compose exec app php artisan <perintah>` |
| Backup database | `docker compose exec db sh -c 'mysqldump -uroot -p"$MYSQL_ROOT_PASSWORD" cdreams' > backup-$(date +%F).sql` |
| Hapus image lama (hemat disk) | `docker image prune -f` |

Migrasi baru dijalankan otomatis setiap container `app` start. Container hidup lagi sendiri setelah VM reboot (`restart: unless-stopped`).

**Jangan** jalankan `docker compose down -v`. Opsi `-v` menghapus volume, termasuk seluruh database dan file upload.

## Email sungguhan (opsional)

Secara default `MAIL_MAILER=log`, jadi email reset password dan status pesanan hanya dicatat di log, tidak terkirim. Untuk mengirim lewat Gmail:

1. Aktifkan verifikasi 2 langkah di akun Google, lalu buat **App Password** (Google Account → Security → App passwords).
2. Di `.env`, isi `MAIL_MAILER=smtp`, `MAIL_USERNAME=<gmail-anda>`, `MAIL_PASSWORD=<app-password>`, dan `MAIL_FROM_ADDRESS=<gmail-anda>`.
3. Jalankan `docker compose up -d` supaya `.env` dibaca ulang.

## Troubleshooting

| Gejala | Penyebab & solusi |
|---|---|
| Situs tidak bisa dibuka sama sekali (timeout) | Port belum terbuka. Cek Security List (Langkah 3) **dan** iptables (Langkah 5). |
| Peringatan sertifikat / HTTPS gagal | IP di DuckDNS salah, atau `SERVER_NAME` tidak sama dengan domain. Cek dengan `docker compose logs app \| grep -i tls`. |
| Error 500 | `docker compose exec app tail -50 storage/logs/laravel.log` |
| Login gagal "token" | `JWT_SECRET` kosong. Ulangi Langkah 6, lalu `docker compose up -d`. |
| Video macet di *pending* | `docker compose logs worker`. Pastikan container `worker` berstatus Up. |
| Build berhenti "Killed" | RAM kurang. Pastikan shape A1 Flex dengan RAM ≥ 6 GB. |

## Batas jatah gratis

- Jatah Always Free Ampere A1 dilaporkan turun menjadi 2 OCPU / 12 GB sejak pertengahan 2026. Jangan menambah OCPU/RAM melebihi label *Always Free-eligible*.
- Jangan upgrade akun ke Pay As You Go kecuali siap ditagih.
- Akun Oracle yang lama tidak dipakai bisa ditandai idle. Membuka situsnya secara berkala sudah cukup.
