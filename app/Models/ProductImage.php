<?php

namespace App\Models;

use App\Models\Concerns\HasPublicUuid;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

class ProductImage extends Model
{
    use HasPublicUuid;

    public $timestamps = false;

    protected $fillable = [
        'product_id',
        'path',
        'alt',
        'sort_order',
        'is_primary',
    ];

    protected function casts(): array
    {
        return [
            'sort_order' => 'integer',
            'is_primary' => 'boolean',
        ];
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    public function url(): string
    {
        return static::publicUrl($this->path);
    }

    /**
     * URL relatif (/storage/...) agar gambar tetap tampil walau APP_URL berbeda dengan host yang dipakai
     * browser (localhost vs 127.0.0.1, domain produksi, dll).
     */
    public static function publicUrl(string $path): string
    {
        return parse_url(Storage::disk('public')->url($path), PHP_URL_PATH) ?: '/storage/'.ltrim($path, '/');
    }
}