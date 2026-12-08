<?php

namespace App\Http\Controllers;

use App\Http\Resources\ProductListResource;
use App\Models\Product;
use Illuminate\Http\Request;

/** My Likes: tanda hati ringan pada produk (tanpa varian). */
class LikeController extends Controller
{
    public function index(Request $request)
    {
        $products = Product::active()
            ->whereHas('likedBy', fn ($q) => $q->where('users.id', $request->user('api')->id))
            ->with(['category', 'images', 'variants'])
            ->latest()
            ->get();

        return ProductListResource::collection($products);
    }

    public function toggle(Request $request, string $slug)
    {
        $product = Product::active()->where('slug', $slug)->firstOrFail();
        $result = $product->likedBy()->toggle($request->user('api')->id);

        return response()->json(['liked' => count($result['attached']) > 0]);
    }
}
