<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use App\Models\Concerns\HasPublicUuid;

class StyleHint extends Model {
    use HasPublicUuid;
    protected $fillable = ['collection_id', 'title', 'description', 'cover_image', 'video_path', 'video_poster', 'video_status', 'video_error', 'is_active'];
    public function collection() { return $this->belongsTo(Collection::class); }
    public function outfitItems() { return $this->belongsToMany(Product::class, 'style_hint_products'); }
}