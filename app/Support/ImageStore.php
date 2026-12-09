<?php

namespace App\Support;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use RuntimeException;

/**
 * Semua gambar unggahan disimpan sebagai .webp (kualitas tinggi, ukuran jauh lebih kecil dari jpg/png).
 * Konversi dilakukan di sini dengan GD, tanpa layanan tambahan.
 */
class ImageStore
{
    public const QUALITY = 90;       // webp q90: nyaris tak terbedakan dari aslinya
    public const MAX_EDGE = 2000;    // sisi terpanjang (px); gambar lebih kecil tidak diperbesar

    /** Simpan unggahan sebagai webp di disk public. Mengembalikan path relatif, mis. products/abc123.webp */
    public static function storeUploaded(UploadedFile $file, string $dir): string
    {
        $webp = self::toWebp((string) file_get_contents($file->getRealPath()), $file->getMimeType() === 'image/jpeg');
        $path = trim($dir, '/').'/'.bin2hex(random_bytes(12)).'.webp';
        Storage::disk('public')->put($path, $webp);

        return $path;
    }

    /** Ubah byte gambar (jpg/png/gif/webp) menjadi byte webp. */
    public static function toWebp(string $bytes, bool $applyExif = false): string
    {
        $img = @imagecreatefromstring($bytes);
        if (! $img) {
            throw new RuntimeException('File gambar tidak bisa dibaca.');
        }

        if ($applyExif && function_exists('exif_read_data')) {
            $exif = @exif_read_data('data://image/jpeg;base64,'.base64_encode($bytes));
            $rot = match ($exif['Orientation'] ?? 1) { 3 => 180, 6 => -90, 8 => 90, default => 0 };
            if ($rot) {
                $img = imagerotate($img, $rot, 0) ?: $img;
            }
        }

        $w = imagesx($img);
        $h = imagesy($img);
        $scale = min(1, self::MAX_EDGE / max($w, $h));
        if ($scale < 1) {
            $img = imagescale($img, (int) round($w * $scale), (int) round($h * $scale), IMG_BICUBIC) ?: $img;
        }

        imagepalettetotruecolor($img);
        imagealphablending($img, true);
        imagesavealpha($img, true);

        ob_start();
        imagewebp($img, null, self::QUALITY);
        $out = (string) ob_get_clean();
        imagedestroy($img);

        return $out;
    }
}
