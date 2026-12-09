<?php

namespace Tests\Feature;

use App\Models\City;
use App\Models\District;
use App\Models\Product;
use App\Models\Role;
use App\Models\Setting;
use App\Models\User;
use Database\Seeders\CategorySeeder;
use Database\Seeders\CollectionSeeder;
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

class AdminContentTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RoleSeeder::class, SettingSeeder::class, SizeChartSeeder::class, CategorySeeder::class,
            ProductSeeder::class, RegionSeeder::class, VoucherFaqSeeder::class, CollectionSeeder::class]);
        $this->admin = User::factory()->create(['role_id' => Role::where('slug', 'admin')->value('id')]);
    }

    private function a()
    {
        return $this->actingAs($this->admin, 'api');
    }

    public function test_buyer_cannot_reach_new_admin_endpoints(): void
    {
        $buyer = User::factory()->create(['role_id' => Role::where('slug', 'pembeli')->value('id')]);
        foreach (['vouchers', 'size-charts', 'faqs', 'settings', 'districts', 'villages', 'collections', 'style-hints'] as $p) {
            $this->actingAs($buyer, 'api')->getJson("/api/admin/{$p}")->assertForbidden();
        }
    }

    public function test_voucher_crud_and_rules(): void
    {
        $r = $this->a()->postJson('/api/admin/vouchers', ['code' => 'promo5', 'type' => 'percent', 'value' => 5, 'quota' => 10])
            ->assertCreated()->assertJsonPath('code', 'PROMO5');
        $this->a()->postJson('/api/admin/vouchers', ['code' => 'PROMO5', 'type' => 'fixed', 'value' => 1000])->assertUnprocessable();
        $this->a()->postJson('/api/admin/vouchers', ['code' => 'BIG', 'type' => 'percent', 'value' => 150])->assertUnprocessable();
        $this->a()->putJson('/api/admin/vouchers/'.$r->json('uuid'), ['code' => 'PROMO5', 'type' => 'fixed', 'value' => 7000, 'is_active' => false])
            ->assertOk()->assertJsonPath('value', 7000);
        $this->getJson('/api/vouchers/public')->assertJsonMissing(['code' => 'PROMO5']);
        $this->a()->deleteJson('/api/admin/vouchers/'.$r->json('uuid'))->assertOk();

        // voucher yang pernah dipakai tidak boleh dihapus
        \App\Models\Voucher::where('code', 'WELCOME10')->update(['used_count' => 1]);
        $uuid = \App\Models\Voucher::where('code', 'WELCOME10')->value('uuid');
        $this->a()->deleteJson("/api/admin/vouchers/{$uuid}")->assertUnprocessable();
    }

    public function test_size_chart_crud_validates_row_width_and_usage(): void
    {
        $payload = ['name' => 'Cap', 'unit' => 'cm', 'columns' => ['Size', 'Circumference'], 'rows' => [['S', 55], ['M', 57]]];
        $r = $this->a()->postJson('/api/admin/size-charts', $payload)->assertCreated()->assertJsonPath('slug', 'cap');
        $this->a()->postJson('/api/admin/size-charts', array_merge($payload, ['name' => 'Bad', 'rows' => [['S']]]))->assertUnprocessable();
        $this->a()->putJson('/api/admin/size-charts/'.$r->json('uuid'), array_merge($payload, ['note' => 'Measure flat']))->assertOk()->assertJsonPath('note', 'Measure flat');
        $this->getJson('/api/size-charts/cap')->assertOk();
        $this->a()->deleteJson('/api/admin/size-charts/'.$r->json('uuid'))->assertOk();
        $hoodie = \App\Models\SizeChart::where('slug', 'hoodie')->value('uuid');
        $this->a()->deleteJson("/api/admin/size-charts/{$hoodie}")->assertUnprocessable();
    }

    public function test_faq_crud_affects_public_list(): void
    {
        $r = $this->a()->postJson('/api/admin/faqs', ['question' => 'Q?', 'answer' => 'A.', 'sort_order' => 99])->assertCreated();
        $this->getJson('/api/faqs')->assertJsonCount(4, 'data');
        $this->a()->putJson('/api/admin/faqs/'.$r->json('uuid'), ['question' => 'Q?', 'answer' => 'A.', 'is_active' => false])->assertOk();
        $this->getJson('/api/faqs')->assertJsonCount(3, 'data');
        $this->a()->deleteJson('/api/admin/faqs/'.$r->json('uuid'))->assertOk();
    }

    public function test_settings_update_changes_checkout_rules(): void
    {
        $this->a()->getJson('/api/admin/settings')->assertJsonPath('data.shipping_flat_cost', '20000');
        $this->a()->putJson('/api/admin/settings', ['shipping_flat_cost' => 15000, 'free_shipping_min' => 0, 'order_expiry_hours' => 12, 'invoice_prefix' => 'cd'])
            ->assertOk()->assertJsonPath('data.invoice_prefix', 'CD');
        $this->assertSame('15000', Setting::get('shipping_flat_cost'));
        $this->a()->putJson('/api/admin/settings', ['shipping_flat_cost' => -1, 'free_shipping_min' => 0, 'order_expiry_hours' => 0, 'invoice_prefix' => 'a b'])->assertUnprocessable();
        $this->assertSame(15000, app(\App\Services\CheckoutService::class)->shippingCost(100000));
    }

    public function test_district_and_village_crud_with_guards(): void
    {
        $city = City::first();
        $d = $this->a()->postJson('/api/admin/districts', ['city_uuid' => $city->uuid, 'code' => '999901', 'name' => 'Kecamatan Uji'])
            ->assertCreated()->assertJsonPath('name', 'Kecamatan Uji');
        $this->a()->postJson('/api/admin/districts', ['city_uuid' => $city->uuid, 'code' => '999902', 'name' => 'Kecamatan Uji'])->assertUnprocessable();
        $this->a()->putJson('/api/admin/districts/'.$d->json('uuid'), ['city_uuid' => $city->uuid, 'code' => '999901', 'name' => 'Kecamatan Baru'])->assertOk();

        $v = $this->a()->postJson('/api/admin/villages', ['district_uuid' => $d->json('uuid'), 'code' => '9999010001', 'type' => 'desa', 'name' => 'Sukamaju'])
            ->assertCreated()->assertJsonPath('full_name', 'Desa Sukamaju');
        $this->a()->deleteJson('/api/admin/districts/'.$d->json('uuid'))->assertUnprocessable(); // masih punya desa
        $this->a()->getJson('/api/admin/villages?search=Suka')->assertJsonPath('total', 1);
        $this->a()->deleteJson('/api/admin/villages/'.$v->json('uuid'))->assertOk();
        $this->a()->deleteJson('/api/admin/districts/'.$d->json('uuid'))->assertOk();
        $this->assertNotNull(District::first());
    }

    public function test_collections_style_hints_admin_and_public(): void
    {
        Storage::fake('public');
        $this->getJson('/api/collections')->assertOk()->assertJsonCount(2, 'data')->assertJsonPath('style_hints.0.items.0.slug', fn ($s) => is_string($s));

        $show = $this->getJson('/api/collections/midnight-layers')->assertOk()
            ->assertJsonPath('data.name', 'Midnight Layers')->assertJsonCount(3, 'style_hints');
        $this->assertNotEmpty($show->json('data.featured_product.slug'));

        $c = $this->a()->postJson('/api/admin/collections', ['name' => 'Summer Drop', 'featured_product_uuid' => Product::first()->uuid])
            ->assertCreated()->assertJsonPath('slug', 'summer-drop');
        $this->a()->post('/api/admin/collections/'.$c->json('uuid').'/cover', ['cover' => UploadedFile::fake()->image('c.jpg')], ['Accept' => 'application/json'])
            ->assertOk()->assertJsonStructure(['cover_url']);

        $h = $this->a()->postJson('/api/admin/style-hints', [
            'title' => 'Beach', 'collection_uuid' => $c->json('uuid'), 'product_uuids' => Product::limit(2)->pluck('uuid')->all(),
        ])->assertCreated()->assertJsonCount(2, 'products');
        $this->getJson('/api/collections/summer-drop')->assertJsonCount(1, 'style_hints')->assertJsonCount(2, 'style_hints.0.items');

        // nonaktif tidak tampil
        $this->a()->putJson('/api/admin/collections/'.$c->json('uuid'), ['name' => 'Summer Drop', 'is_active' => false])->assertOk();
        $this->getJson('/api/collections/summer-drop')->assertNotFound();

        $this->a()->deleteJson('/api/admin/style-hints/'.$h->json('uuid'))->assertOk();
        $this->a()->deleteJson('/api/admin/collections/'.$c->json('uuid'))->assertOk();
    }

    public function test_style_hint_video_is_compressed_in_background(): void
    {
        $ff = config('shop.video.ffmpeg');
        if (! \Illuminate\Support\Facades\Process::run([$ff, '-version'])->successful()) {
            $this->markTestSkipped('ffmpeg tidak tersedia.');
        }

        Storage::fake('public');
        Storage::fake('local');
        $src = sys_get_temp_dir().'/cd-test-'.uniqid().'.mp4';
        \Illuminate\Support\Facades\Process::run([$ff, '-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc=duration=3:size=1280x720:rate=25', '-pix_fmt', 'yuv420p', $src])->throw();

        $hint = \App\Models\StyleHint::first();
        $res = $this->a()->post("/api/admin/style-hints/{$hint->uuid}/video", ['video' => new UploadedFile($src, 'v.mp4', 'video/mp4', null, true)], ['Accept' => 'application/json'])
            ->assertStatus(202);
        @unlink($src);

        // Queue "sync" di tes: job sudah selesai.
        $hint->refresh();
        $this->assertSame('ready', $hint->video_status, (string) $hint->video_error);
        $this->assertStringEndsWith('.mp4', $hint->video_path);
        $this->assertStringEndsWith('.webp', $hint->video_poster);
        Storage::disk('public')->assertExists($hint->video_path);
        $this->assertSame([], Storage::disk('local')->files('incoming-videos')); // file mentah dibuang

        $this->getJson('/api/collections')->assertOk()->assertJsonPath('style_hints.0.video_url', fn ($v) => $v === null || str_ends_with($v, '.mp4'));
        $this->a()->getJson("/api/admin/style-hints/{$hint->uuid}/video")->assertOk()->assertJsonPath('status', 'ready');

        $this->a()->deleteJson("/api/admin/style-hints/{$hint->uuid}/video")->assertOk()->assertJsonPath('status', null);
        Storage::disk('public')->assertMissing($hint->video_path);

        $this->a()->post("/api/admin/style-hints/{$hint->uuid}/video", ['video' => UploadedFile::fake()->create('x.pdf', 10, 'application/pdf')], ['Accept' => 'application/json'])->assertUnprocessable();
    }
}
