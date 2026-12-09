<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /** Video hanya disimpan sebagai path di disk (bukan di database). Status memantau proses kompres. */
    public function up(): void
    {
        Schema::table('style_hints', function (Blueprint $table) {
            $table->string('video_path')->nullable()->after('cover_image');
            $table->string('video_poster')->nullable()->after('video_path');
            $table->string('video_status', 12)->nullable()->after('video_poster'); // pending|processing|ready|failed
            $table->string('video_error', 255)->nullable()->after('video_status');
        });
    }

    public function down(): void
    {
        Schema::table('style_hints', function (Blueprint $table) {
            $table->dropColumn(['video_path', 'video_poster', 'video_status', 'video_error']);
        });
    }
};
