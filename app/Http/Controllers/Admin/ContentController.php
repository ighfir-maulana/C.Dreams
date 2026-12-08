<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Faq;
use App\Models\Setting;
use App\Models\SizeChart;
use App\Models\Voucher;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

/** CRUD kecil untuk konten toko: Voucher, Size Chart, FAQ, dan Settings. */
class ContentController extends Controller
{
    // ---------------- Voucher ----------------

    public function vouchers(Request $request)
    {
        $rows = Voucher::query()
            ->when($request->search, fn ($q, $s) => $q->where(fn ($x) => $x->where('code', 'like', "%{$s}%")->orWhere('description', 'like', "%{$s}%")))
            ->orderByDesc('id')->paginate($request->integer('per_page', 10));
        $rows->getCollection()->transform(fn (Voucher $v) => $this->voucherRow($v));

        return response()->json($rows);
    }

    public function storeVoucher(Request $request)
    {
        return response()->json($this->voucherRow(Voucher::create($this->voucherData($request))), 201);
    }

    public function updateVoucher(Request $request, Voucher $voucher)
    {
        $voucher->update($this->voucherData($request, $voucher));

        return response()->json($this->voucherRow($voucher->fresh()));
    }

    public function destroyVoucher(Voucher $voucher)
    {
        if ($voucher->used_count > 0 || $voucher->orders()->exists()) {
            return response()->json(['message' => 'Voucher sudah pernah dipakai. Nonaktifkan saja agar riwayat tetap utuh.'], 422);
        }
        $voucher->delete();

        return response()->json(['message' => 'Voucher dihapus.']);
    }

    private function voucherData(Request $request, ?Voucher $voucher = null): array
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:30', 'regex:/^[A-Za-z0-9_-]+$/', Rule::unique('vouchers', 'code')->ignore($voucher?->id)],
            'description' => 'nullable|string|max:255',
            'type' => ['required', Rule::in(['percent', 'fixed'])],
            'value' => 'required|integer|min:1',
            'min_subtotal' => 'nullable|integer|min:0',
            'max_discount' => 'nullable|integer|min:1',
            'quota' => 'nullable|integer|min:1',
            'starts_at' => 'nullable|date',
            'ends_at' => 'nullable|date|after_or_equal:starts_at',
            'is_active' => 'boolean',
        ]);
        if ($data['type'] === 'percent' && $data['value'] > 100) {
            abort(response()->json(['message' => 'Persen maksimal 100.', 'errors' => ['value' => ['Persen maksimal 100.']]], 422));
        }
        $data['code'] = strtoupper($data['code']);
        $data['min_subtotal'] = $data['min_subtotal'] ?? 0;

        return $data;
    }

    private function voucherRow(Voucher $v): array
    {
        return [
            'uuid' => $v->uuid, 'code' => $v->code, 'description' => $v->description, 'type' => $v->type->value,
            'value' => $v->value, 'min_subtotal' => $v->min_subtotal, 'max_discount' => $v->max_discount,
            'quota' => $v->quota, 'used_count' => $v->used_count,
            'starts_at' => $v->starts_at?->format('Y-m-d\TH:i'), 'ends_at' => $v->ends_at?->format('Y-m-d\TH:i'),
            'is_active' => $v->is_active,
        ];
    }

    // ---------------- Size chart ----------------

    public function sizeCharts(Request $request)
    {
        $rows = SizeChart::query()->withCount('products')
            ->when($request->search, fn ($q, $s) => $q->where('name', 'like', "%{$s}%"))
            ->orderBy('name')->paginate($request->integer('per_page', 10));
        $rows->getCollection()->transform(fn (SizeChart $c) => $this->chartRow($c));

        return response()->json($rows);
    }

    public function storeSizeChart(Request $request)
    {
        return response()->json($this->chartRow(SizeChart::create($this->chartData($request))), 201);
    }

    public function updateSizeChart(Request $request, SizeChart $sizeChart)
    {
        $sizeChart->update($this->chartData($request, $sizeChart));

        return response()->json($this->chartRow($sizeChart->fresh()->loadCount('products')));
    }

    public function destroySizeChart(SizeChart $sizeChart)
    {
        if ($sizeChart->products()->withTrashed()->exists()) {
            return response()->json(['message' => 'Size chart masih dipakai produk.'], 422);
        }
        $sizeChart->delete();

        return response()->json(['message' => 'Size chart dihapus.']);
    }

    private function chartData(Request $request, ?SizeChart $chart = null): array
    {
        $data = $request->validate([
            'name' => 'required|string|max:100',
            'unit' => 'required|string|max:10',
            'columns' => 'required|array|min:2|max:10',
            'columns.*' => 'required|string|max:30',
            'rows' => 'required|array|min:1|max:30',
            'rows.*' => 'required|array',
            'rows.*.*' => 'nullable',
            'note' => 'nullable|string|max:500',
        ]);

        $width = count($data['columns']);
        foreach ($data['rows'] as $row) {
            if (count($row) !== $width) {
                abort(response()->json(['message' => 'Jumlah sel setiap baris harus sama dengan jumlah kolom.', 'errors' => ['rows' => ['Jumlah sel setiap baris harus sama dengan jumlah kolom.']]], 422));
            }
        }

        $slug = $chart?->slug;
        if (! $slug) {
            $base = Str::slug($data['name']);
            $slug = $base;
            $i = 2;
            while (SizeChart::where('slug', $slug)->exists()) {
                $slug = $base.'-'.$i++;
            }
        }

        return ['slug' => $slug, 'name' => $data['name'], 'unit' => $data['unit'], 'columns' => array_values($data['columns']),
            'rows' => array_map('array_values', array_values($data['rows'])), 'note' => $data['note'] ?? null];
    }

    private function chartRow(SizeChart $c): array
    {
        return ['uuid' => $c->uuid, 'slug' => $c->slug, 'name' => $c->name, 'unit' => $c->unit, 'columns' => $c->columns,
            'rows' => $c->rows, 'note' => $c->note, 'products_count' => $c->products_count ?? 0];
    }

    // ---------------- FAQ ----------------

    public function faqs(Request $request)
    {
        return response()->json(Faq::query()
            ->when($request->search, fn ($q, $s) => $q->where('question', 'like', "%{$s}%"))
            ->orderBy('sort_order')->orderBy('id')->paginate($request->integer('per_page', 10)));
    }

    public function storeFaq(Request $request)
    {
        return response()->json(Faq::create($this->faqData($request)), 201);
    }

    public function updateFaq(Request $request, Faq $faq)
    {
        $faq->update($this->faqData($request));

        return response()->json($faq->fresh());
    }

    public function destroyFaq(Faq $faq)
    {
        $faq->delete();

        return response()->json(['message' => 'FAQ dihapus.']);
    }

    private function faqData(Request $request): array
    {
        $data = $request->validate([
            'question' => 'required|string|max:255',
            'answer' => 'required|string|max:5000',
            'question_en' => 'nullable|string|max:255',
            'answer_en' => 'nullable|string|max:5000',
            'sort_order' => 'nullable|integer|min:0|max:9999',
            'is_active' => 'boolean',
        ]);
        $data['sort_order'] = $data['sort_order'] ?? 0;

        return $data;
    }

    // ---------------- Settings ----------------

    public const SETTINGS = [
        'shipping_flat_cost' => ['default' => '20000', 'rules' => 'required|integer|min:0|max:10000000'],
        'free_shipping_min' => ['default' => '500000', 'rules' => 'required|integer|min:0|max:1000000000'],
        'order_expiry_hours' => ['default' => '24', 'rules' => 'required|integer|min:1|max:720'],
        'invoice_prefix' => ['default' => 'INV', 'rules' => 'required|string|alpha_num|min:2|max:8'],
    ];

    public function settings()
    {
        return response()->json(['data' => collect(self::SETTINGS)->map(fn ($c, $k) => Setting::get($k, $c['default']))]);
    }

    public function updateSettings(Request $request)
    {
        $data = $request->validate(collect(self::SETTINGS)->map(fn ($c) => $c['rules'])->all());
        foreach ($data as $k => $v) {
            Setting::set($k, $k === 'invoice_prefix' ? strtoupper((string) $v) : (string) $v);
        }

        return $this->settings();
    }
}
