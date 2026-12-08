<?php

namespace Database\Seeders;

use App\Models\Collection;
use App\Models\Product;
use App\Models\StyleHint;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Storage;

/** Contoh Collections + Style Hits (cover berupa SVG placeholder; ganti lewat admin). */
class CollectionSeeder extends Seeder
{
    public function run(): void
    {
        $collections = [
            ['midnight-layers', 'Midnight Layers', 'Lapisan gelap untuk malam yang panjang: hoodie, bomber, dan overcoat.', '#1F1F1F', 'gravity-acid-washed-panel-hoodie'],
            ['metal-and-chain', 'Metal & Chain', 'Aksesori perak yang melengkapi tampilan serba hitam.', '#808080', 'the-sterling-curb-chain'],
        ];

        foreach ($collections as $i => [$slug, $name, $desc, $hex, $featured]) {
            Collection::updateOrCreate(['slug' => $slug], [
                'name' => $name, 'description' => $desc, 'cover_image' => $this->cover("collection-{$slug}", $name, $hex),
                'featured_product_id' => Product::where('slug', $featured)->value('id'), 'sort_order' => $i, 'is_active' => true,
            ]);
        }

        $hints = [
            ['Night Walk', 'Hoodie oversized dengan celana rantai.', 'midnight-layers', '#2B2B2B', ['gravity-acid-washed-panel-hoodie', 'the-occult-chained-pants', 'the-sterling-curb-chain']],
            ['Cold Front', 'Overcoat tebal di atas sweater.', 'midnight-layers', '#3A3A3A', ['ballistic-canvas-overcoat', 'alfavito-sweater']],
            ['Street Casual', 'Kaos grafis, jaket bomber, dan cincin.', 'midnight-layers', '#4B4B4B', ['the-occult-sigil-oversized-tee', 'army-bomber-jacket', 'sterling-signet-ring']],
            ['Silver Details', 'Rantai dan cincin untuk kaos polos.', 'metal-and-chain', '#6A6A6A', ['mistic-t-shirt', 'the-sterling-curb-chain', 'sterling-signet-ring']],
        ];

        foreach ($hints as [$title, $desc, $col, $hex, $slugs]) {
            $hint = StyleHint::updateOrCreate(['title' => $title], [
                'description' => $desc, 'collection_id' => Collection::where('slug', $col)->value('id'),
                'cover_image' => $this->cover('hint-'.str($title)->slug(), $title, $hex), 'is_active' => true,
            ]);
            $hint->outfitItems()->sync(Product::whereIn('slug', $slugs)->pluck('id')->all());
        }
    }

    private function cover(string $key, string $label, string $hex): string
    {
        $label = e(mb_strtoupper($label));
        $svg = <<<SVG
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800" width="1200" height="800">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{$hex}"/><stop offset="1" stop-color="#0b0b0b"/></linearGradient></defs>
  <rect width="1200" height="800" fill="url(#g)"/>
  <text x="600" y="420" text-anchor="middle" font-family="Montserrat,Arial,sans-serif" font-weight="700" font-size="84" fill="#fff" fill-opacity="0.92">{$label}</text>
  <text x="600" y="760" text-anchor="middle" font-family="Montserrat,Arial,sans-serif" font-size="22" fill="#fff" fill-opacity="0.5">C.DREAMS · PLACEHOLDER</text>
</svg>
SVG;
        $path = "seed/{$key}.svg";
        Storage::disk('public')->put($path, $svg);

        return $path;
    }
}
