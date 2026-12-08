<?php

namespace Tests\Feature;

use App\Models\Address;
use App\Models\City;
use App\Models\District;
use App\Models\Province;
use App\Models\Role;
use App\Models\User;
use Database\Seeders\RegionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class BuyerAccountTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([RoleSeeder::class, RegionSeeder::class]);
    }

    private function buyer(array $attrs = []): User
    {
        return User::factory()->create(['role_id' => Role::where('slug', 'pembeli')->value('id'), ...$attrs]);
    }

    public function test_register_creates_buyer_and_returns_token(): void
    {
        $res = $this->postJson('/api/register', [
            'name' => 'Sinta', 'email' => 'sinta@example.com',
            'password' => 'password123', 'password_confirmation' => 'password123',
        ])->assertCreated()->assertJsonPath('user.role.slug', 'pembeli');

        $this->assertNotEmpty($res->json('access_token'));
        $this->getJson('/api/me', ['Authorization' => 'Bearer '.$res->json('access_token')])
            ->assertOk()->assertJsonPath('email', 'sinta@example.com');
    }

    public function test_register_cannot_choose_role_and_validates(): void
    {
        $this->postJson('/api/register', [
            'name' => 'X', 'email' => 'x@example.com', 'password' => 'password123',
            'password_confirmation' => 'password123', 'role_id' => Role::where('slug', 'superadmin')->value('id'),
        ])->assertCreated()->assertJsonPath('user.role.slug', 'pembeli');

        $this->postJson('/api/register', ['name' => 'Y', 'email' => 'x@example.com', 'password' => 'short'])
            ->assertUnprocessable()->assertJsonValidationErrors(['email', 'password']);
    }

    public function test_login_returns_user_with_role(): void
    {
        $this->buyer(['email' => 'b@example.com', 'password' => 'password123']);

        $this->postJson('/api/login', ['email' => 'b@example.com', 'password' => 'password123'])
            ->assertOk()->assertJsonPath('user.role.slug', 'pembeli');
        $this->postJson('/api/login', ['email' => 'b@example.com', 'password' => 'salah'])->assertUnauthorized();
    }

    public function test_update_profile_and_change_password(): void
    {
        $u = $this->buyer(['password' => 'password123']);

        $this->actingAs($u, 'api')->patchJson('/api/account', ['name' => 'Nama Baru', 'phone' => '0812', 'locale' => 'en'])
            ->assertOk()->assertJsonPath('name', 'Nama Baru');
        $this->assertDatabaseHas('users', ['id' => $u->id, 'locale' => 'en']);

        $this->actingAs($u, 'api')->postJson('/api/account/password', [
            'current_password' => 'salah', 'password' => 'passwordbaru1', 'password_confirmation' => 'passwordbaru1',
        ])->assertUnprocessable()->assertJsonValidationErrors('current_password');

        $this->actingAs($u, 'api')->postJson('/api/account/password', [
            'current_password' => 'password123', 'password' => 'passwordbaru1', 'password_confirmation' => 'passwordbaru1',
        ])->assertOk();
        $this->postJson('/api/login', ['email' => $u->email, 'password' => 'passwordbaru1'])->assertOk();
    }

    public function test_regions_are_public_and_chained(): void
    {
        $prov = $this->getJson('/api/regions/provinces')->assertOk()->json('data');
        $jatim = collect($prov)->firstWhere('name', 'Jawa Timur');
        $cities = $this->getJson('/api/regions/cities?province='.$jatim['uuid'])->assertOk()->json('data');
        $this->assertContains('Kota Surabaya', array_column($cities, 'name'));
        $sby = collect($cities)->firstWhere('name', 'Kota Surabaya');
        $this->getJson('/api/regions/districts?city='.$sby['uuid'])->assertOk()->assertJsonFragment(['name' => 'Gubeng']);
    }

    private function addressPayload(array $over = []): array
    {
        $prov = Province::where('name', 'Jawa Timur')->first();
        $city = City::where('name', 'Surabaya')->first();
        $dist = District::where('city_id', $city->id)->first();

        return [
            'label' => 'Rumah', 'recipient_name' => 'Budi', 'phone' => '0811', 'street' => 'Jl. Mawar 1',
            'postal_code' => '60281', 'province_uuid' => $prov->uuid, 'city_uuid' => $city->uuid,
            'district_uuid' => $dist->uuid, ...$over,
        ];
    }

    public function test_first_address_is_default_and_default_switches(): void
    {
        $u = $this->buyer();

        $a1 = $this->actingAs($u, 'api')->postJson('/api/addresses', $this->addressPayload())
            ->assertCreated()->assertJsonPath('data.is_default', true)->json('data.uuid');
        $a2 = $this->actingAs($u, 'api')->postJson('/api/addresses', $this->addressPayload(['label' => 'Kantor']))
            ->assertCreated()->assertJsonPath('data.is_default', false)->json('data.uuid');

        $this->actingAs($u, 'api')->postJson("/api/addresses/$a2/default")->assertOk();
        $this->assertTrue(Address::where('uuid', $a2)->first()->is_default);
        $this->assertFalse(Address::where('uuid', $a1)->first()->is_default);

        // Hapus yang default -> yang lain naik jadi default.
        $this->actingAs($u, 'api')->deleteJson("/api/addresses/$a2")->assertOk();
        $this->assertTrue(Address::where('uuid', $a1)->first()->is_default);
        $this->assertStringContainsString('Kota Surabaya', Address::where('uuid', $a1)->first()->toSnapshot());
    }

    public function test_address_region_must_be_consistent(): void
    {
        $u = $this->buyer();
        $dki = Province::where('name', 'DKI Jakarta')->first();

        $this->actingAs($u, 'api')
            ->postJson('/api/addresses', $this->addressPayload(['province_uuid' => $dki->uuid]))
            ->assertUnprocessable()->assertJsonValidationErrors('city_uuid');
    }

    public function test_cannot_touch_someone_elses_address(): void
    {
        $owner = $this->buyer();
        $other = $this->buyer();
        $uuid = $this->actingAs($owner, 'api')->postJson('/api/addresses', $this->addressPayload())->json('data.uuid');

        $this->actingAs($other, 'api')->putJson("/api/addresses/$uuid", $this->addressPayload())->assertNotFound();
        $this->actingAs($other, 'api')->deleteJson("/api/addresses/$uuid")->assertNotFound();
        $this->actingAs($other, 'api')->getJson('/api/addresses')->assertJsonCount(0, 'data');
    }
}
