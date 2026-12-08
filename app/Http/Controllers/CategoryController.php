<?php

namespace App\Http\Controllers;

use App\Models\Category;

class CategoryController extends Controller
{
    /** Pohon kategori + jumlah produk aktif (untuk filter Category). */
    public function index()
    {
        $categories = Category::query()
            ->whereNull('parent_id')
            ->with(['children' => fn ($q) => $q->withCount(['products' => fn ($p) => $p->where('is_active', true)])->orderBy('sort_order')])
            ->withCount(['products' => fn ($p) => $p->where('is_active', true)])
            ->orderBy('sort_order')
            ->get()
            ->map(fn ($c) => [
                'uuid' => $c->uuid, 'name' => $c->name, 'slug' => $c->slug,
                'products_count' => $c->products_count,
                'children' => $c->children->map(fn ($k) => [
                    'uuid' => $k->uuid, 'name' => $k->name, 'slug' => $k->slug, 'products_count' => $k->products_count,
                ])->values(),
            ]);

        return response()->json(['data' => $categories]);
    }
}
