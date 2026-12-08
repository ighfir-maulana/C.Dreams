<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->unsignedInteger('cost_price')->default(0)->after('sale_price'); // harga modal
        });
        Schema::table('order_items', function (Blueprint $table) {
            $table->unsignedInteger('unit_cost')->default(0)->after('unit_price'); // snapshot modal saat dibeli
        });
    }

    public function down(): void
    {
        Schema::table('order_items', fn (Blueprint $t) => $t->dropColumn('unit_cost'));
        Schema::table('products', fn (Blueprint $t) => $t->dropColumn('cost_price'));
    }
};
