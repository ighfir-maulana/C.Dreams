<?php

namespace Database\Seeders;

use App\Enums\OrderStatus;
use App\Models\Order;
use App\Models\Payment;
use App\Models\ProductVariant;
use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Data contoh untuk demo: 3 akun pembeli + ±120 pesanan selama 120 hari terakhir,
 * supaya grafik dan kartu di dashboard admin terisi. Aman dijalankan ulang:
 * pesanan demo lama (nomor "DEMO-...") dihapus lalu dibuat lagi. Stok produk tidak diubah.
 *
 * php artisan db:seed --class=DemoOrderSeeder
 */
class DemoOrderSeeder extends Seeder
{
    public const PASSWORD = 'password123';

    public const CUSTOMERS = [
        ['name' => 'Budi Santoso', 'email' => 'budi@example.com', 'phone' => '081211110001', 'city' => 'Surabaya'],
        ['name' => 'Siti Rahma', 'email' => 'siti@example.com', 'phone' => '081211110002', 'city' => 'Sidoarjo'],
        ['name' => 'Andi Pratama', 'email' => 'andi@example.com', 'phone' => '081211110003', 'city' => 'Malang'],
    ];

    public function run(): void
    {
        $variants = ProductVariant::with('product')->whereHas('product')->get();
        if ($variants->isEmpty()) {
            $this->command?->warn('Tidak ada produk: jalankan seeder produk dulu.');

            return;
        }

        mt_srand(2026); // hasil selalu sama setiap dijalankan
        $roleId = Role::where('slug', 'pembeli')->value('id');
        $customers = collect(self::CUSTOMERS)->map(function ($c, $i) use ($roleId) {
            $user = User::updateOrCreate(['email' => $c['email']], [
                'name' => $c['name'], 'phone' => $c['phone'], 'password' => self::PASSWORD, 'role_id' => $roleId,
            ]);
            $user->forceFill(['created_at' => now()->subDays(130 - $i * 40)])->save();

            return $user->setAttribute('city', $c['city']);
        });

        DB::transaction(function () use ($variants, $customers) {
            $old = Order::where('order_number', 'like', 'DEMO-%')->pluck('id');
            Payment::whereIn('order_id', $old)->delete();
            Order::whereIn('id', $old)->delete(); // item & log ikut terhapus (cascade)

            $n = 0;
            for ($day = 119; $day >= 0; $day--) {
                $date = now()->subDays($day);
                // Lebih ramai di akhir pekan dan makin ramai mendekati hari ini
                $perDay = mt_rand(0, 1) + ($date->isWeekend() ? 1 : 0) + ($day < 45 ? mt_rand(0, 1) : 0);
                for ($k = 0; $k < $perDay; $k++) {
                    $this->makeOrder(++$n, $date->copy()->setTime(mt_rand(8, 22), mt_rand(0, 59)), $day, $variants, $customers->random());
                }
            }
            $this->command?->info("{$n} pesanan demo dibuat.");
        });
    }

    private function makeOrder(int $n, Carbon $at, int $age, $variants, User $user): void
    {
        $status = $this->pickStatus($age);
        $lines = $variants->random(mt_rand(1, min(3, $variants->count())));
        $items = $lines->map(function (ProductVariant $v) {
            $price = $v->price_override ?? $v->product->sale_price ?? $v->product->price;
            $qty = mt_rand(1, 4) === 1 ? 2 : 1;

            return [
                'product_id' => $v->product_id, 'product_variant_id' => $v->id,
                'product_name' => $v->product->name, 'size' => $v->size, 'color' => $v->color_name,
                'image_path' => null, 'unit_price' => $price, 'unit_cost' => (int) $v->product->cost_price,
                'quantity' => $qty, 'line_total' => $price * $qty,
            ];
        });

        $subtotal = $items->sum('line_total');
        $shipping = $subtotal >= 500000 ? 0 : 20000;
        $paid = ! in_array($status, [OrderStatus::PendingPayment, OrderStatus::Expired], true)
            && ! ($status === OrderStatus::Cancelled && mt_rand(0, 1));
        $paidAt = $paid ? $at->copy()->addMinutes(mt_rand(5, 180)) : null;
        $shippedAt = in_array($status, [OrderStatus::Shipped, OrderStatus::Completed], true) ? $paidAt->copy()->addDay() : null;

        $order = new Order([
            'order_number' => sprintf('DEMO-%s-%04d', $at->format('ymd'), $n),
            'user_id' => $user->id,
            'recipient_name' => $user->name,
            'phone' => $user->phone,
            'shipping_address' => "Jl. Contoh No. {$n}, {$user->city}, Jawa Timur",
            'subtotal' => $subtotal,
            'shipping_cost' => $shipping,
            'discount_total' => 0,
            'grand_total' => $subtotal + $shipping,
            'status' => $status,
            'expires_at' => $at->copy()->addHours(24),
            'paid_at' => $paidAt,
            'shipped_at' => $shippedAt,
            'tracking_number' => $shippedAt ? 'JNE'.str_pad((string) (10000000 + $n), 10, '0', STR_PAD_LEFT) : null,
        ]);
        $order->created_at = $at;
        $order->updated_at = $shippedAt ?? $paidAt ?? $at;
        $order->save();
        $order->items()->createMany($items->all());

        $order->statusLogs()->create(['status' => OrderStatus::PendingPayment, 'note' => 'Demo', 'created_at' => $at]);
        if ($status !== OrderStatus::PendingPayment) {
            $order->statusLogs()->create(['status' => $status, 'note' => 'Demo', 'created_at' => $order->updated_at]);
        }

        Payment::create([
            'order_id' => $order->id,
            'invoice_number' => 'INV-'.$order->order_number,
            'method' => 'bank_transfer',
            'channel' => ['bca', 'bni', 'mandiri'][mt_rand(0, 2)],
            'status' => $paid ? 'paid' : ($status === OrderStatus::PendingPayment ? 'pending' : 'expired'),
            'amount' => $order->grand_total,
            'expires_at' => $order->expires_at,
            'paid_at' => $paidAt,
        ]);
    }

    /** Pesanan lama kebanyakan selesai; pesanan beberapa hari terakhir masih berjalan. */
    private function pickStatus(int $age): OrderStatus
    {
        $r = mt_rand(1, 100);
        if ($age <= 1) {
            return $r <= 40 ? OrderStatus::PendingPayment : ($r <= 75 ? OrderStatus::Paid : OrderStatus::Processing);
        }
        if ($age <= 6) {
            return $r <= 30 ? OrderStatus::Processing : ($r <= 80 ? OrderStatus::Shipped : OrderStatus::Completed);
        }

        return $r <= 80 ? OrderStatus::Completed : ($r <= 90 ? OrderStatus::Cancelled : OrderStatus::Expired);
    }
}
