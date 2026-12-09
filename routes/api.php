<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\RoleController;
use App\Http\Controllers\ProvinceController;
use App\Http\Controllers\CityController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\CategoryController;
use App\Http\Controllers\SizeChartController;
use App\Http\Controllers\AccountController;
use App\Http\Controllers\AddressController;
use App\Http\Controllers\CartController;
use App\Http\Controllers\LikeController;
use App\Http\Controllers\RegionController;
use App\Http\Controllers\WishlistController;
use App\Http\Controllers\CheckoutController;
use App\Http\Controllers\OrderController;
use App\Http\Controllers\VoucherController;
use App\Http\Controllers\FaqController;
use App\Http\Controllers\TrackOrderController;

Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:20,1');
Route::post('/forgot-password', [AuthController::class, 'forgotPassword'])->middleware('throttle:5,1');
Route::post('/reset-password', [AuthController::class, 'resetPassword'])->middleware('throttle:10,1');
Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:10,1');

// Katalog publik (tanpa login)
Route::get('/products', [ProductController::class, 'index']);
Route::get('/products/{slug}', [ProductController::class, 'show']);
Route::get('/categories', [CategoryController::class, 'index']);
Route::get('/size-charts/{slug}', [SizeChartController::class, 'show']);

// Data wilayah publik (dropdown alamat)
Route::get('/regions/provinces', [RegionController::class, 'provinces']);
Route::get('/regions/cities', [RegionController::class, 'cities']);
Route::get('/regions/districts', [RegionController::class, 'districts']);

// Halaman footer publik
Route::get('/faqs', [FaqController::class, 'index']);
Route::get('/collections', [\App\Http\Controllers\CollectionController::class, 'index']);
Route::get('/collections/{slug}', [\App\Http\Controllers\CollectionController::class, 'show']);
Route::get('/vouchers/public', [VoucherController::class, 'publicIndex']);
Route::get('/track-order', [TrackOrderController::class, 'show'])->middleware('throttle:30,1');

Route::middleware('auth:api')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::post('/refresh', [AuthController::class, 'refresh']);
    
    // Area pembeli: semua user yang login, data selalu dibatasi ke pemiliknya.
    Route::patch('/account', [AccountController::class, 'update']);
    Route::post('/account/password', [AccountController::class, 'password']);

    Route::apiResource('addresses', AddressController::class)->only(['index', 'store']);
    Route::put('/addresses/{uuid}', [AddressController::class, 'update']);
    Route::delete('/addresses/{uuid}', [AddressController::class, 'destroy']);
    Route::post('/addresses/{uuid}/default', [AddressController::class, 'makeDefault']);

    Route::get('/cart', [CartController::class, 'show']);
    Route::delete('/cart', [CartController::class, 'clear']);
    Route::post('/cart/items', [CartController::class, 'add']);
    Route::patch('/cart/items/{uuid}', [CartController::class, 'update']);
    Route::delete('/cart/items/{uuid}', [CartController::class, 'destroy']);
    Route::post('/cart/items/{uuid}/move-to-wishlist', [CartController::class, 'moveToWishlist']);

    Route::get('/likes', [LikeController::class, 'index']);
    Route::post('/likes/{slug}/toggle', [LikeController::class, 'toggle']);

    Route::get('/wishlist', [WishlistController::class, 'index']);
    Route::post('/wishlist', [WishlistController::class, 'store']);
    Route::delete('/wishlist/{variantUuid}', [WishlistController::class, 'destroy']);

    Route::post('/checkout/preview', [CheckoutController::class, 'preview']);
    Route::post('/checkout', [CheckoutController::class, 'store'])->middleware('throttle:20,1');
    Route::get('/orders', [OrderController::class, 'index']);
    Route::get('/orders/{uuid}', [OrderController::class, 'show']);
    Route::post('/orders/{uuid}/pay-simulate', [OrderController::class, 'simulate']);
    Route::post('/orders/{uuid}/cancel', [OrderController::class, 'cancel']);
    Route::get('/payments/{invoice}', [OrderController::class, 'byInvoice']);

    // Area admin: hanya superadmin & admin. Pembeli akan mendapat group sendiri.
    Route::middleware('role:superadmin,admin')->group(function () {
        Route::get('/roles', [RoleController::class, 'index']);
        Route::apiResource('users', UserController::class);
        Route::apiResource('provinces', ProvinceController::class);
        Route::apiResource('cities', CityController::class);

        Route::prefix('admin')->name('admin.')->group(function () {
            Route::get('/dashboard/summary', [\App\Http\Controllers\Admin\DashboardController::class, 'summary']);

            Route::get('/categories/options', [\App\Http\Controllers\Admin\CategoryController::class, 'options']);
            Route::apiResource('categories', \App\Http\Controllers\Admin\CategoryController::class)->except('show');

            Route::get('/products/options', [\App\Http\Controllers\Admin\ProductController::class, 'options']);
            Route::apiResource('products', \App\Http\Controllers\Admin\ProductController::class);
            Route::post('/products/{product}/images', [\App\Http\Controllers\Admin\ProductController::class, 'uploadImages']);
            Route::post('/products/{product}/images/{image}/primary', [\App\Http\Controllers\Admin\ProductController::class, 'setPrimaryImage']);
            Route::delete('/products/{product}/images/{image}', [\App\Http\Controllers\Admin\ProductController::class, 'deleteImage']);

            $c = \App\Http\Controllers\Admin\ContentController::class;
            Route::get('/vouchers', [$c, 'vouchers']);
            Route::post('/vouchers', [$c, 'storeVoucher']);
            Route::put('/vouchers/{voucher}', [$c, 'updateVoucher']);
            Route::delete('/vouchers/{voucher}', [$c, 'destroyVoucher']);
            Route::get('/size-charts', [$c, 'sizeCharts']);
            Route::post('/size-charts', [$c, 'storeSizeChart']);
            Route::put('/size-charts/{sizeChart}', [$c, 'updateSizeChart']);
            Route::delete('/size-charts/{sizeChart}', [$c, 'destroySizeChart']);
            Route::get('/faqs', [$c, 'faqs']);
            Route::post('/faqs', [$c, 'storeFaq']);
            Route::put('/faqs/{faq}', [$c, 'updateFaq']);
            Route::delete('/faqs/{faq}', [$c, 'destroyFaq']);
            Route::get('/settings', [$c, 'settings']);
            Route::put('/settings', [$c, 'updateSettings']);

            $r = \App\Http\Controllers\Admin\RegionController::class;
            Route::get('/districts', [$r, 'districts']);
            Route::post('/districts', [$r, 'storeDistrict']);
            Route::put('/districts/{district}', [$r, 'updateDistrict']);
            Route::delete('/districts/{district}', [$r, 'destroyDistrict']);
            Route::get('/villages', [$r, 'villages']);
            Route::post('/villages', [$r, 'storeVillage']);
            Route::put('/villages/{village}', [$r, 'updateVillage']);
            Route::delete('/villages/{village}', [$r, 'destroyVillage']);

            $k = \App\Http\Controllers\Admin\CollectionAdminController::class;
            Route::get('/collections/options', [$k, 'options']);
            Route::get('/collections', [$k, 'index']);
            Route::post('/collections', [$k, 'store']);
            Route::put('/collections/{collection}', [$k, 'update']);
            Route::delete('/collections/{collection}', [$k, 'destroy']);
            Route::post('/collections/{collection}/cover', [$k, 'cover']);
            Route::get('/style-hints', [$k, 'hints']);
            Route::post('/style-hints', [$k, 'storeHint']);
            Route::put('/style-hints/{styleHint}', [$k, 'updateHint']);
            Route::delete('/style-hints/{styleHint}', [$k, 'destroyHint']);
            Route::post('/style-hints/{styleHint}/cover', [$k, 'hintCover']);
            Route::post('/style-hints/{styleHint}/video', [$k, 'hintVideo']);
            Route::get('/style-hints/{styleHint}/video', [$k, 'hintVideoStatus']);
            Route::delete('/style-hints/{styleHint}/video', [$k, 'hintVideoDelete']);

            Route::get('/orders', [\App\Http\Controllers\Admin\OrderController::class, 'index']);
            Route::get('/orders/export', [\App\Http\Controllers\Admin\OrderController::class, 'export']);
            Route::get('/dashboard/export', [\App\Http\Controllers\Admin\DashboardController::class, 'export']);
            Route::get('/orders/{uuid}', [\App\Http\Controllers\Admin\OrderController::class, 'show']);
            Route::post('/orders/{uuid}/transition', [\App\Http\Controllers\Admin\OrderController::class, 'transition']);
        });
    });
});