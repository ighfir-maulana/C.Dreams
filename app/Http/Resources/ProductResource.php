<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;

/** Detail produk lengkap: galeri, varian, size chart, rekomendasi. */
class ProductResource extends ProductListResource
{
    public function toArray(Request $request): array
    {
        /** @var \App\Models\Product $p */
        $p = $this->resource;

        return array_merge(parent::toArray($request), [
            'description' => $p->description,
            'details' => $p->details,
            'images' => $p->images->map(fn ($i) => [
                'url' => $i->url(), 'alt' => $i->alt, 'is_primary' => $i->is_primary,
            ])->values(),
            'variants' => $p->variants->where('is_active', true)->values()->map(fn ($v) => [
                'uuid' => $v->uuid,
                'sku' => $v->sku,
                'size' => $v->size,
                'color_name' => $v->color_name,
                'color_code' => $v->color_code,
                'color_hex' => $v->color_hex,
                'stock' => $v->stock,
                'price' => $v->unitPrice(),
            ]),
            'size_chart' => $p->sizeChart ? [
                'slug' => $p->sizeChart->slug,
                'name' => $p->sizeChart->name,
                'unit' => $p->sizeChart->unit,
                'columns' => $p->sizeChart->columns,
                'rows' => $p->sizeChart->rows,
                'note' => $p->sizeChart->note,
            ] : null,
            'related' => ProductListResource::collection($this->additional['related'] ?? collect()),
        ]);
    }
}
