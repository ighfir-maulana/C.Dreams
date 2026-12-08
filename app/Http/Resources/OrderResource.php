<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

class OrderResource extends JsonResource
{
    /** @param bool $public true = tanpa data pribadi (untuk Track Orders tanpa login) */
    public function __construct($resource, private bool $public = false)
    {
        parent::__construct($resource);
    }

    public function toArray(Request $request): array
    {
        $o = $this->resource;
        $p = $o->payment;

        $data = [
            'uuid' => $o->uuid,
            'invoice' => $o->order_number,
            'status' => $o->status->value,
            'subtotal' => $o->subtotal,
            'discount_total' => $o->discount_total,
            'shipping_cost' => $o->shipping_cost,
            'grand_total' => $o->grand_total,
            'voucher_code' => $o->voucher?->code,
            'tracking_number' => $o->tracking_number,
            'expires_at' => $o->expires_at?->toIso8601String(),
            'paid_at' => $o->paid_at?->toIso8601String(),
            'created_at' => $o->created_at?->toIso8601String(),
            'items' => $o->items->map(fn ($i) => [
                'product_name' => $i->product_name,
                'size' => $i->size,
                'color' => $i->color,
                'unit_price' => $i->unit_price,
                'quantity' => $i->quantity,
                'line_total' => $i->line_total,
                'image_url' => $i->image_path ? \App\Models\ProductImage::publicUrl($i->image_path) : null,
            ])->values(),
            'timeline' => $o->statusLogs->sortBy('id')->map(fn ($l) => [
                'status' => $l->status->value,
                'note' => $l->note,
                'at' => $l->created_at?->toIso8601String(),
            ])->values(),
        ];

        if (! $this->public) {
            $data += [
                'recipient_name' => $o->recipient_name,
                'phone' => $o->phone,
                'email' => $o->user?->email,
                'shipping_address' => $o->shipping_address,
                'payment' => $p ? [
                    'method' => $p->method,
                    'channel' => $p->channel,
                    'va_number' => $p->va_number,
                    'status' => $p->status->value,
                    'amount' => $p->amount,
                    'expires_at' => $p->expires_at?->toIso8601String(),
                    'paid_at' => $p->paid_at?->toIso8601String(),
                    'failure_reason' => $p->failure_reason,
                    'simulation_enabled' => (bool) config('shop.payment_simulation'),
                ] : null,
            ];
        }

        return $data;
    }
}
