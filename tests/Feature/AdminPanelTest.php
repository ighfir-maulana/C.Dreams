<?php

namespace Tests\Feature;

use App\Models\Address;
use App\Models\Category;
use App\Models\District;
use App\Models\Product;
use App\Models\Role;
use App\Models\User;
use Database\Seeders\CategorySeeder;
use Database\Seeders\ProductSeeder;
use Database\Seeders\RegionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\SettingSeeder;
use Database\Seeders\SizeChartSeeder;
use Database\Seeders\VoucherFaqSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AdminPanelTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;
    private User $buyer;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RoleSeeder::class, SettingSeeder::class, SizeChartSeeder::class, CategorySeeder::class,
            ProductSeeder::class, RegionSeeder::class, VoucherFaqSeeder::class]);
        $this->admin = User::factory()->create(['role_id' => Role::where('slug', 'admin')->value('id')]);
        $this->buyer = User::factory()->create(['role_id' => Role::where('slug', 'pembeli')->value('id')]);
    }

    private function productPayload(array $over = []): array
    {
        return array_merge([
            'name' => 'Test Tee', 'category_uuid' => Category::where('slug', 'apparel')->value('uuid'),
            'size_chart_slug' => 'tee', 'price' => 100000, 'cost_price' => 60000, 'description' => 'x',
            'variants' => [
                ['size' => 'M', 'color_code' => '01', 'color_name' => 'Black', 'color_hex' => '#000000', 'stock' => 5],
                ['size' => 'L', 'color_code' => '01', 'color_name' => 'Black', 'color_hex' => '#000000', 'stock' => 3],
            ],
        ], $over);
    }

    public function test_buyers_and_guests_are_blocked_from_admin_api(): void
    {
        $this->getJson('/api/admin/products')->assertUnauthorized();
        foreach (['/api/admin/products', '/api/admin/orders', '/api/admin/dashboard/summary', '/api/admin/categories'] as $url) {
            $this->actingAs($this->buyer, 'api')->getJson($url)->assertForbidden();
        }
    }

    public function test_category_crud_and_delete_guard(): void
    {
        $res = $this->actingAs($this->admin, 'api')->postJson('/api/admin/categories', ['name' => 'Bags'])
            ->assertCreated()->assertJsonPath('slug', 'bags');
        $this->actingAs($this->admin, 'api')->postJson('/api/admin/categories', ['name' => 'Bags'])->assertUnprocessable();
        $this->actingAs($this->admin, 'api')->putJson('/api/admin/categories/'.$res->json('uuid'), ['name' => 'Totes'])
            ->assertOk()->assertJsonPath('slug', 'totes');
        $this->actingAs($this->admin, 'api')->deleteJson('/api/admin/categories/'.Category::where('slug', 'apparel')->value('uuid'))->assertUnprocessable();
        $this->actingAs($this->admin, 'api')->deleteJson('/api/admin/categories/'.$res->json('uuid'))->assertOk();
    }

    public function test_product_create_update_variants_and_soft_delete(): void
    {
        $res = $this->actingAs($this->admin, 'api')->postJson('/api/admin/products', $this->productPayload())
            ->assertCreated()->assertJsonPath('data.slug', 'test-tee')->assertJsonCount(2, 'data.variants');
        $uuid = $res->json('data.uuid');
        $this->assertMatchesRegularExpression('/^CD-\d{3}-M-01$/', $res->json('data.variants.0.sku'));

        // cost_price tidak boleh melebihi harga jual
        $this->actingAs($this->admin, 'api')->postJson('/api/admin/products', $this->productPayload(['name' => 'Bad', 'cost_price' => 200000]))
            ->assertUnprocessable();

        // update: ubah stok varian pertama, buang varian kedua
        $first = $res->json('data.variants.0');
        $this->actingAs($this->admin, 'api')->putJson("/api/admin/products/{$uuid}", $this->productPayload([
            'variants' => [array_merge($first, ['stock' => 9])],
        ]))->assertOk()->assertJsonCount(1, 'data.variants')->assertJsonPath('data.variants.0.stock', 9);

        $this->getJson('/api/products/test-tee')->assertOk();
        $this->actingAs($this->admin, 'api')->deleteJson("/api/admin/products/{$uuid}")->assertOk();
        $this->getJson('/api/products/test-tee')->assertNotFound();
    }

    public function test_image_upload_primary_and_delete(): void
    {
        Storage::fake('public');
        $uuid = $this->actingAs($this->admin, 'api')->postJson('/api/admin/products', $this->productPayload())->json('data.uuid');

        $res = $this->actingAs($this->admin, 'api')->post("/api/admin/products/{$uuid}/images", [
            'images' => [UploadedFile::fake()->image('a.jpg', 800, 1000), UploadedFile::fake()->image('b.png', 600, 600)],
        ], ['Accept' => 'application/json'])->assertCreated()->assertJsonCount(2, 'data.images');
        $this->assertTrue($res->json('data.images.0.is_primary'));

        // Semua unggahan (jpg & png) harus tersimpan sebagai webp sungguhan.
        foreach ($product = \App\Models\Product::where('uuid', $uuid)->first()->images as $img) {
            $this->assertStringEndsWith('.webp', $img->path);
            $head = Storage::disk('public')->get($img->path);
            $this->assertSame('RIFF', substr($head, 0, 4));
            $this->assertSame('WEBP', substr($head, 8, 4));
        }

        $second = $res->json('data.images.1.uuid');
        $this->actingAs($this->admin, 'api')->postJson("/api/admin/products/{$uuid}/images/{$second}/primary")
            ->assertJsonPath('data.images.1.is_primary', true);
        $this->actingAs($this->admin, 'api')->deleteJson("/api/admin/products/{$uuid}/images/{$second}")
            ->assertJsonCount(1, 'data.images')->assertJsonPath('data.images.0.is_primary', true);

        $this->actingAs($this->admin, 'api')->post("/api/admin/products/{$uuid}/images", [
            'images' => [UploadedFile::fake()->create('x.pdf', 10, 'application/pdf')],
        ], ['Accept' => 'application/json'])->assertUnprocessable();

        // Foto beresolusi kecil ditolak agar tidak tampil pecah di halaman produk
        $this->actingAs($this->admin, 'api')->post("/api/admin/products/{$uuid}/images", [
            'images' => [UploadedFile::fake()->image('tiny.jpg', 120, 130)],
        ], ['Accept' => 'application/json'])->assertUnprocessable()->assertJsonValidationErrors('images.0');
    }

    private function paidOrder(int $qty = 2): string
    {
        $d = District::with('city')->first();
        $addr = Address::create([
            'user_id' => $this->buyer->id, 'province_id' => $d->city->province_id, 'city_id' => $d->city_id, 'district_id' => $d->id,
            'label' => 'R', 'recipient_name' => 'Budi', 'phone' => '08', 'street' => 'Jl', 'postal_code' => '1', 'is_default' => true,
        ]);
        $v = Product::where('slug', 'gravity-acid-washed-panel-hoodie')->first()->variants()->where('size', 'M')->first();
        $this->actingAs($this->buyer, 'api')->postJson('/api/cart/items', ['variant_uuid' => $v->uuid, 'quantity' => $qty]);
        $o = $this->actingAs($this->buyer, 'api')->postJson('/api/checkout', ['address_uuid' => $addr->uuid])->json('data.uuid');
        $this->actingAs($this->buyer, 'api')->postJson("/api/orders/{$o}/pay-simulate", ['outcome' => 'paid'])->assertOk();

        return $o;
    }

    public function test_order_fulfilment_flow_requires_tracking_number(): void
    {
        $uuid = $this->paidOrder();
        $a = $this->actingAs($this->admin, 'api');

        $a->getJson("/api/admin/orders/{$uuid}")->assertOk()->assertJsonPath('data.next_statuses', ['processing', 'cancelled']);
        $a->postJson("/api/admin/orders/{$uuid}/transition", ['status' => 'shipped'])->assertUnprocessable(); // dari paid tidak boleh
        $a->postJson("/api/admin/orders/{$uuid}/transition", ['status' => 'processing'])->assertOk();
        $a->postJson("/api/admin/orders/{$uuid}/transition", ['status' => 'shipped'])->assertUnprocessable()->assertJsonValidationErrors('tracking_number');
        $a->postJson("/api/admin/orders/{$uuid}/transition", ['status' => 'shipped', 'tracking_number' => 'JNE123'])
            ->assertOk()->assertJsonPath('data.tracking_number', 'JNE123');
        $a->postJson("/api/admin/orders/{$uuid}/transition", ['status' => 'completed'])->assertOk()->assertJsonPath('data.status', 'completed');
        $a->getJson('/api/admin/orders?status=completed')->assertJsonPath('total', 1);
    }

    public function test_admin_cancel_restores_stock(): void
    {
        $v = Product::where('slug', 'gravity-acid-washed-panel-hoodie')->first()->variants()->where('size', 'M')->first();
        $stock = $v->stock;
        $uuid = $this->paidOrder(2);
        $this->assertSame($stock - 2, $v->fresh()->stock);
        $this->actingAs($this->admin, 'api')->postJson("/api/admin/orders/{$uuid}/transition", ['status' => 'cancelled'])->assertOk();
        $this->assertSame($stock, $v->fresh()->stock);
    }

    public function test_dashboard_summary_computes_revenue_and_profit(): void
    {
        $this->paidOrder(2); // 360.000, diskon 0, modal 99.000*... lihat di bawah
        $cost = Product::where('slug', 'gravity-acid-washed-panel-hoodie')->value('cost_price');

        $d = $this->actingAs($this->admin, 'api')->getJson('/api/admin/dashboard/summary?days=7')->assertOk()
            ->assertJsonPath('data.orders', 1)->assertJsonPath('data.units_sold', 2)
            ->assertJsonPath('data.revenue', 360000)->assertJsonPath('data.profit', 360000 - 2 * $cost)
            ->assertJsonPath('data.top_products.0.name', 'Gravity Acid-Washed Panel Hoodie')
            ->assertJsonCount(7, 'data.daily');
        $this->assertSame(1, $d->json('data.status_counts.paid'));
    }

    public function test_extra_analytics_and_csv_exports(): void
    {
        $this->paidOrder(2);
        $d = $this->actingAs($this->admin, 'api')->getJson('/api/admin/dashboard/summary?days=7')->assertOk();
        $this->assertSame(360000, $d->json('data.average_order'));
        $this->assertSame(360000, $d->json('data.by_category.0.revenue'));

        $sales = $this->actingAs($this->admin, 'api')->get('/api/admin/dashboard/export?days=7')->assertOk();
        $this->assertStringContainsString('text/csv', $sales->headers->get('content-type'));
        $this->assertStringContainsString('Gravity Acid-Washed Panel Hoodie', $sales->streamedContent());

        $orders = $this->actingAs($this->admin, 'api')->get('/api/admin/orders/export')->assertOk();
        $this->assertStringContainsString('Invoice', $orders->streamedContent());

        $buyer = User::factory()->create(['role_id' => Role::where('slug', 'pembeli')->value('id')]);
        $this->actingAs($buyer, 'api')->getJson('/api/admin/orders/export')->assertForbidden();
    }
}
