<?php

namespace App\Http\Controllers;

use App\Models\Address;
use App\Models\City;
use App\Models\District;
use App\Models\Province;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

/** Buku alamat milik user yang sedang login. */
class AddressController extends Controller
{
    private function present(Address $a): array
    {
        $a->loadMissing(['province', 'city', 'district']);

        return [
            'uuid' => $a->uuid,
            'label' => $a->label,
            'recipient_name' => $a->recipient_name,
            'phone' => $a->phone,
            'street' => $a->street,
            'postal_code' => $a->postal_code,
            'is_default' => $a->is_default,
            'province' => ['uuid' => $a->province->uuid, 'name' => $a->province->name],
            'city' => ['uuid' => $a->city->uuid, 'name' => $a->city->full_name],
            'district' => ['uuid' => $a->district->uuid, 'name' => $a->district->name],
            'full_address' => $a->toSnapshot(),
        ];
    }

    private function owned(Request $request, string $uuid): Address
    {
        return Address::where('user_id', $request->user('api')->id)->where('uuid', $uuid)->firstOrFail();
    }

    /** Validasi + ubah uuid wilayah menjadi id, pastikan provinsi → kota → kecamatan saling berkaitan. */
    private function validated(Request $request): array
    {
        $data = $request->validate([
            'label' => 'required|string|max:50',
            'recipient_name' => 'required|string|max:255',
            'phone' => 'required|string|max:30',
            'street' => 'required|string|max:500',
            'postal_code' => 'required|string|max:10',
            'province_uuid' => 'required|uuid|exists:provinces,uuid',
            'city_uuid' => 'required|uuid|exists:cities,uuid',
            'district_uuid' => 'required|uuid|exists:districts,uuid',
            'is_default' => 'sometimes|boolean',
        ]);

        $province = Province::where('uuid', $data['province_uuid'])->first();
        $city = City::where('uuid', $data['city_uuid'])->first();
        $district = District::where('uuid', $data['district_uuid'])->first();

        if ($city->province_id !== $province->id) {
            throw ValidationException::withMessages(['city_uuid' => 'Kota tidak berada di provinsi yang dipilih.']);
        }
        if ($district->city_id !== $city->id) {
            throw ValidationException::withMessages(['district_uuid' => 'Kecamatan tidak berada di kota yang dipilih.']);
        }

        return [
            ...collect($data)->except(['province_uuid', 'city_uuid', 'district_uuid', 'is_default'])->all(),
            'province_id' => $province->id,
            'city_id' => $city->id,
            'district_id' => $district->id,
            'is_default' => (bool) ($data['is_default'] ?? false),
        ];
    }

    public function index(Request $request)
    {
        $addresses = Address::where('user_id', $request->user('api')->id)
            ->with(['province', 'city', 'district'])
            ->orderByDesc('is_default')->latest('id')->get();

        return response()->json(['data' => $addresses->map(fn ($a) => $this->present($a))->values()]);
    }

    public function store(Request $request)
    {
        $data = $this->validated($request);
        $userId = $request->user('api')->id;

        // Alamat pertama otomatis menjadi alamat utama.
        $first = ! Address::where('user_id', $userId)->exists();
        $address = Address::create([...$data, 'user_id' => $userId, 'is_default' => false]);

        if ($first || $data['is_default']) {
            $address->makeDefault();
        }

        return response()->json(['data' => $this->present($address->fresh())], 201);
    }

    public function update(Request $request, string $uuid)
    {
        $address = $this->owned($request, $uuid);
        $data = $this->validated($request);

        $address->update([...$data, 'is_default' => $address->is_default]);
        if ($data['is_default']) {
            $address->makeDefault();
        }

        return response()->json(['data' => $this->present($address->fresh())]);
    }

    public function makeDefault(Request $request, string $uuid)
    {
        $address = $this->owned($request, $uuid);
        $address->makeDefault();

        return response()->json(['data' => $this->present($address->fresh())]);
    }

    public function destroy(Request $request, string $uuid)
    {
        $address = $this->owned($request, $uuid);
        $wasDefault = $address->is_default;
        $userId = $address->user_id;
        $address->delete();

        if ($wasDefault) {
            Address::where('user_id', $userId)->latest('id')->first()?->makeDefault();
        }

        return response()->json(['message' => 'Alamat dihapus']);
    }
}
