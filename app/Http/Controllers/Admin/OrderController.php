<?php

namespace App\Http\Controllers\Admin;

use App\Enums\OrderStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\OrderResource;
use App\Models\Order;
use App\Support\Csv;
use App\Services\CheckoutService;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class OrderController extends Controller
{
    public function __construct(private CheckoutService $checkout) {}

    public function index(Request $request)
    {
        $rows = Order::query()->with('user:id,name,email')
            ->when($request->status, fn ($q, $s) => $q->where('status', $s))
            ->when($request->search, fn ($q, $s) => $q->where(fn ($x) => $x
                ->where('order_number', 'like', "%{$s}%")->orWhere('recipient_name', 'like', "%{$s}%")))
            ->when(
                in_array($request->sort_by, ['created_at', 'grand_total', 'order_number']),
                fn ($q) => $q->orderBy($request->sort_by, $request->sort_dir === 'asc' ? 'asc' : 'desc'),
                fn ($q) => $q->latest('id')
            )
            ->paginate($request->integer('per_page', 10));

        $rows->getCollection()->transform(fn (Order $o) => [
            'uuid' => $o->uuid,
            'invoice' => $o->order_number,
            'status' => $o->status->value,
            'customer' => $o->recipient_name,
            'email' => $o->user?->email,
            'grand_total' => $o->grand_total,
            'created_at' => $o->created_at,
        ]);

        return response()->json($rows);
    }

    /** Ekspor pesanan (CSV) dengan filter status/pencarian yang sama seperti daftar. */
    public function export(Request $request)
    {
        $orders = Order::query()->with('user:id,name,email')
            ->when($request->status, fn ($q, $s) => $q->where('status', $s))
            ->when($request->search, fn ($q, $s) => $q->where(fn ($x) => $x
                ->where('order_number', 'like', "%{$s}%")->orWhere('recipient_name', 'like', "%{$s}%")))
            ->latest('id')->limit(5000)->get();

        return Csv::download('pesanan.csv',
            ['Invoice', 'Tanggal', 'Status', 'Penerima', 'Email', 'Subtotal', 'Diskon', 'Ongkir', 'Total', 'Resi'],
            $orders->map(fn (Order $o) => [$o->order_number, $o->created_at->format('Y-m-d H:i'), $o->status->value, $o->recipient_name,
                $o->user?->email, $o->subtotal, $o->discount_total, $o->shipping_cost, $o->grand_total, $o->tracking_number])->all());
    }

    public function show(string $uuid)
    {
        return response()->json(['data' => $this->payload($this->find($uuid))]);
    }

    public function transition(Request $request, string $uuid)
    {
        $order = $this->find($uuid);
        $data = $request->validate([
            'status' => ['required', Rule::in(array_map(fn ($s) => $s->value, [
                OrderStatus::Processing, OrderStatus::Shipped, OrderStatus::Completed, OrderStatus::Cancelled,
            ]))],
            'tracking_number' => 'nullable|string|max:60',
            'note' => 'nullable|string|max:255',
        ]);

        $to = OrderStatus::from($data['status']);
        if (! $order->canTransitionTo($to)) {
            return response()->json(['message' => "Status tidak bisa diubah dari {$order->status->value} ke {$to->value}."], 422);
        }
        if ($to === OrderStatus::Shipped && empty($data['tracking_number'])) {
            return response()->json(['message' => 'Nomor resi wajib diisi saat mengirim pesanan.', 'errors' => ['tracking_number' => ['Nomor resi wajib diisi.']]], 422);
        }

        $actor = $request->user('api');
        if ($to === OrderStatus::Cancelled) {
            $this->checkout->release($order, $to, $data['note'] ?? 'Dibatalkan oleh admin.', $actor);
        } else {
            if ($to === OrderStatus::Shipped) {
                $order->tracking_number = $data['tracking_number'];
            }
            $order->transitionTo($to, $data['note'] ?? null, $actor);
        }

        return response()->json(['data' => $this->payload($this->find($uuid))]);
    }

    private function find(string $uuid): Order
    {
        return Order::where('uuid', $uuid)->with(['items', 'payment', 'statusLogs', 'voucher', 'user'])->firstOrFail();
    }

    private function payload(Order $order): array
    {
        $next = collect([OrderStatus::Processing, OrderStatus::Shipped, OrderStatus::Completed, OrderStatus::Cancelled])
            ->filter(fn ($s) => $order->canTransitionTo($s))->map(fn ($s) => $s->value)->values();

        return (new OrderResource($order))->toArray(request()) + ['next_statuses' => $next, 'customer_name' => $order->user?->name];
    }
}
