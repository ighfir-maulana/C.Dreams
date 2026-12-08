<?php

namespace App\Notifications;

use App\Models\Order;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/** Email status pesanan ke pembeli (bahasa mengikuti kolom users.locale). */
class OrderStatusNotification extends Notification
{
    public function __construct(private Order $order) {}

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $id = ($notifiable->locale ?? 'id') !== 'en';
        $status = $this->order->status->value;
        $t = [
            'paid' => [$id ? 'Pembayaran diterima' : 'Payment received', $id ? 'Terima kasih, pembayaran pesananmu sudah kami terima.' : 'Thanks, we have received your payment.'],
            'processing' => [$id ? 'Pesanan diproses' : 'Order is being processed', $id ? 'Pesananmu sedang kami siapkan.' : 'We are preparing your order.'],
            'shipped' => [$id ? 'Pesanan dikirim' : 'Order shipped', $id ? 'Pesananmu sudah dikirim.' : 'Your order is on its way.'],
            'completed' => [$id ? 'Pesanan selesai' : 'Order completed', $id ? 'Pesananmu sudah selesai. Terima kasih sudah belanja!' : 'Your order is complete. Thanks for shopping!'],
            'cancelled' => [$id ? 'Pesanan dibatalkan' : 'Order cancelled', $id ? 'Pesananmu dibatalkan.' : 'Your order was cancelled.'],
            'expired' => [$id ? 'Pesanan kedaluwarsa' : 'Order expired', $id ? 'Batas waktu pembayaran habis, pesanan dibatalkan otomatis.' : 'Payment time ran out, the order was cancelled.'],
        ][$status] ?? [$status, ''];

        $mail = (new MailMessage)
            ->subject("[C.Dreams] {$t[0]} · {$this->order->invoice}")
            ->greeting($id ? "Halo {$notifiable->name}," : "Hi {$notifiable->name},")
            ->line($t[1])
            ->line(($id ? 'Invoice: ' : 'Invoice: ').$this->order->invoice);

        if ($status === 'shipped' && $this->order->tracking_number) {
            $mail->line(($id ? 'Nomor resi: ' : 'Tracking number: ').$this->order->tracking_number);
        }

        return $mail->action($id ? 'Lacak pesanan' : 'Track order', url('/account/orders'));
    }
}
