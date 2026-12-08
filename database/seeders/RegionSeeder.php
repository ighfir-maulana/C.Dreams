<?php

namespace Database\Seeders;

use App\Models\City;
use App\Models\District;
use App\Models\Province;
use Illuminate\Database\Seeder;

/**
 * Wilayah CONTOH (kode mengikuti pola BPS) agar form alamat bisa dicoba.
 * Untuk produksi, ganti dengan dataset wilayah Indonesia lengkap.
 */
class RegionSeeder extends Seeder
{
    public function run(): void
    {
        $data = [
            ['35', 'Jawa Timur', [
                ['3578', 'kota', 'Surabaya', ['Gubeng', 'Tegalsari', 'Sukolilo', 'Wonokromo', 'Rungkut']],
                ['3515', 'kabupaten', 'Sidoarjo', ['Sidoarjo', 'Waru', 'Gedangan', 'Buduran']],
                ['3573', 'kota', 'Malang', ['Klojen', 'Lowokwaru', 'Blimbing']],
            ]],
            ['31', 'DKI Jakarta', [
                ['3171', 'kota', 'Jakarta Selatan', ['Kebayoran Baru', 'Tebet', 'Pancoran']],
                ['3173', 'kota', 'Jakarta Pusat', ['Menteng', 'Gambir', 'Tanah Abang']],
            ]],
            ['32', 'Jawa Barat', [
                ['3273', 'kota', 'Bandung', ['Coblong', 'Lengkong', 'Sukajadi']],
            ]],
        ];

        foreach ($data as [$code, $name, $cities]) {
            $province = Province::updateOrCreate(['code' => $code], ['name' => $name]);

            foreach ($cities as [$cityCode, $type, $cityName, $districts]) {
                $city = City::updateOrCreate(
                    ['code' => $cityCode],
                    ['province_id' => $province->id, 'type' => $type, 'name' => $cityName]
                );

                foreach ($districts as $i => $districtName) {
                    District::updateOrCreate(
                        ['code' => $cityCode.str_pad((string) ($i + 1), 2, '0', STR_PAD_LEFT)],
                        ['city_id' => $city->id, 'name' => $districtName]
                    );
                }
            }
        }
    }
}
