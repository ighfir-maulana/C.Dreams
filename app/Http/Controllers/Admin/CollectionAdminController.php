<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Collection;
use App\Models\Product;
use App\Models\ProductImage;
use App\Models\StyleHint;
use App\Support\ImageStore;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/** CRUD Collections dan Style Hits (padanan outfit). Cover diunggah lewat endpoint terpisah. */
class CollectionAdminController extends Controller
{
    // ---------------- Collections ----------------

    public function index(Request $request)
    {
        $rows = Collection::query()->with('featuredProduct:id,uuid,name')->withCount('styleHints')
            ->when($request->search, fn ($q, $s) => $q->where('name', 'like', "%{$s}%"))
            ->orderBy('sort_order')->orderByDesc('id')->paginate($request->integer('per_page', 10));
        $rows->getCollection()->transform(fn (Collection $c) => $this->collectionRow($c));

        return response()->json($rows);
    }

    public function options()
    {
        return response()->json([
            'collections' => Collection::orderBy('name')->get(['uuid', 'name']),
            'products' => Product::where('is_active', true)->orderBy('name')->get(['uuid', 'name']),
        ]);
    }

    public function store(Request $request)
    {
        $c = Collection::create($this->collectionData($request));

        return response()->json($this->collectionRow($c->loadCount('styleHints')), 201);
    }

    public function update(Request $request, Collection $collection)
    {
        $collection->update($this->collectionData($request, $collection));

        return response()->json($this->collectionRow($collection->load('featuredProduct')->loadCount('styleHints')));
    }

    public function destroy(Collection $collection)
    {
        $this->deleteFile($collection->cover_image);
        $collection->delete(); // style hint tidak ikut terhapus (collection_id -> null)

        return response()->json(['message' => 'Collection dihapus.']);
    }

    public function cover(Request $request, Collection $collection)
    {
        $collection->update(['cover_image' => $this->storeCover($request, $collection->cover_image)]);

        return response()->json($this->collectionRow($collection->load('featuredProduct')->loadCount('styleHints')));
    }

    private function collectionData(Request $request, ?Collection $c = null): array
    {
        $data = $request->validate([
            'name' => 'required|string|max:120',
            'description' => 'nullable|string|max:2000',
            'featured_product_uuid' => 'nullable|uuid|exists:products,uuid',
            'sort_order' => 'nullable|integer|min:0|max:9999',
            'is_active' => 'boolean',
        ]);

        $slug = $c?->slug;
        if (! $slug || $c->name !== $data['name']) {
            $base = Str::slug($data['name']);
            $slug = $base;
            $i = 2;
            while (Collection::where('slug', $slug)->when($c, fn ($q) => $q->where('id', '!=', $c->id))->exists()) {
                $slug = $base.'-'.$i++;
            }
        }

        return [
            'name' => $data['name'], 'slug' => $slug, 'description' => $data['description'] ?? null,
            'featured_product_id' => isset($data['featured_product_uuid']) ? Product::where('uuid', $data['featured_product_uuid'])->value('id') : null,
            'sort_order' => $data['sort_order'] ?? 0, 'is_active' => $data['is_active'] ?? true,
        ];
    }

    private function collectionRow(Collection $c): array
    {
        return [
            'uuid' => $c->uuid, 'name' => $c->name, 'slug' => $c->slug, 'description' => $c->description,
            'cover_url' => $c->cover_image ? ProductImage::publicUrl($c->cover_image) : null,
            'featured_product' => $c->featuredProduct ? ['uuid' => $c->featuredProduct->uuid, 'name' => $c->featuredProduct->name] : null,
            'sort_order' => $c->sort_order, 'is_active' => $c->is_active, 'style_hints_count' => $c->style_hints_count ?? 0,
        ];
    }

    // ---------------- Style hits ----------------

    public function hints(Request $request)
    {
        $rows = StyleHint::query()->with(['collection:id,uuid,name', 'outfitItems:id,uuid,name'])
            ->when($request->collection, fn ($q, $c) => $q->whereHas('collection', fn ($x) => $x->where('uuid', $c)))
            ->when($request->search, fn ($q, $s) => $q->where('title', 'like', "%{$s}%"))
            ->orderByDesc('id')->paginate($request->integer('per_page', 10));
        $rows->getCollection()->transform(fn (StyleHint $h) => $this->hintRow($h));

        return response()->json($rows);
    }

    public function storeHint(Request $request)
    {
        [$attrs, $productIds] = $this->hintData($request);
        $hint = StyleHint::create($attrs);
        $hint->outfitItems()->sync($productIds);

        return response()->json($this->hintRow($hint->load(['collection', 'outfitItems'])), 201);
    }

    public function updateHint(Request $request, StyleHint $styleHint)
    {
        [$attrs, $productIds] = $this->hintData($request);
        $styleHint->update($attrs);
        $styleHint->outfitItems()->sync($productIds);

        return response()->json($this->hintRow($styleHint->load(['collection', 'outfitItems'])));
    }

    public function destroyHint(StyleHint $styleHint)
    {
        $this->deleteFile($styleHint->cover_image);
        $styleHint->delete();

        return response()->json(['message' => 'Style hit dihapus.']);
    }

    public function hintCover(Request $request, StyleHint $styleHint)
    {
        $styleHint->update(['cover_image' => $this->storeCover($request, $styleHint->cover_image)]);

        return response()->json($this->hintRow($styleHint->load(['collection', 'outfitItems'])));
    }

    /** Terima video mentah (maks 100 MB), simpan di disk private, kompres lewat queue. Tidak membebani request. */
    public function hintVideo(Request $request, StyleHint $styleHint)
    {
        $request->validate(['video' => 'required|file|mimetypes:video/mp4,video/quicktime,video/webm,video/x-matroska|max:'.config('shop.video.max_upload_kb')]);

        if (in_array($styleHint->video_status, ['pending', 'processing'], true)) {
            return response()->json(['message' => 'Video sebelumnya masih diproses.'], 409);
        }

        $source = $request->file('video')->store('incoming-videos', 'local');
        $styleHint->update(['video_status' => 'pending', 'video_error' => null]);
        try {
            \App\Jobs\TranscodeStyleHintVideo::dispatch($styleHint->id, $source);
        } catch (\Throwable $e) {
            // Antrean tidak tersedia: jangan biarkan status menggantung dan file mentah menumpuk.
            report($e);
            \Illuminate\Support\Facades\Storage::disk('local')->delete($source);
            $styleHint->update(['video_status' => 'failed', 'video_error' => 'Antrean tidak tersedia.']);

            return response()->json(['message' => 'Antrean kompres video tidak tersedia. Hubungi pengelola server.'], 503);
        }

        return response()->json($this->videoState($styleHint->fresh()), 202);
    }

    public function hintVideoStatus(StyleHint $styleHint)
    {
        return response()->json($this->videoState($styleHint));
    }

    public function hintVideoDelete(StyleHint $styleHint)
    {
        foreach ([$styleHint->video_path, $styleHint->video_poster] as $f) {
            $this->deleteFile($f);
        }
        $styleHint->update(['video_path' => null, 'video_poster' => null, 'video_status' => null, 'video_error' => null]);

        return response()->json($this->videoState($styleHint));
    }

    private function videoState(StyleHint $h): array
    {
        return [
            'status' => $h->video_status, 'error' => $h->video_error,
            'video_url' => $h->video_status === 'ready' && $h->video_path ? ProductImage::publicUrl($h->video_path) : null,
        ];
    }

    private function hintData(Request $request): array
    {
        $data = $request->validate([
            'title' => 'required|string|max:150',
            'description' => 'nullable|string|max:2000',
            'collection_uuid' => 'nullable|uuid|exists:collections,uuid',
            'product_uuids' => 'nullable|array|max:12',
            'product_uuids.*' => 'uuid|exists:products,uuid',
            'is_active' => 'boolean',
        ]);

        return [[
            'title' => $data['title'], 'description' => $data['description'] ?? null,
            'collection_id' => isset($data['collection_uuid']) ? Collection::where('uuid', $data['collection_uuid'])->value('id') : null,
            'is_active' => $data['is_active'] ?? true,
        ], Product::whereIn('uuid', $data['product_uuids'] ?? [])->pluck('id')->all()];
    }

    private function hintRow(StyleHint $h): array
    {
        return [
            'uuid' => $h->uuid, 'title' => $h->title, 'description' => $h->description,
            'cover_url' => $h->cover_image ? ProductImage::publicUrl($h->cover_image) : null,
            'collection' => $h->collection ? ['uuid' => $h->collection->uuid, 'name' => $h->collection->name] : null,
            'products' => $h->outfitItems->map(fn ($p) => ['uuid' => $p->uuid, 'name' => $p->name])->values(),
            'is_active' => $h->is_active,
            'video_status' => $h->video_status, 'video_error' => $h->video_error,
            'video_url' => $h->video_status === 'ready' && $h->video_path ? ProductImage::publicUrl($h->video_path) : null,
        ];
    }

    // ---------------- util ----------------

    private function storeCover(Request $request, ?string $old): string
    {
        $request->validate(['cover' => 'required|image|mimes:jpg,jpeg,png,webp|max:8192|dimensions:max_width=8000,max_height=8000']);
        $this->deleteFile($old);

        return ImageStore::storeUploaded($request->file('cover'), 'covers');
    }

    private function deleteFile(?string $path): void
    {
        if ($path && ! str_starts_with($path, 'seed/')) {
            Storage::disk('public')->delete($path);
        }
    }
}
