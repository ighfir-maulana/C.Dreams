<?php

namespace Tests\Feature;

use App\Models\Role;
use App\Models\User;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RoleAccessTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RoleSeeder::class);
    }

    private function userWithRole(string $slug): User
    {
        return User::factory()->create(['role_id' => Role::where('slug', $slug)->value('id')]);
    }

    public function test_guest_cannot_access_admin_api(): void
    {
        $this->getJson('/api/users')->assertUnauthorized();
    }

    public function test_buyer_is_forbidden_from_admin_api(): void
    {
        $this->actingAs($this->userWithRole('pembeli'), 'api')
            ->getJson('/api/users')
            ->assertForbidden();
    }

    public function test_admin_can_access_admin_api(): void
    {
        $this->actingAs($this->userWithRole('admin'), 'api')
            ->getJson('/api/users')
            ->assertOk();
    }

    public function test_admin_can_create_user_with_role_and_phone(): void
    {
        $role = Role::where('slug', 'pembeli')->value('id');

        $this->actingAs($this->userWithRole('superadmin'), 'api')
            ->postJson('/api/users', [
                'name' => 'Budi', 'email' => 'budi@example.com', 'password' => 'password123',
                'phone' => '08123456789', 'role_id' => $role,
            ])
            ->assertCreated();

        $this->assertDatabaseHas('users', ['email' => 'budi@example.com', 'role_id' => $role, 'phone' => '08123456789']);
    }

    public function test_create_user_requires_role(): void
    {
        $this->actingAs($this->userWithRole('superadmin'), 'api')
            ->postJson('/api/users', ['name' => 'X', 'email' => 'x@example.com', 'password' => 'password123'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('role_id');
    }
}
