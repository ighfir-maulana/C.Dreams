<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Desain menampilkan warna sebagai "08 Dark Gray": kode + nama.
        Schema::table('product_variants', function (Blueprint $table) {
            $table->string('color_code', 10)->nullable()->after('color_name');
        });

        // Preferensi bahasa antarmuka (en | id).
        Schema::table('users', function (Blueprint $table) {
            $table->string('locale', 5)->default('id')->after('phone');
        });
    }

    public function down(): void
    {
        Schema::table('users', fn (Blueprint $t) => $t->dropColumn('locale'));
        Schema::table('product_variants', fn (Blueprint $t) => $t->dropColumn('color_code'));
    }
};
