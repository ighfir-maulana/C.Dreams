<?php

namespace App\Http\Controllers;

use App\Models\Cart;
use App\Models\CartItem;
use App\Models\ProductVariant;
use App\Models\Wishlist;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class CartController extends Controller
{
    private function cart(Request $request): Cart
    {
        return Cart::firstOrCreate(['user_id' => $request->user('api')->id]);
    }

    private function ownedItem(Request $request, string $uuid): CartItem
    {
        return $this->cart($request)->items()->where('uuid', $uuid)->firstOrFail();
    }

    /** Bentuk respons keranjang yang konsisten untuk semua aksi. */
    private function payload(Cart $cart): JsonResponse
    {
        $items = $cart->items()->with(['productVariant.product.images', 'productVariant.product.category'])->get();

        $rows = $items->map(function (CartItem $i) {
            $v = $i->productVariant;
            $p = $v->product;
            $image = $p->images->firstWhere('is_primary', true) ?? $p->images->first();

            return [
                'uuid' => $i->uuid,
                'quantity' => $i->quantity,
                'is_selected' => $i->is_selected,
                'unit_price' => $v->unitPrice(),
                'line_total' => $i->lineTotal(),
                'available' => $p->is_active && $v->is_active && $v->stock >= 1,
                'stock' => $v->stock,
                'variant' => [
                    'uuid' => $v->uuid, 'size' => $v->size, 'color_name' => $v->color_name,
                    'color_code' => $v->color_code, 'color_hex' => $v->color_hex,
                ],
                'product' => [
                    'slug' => $p->slug, 'name' => $p->name, 'image_url' => $image?->url(),
                ],
            ];
        })->values();

        $selected = $rows->where('is_selected', true)->where('available', true);

        return response()->json([
            'data' => $rows,
            'summary' => [
                'count' => $rows->sum('quantity'),
                'selected_count' => $selected->sum('quantity'),
                'subtotal' => $selected->sum('line_total'),
            ],
        ]);
    }

    public function show(Request $request)
    {
        return $this->payload($this->cart($request));
    }

    public function add(Request $request)
    {
        $data = $request->validate([
            'variant_uuid' => 'required|uuid',
            'quantity' => 'nullable|integer|min:1|max:99',
        ]);

        $variant = ProductVariant::where('uuid', $data['variant_uuid'])
            ->where('is_active', true)
            ->whereHas('product', fn ($q) => $q->where('is_active', true))
            ->first();

        if (! $variant) {
            return response()->json(['message' => 'Produk tidak tersedia.'], 404);
        }

        $cart = $this->cart($request);
        $item = $cart->items()->where('product_variant_id', $variant->id)->first();
        $qty = ($item?->quantity ?? 0) + ($data['quantity'] ?? 1);

        if (! $variant->hasStock($qty)) {
            return response()->json([
                'message' => "Stok tidak cukup (tersisa {$variant->stock}).",
            ], 422);
        }

        $item
            ? $item->update(['quantity' => $qty])
            : $cart->items()->create(['product_variant_id' => $variant->id, 'quantity' => $qty]);

        return $this->payload($cart);
    }

    public function update(Request $request, string $uuid)
    {
        $data = $request->validate([
            'quantity' => 'sometimes|integer|min:1|max:99',
            'is_selected' => 'sometimes|boolean',
        ]);

        $item = $this->ownedItem($request, $uuid);

        if (isset($data['quantity']) && ! $item->productVariant->hasStock($data['quantity'])) {
            return response()->json([
                'message' => "Stok tidak cukup (tersisa {$item->productVariant->stock}).",
            ], 422);
        }

        $item->update($data);

        return $this->payload($item->cart);
    }

    public function destroy(Request $request, string $uuid)
    {
        $item = $this->ownedItem($request, $uuid);
        $cart = $item->cart;
        $item->delete();

        return $this->payload($cart);
    }

    public function clear(Request $request)
    {
        $cart = $this->cart($request);
        $cart->clear();

        return $this->payload($cart);
    }

    /** "Move to Wishlist": hapus dari keranjang, simpan produk + varian ke wishlist. */
    public function moveToWishlist(Request $request, string $uuid)
    {
        $item = $this->ownedItem($request, $uuid);
        $cart = $item->cart;

        Wishlist::firstOrCreate([
            'user_id' => $request->user('api')->id,
            'product_id' => $item->productVariant->product_id,
            'product_variant_id' => $item->product_variant_id,
        ]);
        $item->delete();

        return $this->payload($cart);
    }
}
