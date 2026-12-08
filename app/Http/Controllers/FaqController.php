<?php

namespace App\Http\Controllers;

use App\Models\Faq;
use Illuminate\Http\Request;

class FaqController extends Controller
{
    /** `?lang=en` memakai terjemahan Inggris bila diisi; selain itu (atau bila kosong) bahasa Indonesia. */
    public function index(Request $request)
    {
        $en = $request->query('lang') === 'en';
        $rows = Faq::where('is_active', true)->orderBy('sort_order')->get()->map(fn (Faq $f) => [
            'question' => ($en && $f->question_en) ? $f->question_en : $f->question,
            'answer' => ($en && $f->answer_en) ? $f->answer_en : $f->answer,
        ]);

        return response()->json(['data' => $rows]);
    }
}
