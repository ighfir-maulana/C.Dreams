<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** Ringkasan produk untuk kartu di Home / Shop / Related. */
class ProductListResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        /** @var \App\Models\Product $p */
        $p = $this->resource;
        $image = $p->images->firstWhere('is_primary', true) ?? $p->images->first();
        $hasSale = $p->sale_price !== null && $p->sale_price < $p->price;

        return [
            'uuid' => $p->uuid,
            'slug' => $p->slug,
            'name' => $p->name,
            'price' => $p->price,
            'sale_price' => $hasSale ? $p->sale_price : null,
            'display_price' => $p->displayPrice(),
            'is_new' => $p->is_new,
            'is_featured' => $p->is_featured,
            'in_stock' => $p->variants->where('is_active', true)->sum('stock') > 0,
            'image_url' => $image?->url(),
            'category' => $p->category ? ['name' => $p->category->name, 'slug' => $p->category->slug] : null,
        ];
    }
}
