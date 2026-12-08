<?php

namespace Database\Seeders;

use App\Enums\VoucherType;
use App\Models\Faq;
use App\Models\Voucher;
use Illuminate\Database\Seeder;

class VoucherFaqSeeder extends Seeder
{
    public function run(): void
    {
        Voucher::updateOrCreate(['code' => 'WELCOME10'], [
            'description' => 'Diskon 10% pembelian pertama (maks. Rp 30.000)',
            'type' => VoucherType::Percent, 'value' => 10,
            'min_subtotal' => 100000, 'max_discount' => 30000, 'quota' => 100, 'is_active' => true,
        ]);
        Voucher::updateOrCreate(['code' => 'HEMAT20K'], [
            'description' => 'Potongan Rp 20.000 untuk belanja min. Rp 200.000',
            'type' => VoucherType::Fixed, 'value' => 20000,
            'min_subtotal' => 200000, 'quota' => 50, 'is_active' => true,
        ]);

        $faqs = [
            ['Bagaimana cara membayar?', 'Pembayaran memakai Virtual Account. Selesaikan sebelum batas waktu yang tertera.', 'How do I pay?', 'Payment uses a Virtual Account. Complete it before the deadline shown.'],
            ['Berapa lama batas pembayaran?', 'Pesanan kedaluwarsa otomatis jika belum dibayar dalam batas waktu yang ditentukan.', 'How long do I have to pay?', 'Orders expire automatically if not paid within the set time limit.'],
            ['Bagaimana melacak pesanan?', 'Buka menu Track Orders dan masukkan nomor invoice Anda.', 'How do I track my order?', 'Open Track Orders and enter your invoice number.'],
        ];
        foreach ($faqs as $i => [$q, $a, $qe, $ae]) {
            Faq::updateOrCreate(['question' => $q], ['answer' => $a, 'question_en' => $qe, 'answer_en' => $ae, 'sort_order' => $i, 'is_active' => true]);
        }
    }
}
