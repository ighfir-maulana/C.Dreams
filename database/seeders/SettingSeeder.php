<?php

namespace Database\Seeders;

use App\Models\Setting;
use Illuminate\Database\Seeder;

class SettingSeeder extends Seeder
{
    public function run(): void
    {
        // Nilai awal; bisa diubah admin lewat halaman Settings (nanti).
        $defaults = [
            'shipping_flat_cost'   => '20000',   // ongkir flat (Rp)
            'free_shipping_min'    => '500000',  // subtotal minimal gratis ongkir (Rp), 0 = nonaktif
            'order_expiry_hours'   => '24',      // batas bayar sejak pesanan dibuat
            'invoice_prefix'       => 'INV',
        ];

        foreach ($defaults as $key => $value) {
            Setting::firstOrCreate(['key' => $key], ['value' => $value]);
        }
    }
}
