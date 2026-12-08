<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Product;
use App\Models\SizeChart;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

/**
 * Data contoh berdasarkan prototipe Figma (nama + harga).
 * Gambar produk belum ada: tabel product_images diisi setelah aset diunduh.
 */
class ProductSeeder extends Seeder
{
    private const COLORS = [
        'dark_gray' => ['08', 'Dark Gray', '#4B4B4B'],
        'black'     => ['01', 'Black', '#111111'],
        'red'       => ['05', 'Red', '#B3122B'],
        'olive'     => ['12', 'Olive', '#556B2F'],
        'brown'     => ['14', 'Brown', '#7A5A3A'],
        'silver'    => ['20', 'Silver', '#C0C0C0'],
    ];

    public function run(): void
    {
        $apparel = Category::where('slug', 'apparel')->value('id');
        $accessories = Category::where('slug', 'accessories')->value('id');
        $apparelSizes = ['S', 'M', 'L', 'XL'];

        $products = [
            ['Gravity Acid-Washed Panel Hoodie', 180000, null, $apparel, 'hoodie', 'dark_gray', $apparelSizes, true, false],
            ['Alfavito Sweater', 350000, null, $apparel, 'hoodie', 'red', $apparelSizes, true, true],
            ['Faux Hoodie Raiwek', 300000, null, $apparel, 'hoodie', 'brown', $apparelSizes, false, false],
            ['Army Bomber Jacket', 200000, null, $apparel, 'hoodie', 'olive', $apparelSizes, false, true],
            ['Ballistic Canvas Overcoat', 100000, null, $apparel, 'hoodie', 'black', $apparelSizes, false, false],
            ['The Occult Sigil Oversized Tee', 80000, null, $apparel, 'tee', 'black', $apparelSizes, true, false],
            ['Mistic T Shirt', 60000, 50000, $apparel, 'tee', 'black', $apparelSizes, false, false],
            ['The Occult Chained Pants', 150000, null, $apparel, 'pants', 'black', $apparelSizes, true, false],
            ['The Sterling Curb Chain', 50000, null, $accessories, 'necklace', 'silver', ['45', '50', '55'], true, false],
            ['Sterling Signet Ring', 70000, null, $accessories, 'ring', 'silver', ['6', '7', '8', '9'], false, true],
        ];

        foreach ($products as $n => [$name, $price, $sale, $categoryId, $chart, $colorKey, $sizes, $featured, $isNew]) {
            $product = Product::updateOrCreate(['slug' => Str::slug($name)], [
                'category_id' => $categoryId,
                'size_chart_id' => SizeChart::where('slug', $chart)->value('id'),
                'name' => $name,
                'description' => "Contoh deskripsi untuk {$name}. Ganti dengan deskripsi asli.",
                'details' => ['Material' => 'Heavyweight cotton', 'Fit' => 'Oversized'],
                'price' => $price,
                'cost_price' => (int) round($price * 0.55, -3),
                'sale_price' => $sale,
                'is_active' => true,
                'is_featured' => $featured,
                'is_new' => $isNew,
            ]);

            [$code, $colorName, $hex] = self::COLORS[$colorKey];

            foreach ($sizes as $i => $size) {
                $product->variants()->updateOrCreate(
                    ['sku' => sprintf('CD-%03d-%s-%s', $n + 1, $size, $code)],
                    [
                        'size' => $size,
                        'color_name' => $colorName,
                        'color_code' => $code,
                        'color_hex' => $hex,
                        'stock' => 10 + $i * 5,
                        'is_active' => true,
                    ]
                );
            }
        }
    }
}
