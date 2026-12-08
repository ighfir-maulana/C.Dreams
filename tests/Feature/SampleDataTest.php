<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\Setting;
use App\Models\SizeChart;
use Database\Seeders\CategorySeeder;
use Database\Seeders\ProductSeeder;
use Database\Seeders\SettingSeeder;
use Database\Seeders\SizeChartSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SampleDataTest extends TestCase
{
    use RefreshDatabase;

    public function test_sample_products_are_seeded_with_variants_and_size_charts(): void
    {
        $this->seed([SettingSeeder::class, SizeChartSeeder::class, CategorySeeder::class, ProductSeeder::class]);

        $this->assertSame(10, Product::count());
        $this->assertSame(5, SizeChart::count());
        $this->assertSame('20000', Setting::get('shipping_flat_cost'));

        $hoodie = Product::where('slug', 'gravity-acid-washed-panel-hoodie')->firstOrFail();
        $this->assertSame(180000, $hoodie->displayPrice());
        $this->assertSame('hoodie', $hoodie->sizeChart->slug);
        $this->assertTrue($hoodie->inStock());
        $this->assertSame('08', $hoodie->variants->first()->color_code);
    }

    public function test_seeding_twice_does_not_duplicate(): void
    {
        $this->seed([SettingSeeder::class, SizeChartSeeder::class, CategorySeeder::class, ProductSeeder::class]);
        $this->seed([SettingSeeder::class, SizeChartSeeder::class, CategorySeeder::class, ProductSeeder::class]);

        $this->assertSame(10, Product::count());
    }
}
