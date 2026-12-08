<?php

namespace App\Http\Controllers;

use App\Models\City;
use App\Models\District;
use App\Models\Province;
use Illuminate\Http\Request;

/** Data wilayah publik untuk dropdown berantai di form alamat. */
class RegionController extends Controller
{
    public function provinces()
    {
        return response()->json([
            'data' => Province::orderBy('name')->get(['uuid', 'code', 'name']),
        ]);
    }

    public function cities(Request $request)
    {
        $request->validate(['province' => 'required|uuid']);

        $cities = City::whereHas('province', fn ($q) => $q->where('uuid', $request->query('province')))
            ->orderBy('type')->orderBy('name')->get();

        return response()->json([
            'data' => $cities->map(fn ($c) => ['uuid' => $c->uuid, 'name' => $c->full_name]),
        ]);
    }

    public function districts(Request $request)
    {
        $request->validate(['city' => 'required|uuid']);

        $districts = District::whereHas('city', fn ($q) => $q->where('uuid', $request->query('city')))
            ->orderBy('name')->get(['uuid', 'name']);

        return response()->json(['data' => $districts]);
    }
}
