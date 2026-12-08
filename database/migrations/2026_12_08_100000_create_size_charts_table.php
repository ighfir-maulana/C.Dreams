<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Size chart dipakai bersama oleh banyak produk (hoodie, tee, pants, ring, necklace).
        // columns = judul kolom, rows = data baris. Keduanya JSON agar bentuk tabel fleksibel per jenis.
        Schema::create('size_charts', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->string('slug')->unique();      // hoodie, tee, pants, ring, necklace
            $table->string('name');
            $table->string('unit', 10)->default('cm');
            $table->json('columns');               // ["Size","Length","Width"]
            $table->json('rows');                  // [["S",66,66],["M",68,68]]
            $table->text('note')->nullable();
            $table->timestamps();
        });

        Schema::table('products', function (Blueprint $table) {
            $table->foreignId('size_chart_id')->nullable()->after('category_id')
                ->constrained('size_charts')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->dropConstrainedForeignId('size_chart_id');
        });
        Schema::dropIfExists('size_charts');
    }
};
