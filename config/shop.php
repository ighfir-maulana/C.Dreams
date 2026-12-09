<?php

return [
    // Simulasi bayar VA untuk demo. WAJIB false di produksi sungguhan (tanpa payment gateway).
    'payment_simulation' => (bool) env('PAYMENT_SIMULATION', env('APP_ENV', 'production') !== 'production'),

    // Video Style Hits: dikompres ke mp4 H.264 tanpa audio lewat ffmpeg (antrean queue).
    'video' => [
        'ffmpeg' => env('FFMPEG_BIN', 'ffmpeg'),
        'max_upload_kb' => (int) env('VIDEO_MAX_UPLOAD_KB', 102400), // 100 MB file mentah
        'max_seconds' => (int) env('VIDEO_MAX_SECONDS', 15),         // dipotong bila lebih panjang
        'max_height' => (int) env('VIDEO_MAX_HEIGHT', 720),
        'crf' => (int) env('VIDEO_CRF', 26),                         // makin besar makin kecil/kasar
    ],
];
