<?php

namespace App\Models;

use App\Models\Concerns\HasPublicUuid;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class SizeChart extends Model
{
    use HasPublicUuid;

    protected $fillable = ['slug', 'name', 'unit', 'columns', 'rows', 'note'];

    protected function casts(): array
    {
        return ['columns' => 'array', 'rows' => 'array'];
    }

    public function products(): HasMany
    {
        return $this->hasMany(Product::class);
    }
}
