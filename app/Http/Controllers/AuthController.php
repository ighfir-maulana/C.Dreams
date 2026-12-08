<?php

namespace App\Http\Controllers;

use App\Models\Role;
use App\Models\User;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use PHPOpenSourceSaver\JWTAuth\JWTGuard;

class AuthController extends Controller
{
    protected function guard(): JWTGuard
    {
        /** @var JWTGuard $guard */
        $guard = auth('api');

        return $guard;
    }

    public function register(Request $request)
    {
        $data = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255|unique:users,email',
            'password' => 'required|string|min:8|confirmed',
            'phone' => 'nullable|string|max:30',
        ]);

        $user = User::create([
            ...$data,
            'role_id' => Role::where('slug', 'pembeli')->value('id'),
        ]);

        return $this->respondWithToken($this->guard()->login($user), 201);
    }

    /** Kirim tautan reset password. Respons selalu sama agar email tidak bisa ditebak. */
    public function forgotPassword(Request $request)
    {
        $data = $request->validate(['email' => 'required|email']);
        Password::sendResetLink($data);

        return response()->json(['message' => 'Jika email terdaftar, tautan reset password sudah dikirim.']);
    }

    public function resetPassword(Request $request)
    {
        $data = $request->validate([
            'token' => 'required|string',
            'email' => 'required|email',
            'password' => 'required|string|min:8|confirmed',
        ]);

        $status = Password::reset($data, function (User $user, string $password) {
            $user->forceFill(['password' => $password, 'remember_token' => Str::random(60)])->save();
            event(new PasswordReset($user));
        });

        if ($status !== Password::PASSWORD_RESET) {
            return response()->json(['message' => 'Tautan reset tidak valid atau sudah kedaluwarsa.', 'errors' => ['email' => ['Tautan reset tidak valid atau sudah kedaluwarsa.']]], 422);
        }

        return response()->json(['message' => 'Password berhasil diubah. Silakan login.']);
    }

    public function login(Request $request)
    {
        $credentials = $request->validate([
            'email' => 'required|email',
            'password' => 'required',
        ]);

        if (! $token = $this->guard()->attempt($credentials)) {
            return response()->json(['message' => 'Email atau password salah'], 401);
        }

        return $this->respondWithToken($token);
    }

    public function me()
    {
        return response()->json($this->userPayload($this->guard()->user()));
    }

    public function logout()
    {
        $this->guard()->logout();

        return response()->json(['message' => 'Logout berhasil']);
    }

    public function refresh()
    {
        return $this->respondWithToken($this->guard()->refresh());
    }

    protected function userPayload(User $user): array
    {
        $user->loadMissing('role:id,name,slug');

        return [
            ...$user->toArray(),
            'role' => $user->role ? ['name' => $user->role->name, 'slug' => $user->role->slug] : null,
        ];
    }

    protected function respondWithToken(string $token, int $status = 200)
    {
        return response()->json([
            'access_token' => $token,
            'token_type' => 'bearer',
            'expires_in' => $this->guard()->factory()->getTTL() * 60,
            'user' => $this->userPayload($this->guard()->user() ?? $this->guard()->setToken($token)->user()),
        ], $status);
    }
}
