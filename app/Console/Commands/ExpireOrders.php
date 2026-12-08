<?php

namespace App\Console\Commands;

use App\Enums\OrderStatus;
use App\Models\Order;
use App\Services\CheckoutService;
use Illuminate\Console\Command;

class ExpireOrders extends Command
{
    protected $signature = 'orders:expire';

    protected $description = 'Kedaluwarsakan pesanan yang melewati batas bayar dan kembalikan stok/voucher';

    public function handle(CheckoutService $checkout): int
    {
        $count = 0;
        Order::where('status', OrderStatus::PendingPayment->value)->where('expires_at', '<=', now())
            ->each(function (Order $o) use ($checkout, &$count) {
                $checkout->release($o, OrderStatus::Expired, 'Batas waktu pembayaran habis.');
                $count++;
            });

        $this->info("{$count} pesanan dikedaluwarsakan.");

        return self::SUCCESS;
    }
}
