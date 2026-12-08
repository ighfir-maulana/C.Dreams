<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use App\Models\Concerns\HasPublicUuid;

class Faq extends Model {
    use HasPublicUuid;
    protected $fillable = ['question', 'answer', 'question_en', 'answer_en', 'sort_order', 'is_active'];
    protected $casts = ['is_active' => 'boolean'];
}