<?php

namespace App\Http\Controllers;

use App\Http\Resources\OrderResource;
use App\Models\Address;
use App\Services\CheckoutService;
use Illuminate\Http\Request;

class CheckoutController extends Controller
{
    public function __construct(private CheckoutService $checkout) {}

    private function rules(): array
    {
        return [
            'voucher_code' => 'nullable|string|max:50',
            'buy_now' => 'nullable|array',
            'buy_now.variant_uuid' => 'required_with:buy_now|uuid',
            'buy_now.quantity' => 'nullable|integer|min:1|max:99',
        ];
    }

    private function itemsPayload(array $lines): array
    {
        return collect($lines)->map(fn ($l) => [
            'product_name' => $l['variant']->product->name,
            'size' => $l['variant']->size,
            'color' => trim(($l['variant']->color_code ? $l['variant']->color_code.' ' : '').$l['variant']->color_name),
            'unit_price' => $l['variant']->unitPrice(),
            'quantity' => $l['qty'],
            'line_total' => $l['variant']->unitPrice() * $l['qty'],
            'image_url' => ($img = $l['variant']->product->images()->orderByDesc('is_primary')->orderBy('sort_order')->first())
                ? $img->url() : null,
        ])->all();
    }

    public function preview(Request $request)
    {
        $data = $request->validate($this->rules());
        $lines = $this->checkout->lines($request->user('api'), $data['buy_now'] ?? null);
        $t = $this->checkout->totals($lines, $data['voucher_code'] ?? null);

        return response()->json(['data' => [
            'items' => $this->itemsPayload($lines),
            'subtotal' => $t['subtotal'],
            'discount_total' => $t['discount_total'],
            'shipping_cost' => $t['shipping_cost'],
            'grand_total' => $t['grand_total'],
            'voucher_code' => $t['voucher']?->code,
        ]]);
    }

    public function store(Request $request)
    {
        $data = $request->validate($this->rules() + ['address_uuid' => 'required|uuid']);
        $user = $request->user('api');

        $address = Address::where('uuid', $data['address_uuid'])->where('user_id', $user->id)->first();
        if (! $address) {
            return response()->json(['message' => 'Alamat pengiriman tidak ditemukan.'], 422);
        }

        $order = $this->checkout->placeOrder($user, $address, $data['buy_now'] ?? null, $data['voucher_code'] ?? null);

        return (new OrderResource($order))->response()->setStatusCode(201);
    }
}
