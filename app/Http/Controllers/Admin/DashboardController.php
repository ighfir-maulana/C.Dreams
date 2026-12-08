<?php

namespace App\Http\Controllers\Admin;

use App\Enums\OrderStatus;
use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\ProductVariant;
use App\Models\Product;
use App\Models\User;
use App\Support\Csv;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class DashboardController extends Controller
{
    /** Status yang dihitung sebagai penjualan (sudah dibayar dan tidak batal). */
    private const SOLD = [OrderStatus::Paid, OrderStatus::Processing, OrderStatus::Shipped, OrderStatus::Completed];

    public function summary(Request $request)
    {
        $days = min(max($request->integer('days', 30), 1), 365);
        $from = now()->subDays($days - 1)->startOfDay();
        $sold = array_map(fn ($s) => $s->value, self::SOLD);

        $orders = Order::whereIn('status', $sold)->where('paid_at', '>=', $from)->with('items')->get();

        $revenue = $orders->sum(fn ($o) => $o->subtotal - $o->discount_total); // omzet barang, tanpa ongkir
        $cost = $orders->sum(fn ($o) => $o->items->sum(fn ($i) => $i->unit_cost * $i->quantity));

        // Penjualan per produk
        $byProduct = [];
        foreach ($orders as $o) {
            foreach ($o->items as $i) {
                $k = $i->product_name;
                $byProduct[$k] ??= ['name' => $k, 'units' => 0, 'revenue' => 0, 'profit' => 0];
                $byProduct[$k]['units'] += $i->quantity;
                $byProduct[$k]['revenue'] += $i->line_total;
                $byProduct[$k]['profit'] += ($i->unit_price - $i->unit_cost) * $i->quantity;
            }
        }
        $top = collect($byProduct)->sortByDesc('units')->take(10)->values();

        // Seri harian (isi hari kosong dengan 0)
        $daily = [];
        for ($d = 0; $d < $days; $d++) {
            $daily[$from->copy()->addDays($d)->toDateString()] = ['date' => $from->copy()->addDays($d)->toDateString(), 'revenue' => 0, 'orders' => 0];
        }
        foreach ($orders as $o) {
            $key = $o->paid_at->toDateString();
            if (isset($daily[$key])) {
                $daily[$key]['revenue'] += $o->subtotal - $o->discount_total;
                $daily[$key]['orders']++;
            }
        }

        // Penjualan per kategori
        $byCategory = [];
        $items = $orders->flatMap->items;
        $catNames = Product::with('category:id,name')->whereIn('id', $items->pluck('product_id')->filter())->get()
            ->mapWithKeys(fn ($p) => [$p->id => $p->category?->name ?? '-']);
        foreach ($items as $i) {
            $k = $catNames[$i->product_id] ?? '-';
            $byCategory[$k] ??= ['name' => $k, 'units' => 0, 'revenue' => 0];
            $byCategory[$k]['units'] += $i->quantity;
            $byCategory[$k]['revenue'] += $i->line_total;
        }

        $statusCounts = Order::selectRaw('status, count(*) as c')->groupBy('status')->pluck('c', 'status');

        return response()->json(['data' => [
            'days' => $days,
            'revenue' => $revenue,
            'profit' => $revenue - $cost,
            'orders' => $orders->count(),
            'average_order' => $orders->count() ? (int) round($revenue / $orders->count()) : 0,
            'new_customers' => User::whereHas('role', fn ($q) => $q->where('slug', 'pembeli'))->where('created_at', '>=', $from)->count(),
            'by_category' => collect($byCategory)->sortByDesc('revenue')->values(),
            'units_sold' => $orders->sum(fn ($o) => $o->items->sum('quantity')),
            'status_counts' => collect(OrderStatus::cases())->mapWithKeys(fn ($s) => [$s->value => (int) ($statusCounts[$s->value] ?? 0)]),
            'top_products' => $top,
            'daily' => array_values($daily),
            'recent_orders' => Order::latest('id')->limit(5)->get()->map(fn ($o) => [
                'invoice' => $o->order_number, 'uuid' => $o->uuid, 'customer' => $o->recipient_name,
                'status' => $o->status->value, 'grand_total' => $o->grand_total, 'created_at' => $o->created_at,
            ]),
            'low_stock' => ProductVariant::with('product:id,name')->where('is_active', true)->where('stock', '<=', 5)
                ->whereHas('product', fn ($q) => $q->where('is_active', true))
                ->orderBy('stock')->limit(8)->get()->map(fn ($v) => [
                    'product' => $v->product->name, 'size' => $v->size, 'color' => $v->color_name, 'stock' => $v->stock,
                ]),
        ]]);
    }

    /** Laporan penjualan per baris item (CSV) untuk periode `days`. */
    public function export(Request $request): StreamedResponse
    {
        $days = min(max($request->integer('days', 30), 1), 365);
        $from = now()->subDays($days - 1)->startOfDay();
        $sold = array_map(fn ($s) => $s->value, self::SOLD);
        $orders = Order::whereIn('status', $sold)->where('paid_at', '>=', $from)->with('items')->get();

        $rows = [];
        foreach ($orders as $o) {
            foreach ($o->items as $i) {
                $rows[] = [$o->paid_at->toDateString(), $o->order_number, $i->product_name, $i->size, $i->color, $i->quantity,
                    $i->unit_price, $i->unit_cost, $i->line_total, ($i->unit_price - $i->unit_cost) * $i->quantity];
            }
        }

        return Csv::download("laporan-penjualan-{$days}-hari.csv",
            ['Tanggal bayar', 'Invoice', 'Produk', 'Ukuran', 'Warna', 'Qty', 'Harga satuan', 'Modal satuan', 'Total', 'Laba'], $rows);
    }
}
