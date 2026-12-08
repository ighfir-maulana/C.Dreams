<?php

namespace Database\Seeders;

use App\Models\SizeChart;
use Illuminate\Database\Seeder;

class SizeChartSeeder extends Seeder
{
    public function run(): void
    {
        $charts = [
            // Hoodie: angka diambil dari desain Figma (node hoodie-chart).
            ['slug' => 'hoodie', 'name' => 'Hoodie', 'columns' => ['Size', 'Length', 'Width'],
             'rows' => [['S', 66, 66], ['M', 68, 68], ['L', 70, 70], ['XL', 72, 72]]],
            // Sisanya SEMENTARA: ganti dengan ukuran asli produk.
            ['slug' => 'tee', 'name' => 'T-Shirt', 'columns' => ['Size', 'Length', 'Width'],
             'rows' => [['S', 68, 52], ['M', 70, 54], ['L', 72, 56], ['XL', 74, 58]]],
            ['slug' => 'pants', 'name' => 'Pants', 'columns' => ['Size', 'Waist', 'Length'],
             'rows' => [['S', 72, 100], ['M', 76, 102], ['L', 80, 104], ['XL', 84, 106]]],
            ['slug' => 'ring', 'name' => 'Ring', 'unit' => 'mm', 'columns' => ['Size', 'Diameter'],
             'rows' => [['6', 16.5], ['7', 17.3], ['8', 18.2], ['9', 18.9]]],
            ['slug' => 'necklace', 'name' => 'Necklace', 'columns' => ['Size', 'Length'],
             'rows' => [['45', 45], ['50', 50], ['55', 55]]],
        ];

        foreach ($charts as $c) {
            SizeChart::updateOrCreate(['slug' => $c['slug']], $c);
        }
    }
}
