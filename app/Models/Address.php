<?php

namespace App\Models;

use App\Models\Concerns\HasPublicUuid;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Address extends Model
{
    use HasPublicUuid;

    protected $fillable = [
        'user_id', 'province_id', 'city_id', 'district_id', 'village_id',
        'label', 'recipient_name', 'phone', 'street', 'postal_code', 'is_default',
    ];

    protected function casts(): array
    {
        return ['is_default' => 'boolean'];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function province(): BelongsTo
    {
        return $this->belongsTo(Province::class);
    }

    public function city(): BelongsTo
    {
        return $this->belongsTo(City::class);
    }

    public function district(): BelongsTo
    {
        return $this->belongsTo(District::class);
    }

    public function village(): BelongsTo
    {
        return $this->belongsTo(Village::class);
    }

    /** Jadikan alamat utama; alamat lain milik user yang sama otomatis bukan utama. */
    public function makeDefault(): void
    {
        static::query()->where('user_id', $this->user_id)->where('id', '!=', $this->id)->update(['is_default' => false]);
        $this->update(['is_default' => true]);
    }

    /** Teks tunggal untuk disalin ke orders.shipping_address (snapshot). */
    public function toSnapshot(): string
    {
        $this->loadMissing(['district', 'city', 'province']);

        return collect([
            $this->street,
            $this->village?->full_name,
            $this->district?->name,
            $this->city?->full_name,
            $this->province?->name,
            $this->postal_code,
        ])->filter()->implode(', ');
    }
}
