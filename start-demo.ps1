<#
  C.Dreams - jalankan demo lokal dengan satu perintah. Aman dijalankan berkali-kali:
  proses demo lama selalu dihentikan dulu sebelum yang baru dinyalakan.

  Pemakaian (dari folder proyek):
    .\start-demo.ps1              Nyalakan MySQL, server web, worker video, buka browser
    .\start-demo.ps1 -Tunnel      Sama, plus link publik https://....trycloudflare.com
    .\start-demo.ps1 -Reset       Sama, plus kosongkan database ke data contoh (minta konfirmasi)
    .\start-demo.ps1 -Build       Paksa build ulang tampilan (npm run build)
    .\start-demo.ps1 -Stop        Hentikan server, worker, dan tunnel
  Atau klik dua kali start-demo.cmd / stop-demo.cmd.
#>
param(
    [switch]$Tunnel,
    [switch]$Reset,
    [switch]$Build,
    [switch]$Stop,
    [int]$Port = 8000
)

$ErrorActionPreference = 'Stop'
$Root = $PSScriptRoot
Set-Location $Root
$PidFile = Join-Path $Root 'storage\logs\demo-pids.json'
$LaragonPhp = 'C:\laragon\bin\php\php-8.3.30-Win32-vs16-x64'
$LaragonMysql = Get-ChildItem 'C:\laragon\bin\mysql' -Directory -ErrorAction SilentlyContinue | Sort-Object Name -Descending | Select-Object -First 1

function Write-Step($msg) { Write-Host "==> $msg" -ForegroundColor Cyan }
function Write-Ok($msg)   { Write-Host "    OK  $msg" -ForegroundColor Green }
function Write-Warn2($msg) { Write-Host "    !!  $msg" -ForegroundColor Yellow }

function Test-Port([int]$p) {
    $c = New-Object Net.Sockets.TcpClient
    try { $c.Connect('127.0.0.1', $p); return $true } catch { return $false } finally { $c.Close() }
}

function Stop-Demo {
    if (Test-Path $PidFile) {
        $saved = Get-Content $PidFile -Raw | ConvertFrom-Json
        foreach ($p in @($saved.pids)) {
            if (Get-Process -Id $p -ErrorAction SilentlyContinue) { cmd /c "taskkill /T /F /PID $p >nul 2>&1" }
        }
        Remove-Item $PidFile -Force
    }
    # Sisa server PHP milik proyek ini (path proyek ada di command line-nya)
    $rootEsc = [regex]::Escape($Root)
    Get-CimInstance Win32_Process -Filter "Name='php.exe'" | Where-Object {
        $_.CommandLine -match "$rootEsc.*server\.php"
    } | ForEach-Object { cmd /c "taskkill /T /F /PID $($_.ProcessId) >nul 2>&1" }
}

# ---------- Stop ----------
if ($Stop) {
    Write-Step 'Menghentikan demo'
    Stop-Demo
    Write-Ok 'Server, worker, dan tunnel dihentikan (MySQL dibiarkan menyala).'
    return
}

# ---------- PHP ----------
Write-Step 'Cek PHP'
if (-not (Get-Command php -ErrorAction SilentlyContinue)) {
    if (Test-Path "$LaragonPhp\php.exe") { $env:Path = "$LaragonPhp;$env:Path" }
    else { throw 'PHP tidak ditemukan. Jalankan dari Laragon Terminal atau sesuaikan $LaragonPhp.' }
}
Write-Ok (& php -r 'echo PHP_VERSION;')

# ---------- Hentikan demo lama ----------
Write-Step 'Menghentikan proses demo sebelumnya (kalau ada)'
Stop-Demo
Start-Sleep -Milliseconds 500
if (Test-Port $Port) { throw "Port $Port masih dipakai aplikasi lain. Tutup aplikasinya atau pakai -Port 8001." }
Write-Ok 'Bersih'

# ---------- MySQL ----------
Write-Step 'Cek MySQL'
if (Test-Port 3306) {
    Write-Ok 'MySQL sudah menyala'
} else {
    if (-not $LaragonMysql) { throw 'MySQL mati dan folder Laragon MySQL tidak ditemukan. Nyalakan lewat Laragon (Start All).' }
    $mysqld = Join-Path $LaragonMysql.FullName 'bin\mysqld.exe'
    $ini = Join-Path $LaragonMysql.FullName 'my.ini'
    Start-Process -FilePath $mysqld -ArgumentList "--defaults-file=`"$ini`"" -WindowStyle Hidden
    for ($i = 0; $i -lt 30 -and -not (Test-Port 3306); $i++) { Start-Sleep 1 }
    if (-not (Test-Port 3306)) { throw 'MySQL gagal menyala. Coba nyalakan lewat Laragon (Start All).' }
    Write-Ok 'MySQL dinyalakan'
}
& php artisan db:show --counts *> $null
if ($LASTEXITCODE -ne 0) { throw 'Tidak bisa terhubung ke database. Cek DB_* di file .env.' }
Write-Ok 'Database terhubung'

# ---------- Database ----------
if ($Reset) {
    Write-Warn2 'Reset akan MENGHAPUS semua data lokal (pesanan, user baru, upload) dan mengisi ulang data contoh.'
    $ans = Read-Host '    Ketik YA untuk lanjut'
    if ($ans -eq 'YA') {
        & php artisan migrate:fresh --seed --force
        if ($LASTEXITCODE -ne 0) { throw 'Reset database gagal.' }
        Write-Ok 'Database direset ke data contoh'
    } else { Write-Warn2 'Reset dibatalkan' }
} else {
    & php artisan migrate --force *> $null
    Write-Ok 'Migrasi terbaru sudah dijalankan'
}

# ---------- Tampilan (Vite build) ----------
Write-Step 'Cek tampilan'
if (Test-Path 'public\hot') { Remove-Item 'public\hot' -Force; Write-Ok 'public\hot dihapus (mode Vite dev dimatikan)' }
$manifest = 'public\build\manifest.json'
$needBuild = $Build -or -not (Test-Path $manifest)
if (-not $needBuild) {
    $built = (Get-Item $manifest).LastWriteTime
    $newer = Get-ChildItem 'resources' -Recurse -File | Where-Object { $_.LastWriteTime -gt $built } | Select-Object -First 1
    if ($newer) { $needBuild = $true; Write-Ok "Ada perubahan sejak build terakhir ($($newer.Name))" }
}
if ($needBuild) {
    Write-Ok 'Menjalankan npm run build (1-2 menit)...'
    & npm run build *> $null
    if ($LASTEXITCODE -ne 0) { throw 'npm run build gagal. Jalankan "npm run build" manual untuk melihat errornya.' }
    Write-Ok 'Build selesai'
} else { Write-Ok 'Build sudah terbaru' }

& php artisan storage:link *> $null
& php artisan optimize:clear *> $null

# ---------- Server & worker ----------
Write-Step 'Menyalakan server web dan worker video'
$serveCmd = "`$host.UI.RawUI.WindowTitle='C.Dreams - server web (jangan ditutup)'; Set-Location '$Root'; php artisan serve --host=127.0.0.1 --port=$Port"
$serve = Start-Process powershell -PassThru -ArgumentList '-NoExit', '-Command', $serveCmd
for ($i = 0; $i -lt 20 -and -not (Test-Port $Port); $i++) { Start-Sleep 1 }
if (-not (Test-Port $Port)) {
    # Kadang gagal pada percobaan pertama (mis. MySQL baru saja menyala): coba sekali lagi
    cmd /c "taskkill /T /F /PID $($serve.Id) >nul 2>&1"
    Start-Sleep 2
    $serve = Start-Process powershell -PassThru -ArgumentList '-NoExit', '-Command', $serveCmd
}
$worker = Start-Process powershell -PassThru -ArgumentList '-NoExit', '-Command',
    "`$host.UI.RawUI.WindowTitle='C.Dreams - worker video (jangan ditutup)'; Set-Location '$Root'; php artisan queue:work --tries=1 --timeout=600"
$pids = @($serve.Id, $worker.Id)

for ($i = 0; $i -lt 30 -and -not (Test-Port $Port); $i++) { Start-Sleep 1 }
if (-not (Test-Port $Port)) { throw 'Server web tidak menyala. Lihat jendela "C.Dreams - server web".' }
$local = "http://127.0.0.1:$Port"
try { $code = (Invoke-WebRequest $local -UseBasicParsing -TimeoutSec 20).StatusCode } catch { $code = $_.Exception.Message }
Write-Ok "Server web: $local (status $code)"
Write-Ok 'Worker video menyala'

# ---------- Tunnel ----------
$publicUrl = $null
if ($Tunnel) {
    Write-Step 'Membuat link publik (Cloudflare Tunnel)'
    $cf = Get-Command cloudflared -ErrorAction SilentlyContinue
    if (-not $cf) {
        Write-Warn2 'cloudflared belum terpasang. Pasang sekali dengan: winget install Cloudflare.cloudflared'
        Write-Warn2 'lalu buka terminal baru dan jalankan lagi .\start-demo.ps1 -Tunnel'
    } else {
        $log = Join-Path $Root 'storage\logs\cloudflared.log'
        if (Test-Path $log) { Remove-Item $log -Force }
        $tun = Start-Process powershell -PassThru -ArgumentList '-NoExit', '-Command',
            "`$host.UI.RawUI.WindowTitle='C.Dreams - tunnel publik (jangan ditutup)'; cloudflared tunnel --no-autoupdate --url $local --logfile '$log'"
        $pids += $tun.Id
        for ($i = 0; $i -lt 40 -and -not $publicUrl; $i++) {
            Start-Sleep 1
            if (Test-Path $log) {
                $m = Select-String -Path $log -Pattern 'https://[a-z0-9-]+\.trycloudflare\.com' | Select-Object -First 1
                if ($m) { $publicUrl = $m.Matches[0].Value }
            }
        }
        if ($publicUrl) {
            Set-Clipboard -Value $publicUrl
            Write-Ok "Link publik: $publicUrl (sudah disalin ke clipboard)"
            Write-Warn2 'Link ini berubah setiap kali skrip dijalankan ulang. Tunggu +-30 detik sebelum dibuka dari HP.'
        } else { Write-Warn2 'Link belum muncul. Lihat jendela "C.Dreams - tunnel publik".' }
    }
}

@{ pids = $pids; started = (Get-Date).ToString('s') } | ConvertTo-Json | Set-Content $PidFile -Encoding utf8

# ---------- Selesai ----------
Start-Process $local
if ($publicUrl) { Start-Process $publicUrl }
Write-Host ''
Write-Host '  Demo siap!' -ForegroundColor Green
Write-Host "  Toko  : $local"
Write-Host "  Admin : $local/signin   (superadmin@example.com / password123)"
if ($publicUrl) { Write-Host "  Publik: $publicUrl" }
Write-Host '  Berhenti: .\start-demo.ps1 -Stop   (atau klik dua kali stop-demo.cmd)'
