<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\CartItem;
use App\Models\Category;
use App\Models\OrderItem;
use App\Models\Product;
use App\Models\ProductImage;
use App\Models\ProductVariant;
use App\Models\SizeChart;
use App\Models\Wishlist;
use App\Support\ImageStore;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class ProductController extends Controller
{
    public function index(Request $request)
    {
        $rows = Product::query()->with(['category:id,name', 'images'])->withSum('variants as total_stock', 'stock')
            ->when($request->search, fn ($q, $s) => $q->where('name', 'like', "%{$s}%"))
            ->when($request->category, fn ($q, $c) => $q->whereHas('category', fn ($x) => $x->where('uuid', $c)))
            ->when($request->status === 'active', fn ($q) => $q->where('is_active', true))
            ->when($request->status === 'inactive', fn ($q) => $q->where('is_active', false))
            ->when(
                in_array($request->sort_by, ['name', 'price', 'created_at']),
                fn ($q) => $q->orderBy($request->sort_by, $request->sort_dir === 'asc' ? 'asc' : 'desc'),
                fn ($q) => $q->latest('id')
            )
            ->paginate($request->integer('per_page', 10));

        $rows->getCollection()->transform(fn (Product $p) => [
            'uuid' => $p->uuid,
            'name' => $p->name,
            'slug' => $p->slug,
            'price' => $p->price,
            'sale_price' => $p->sale_price,
            'cost_price' => $p->cost_price,
            'is_active' => $p->is_active,
            'total_stock' => (int) $p->total_stock,
            'category' => $p->category?->name,
            'image_url' => ($img = $p->images->firstWhere('is_primary', true) ?? $p->images->first()) ? $img->url() : null,
            'created_at' => $p->created_at,
        ]);

        return response()->json($rows);
    }

    public function options()
    {
        return response()->json([
            'categories' => Category::orderBy('name')->get(['uuid', 'name']),
            'size_charts' => SizeChart::orderBy('name')->get(['slug', 'name']),
        ]);
    }

    public function show(Product $product)
    {
        return response()->json(['data' => $this->detail($product)]);
    }

    public function store(Request $request)
    {
        $data = $this->validated($request);

        $product = DB::transaction(function () use ($data) {
            $product = Product::create($this->productAttributes($data));
            $this->syncVariants($product, $data['variants'] ?? []);

            return $product;
        });

        return response()->json(['data' => $this->detail($product)], 201);
    }

    public function update(Request $request, Product $product)
    {
        $data = $this->validated($request, $product);

        DB::transaction(function () use ($product, $data) {
            $product->update($this->productAttributes($data, $product));
            $this->syncVariants($product, $data['variants'] ?? []);
        });

        return response()->json(['data' => $this->detail($product->fresh())]);
    }

    /** Soft delete: riwayat pesanan tetap utuh. */
    public function destroy(Product $product)
    {
        $product->delete();

        return response()->json(['message' => 'Produk dihapus.']);
    }

    public function uploadImages(Request $request, Product $product)
    {
        $request->validate([
            'images' => 'required|array|min:1|max:10',
            // Minimal 500 px: foto lebih kecil akan terlihat pecah saat diperbesar di halaman produk
            'images.*' => 'image|mimes:jpg,jpeg,png,webp|max:8192|dimensions:min_width=500,min_height=500,max_width=8000,max_height=8000',
        ], [
            'images.*.dimensions' => 'Resolusi foto harus antara 500 dan 8000 px per sisi. Foto yang lebih kecil akan terlihat pecah di halaman produk.',
        ]);

        $hasPrimary = $product->images()->where('is_primary', true)->exists();
        $order = (int) $product->images()->max('sort_order');

        foreach ($request->file('images') as $file) {
            $product->images()->create([
                'path' => ImageStore::storeUploaded($file, 'products'),
                'alt' => $product->name,
                'sort_order' => ++$order,
                'is_primary' => ! $hasPrimary,
            ]);
            $hasPrimary = true;
        }

        return response()->json(['data' => $this->detail($product->fresh())], 201);
    }

    public function setPrimaryImage(Product $product, string $imageUuid)
    {
        $image = $product->images()->where('uuid', $imageUuid)->firstOrFail();
        $product->images()->update(['is_primary' => false]);
        $image->update(['is_primary' => true]);

        return response()->json(['data' => $this->detail($product->fresh())]);
    }

    public function deleteImage(Product $product, string $imageUuid)
    {
        $image = $product->images()->where('uuid', $imageUuid)->firstOrFail();
        Storage::disk('public')->delete($image->path);
        $wasPrimary = $image->is_primary;
        $image->delete();

        if ($wasPrimary) {
            $product->images()->first()?->update(['is_primary' => true]);
        }

        return response()->json(['data' => $this->detail($product->fresh())]);
    }

    // ---------------------------------------------------------------

    private function validated(Request $request, ?Product $product = null): array
    {
        return $request->validate([
            'name' => 'required|string|max:150',
            'category_uuid' => 'required|uuid|exists:categories,uuid',
            'size_chart_slug' => 'nullable|string|exists:size_charts,slug',
            'description' => 'nullable|string|max:5000',
            'details' => 'nullable|array|max:20',
            'details.*' => 'nullable|string|max:255',
            'price' => 'required|integer|min:0|max:100000000',
            'sale_price' => 'nullable|integer|min:0|lt:price',
            'cost_price' => 'required|integer|min:0|lte:price',
            'is_active' => 'boolean',
            'is_featured' => 'boolean',
            'is_new' => 'boolean',
            'variants' => 'nullable|array|max:60',
            'variants.*.uuid' => 'nullable|uuid',
            'variants.*.size' => 'nullable|string|max:20',
            'variants.*.color_code' => 'nullable|string|max:10',
            'variants.*.color_name' => 'nullable|string|max:50',
            'variants.*.color_hex' => ['nullable', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'variants.*.stock' => 'required_with:variants|integer|min:0|max:100000',
            'variants.*.price_override' => 'nullable|integer|min:0',
            'variants.*.is_active' => 'boolean',
        ]);
    }

    private function productAttributes(array $data, ?Product $product = null): array
    {
        $slug = $product?->slug;
        if (! $slug || $product->name !== $data['name']) {
            $base = Str::slug($data['name']);
            $slug = $base;
            $i = 2;
            while (Product::withTrashed()->where('slug', $slug)->when($product, fn ($q) => $q->where('id', '!=', $product->id))->exists()) {
                $slug = $base.'-'.$i++;
            }
        }

        return [
            'category_id' => Category::where('uuid', $data['category_uuid'])->value('id'),
            'size_chart_id' => isset($data['size_chart_slug']) ? SizeChart::where('slug', $data['size_chart_slug'])->value('id') : null,
            'name' => $data['name'],
            'slug' => $slug,
            'description' => $data['description'] ?? null,
            'details' => array_filter($data['details'] ?? [], fn ($v) => $v !== null && $v !== ''),
            'price' => $data['price'],
            'sale_price' => $data['sale_price'] ?? null,
            'cost_price' => $data['cost_price'],
            'is_active' => $data['is_active'] ?? true,
            'is_featured' => $data['is_featured'] ?? false,
            'is_new' => $data['is_new'] ?? false,
        ];
    }

    /** Sinkronkan varian: uuid ada → ubah, tanpa uuid → baru, hilang → hapus (atau nonaktifkan bila sudah dipakai). */
    private function syncVariants(Product $product, array $variants): void
    {
        $kept = [];
        foreach ($variants as $row) {
            $attrs = [
                'size' => $row['size'] ?? null,
                'color_code' => $row['color_code'] ?? null,
                'color_name' => $row['color_name'] ?? null,
                'color_hex' => $row['color_hex'] ?? null,
                'stock' => $row['stock'],
                'price_override' => $row['price_override'] ?? null,
                'is_active' => $row['is_active'] ?? true,
            ];

            $variant = ! empty($row['uuid']) ? $product->variants()->where('uuid', $row['uuid'])->first() : null;
            if ($variant) {
                $variant->update($attrs);
            } else {
                $variant = $product->variants()->create($attrs + ['sku' => $this->sku($product, $attrs)]);
            }
            $kept[] = $variant->id;
        }

        foreach ($product->variants()->whereNotIn('id', $kept)->get() as $old) {
            $inUse = OrderItem::where('product_variant_id', $old->id)->exists()
                || CartItem::where('product_variant_id', $old->id)->exists()
                || Wishlist::where('product_variant_id', $old->id)->exists();
            $inUse ? $old->update(['is_active' => false]) : $old->delete();
        }
    }

    private function sku(Product $product, array $attrs): string
    {
        $base = sprintf('CD-%03d-%s-%s', $product->id, Str::upper(Str::slug($attrs['size'] ?? 'ONE')), $attrs['color_code'] ?: 'XX');
        $sku = $base;
        $i = 2;
        while (ProductVariant::where('sku', $sku)->exists()) {
            $sku = $base.'-'.$i++;
        }

        return $sku;
    }

    private function detail(Product $product): array
    {
        $product->load(['category', 'sizeChart', 'images', 'variants']);

        return [
            'uuid' => $product->uuid,
            'name' => $product->name,
            'slug' => $product->slug,
            'category_uuid' => $product->category?->uuid,
            'size_chart_slug' => $product->sizeChart?->slug,
            'description' => $product->description,
            'details' => (object) ($product->details ?? []),
            'price' => $product->price,
            'sale_price' => $product->sale_price,
            'cost_price' => $product->cost_price,
            'is_active' => $product->is_active,
            'is_featured' => $product->is_featured,
            'is_new' => $product->is_new,
            'images' => $product->images->map(fn (ProductImage $i) => [
                'uuid' => $i->uuid, 'url' => $i->url(), 'is_primary' => $i->is_primary,
            ])->values(),
            'variants' => $product->variants->map(fn ($v) => [
                'uuid' => $v->uuid, 'sku' => $v->sku, 'size' => $v->size, 'color_code' => $v->color_code,
                'color_name' => $v->color_name, 'color_hex' => $v->color_hex, 'stock' => $v->stock,
                'price_override' => $v->price_override, 'is_active' => $v->is_active,
            ])->values(),
        ];
    }
}
