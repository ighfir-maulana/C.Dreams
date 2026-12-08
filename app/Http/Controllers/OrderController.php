<?php

namespace App\Http\Controllers;

use App\Enums\OrderStatus;
use App\Http\Resources\OrderResource;
use App\Models\Order;
use App\Services\CheckoutService;
use Illuminate\Http\Request;

class OrderController extends Controller
{
    public function __construct(private CheckoutService $checkout) {}

    private function owned(Request $request, string $uuid): Order
    {
        $order = Order::where('uuid', $uuid)->where('user_id', $request->user('api')->id)
            ->with(['items', 'payment', 'statusLogs', 'voucher', 'user'])->firstOrFail();

        // Pesanan yang lewat batas bayar ditutup saat dibuka, tanpa menunggu scheduler.
        if ($order->isExpired()) {
            $this->checkout->release($order, OrderStatus::Expired, 'Batas waktu pembayaran habis.');
            $order->refresh()->load(['items', 'payment', 'statusLogs', 'voucher', 'user']);
        }

        return $order;
    }

    public function index(Request $request)
    {
        $orders = Order::where('user_id', $request->user('api')->id)
            ->with(['items', 'payment', 'statusLogs', 'voucher', 'user'])
            ->latest('id')->paginate(min((int) $request->query('per_page', 10), 50));

        return OrderResource::collection($orders);
    }

    public function show(Request $request, string $uuid)
    {
        return new OrderResource($this->owned($request, $uuid));
    }

    /** Pembayaran dibuka lewat nomor invoice (halaman Payment VA). */
    public function byInvoice(Request $request, string $invoice)
    {
        $order = Order::where('order_number', $invoice)->where('user_id', $request->user('api')->id)->firstOrFail();

        return new OrderResource($this->owned($request, $order->uuid));
    }

    public function simulate(Request $request, string $uuid)
    {
        abort_unless(config('shop.payment_simulation'), 404);
        $data = $request->validate(['outcome' => 'required|in:paid,failed']);
        $order = $this->owned($request, $uuid);
        $this->checkout->simulatePayment($order, $data['outcome'] === 'paid');

        return new OrderResource($this->owned($request, $uuid));
    }

    public function cancel(Request $request, string $uuid)
    {
        $order = $this->owned($request, $uuid);
        abort_unless($order->status === OrderStatus::PendingPayment, 422, 'Hanya pesanan yang belum dibayar yang bisa dibatalkan.');
        $this->checkout->release($order, OrderStatus::Cancelled, 'Dibatalkan oleh pembeli.', $request->user('api'));

        return new OrderResource($this->owned($request, $uuid));
    }
}
