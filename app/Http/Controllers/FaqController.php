<?php

namespace App\Http\Controllers;

use App\Models\Faq;

class FaqController extends Controller
{
    public function index()
    {
        return response()->json(['data' => Faq::where('is_active', true)->orderBy('sort_order')->get(['question', 'answer'])]);
    }
}
