<?php

namespace App\Http\Controllers;

use App\Http\Resources\OrderResource;
use App\Models\Order;
use Illuminate\Http\Request;

class TrackOrderController extends Controller
{
    /** Publik: hanya info non-pribadi (tanpa alamat, telepon, VA). */
    public function show(Request $request)
    {
        $data = $request->validate(['invoice' => 'required|string|max:40']);
        $order = Order::where('order_number', strtoupper(trim($data['invoice'])))
            ->with(['items', 'statusLogs', 'voucher'])->first();

        if (! $order) {
            return response()->json(['message' => 'Nomor invoice tidak ditemukan.'], 404);
        }

        return new OrderResource($order, true);
    }
}
