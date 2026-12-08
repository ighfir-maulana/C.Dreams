<?php

namespace Tests\Feature;

use App\Models\Product;
use Database\Seeders\CategorySeeder;
use Database\Seeders\ProductSeeder;
use Database\Seeders\SettingSeeder;
use Database\Seeders\SizeChartSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CatalogApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([SettingSeeder::class, SizeChartSeeder::class, CategorySeeder::class, ProductSeeder::class]);
    }

    public function test_catalog_is_public_and_paginated(): void
    {
        $this->getJson('/api/products?per_page=4')
            ->assertOk()
            ->assertJsonCount(4, 'data')
            ->assertJsonPath('meta.total', 10)
            ->assertJsonPath('facets.in_stock', 10)
            ->assertJsonStructure(['data' => [['uuid', 'slug', 'name', 'display_price', 'in_stock', 'category']]]);
    }

    public function test_filter_by_category(): void
    {
        $this->getJson('/api/products?category=accessories')
            ->assertOk()->assertJsonPath('meta.total', 2);
    }

    public function test_filter_by_price_range_uses_effective_price(): void
    {
        // 50.000 - 150.000: Mistic (promo 50.000), Tee 80.000, Pants 150.000, Ballistic 100.000, Chain 50.000, Ring 70.000
        $this->getJson('/api/products?min_price=50000&max_price=150000')
            ->assertOk()->assertJsonPath('meta.total', 6);

        // <= 50.000 -> Mistic promo (50.000) + Chain (50.000)
        $this->getJson('/api/products?max_price=50000')
            ->assertOk()->assertJsonPath('meta.total', 2);
    }

    public function test_search_and_sort(): void
    {
        $this->getJson('/api/products?q=hoodie')->assertOk()->assertJsonPath('meta.total', 2);

        $first = $this->getJson('/api/products?sort=price_desc')->json('data.0');
        $this->assertSame('Alfavito Sweater', $first['name']);
    }

    public function test_in_stock_filter_and_facets(): void
    {
        $out = Product::where('slug', 'mistic-t-shirt')->first();
        $out->variants()->update(['stock' => 0]);

        $this->getJson('/api/products?in_stock=0')->assertOk()->assertJsonPath('meta.total', 1);
        $this->getJson('/api/products?in_stock=1')->assertOk()->assertJsonPath('meta.total', 9);
        $this->getJson('/api/products')->assertJsonPath('facets.out_of_stock', 1);
    }

    public function test_product_detail_has_variants_size_chart_and_related(): void
    {
        $this->getJson('/api/products/gravity-acid-washed-panel-hoodie')
            ->assertOk()
            ->assertJsonPath('data.name', 'Gravity Acid-Washed Panel Hoodie')
            ->assertJsonPath('data.size_chart.slug', 'hoodie')
            ->assertJsonCount(4, 'data.variants')
            ->assertJsonPath('data.variants.0.color_code', '08')
            ->assertJsonCount(4, 'data.related');
    }

    public function test_inactive_or_unknown_product_returns_404(): void
    {
        Product::where('slug', 'mistic-t-shirt')->update(['is_active' => false]);

        $this->getJson('/api/products/mistic-t-shirt')->assertNotFound();
        $this->getJson('/api/products/tidak-ada')->assertNotFound();
        $this->getJson('/api/products')->assertJsonPath('meta.total', 9);
    }

    public function test_categories_and_size_chart_endpoints(): void
    {
        $this->getJson('/api/categories')->assertOk()
            ->assertJsonPath('data.0.slug', 'apparel')
            ->assertJsonPath('data.0.products_count', 8);

        $this->getJson('/api/size-charts/hoodie')->assertOk()
            ->assertJsonPath('data.rows.0.0', 'S');
    }
}
