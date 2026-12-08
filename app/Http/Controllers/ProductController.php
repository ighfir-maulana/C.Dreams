<?php

namespace App\Http\Controllers;

use App\Http\Resources\ProductListResource;
use App\Http\Resources\ProductResource;
use App\Models\Product;
use Illuminate\Http\Request;

/** Katalog publik (tanpa login). CRUD admin ada di controller terpisah (Fase 4). */
class ProductController extends Controller
{
    private const CARD_RELATIONS = ['category', 'images', 'variants'];

    public function index(Request $request)
    {
        $request->validate([
            'q' => 'nullable|string|max:100',
            'category' => 'nullable|string|max:100',
            'min_price' => 'nullable|integer|min:0',
            'max_price' => 'nullable|integer|min:0',
            'in_stock' => 'nullable|in:0,1,true,false',
            'sort' => 'nullable|in:newest,price_asc,price_desc,name',
            'per_page' => 'nullable|integer|min:1|max:48',
        ]);

        $filters = $request->only([
            'category', 'min_price', 'max_price', 'in_stock', 'size', 'color',
            'on_sale', 'is_new', 'is_featured',
        ]);

        $products = Product::query()
            ->active()
            ->with(self::CARD_RELATIONS)
            ->search($request->query('q'))
            ->filter($filters)
            ->sort($request->query('sort'))
            ->paginate($request->integer('per_page', 12))
            ->withQueryString();

        // Jumlah untuk filter Availability di sidebar (dihitung dari seluruh produk aktif).
        $inStock = Product::active()->filter(['in_stock' => 1])->count();
        $total = Product::active()->count();

        return ProductListResource::collection($products)->additional([
            'facets' => ['in_stock' => $inStock, 'out_of_stock' => $total - $inStock],
        ]);
    }

    public function show(string $slug)
    {
        $product = Product::active()
            ->with([...self::CARD_RELATIONS, 'sizeChart'])
            ->where('slug', $slug)
            ->firstOrFail();

        $related = $product->related(4)->load(self::CARD_RELATIONS);

        return (new ProductResource($product))->additional(['related' => $related]);
    }
}
