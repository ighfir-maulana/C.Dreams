<?php

return [
    // Simulasi bayar VA untuk demo. WAJIB false di produksi sungguhan (tanpa payment gateway).
    'payment_simulation' => (bool) env('PAYMENT_SIMULATION', env('APP_ENV', 'production') !== 'production'),
];
