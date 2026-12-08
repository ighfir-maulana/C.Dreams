<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class CategoryController extends Controller
{
    public function index(Request $request)
    {
        $rows = Category::query()->with('parent:id,uuid,name')->withCount('products')
            ->when($request->search, fn ($q, $s) => $q->where('name', 'like', "%{$s}%"))
            ->orderBy('sort_order')->orderBy('name')
            ->paginate($request->integer('per_page', 10));

        $rows->getCollection()->transform(fn (Category $c) => $this->row($c));

        return response()->json($rows);
    }

    /** Daftar lengkap untuk dropdown. */
    public function options()
    {
        return response()->json(['data' => Category::orderBy('sort_order')->orderBy('name')->get(['uuid', 'name', 'parent_id'])]);
    }

    public function store(Request $request)
    {
        $data = $this->validated($request);
        $category = Category::create($data);

        return response()->json($this->row($category->loadCount('products')), 201);
    }

    public function update(Request $request, Category $category)
    {
        $data = $this->validated($request, $category);
        $category->update($data);

        return response()->json($this->row($category->loadCount('products')));
    }

    public function destroy(Category $category)
    {
        if ($category->products()->withTrashed()->exists() || $category->children()->exists()) {
            return response()->json(['message' => 'Kategori masih memiliki produk atau sub-kategori.'], 422);
        }
        $category->delete();

        return response()->json(['message' => 'Kategori dihapus.']);
    }

    private function validated(Request $request, ?Category $category = null): array
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100', Rule::unique('categories', 'name')->ignore($category?->id)],
            'parent_uuid' => 'nullable|uuid|exists:categories,uuid',
            'sort_order' => 'nullable|integer|min:0|max:9999',
        ]);

        $parent = isset($data['parent_uuid']) ? Category::where('uuid', $data['parent_uuid'])->first() : null;
        if ($parent && $category && $parent->id === $category->id) {
            abort(422, 'Kategori tidak boleh menjadi induk dirinya sendiri.');
        }

        $slug = Str::slug($data['name']);
        $base = $slug;
        $i = 2;
        while (Category::where('slug', $slug)->when($category, fn ($q) => $q->where('id', '!=', $category->id))->exists()) {
            $slug = $base.'-'.$i++;
        }

        return [
            'name' => $data['name'],
            'slug' => $slug,
            'parent_id' => $parent?->id,
            'sort_order' => $data['sort_order'] ?? 0,
        ];
    }

    private function row(Category $c): array
    {
        return [
            'uuid' => $c->uuid,
            'name' => $c->name,
            'slug' => $c->slug,
            'sort_order' => $c->sort_order,
            'parent' => $c->parent ? ['uuid' => $c->parent->uuid, 'name' => $c->parent->name] : null,
            'products_count' => $c->products_count ?? 0,
            'created_at' => $c->created_at,
        ];
    }
}
