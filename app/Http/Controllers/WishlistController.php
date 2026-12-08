<?php

namespace App\Http\Controllers;

use App\Models\ProductVariant;
use App\Models\Wishlist;
use Illuminate\Http\Request;

/** Wishlist: simpan pilihan (produk + ukuran + warna) untuk dibeli nanti. */
class WishlistController extends Controller
{
    public function index(Request $request)
    {
        $items = Wishlist::query()
            ->where('user_id', $request->user('api')->id)
            ->whereNotNull('product_variant_id')
            ->with(['variant.product.images'])
            ->latest('created_at')
            ->get()
            ->filter(fn ($w) => $w->variant && $w->variant->product)
            ->map(function ($w) {
                $v = $w->variant;
                $p = $v->product;
                $image = $p->images->firstWhere('is_primary', true) ?? $p->images->first();

                return [
                    'variant_uuid' => $v->uuid,
                    'unit_price' => $v->unitPrice(),
                    'available' => $p->is_active && $v->is_active && $v->stock > 0,
                    'variant' => ['size' => $v->size, 'color_name' => $v->color_name, 'color_code' => $v->color_code, 'color_hex' => $v->color_hex],
                    'product' => ['slug' => $p->slug, 'name' => $p->name, 'image_url' => $image?->url()],
                ];
            })->values();

        return response()->json(['data' => $items]);
    }

    public function store(Request $request)
    {
        $data = $request->validate(['variant_uuid' => 'required|uuid|exists:product_variants,uuid']);
        $variant = ProductVariant::where('uuid', $data['variant_uuid'])->firstOrFail();

        Wishlist::firstOrCreate([
            'user_id' => $request->user('api')->id,
            'product_id' => $variant->product_id,
            'product_variant_id' => $variant->id,
        ]);

        return $this->index($request);
    }

    public function destroy(Request $request, string $variantUuid)
    {
        Wishlist::query()
            ->where('user_id', $request->user('api')->id)
            ->whereHas('variant', fn ($q) => $q->where('uuid', $variantUuid))
            ->delete();

        return $this->index($request);
    }
}
