<?php

namespace App\Http\Controllers;

use App\Http\Resources\ProductListResource;
use App\Models\Collection;
use App\Models\ProductImage;
use App\Models\StyleHint;

/** Publik: halaman Collections dan Style Hits. */
class CollectionController extends Controller
{
    public function index()
    {
        $collections = Collection::where('is_active', true)
            ->withCount(['styleHints' => fn ($q) => $q->where('is_active', true)])
            ->with(['featuredProduct.images', 'featuredProduct.variants', 'featuredProduct.category'])
            ->orderBy('sort_order')->orderByDesc('id')->get();

        return response()->json([
            'data' => $collections->map(fn ($c) => $this->collection($c))->values(),
            'style_hints' => $this->hints(StyleHint::where('is_active', true)->latest('id')->limit(12)),
        ]);
    }

    public function show(string $slug)
    {
        $c = Collection::where('slug', $slug)->where('is_active', true)
            ->with(['featuredProduct.images', 'featuredProduct.variants', 'featuredProduct.category'])->firstOrFail();

        return response()->json([
            'data' => $this->collection($c) + ['featured_product' => $c->featuredProduct && $c->featuredProduct->is_active
                ? (new ProductListResource($c->featuredProduct))->toArray(request()) : null],
            'style_hints' => $this->hints(StyleHint::where('is_active', true)->where('collection_id', $c->id)->latest('id')),
        ]);
    }

    private function collection(Collection $c): array
    {
        return [
            'uuid' => $c->uuid, 'slug' => $c->slug, 'name' => $c->name, 'description' => $c->description,
            'cover_url' => $c->cover_image ? ProductImage::publicUrl($c->cover_image) : null,
            'style_hints_count' => $c->style_hints_count ?? 0,
        ];
    }

    private function hints($query): array
    {
        return $query->with(['collection:id,slug,name', 'outfitItems' => fn ($q) => $q->where('is_active', true),
            'outfitItems.images', 'outfitItems.variants', 'outfitItems.category'])->get()->map(fn ($h) => [
            'uuid' => $h->uuid, 'title' => $h->title, 'description' => $h->description,
            'cover_url' => $h->cover_image ? ProductImage::publicUrl($h->cover_image) : null,
            'collection' => $h->collection ? ['slug' => $h->collection->slug, 'name' => $h->collection->name] : null,
            'items' => $h->outfitItems->map(fn ($p) => (new ProductListResource($p))->toArray(request()))->values(),
        ])->values()->all();
    }
}
