<?php

namespace Tests\Feature;

use App\Models\Address;
use App\Models\District;
use App\Models\Product;
use App\Models\Role;
use App\Models\User;
use App\Models\Voucher;
use Database\Seeders\CategorySeeder;
use Database\Seeders\ProductSeeder;
use Database\Seeders\RegionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\SettingSeeder;
use Database\Seeders\SizeChartSeeder;
use Database\Seeders\VoucherFaqSeeder;
use App\Notifications\OrderStatusNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class CheckoutOrderTest extends TestCase
{
    use RefreshDatabase;

    private User $user;
    private Address $address;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RoleSeeder::class, SettingSeeder::class, SizeChartSeeder::class, CategorySeeder::class,
            ProductSeeder::class, RegionSeeder::class, VoucherFaqSeeder::class]);
        $this->user = User::factory()->create(['role_id' => Role::where('slug', 'pembeli')->value('id')]);
        $d = District::with('city.province')->first();
        $this->address = Address::create([
            'user_id' => $this->user->id, 'province_id' => $d->city->province_id, 'city_id' => $d->city_id,
            'district_id' => $d->id, 'label' => 'Rumah', 'recipient_name' => 'Budi', 'phone' => '0812345',
            'street' => 'Jl. Mawar 1', 'postal_code' => '60111', 'is_default' => true,
        ]);
    }

    private function variant(string $slug = 'gravity-acid-washed-panel-hoodie', string $size = 'M')
    {
        return Product::where('slug', $slug)->first()->variants()->where('size', $size)->first();
    }

    private function addToCart($variant, int $qty = 1): void
    {
        $this->actingAs($this->user, 'api')->postJson('/api/cart/items', ['variant_uuid' => $variant->uuid, 'quantity' => $qty])->assertOk();
    }

    public function test_guest_cannot_checkout(): void
    {
        $this->postJson('/api/checkout', [])->assertUnauthorized();
    }

    public function test_preview_applies_shipping_and_free_shipping(): void
    {
        $this->addToCart($this->variant()); // 180.000
        $this->actingAs($this->user, 'api')->postJson('/api/checkout/preview')
            ->assertOk()->assertJsonPath('data.subtotal', 180000)->assertJsonPath('data.shipping_cost', 20000)
            ->assertJsonPath('data.grand_total', 200000);

        $this->addToCart($this->variant(), 2); // 540.000 → gratis ongkir
        $this->actingAs($this->user, 'api')->postJson('/api/checkout/preview')
            ->assertJsonPath('data.shipping_cost', 0)->assertJsonPath('data.grand_total', 540000);
    }

    public function test_voucher_rules(): void
    {
        $this->addToCart($this->variant()); // 180.000
        $this->actingAs($this->user, 'api')->postJson('/api/checkout/preview', ['voucher_code' => 'welcome10'])
            ->assertOk()->assertJsonPath('data.discount_total', 18000)->assertJsonPath('data.grand_total', 182000);
        $this->actingAs($this->user, 'api')->postJson('/api/checkout/preview', ['voucher_code' => 'HEMAT20K'])
            ->assertUnprocessable()->assertJsonValidationErrors('voucher_code'); // min 200.000
        $this->actingAs($this->user, 'api')->postJson('/api/checkout/preview', ['voucher_code' => 'NOPE'])
            ->assertUnprocessable();
    }

    public function test_place_order_snapshots_decrements_stock_clears_cart(): void
    {
        $v = $this->variant();
        $stock = $v->stock;
        $this->addToCart($v, 2);

        $res = $this->actingAs($this->user, 'api')->postJson('/api/checkout', [
            'address_uuid' => $this->address->uuid, 'voucher_code' => 'WELCOME10',
        ])->assertCreated()
            ->assertJsonPath('data.status', 'pending_payment')
            ->assertJsonPath('data.subtotal', 360000)
            ->assertJsonPath('data.discount_total', 30000) // maks 30.000
            ->assertJsonPath('data.grand_total', 350000)
            ->assertJsonPath('data.items.0.color', '08 Dark Gray');

        $invoice = $res->json('data.invoice');
        $this->assertMatchesRegularExpression('/^INV-\d{6}-00001$/', $invoice);
        $this->assertMatchesRegularExpression('/^88\d{11}$/', $res->json('data.payment.va_number'));
        $this->assertSame($stock - 2, $v->fresh()->stock);
        $this->assertSame(1, Voucher::where('code', 'WELCOME10')->value('used_count'));
        $this->actingAs($this->user, 'api')->getJson('/api/cart')->assertJsonCount(0, 'data');
        $this->actingAs($this->user, 'api')->getJson("/api/payments/{$invoice}")->assertOk();
    }

    public function test_buy_now_does_not_touch_cart_and_rejects_insufficient_stock(): void
    {
        $this->addToCart($this->variant('alfavito-sweater'));
        $v = $this->variant();

        $this->actingAs($this->user, 'api')->postJson('/api/checkout', [
            'address_uuid' => $this->address->uuid, 'buy_now' => ['variant_uuid' => $v->uuid, 'quantity' => $v->stock + 1],
        ])->assertUnprocessable();

        $this->actingAs($this->user, 'api')->postJson('/api/checkout', [
            'address_uuid' => $this->address->uuid, 'buy_now' => ['variant_uuid' => $v->uuid, 'quantity' => 1],
        ])->assertCreated()->assertJsonCount(1, 'data.items');

        $this->actingAs($this->user, 'api')->getJson('/api/cart')->assertJsonCount(1, 'data');
    }

    public function test_cannot_use_someone_elses_address_or_order(): void
    {
        $other = User::factory()->create(['role_id' => $this->user->role_id]);
        $this->addToCart($this->variant());
        $this->actingAs($other, 'api')->postJson('/api/checkout', ['address_uuid' => $this->address->uuid])->assertUnprocessable();

        $res = $this->actingAs($this->user, 'api')->postJson('/api/checkout', ['address_uuid' => $this->address->uuid])->assertCreated();
        $this->actingAs($other, 'api')->getJson('/api/orders/'.$res->json('data.uuid'))->assertNotFound();
    }

    public function test_pay_simulate_paid_and_failed_restores_stock(): void
    {
        $v = $this->variant();
        $stock = $v->stock;

        $this->addToCart($v);
        $paid = $this->actingAs($this->user, 'api')->postJson('/api/checkout', ['address_uuid' => $this->address->uuid])->json('data.uuid');
        $this->actingAs($this->user, 'api')->postJson("/api/orders/{$paid}/pay-simulate", ['outcome' => 'paid'])
            ->assertOk()->assertJsonPath('data.status', 'paid')->assertJsonPath('data.payment.status', 'paid');
        $this->actingAs($this->user, 'api')->postJson("/api/orders/{$paid}/pay-simulate", ['outcome' => 'paid'])->assertUnprocessable();

        $this->addToCart($v);
        $failed = $this->actingAs($this->user, 'api')->postJson('/api/checkout', ['address_uuid' => $this->address->uuid, 'voucher_code' => 'WELCOME10'])->json('data.uuid');
        $this->assertSame($stock - 2, $v->fresh()->stock);
        $this->actingAs($this->user, 'api')->postJson("/api/orders/{$failed}/pay-simulate", ['outcome' => 'failed'])
            ->assertOk()->assertJsonPath('data.status', 'cancelled')->assertJsonPath('data.payment.status', 'failed');
        $this->assertSame($stock - 1, $v->fresh()->stock);
        $this->assertSame(0, Voucher::where('code', 'WELCOME10')->value('used_count'));
    }

    public function test_payment_simulation_can_be_disabled_for_production(): void
    {
        $this->addToCart($this->variant());
        $uuid = $this->actingAs($this->user, 'api')->postJson('/api/checkout', ['address_uuid' => $this->address->uuid])
            ->assertJsonPath('data.payment.simulation_enabled', true)->json('data.uuid');

        config(['shop.payment_simulation' => false]);
        $this->actingAs($this->user, 'api')->postJson("/api/orders/{$uuid}/pay-simulate", ['outcome' => 'paid'])->assertNotFound();
        $this->actingAs($this->user, 'api')->postJson("/api/orders/{$uuid}/cancel")->assertOk(); // batal tetap bisa
    }

    public function test_buyer_cancel_and_expiry_command(): void
    {
        $v = $this->variant();
        $stock = $v->stock;
        $this->addToCart($v);
        $a = $this->actingAs($this->user, 'api')->postJson('/api/checkout', ['address_uuid' => $this->address->uuid])->json('data.uuid');
        $this->actingAs($this->user, 'api')->postJson("/api/orders/{$a}/cancel")->assertOk()->assertJsonPath('data.status', 'cancelled');
        $this->assertSame($stock, $v->fresh()->stock);

        $this->addToCart($v);
        $b = $this->actingAs($this->user, 'api')->postJson('/api/checkout', ['address_uuid' => $this->address->uuid])->json('data.uuid');
        \App\Models\Order::where('uuid', $b)->update(['expires_at' => now()->subMinute()]);
        $this->artisan('orders:expire')->assertSuccessful();
        $this->assertSame(\App\Enums\OrderStatus::Expired, \App\Models\Order::where('uuid', $b)->first()->status);
        $this->assertSame($stock, $v->fresh()->stock);
    }

    public function test_public_track_order_hides_personal_data_and_lists_vouchers(): void
    {
        $this->addToCart($this->variant());
        $invoice = $this->actingAs($this->user, 'api')->postJson('/api/checkout', ['address_uuid' => $this->address->uuid])->json('data.invoice');

        $res = $this->getJson('/api/track-order?invoice='.$invoice)->assertOk()
            ->assertJsonPath('data.status', 'pending_payment')->assertJsonCount(1, 'data.timeline');
        $this->assertArrayNotHasKey('shipping_address', $res->json('data'));
        $this->assertArrayNotHasKey('payment', $res->json('data'));
        $this->getJson('/api/track-order?invoice=INV-000000-00000')->assertNotFound();

        $this->getJson('/api/vouchers/public')->assertOk()->assertJsonCount(2, 'data');
        $this->getJson('/api/faqs')->assertOk()->assertJsonCount(3, 'data');
    }

    public function test_paying_sends_status_email(): void
    {
        Notification::fake();
        $this->addToCart($this->variant());
        $invoice = $this->actingAs($this->user, 'api')->postJson('/api/checkout', ['address_uuid' => $this->address->uuid])->json('data.uuid');
        $this->actingAs($this->user, 'api')->postJson("/api/orders/{$invoice}/pay-simulate", ['outcome' => 'paid'])->assertOk();
        Notification::assertSentTo($this->user, OrderStatusNotification::class);
    }
}
