<?php

namespace App\Jobs;

use App\Models\StyleHint;
use App\Support\ImageStore;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Process;
use RuntimeException;

/**
 * Mengompres video unggahan admin di belakang layar:
 *  - mp4 H.264, tinggi maks 720 px, tanpa audio, maks N detik, faststart (mulai diputar sebelum selesai diunduh)
 *  - poster webp dari satu frame
 * File mentah (disk private) dihapus setelah selesai. Hanya SATU proses ffmpeg dalam satu waktu per worker.
 */
class TranscodeStyleHintVideo implements ShouldQueue
{
    use Queueable;

    public int $tries = 1;
    public int $timeout = 600;

    public function __construct(public int $styleHintId, public string $source) {}

    public function handle(): void
    {
        $hint = StyleHint::find($this->styleHintId);
        $local = Storage::disk('local');
        if (! $hint || ! $local->exists($this->source)) {
            return;
        }

        $hint->update(['video_status' => 'processing', 'video_error' => null]);
        $cfg = config('shop.video');
        $in = $local->path($this->source);
        $name = 'styles/'.$hint->uuid.'-'.bin2hex(random_bytes(4));
        $public = Storage::disk('public');
        $public->makeDirectory('styles');
        $out = $public->path($name.'.mp4');
        $tmpPoster = sys_get_temp_dir().'/'.basename($name).'.png';

        try {
            $h = (int) $cfg['max_height'];
            $res = Process::timeout(540)->run([
                $cfg['ffmpeg'], '-y', '-hide_banner', '-loglevel', 'error', '-i', $in,
                '-t', (string) $cfg['max_seconds'], '-an',
                '-vf', "scale=-2:'min({$h},ih)',fps=30",
                '-c:v', 'libx264', '-preset', 'medium', '-crf', (string) $cfg['crf'], '-pix_fmt', 'yuv420p',
                '-movflags', '+faststart', $out,
            ]);
            if (! $res->successful() || ! is_file($out) || filesize($out) === 0) {
                throw new RuntimeException(trim($res->errorOutput()) ?: 'ffmpeg gagal.');
            }

            $poster = null;
            $p = Process::timeout(60)->run([$cfg['ffmpeg'], '-y', '-hide_banner', '-loglevel', 'error', '-ss', '0.5', '-i', $out, '-frames:v', '1', $tmpPoster]);
            if ($p->successful() && is_file($tmpPoster)) {
                $poster = $name.'-poster.webp';
                $public->put($poster, ImageStore::toWebp((string) file_get_contents($tmpPoster)));
            }

            $this->discardOld($hint);
            $hint->update(['video_path' => $name.'.mp4', 'video_poster' => $poster, 'video_status' => 'ready', 'video_error' => null]);
        } catch (\Throwable $e) {
            @unlink($out);
            $hint->update(['video_status' => 'failed', 'video_error' => mb_substr($e->getMessage(), 0, 250)]);
        } finally {
            @unlink($tmpPoster);
            $local->delete($this->source);
        }
    }

    private function discardOld(StyleHint $hint): void
    {
        foreach ([$hint->video_path, $hint->video_poster] as $old) {
            if ($old) {
                Storage::disk('public')->delete($old);
            }
        }
    }
}
