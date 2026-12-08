<?php

namespace App\Http\Controllers;

use App\Models\SizeChart;

class SizeChartController extends Controller
{
    public function show(string $slug)
    {
        $chart = SizeChart::where('slug', $slug)->firstOrFail();

        return response()->json(['data' => $chart->only(['slug', 'name', 'unit', 'columns', 'rows', 'note'])]);
    }
}
