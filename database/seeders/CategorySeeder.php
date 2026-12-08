<?php

namespace Database\Seeders;

use App\Models\Category;
use Illuminate\Database\Seeder;

class CategorySeeder extends Seeder
{
    public function run(): void
    {
        // Sesuai filter Category di desain Shop: hanya Apparel dan Accessories.
        Category::updateOrCreate(['slug' => 'apparel'], ['name' => 'Apparel', 'sort_order' => 1]);
        Category::updateOrCreate(['slug' => 'accessories'], ['name' => 'Accessories', 'sort_order' => 2]);
    }
}
