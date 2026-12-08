<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Address;
use App\Models\City;
use App\Models\District;
use App\Models\Village;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** CRUD Kecamatan dan Kelurahan/Desa. (Provinsi & Kota sudah punya controller sendiri.) */
class RegionController extends Controller
{
    // ---------------- District ----------------

    public function districts(Request $request)
    {
        $rows = District::query()->with('city.province')
            ->when($request->city, fn ($q, $c) => $q->whereHas('city', fn ($x) => $x->where('uuid', $c)))
            ->when($request->search, fn ($q, $s) => $q->where(fn ($x) => $x->where('name', 'like', "%{$s}%")->orWhere('code', 'like', "%{$s}%")))
            ->orderBy('code')->paginate($request->integer('per_page', 10));
        $rows->getCollection()->transform(fn (District $d) => $this->districtRow($d));

        return response()->json($rows);
    }

    public function storeDistrict(Request $request)
    {
        $d = District::create($this->districtData($request));

        return response()->json($this->districtRow($d->load('city.province')), 201);
    }

    public function updateDistrict(Request $request, District $district)
    {
        $district->update($this->districtData($request, $district));

        return response()->json($this->districtRow($district->load('city.province')));
    }

    public function destroyDistrict(District $district)
    {
        if ($district->villages()->exists() || Address::where('district_id', $district->id)->exists()) {
            return response()->json(['message' => 'Kecamatan masih memiliki kelurahan/desa atau dipakai alamat.'], 422);
        }
        $district->delete();

        return response()->json(['message' => 'Kecamatan dihapus.']);
    }

    private function districtData(Request $request, ?District $district = null): array
    {
        $data = $request->validate([
            'city_uuid' => 'required|uuid|exists:cities,uuid',
            'code' => ['required', 'string', 'regex:/^[0-9]+$/', 'max:6', Rule::unique('districts', 'code')->ignore($district?->id)],
            'name' => 'required|string|max:100',
        ]);
        $cityId = City::where('uuid', $data['city_uuid'])->value('id');

        $dup = District::where('city_id', $cityId)->where('name', $data['name'])->when($district, fn ($q) => $q->where('id', '!=', $district->id))->exists();
        if ($dup) {
            abort(response()->json(['message' => 'Nama kecamatan sudah ada di kota ini.', 'errors' => ['name' => ['Nama kecamatan sudah ada di kota ini.']]], 422));
        }

        return ['city_id' => $cityId, 'code' => $data['code'], 'name' => $data['name']];
    }

    private function districtRow(District $d): array
    {
        return [
            'uuid' => $d->uuid, 'code' => $d->code, 'name' => $d->name,
            'city' => ['uuid' => $d->city->uuid, 'name' => $d->city->full_name ?? $d->city->name],
            'province' => ['uuid' => $d->city->province->uuid, 'name' => $d->city->province->name],
        ];
    }

    // ---------------- Village ----------------

    public function villages(Request $request)
    {
        $rows = Village::query()->with('district.city.province')
            ->when($request->district, fn ($q, $d) => $q->whereHas('district', fn ($x) => $x->where('uuid', $d)))
            ->when($request->search, fn ($q, $s) => $q->where(fn ($x) => $x->where('name', 'like', "%{$s}%")->orWhere('code', 'like', "%{$s}%")))
            ->orderBy('code')->paginate($request->integer('per_page', 10));
        $rows->getCollection()->transform(fn (Village $v) => $this->villageRow($v));

        return response()->json($rows);
    }

    public function storeVillage(Request $request)
    {
        $v = Village::create($this->villageData($request));

        return response()->json($this->villageRow($v->load('district.city.province')), 201);
    }

    public function updateVillage(Request $request, Village $village)
    {
        $village->update($this->villageData($request, $village));

        return response()->json($this->villageRow($village->load('district.city.province')));
    }

    public function destroyVillage(Village $village)
    {
        if (Address::where('village_id', $village->id)->exists()) {
            return response()->json(['message' => 'Kelurahan/desa dipakai oleh alamat pembeli.'], 422);
        }
        $village->delete();

        return response()->json(['message' => 'Kelurahan/desa dihapus.']);
    }

    private function villageData(Request $request, ?Village $village = null): array
    {
        $data = $request->validate([
            'district_uuid' => 'required|uuid|exists:districts,uuid',
            'code' => ['required', 'string', 'regex:/^[0-9]+$/', 'max:10', Rule::unique('villages', 'code')->ignore($village?->id)],
            'type' => ['required', Rule::in(['kelurahan', 'desa'])],
            'name' => 'required|string|max:100',
        ]);

        return ['district_id' => District::where('uuid', $data['district_uuid'])->value('id'),
            'code' => $data['code'], 'type' => $data['type'], 'name' => $data['name']];
    }

    private function villageRow(Village $v): array
    {
        return [
            'uuid' => $v->uuid, 'code' => $v->code, 'type' => $v->type, 'name' => $v->name, 'full_name' => $v->full_name,
            'district' => ['uuid' => $v->district->uuid, 'name' => $v->district->name],
            'city' => ['uuid' => $v->district->city->uuid, 'name' => $v->district->city->full_name ?? $v->district->city->name],
            'province' => ['uuid' => $v->district->city->province->uuid, 'name' => $v->district->city->province->name],
        ];
    }
}
