<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

/** Profil milik user yang sedang login (Change Name, Change Password). */
class AccountController extends Controller
{
    public function update(Request $request)
    {
        $data = $request->validate([
            'name' => 'sometimes|required|string|max:255',
            'phone' => 'sometimes|nullable|string|max:30',
            'locale' => 'sometimes|in:en,id',
        ]);

        $user = $request->user('api');
        $user->update($data);

        return response()->json($user->fresh());
    }

    public function password(Request $request)
    {
        $data = $request->validate([
            'current_password' => 'required|string',
            'password' => 'required|string|min:8|confirmed|different:current_password',
        ]);

        $user = $request->user('api');

        if (! Hash::check($data['current_password'], $user->password)) {
            return response()->json([
                'message' => 'Kata sandi saat ini salah.',
                'errors' => ['current_password' => ['Kata sandi saat ini salah.']],
            ], 422);
        }

        $user->update(['password' => $data['password']]);

        return response()->json(['message' => 'Kata sandi berhasil diubah']);
    }
}
