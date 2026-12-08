<?php

namespace Tests\Feature;

use App\Models\Role;
use App\Models\User;
use Database\Seeders\RoleSeeder;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use Tests\TestCase;

class PasswordAndMailTest extends TestCase
{
    use RefreshDatabase;

    public function test_forgot_and_reset_password(): void
    {
        Notification::fake();
        $this->seed(RoleSeeder::class);
        $user = User::factory()->create(['email' => 'a@example.com', 'role_id' => Role::where('slug', 'pembeli')->value('id')]);

        $this->postJson('/api/forgot-password', ['email' => 'a@example.com'])->assertOk();
        $this->postJson('/api/forgot-password', ['email' => 'nobody@example.com'])->assertOk();
        Notification::assertSentTo($user, ResetPassword::class);

        $token = Password::createToken($user);
        $body = ['email' => 'a@example.com', 'password' => 'newpass123', 'password_confirmation' => 'newpass123'];
        $this->postJson('/api/reset-password', $body + ['token' => 'salah'])->assertStatus(422);
        $this->postJson('/api/reset-password', $body + ['token' => $token])->assertOk();
        $this->postJson('/api/login', ['email' => 'a@example.com', 'password' => 'newpass123'])->assertOk();
    }
}
