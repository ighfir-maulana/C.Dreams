<?php

namespace Database\Seeders;

use App\Models\Product;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Storage;

/**
 * Gambar PLACEHOLDER (SVG) agar demo terlihat hidup. Ganti dengan foto asli lewat halaman admin Produk.
 */
class ProductImageSeeder extends Seeder
{
    public function run(): void
    {
        foreach (Product::with(['variants', 'images'])->get() as $product) {
            if ($product->images->isNotEmpty()) {
                continue; // jangan timpa gambar yang sudah ada/diunggah admin
            }

            $hex = $product->variants->first()?->color_hex ?: '#4B4B4B';
            $words = collect(explode(' ', $product->name))->take(4)->values();
            $initials = $words->map(fn ($w) => mb_strtoupper(mb_substr($w, 0, 1)))->implode('');
            $lines = $words->map(fn ($w, $i) => sprintf('<text x="400" y="%d" text-anchor="middle" font-family="Montserrat,Arial,sans-serif" font-size="34" fill="#ffffff" fill-opacity="0.85">%s</text>', 720 + $i * 44, e(mb_strtoupper($w))))->implode('');

            $svg = <<<SVG
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" width="800" height="1000">
  <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{$hex}"/><stop offset="1" stop-color="#111111"/></linearGradient></defs>
  <rect width="800" height="1000" fill="url(#g)"/>
  <text x="400" y="480" text-anchor="middle" font-family="Montserrat,Arial,sans-serif" font-weight="700" font-size="220" fill="#ffffff" fill-opacity="0.9">{$initials}</text>
  {$lines}
  <text x="400" y="960" text-anchor="middle" font-family="Montserrat,Arial,sans-serif" font-size="22" fill="#ffffff" fill-opacity="0.5">C.DREAMS · PLACEHOLDER</text>
</svg>
SVG;

            $path = "products/{$product->slug}.svg";
            Storage::disk('public')->put($path, $svg);
            $product->images()->create(['path' => $path, 'alt' => $product->name, 'sort_order' => 1, 'is_primary' => true]);
        }
    }
}
