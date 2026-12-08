<?php

namespace App\Services;

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Models\Address;
use App\Models\Cart;
use App\Models\Order;
use App\Models\ProductVariant;
use App\Models\Setting;
use App\Models\User;
use App\Models\Voucher;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class CheckoutService
{
    /**
     * Susun baris pesanan dari keranjang (item terpilih) atau "Buy It Now".
     *
     * @return array<int, array{variant: ProductVariant, qty: int}>
     */
    public function lines(User $user, ?array $buyNow): array
    {
        $lines = [];

        if ($buyNow) {
            $variant = ProductVariant::where('uuid', $buyNow['variant_uuid'])->first();
            $lines[] = ['variant' => $variant, 'qty' => (int) ($buyNow['quantity'] ?? 1)];
        } else {
            $cart = Cart::firstOrCreate(['user_id' => $user->id]);
            foreach ($cart->selectedItems() as $item) {
                $lines[] = ['variant' => $item->productVariant, 'qty' => $item->quantity];
            }
        }

        if (! $lines || collect($lines)->contains(fn ($l) => $l['variant'] === null)) {
            throw ValidationException::withMessages(['items' => 'Tidak ada item untuk di-checkout.']);
        }

        foreach ($lines as $l) {
            $v = $l['variant'];
            $v->loadMissing('product');
            if (! $v->is_active || ! $v->product->is_active) {
                throw ValidationException::withMessages(['items' => "{$v->product->name} sudah tidak tersedia."]);
            }
            if (! $v->hasStock($l['qty'])) {
                throw ValidationException::withMessages([
                    'items' => "Stok {$v->product->name} ({$v->size}) tidak cukup, tersisa {$v->stock}.",
                ]);
            }
        }

        return $lines;
    }

    /** Hitung Subtotal − Diskon + Ongkir. Voucher tidak valid → ValidationException. */
    public function totals(array $lines, ?string $voucherCode): array
    {
        $subtotal = (int) collect($lines)->sum(fn ($l) => $l['variant']->unitPrice() * $l['qty']);

        $voucher = null;
        $discount = 0;
        if ($voucherCode !== null && $voucherCode !== '') {
            $voucher = Voucher::where('code', strtoupper(trim($voucherCode)))->first();
            if (! $voucher || ! $voucher->isUsable($subtotal)) {
                throw ValidationException::withMessages(['voucher_code' => $this->voucherError($voucher, $subtotal)]);
            }
            $discount = $voucher->discountFor($subtotal);
        }

        $shipping = $this->shippingCost($subtotal);

        return [
            'voucher' => $voucher,
            'subtotal' => $subtotal,
            'discount_total' => $discount,
            'shipping_cost' => $shipping,
            'grand_total' => $subtotal - $discount + $shipping,
        ];
    }

    public function shippingCost(int $subtotal): int
    {
        $flat = (int) Setting::get('shipping_flat_cost', '20000');
        $freeMin = (int) Setting::get('free_shipping_min', '500000');

        return ($freeMin > 0 && $subtotal >= $freeMin) ? 0 : $flat;
    }

    private function voucherError(?Voucher $v, int $subtotal): string
    {
        if (! $v) {
            return 'Kode voucher tidak ditemukan.';
        }
        if ($v->is_active && $v->remainingQuota() > 0 && $subtotal < $v->min_subtotal) {
            return 'Belanja minimal Rp '.number_format($v->min_subtotal, 0, ',', '.').' untuk voucher ini.';
        }

        return 'Voucher tidak dapat digunakan (kedaluwarsa atau kuota habis).';
    }

    public function placeOrder(User $user, Address $address, ?array $buyNow, ?string $voucherCode): Order
    {
        $fromCart = $buyNow === null;

        return DB::transaction(function () use ($user, $address, $buyNow, $voucherCode, $fromCart) {
            // Baris dibangun di dalam transaksi agar stok & voucher dicek terhadap data terbaru.
            $lines = $this->lines($user, $buyNow);
            $t = $this->totals($lines, $voucherCode);

            $invoice = $this->nextInvoiceNumber();
            $hours = (int) Setting::get('order_expiry_hours', '24');
            $expires = now()->addHours($hours);

            $order = Order::create([
                'order_number' => $invoice,
                'user_id' => $user->id,
                'voucher_id' => $t['voucher']?->id,
                'recipient_name' => $address->recipient_name,
                'phone' => $address->phone,
                'shipping_address' => $address->toSnapshot(),
                'subtotal' => $t['subtotal'],
                'shipping_cost' => $t['shipping_cost'],
                'discount_total' => $t['discount_total'],
                'grand_total' => $t['grand_total'],
                'status' => OrderStatus::PendingPayment,
                'expires_at' => $expires,
            ]);

            foreach ($lines as $l) {
                $v = $l['variant'];
                $v->decrementStock($l['qty']);
                $image = $v->product->images()->orderByDesc('is_primary')->orderBy('sort_order')->first();
                $order->items()->create([
                    'product_id' => $v->product_id,
                    'product_variant_id' => $v->id,
                    'product_name' => $v->product->name,
                    'size' => $v->size,
                    'color' => trim(($v->color_code ? $v->color_code.' ' : '').$v->color_name),
                    'image_path' => $image?->path,
                    'unit_price' => $v->unitPrice(),
                    'unit_cost' => $v->product->cost_price,
                    'quantity' => $l['qty'],
                    'line_total' => $v->unitPrice() * $l['qty'],
                ]);
            }

            $t['voucher']?->incrementUsage();

            $order->payment()->create([
                'invoice_number' => $invoice,
                'method' => 'virtual_account',
                'channel' => 'C.Dreams VA',
                'va_number' => $this->newVaNumber(),
                'status' => PaymentStatus::Pending,
                'amount' => $t['grand_total'],
                'expires_at' => $expires,
            ]);

            $order->statusLogs()->create([
                'status' => OrderStatus::PendingPayment,
                'note' => 'Pesanan dibuat, menunggu pembayaran.',
                'created_by' => $user->id,
            ]);

            if ($fromCart) {
                Cart::where('user_id', $user->id)->first()?->items()->where('is_selected', true)->delete();
            }

            return $order->load(['items', 'payment', 'statusLogs', 'voucher']);
        });
    }

    /** Batalkan/kedaluwarsakan pesanan pending: stok & voucher dikembalikan. */
    public function release(Order $order, OrderStatus $to, string $note, ?User $actor = null): void
    {
        DB::transaction(function () use ($order, $to, $note, $actor) {
            $order->transitionTo($to, $note, $actor);

            foreach ($order->items()->with('productVariant')->get() as $item) {
                $item->productVariant?->incrementStock($item->quantity);
            }
            $order->voucher?->decrementUsage();

            $payment = $order->payment;
            if ($payment && $payment->status === PaymentStatus::Pending) {
                $to === OrderStatus::Expired ? $payment->markExpired() : $payment->markFailed($note);
            }
        });
    }

    /** Simulasi pembayaran VA (khusus demo). */
    public function simulatePayment(Order $order, bool $success): void
    {
        if ($order->status !== OrderStatus::PendingPayment) {
            throw ValidationException::withMessages(['order' => 'Pesanan ini tidak menunggu pembayaran.']);
        }

        if ($order->isExpired()) {
            $this->release($order, OrderStatus::Expired, 'Batas waktu pembayaran habis.');
            throw ValidationException::withMessages(['order' => 'Batas waktu pembayaran sudah habis.']);
        }

        if ($success) {
            DB::transaction(function () use ($order) {
                $order->payment->markPaid();
                $order->transitionTo(OrderStatus::Paid, 'Pembayaran VA diterima.');
            });
        } else {
            $this->release($order, OrderStatus::Cancelled, 'Pembayaran gagal.');
        }
    }

    public function nextInvoiceNumber(): string
    {
        $prefix = Setting::get('invoice_prefix', 'INV').'-'.now()->format('ymd').'-';
        $last = Order::where('order_number', 'like', $prefix.'%')->orderByDesc('order_number')->value('order_number');
        $n = $last ? ((int) substr($last, -5)) + 1 : 1;

        return $prefix.str_pad((string) $n, 5, '0', STR_PAD_LEFT);
    }

    private function newVaNumber(): string
    {
        do {
            $va = '88'.str_pad((string) random_int(0, 99999999999), 11, '0', STR_PAD_LEFT);
        } while (\App\Models\Payment::where('va_number', $va)->exists());

        return $va;
    }
}
