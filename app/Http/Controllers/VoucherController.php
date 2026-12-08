<?php

namespace App\Http\Controllers;

use App\Models\Voucher;

class VoucherController extends Controller
{
    /** Daftar voucher aktif untuk halaman Voucher di footer. */
    public function publicIndex()
    {
        $now = now();
        $rows = Voucher::where('is_active', true)
            ->where(fn ($q) => $q->whereNull('starts_at')->orWhere('starts_at', '<=', $now))
            ->where(fn ($q) => $q->whereNull('ends_at')->orWhere('ends_at', '>=', $now))
            ->get()->filter(fn ($v) => $v->remainingQuota() > 0)->values();

        return response()->json(['data' => $rows->map(fn ($v) => [
            'code' => $v->code,
            'description' => $v->description,
            'type' => $v->type->value,
            'value' => $v->value,
            'min_subtotal' => $v->min_subtotal,
            'max_discount' => $v->max_discount,
            'ends_at' => $v->ends_at?->toIso8601String(),
        ])]);
    }
}
