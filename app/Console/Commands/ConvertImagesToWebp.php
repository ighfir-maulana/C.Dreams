<?php

namespace App\Console\Commands;

use App\Support\ImageStore;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class ConvertImagesToWebp extends Command
{
    protected $signature = 'media:convert-webp {--keep : Jangan hapus file asli}';

    protected $description = 'Ubah semua gambar lama (jpg/png/gif) di database menjadi .webp, perbarui path, lalu hapus file asli.';

    private const COLUMNS = [
        ['product_images', 'path'],
        ['collections', 'cover_image'],
        ['style_hints', 'cover_image'],
    ];

    public function handle(): int
    {
        $disk = Storage::disk('public');
        $done = 0;
        $saved = 0;

        foreach (self::COLUMNS as [$table, $col]) {
            foreach (DB::table($table)->whereNotNull($col)->get(['id', $col]) as $row) {
                $old = $row->$col;
                if (preg_match('/\.(webp|svg)$/i', $old) || ! $disk->exists($old)) {
                    continue;
                }
                try {
                    $bytes = $disk->get($old);
                    $webp = ImageStore::toWebp($bytes, (bool) preg_match('/\.jpe?g$/i', $old));
                } catch (\Throwable $e) {
                    $this->warn("Lewati {$old}: {$e->getMessage()}");

                    continue;
                }
                $new = preg_replace('/\.[A-Za-z0-9]+$/', '', $old).'.webp';
                $disk->put($new, $webp);
                DB::table($table)->where('id', $row->id)->update([$col => $new]);
                if (! $this->option('keep')) {
                    $disk->delete($old);
                }
                $saved += strlen($bytes) - strlen($webp);
                $done++;
                $this->line("{$old} → {$new}");
            }
        }

        $this->info("Selesai: {$done} gambar dikonversi, hemat ".round($saved / 1024).' KB.');

        return self::SUCCESS;
    }
}
