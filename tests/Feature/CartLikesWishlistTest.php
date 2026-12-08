<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Models\Role;
use App\Models\User;
use Database\Seeders\CategorySeeder;
use Database\Seeders\ProductSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\SettingSeeder;
use Database\Seeders\SizeChartSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CartLikesWishlistTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RoleSeeder::class, SettingSeeder::class, SizeChartSeeder::class, CategorySeeder::class, ProductSeeder::class]);
        $this->user = User::factory()->create(['role_id' => Role::where('slug', 'pembeli')->value('id')]);
    }

    private function variant(string $slug = 'gravity-acid-washed-panel-hoodie', string $size = 'M')
    {
        return Product::where('slug', $slug)->first()->variants()->where('size', $size)->first();
    }

    public function test_guest_cannot_use_cart(): void
    {
        $this->getJson('/api/cart')->assertUnauthorized();
        $this->postJson('/api/cart/items', [])->assertUnauthorized();
    }

    public function test_add_to_cart_merges_same_variant_and_totals(): void
    {
        $v = $this->variant();

        $this->actingAs($this->user, 'api')->postJson('/api/cart/items', ['variant_uuid' => $v->uuid, 'quantity' => 2])
            ->assertOk()->assertJsonPath('summary.subtotal', 360000);
        $this->actingAs($this->user, 'api')->postJson('/api/cart/items', ['variant_uuid' => $v->uuid])
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.quantity', 3)
            ->assertJsonPath('summary.subtotal', 540000)
            ->assertJsonPath('data.0.variant.color_code', '08');
    }

    public function test_cart_rejects_quantity_over_stock_and_inactive(): void
    {
        $v = $this->variant();

        $this->actingAs($this->user, 'api')
            ->postJson('/api/cart/items', ['variant_uuid' => $v->uuid, 'quantity' => $v->stock + 1])
            ->assertUnprocessable();

        $v->update(['is_active' => false]);
        $this->actingAs($this->user, 'api')->postJson('/api/cart/items', ['variant_uuid' => $v->uuid])->assertNotFound();
    }

    public function test_update_select_and_remove_items(): void
    {
        $a = $this->variant();
        $b = $this->variant('the-occult-sigil-oversized-tee', 'L');
        $this->actingAs($this->user, 'api')->postJson('/api/cart/items', ['variant_uuid' => $a->uuid]);
        $res = $this->actingAs($this->user, 'api')->postJson('/api/cart/items', ['variant_uuid' => $b->uuid]);
        $itemB = collect($res->json('data'))->firstWhere('product.slug', 'the-occult-sigil-oversized-tee')['uuid'];

        // Hanya item terpilih yang dihitung.
        $this->actingAs($this->user, 'api')->patchJson("/api/cart/items/$itemB", ['is_selected' => false])
            ->assertOk()->assertJsonPath('summary.subtotal', 180000);
        $this->actingAs($this->user, 'api')->patchJson("/api/cart/items/$itemB", ['quantity' => 2, 'is_selected' => true])
            ->assertOk()->assertJsonPath('summary.subtotal', 180000 + 160000);

        $this->actingAs($this->user, 'api')->deleteJson("/api/cart/items/$itemB")->assertJsonCount(1, 'data');
        $this->actingAs($this->user, 'api')->deleteJson('/api/cart')->assertJsonCount(0, 'data');
    }

    public function test_cannot_touch_another_users_cart_item(): void
    {
        $v = $this->variant();
        $item = $this->actingAs($this->user, 'api')->postJson('/api/cart/items', ['variant_uuid' => $v->uuid])->json('data.0.uuid');
        $other = User::factory()->create(['role_id' => $this->user->role_id]);

        $this->actingAs($other, 'api')->patchJson("/api/cart/items/$item", ['quantity' => 2])->assertNotFound();
        $this->actingAs($other, 'api')->deleteJson("/api/cart/items/$item")->assertNotFound();
        $this->actingAs($other, 'api')->getJson('/api/cart')->assertJsonCount(0, 'data');
    }

    public function test_move_cart_item_to_wishlist(): void
    {
        $v = $this->variant();
        $item = $this->actingAs($this->user, 'api')->postJson('/api/cart/items', ['variant_uuid' => $v->uuid])->json('data.0.uuid');

        $this->actingAs($this->user, 'api')->postJson("/api/cart/items/$item/move-to-wishlist")
            ->assertOk()->assertJsonCount(0, 'data');

        $this->actingAs($this->user, 'api')->getJson('/api/wishlist')
            ->assertOk()->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.variant.size', 'M')
            ->assertJsonPath('data.0.product.slug', 'gravity-acid-washed-panel-hoodie');
    }

    public function test_wishlist_add_is_idempotent_and_removable(): void
    {
        $v = $this->variant();
        $this->actingAs($this->user, 'api')->postJson('/api/wishlist', ['variant_uuid' => $v->uuid]);
        $this->actingAs($this->user, 'api')->postJson('/api/wishlist', ['variant_uuid' => $v->uuid])->assertJsonCount(1, 'data');
        $this->actingAs($this->user, 'api')->deleteJson("/api/wishlist/{$v->uuid}")->assertJsonCount(0, 'data');
    }

    public function test_likes_toggle_and_list_are_separate_from_wishlist(): void
    {
        $slug = 'mistic-t-shirt';
        $this->actingAs($this->user, 'api')->postJson("/api/likes/$slug/toggle")->assertOk()->assertJsonPath('liked', true);
        $this->actingAs($this->user, 'api')->getJson('/api/likes')->assertJsonCount(1, 'data')->assertJsonPath('data.0.slug', $slug);
        $this->actingAs($this->user, 'api')->getJson('/api/wishlist')->assertJsonCount(0, 'data');

        $this->actingAs($this->user, 'api')->postJson("/api/likes/$slug/toggle")->assertJsonPath('liked', false);
        $this->actingAs($this->user, 'api')->getJson('/api/likes')->assertJsonCount(0, 'data');
    }
}
