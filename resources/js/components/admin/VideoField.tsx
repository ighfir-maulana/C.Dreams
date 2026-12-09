import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { apiError, ghostBtn } from "@/components/admin/ui";
import api from "@/lib/api";

type State = { status: "pending" | "processing" | "ready" | "failed" | null; error: string | null; video_url: string | null };
const MAX_MB = 100;

/** Unggah video Style Hit. Server mengompres di belakang layar; kolom ini memantau statusnya. */
export default function VideoField({ uuid, initial }: { uuid: string | null; initial?: State }) {
  const { t } = useTranslation("admin");
  const [state, setState] = useState<State>(initial ?? { status: null, error: null, video_url: null });
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);

  const refresh = useCallback(async () => {
    if (!uuid) return;
    const { data } = await api.get(`/admin/style-hints/${uuid}/video`);
    setState({ status: data.status, error: data.error, video_url: data.video_url });
  }, [uuid]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // Pantau selama video masih dikompres.
  useEffect(() => {
    if (state.status !== "pending" && state.status !== "processing") return;
    const id = setInterval(() => void refresh(), 3000);
    return () => clearInterval(id);
  }, [state.status, refresh]);

  if (!uuid) return <p className="text-sm text-gray-500">{t("video.saveFirst")}</p>;

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setError("");
    if (file.size > MAX_MB * 1024 * 1024) {
      setError(t("video.tooBig", { mb: MAX_MB }));
      return;
    }
    const fd = new FormData();
    fd.append("video", file);
    try {
      setProgress(0);
      const { data } = await api.post(`/admin/style-hints/${uuid}/video`, fd, {
        onUploadProgress: (e) => setProgress(e.total ? Math.round((e.loaded / e.total) * 100) : null),
      });
      setState({ status: data.status, error: data.error, video_url: data.video_url });
    } catch (err) {
      setError(apiError(err, t("common.error")));
    } finally {
      setProgress(null);
      if (input.current) input.current.value = "";
    }
  };

  const remove = async () => {
    if (!confirm(t("video.confirmDelete"))) return;
    const { data } = await api.delete(`/admin/style-hints/${uuid}/video`);
    setState({ status: data.status, error: data.error, video_url: data.video_url });
  };

  const busy = progress !== null || state.status === "pending" || state.status === "processing";

  return (
    <div className="space-y-2 text-sm">
      {state.status === "ready" && state.video_url && <video src={state.video_url} controls muted playsInline preload="metadata" className="max-h-48 rounded-lg border border-gray-200" />}
      <p className="text-gray-600">
        {progress !== null ? t("video.uploading", { p: progress }) : state.status ? t(`video.status.${state.status}`) : t("video.none")}
        {state.status === "failed" && state.error ? ` — ${state.error}` : ""}
      </p>
      <div className="flex flex-wrap gap-2">
        <label className={`${ghostBtn} cursor-pointer ${busy ? "pointer-events-none opacity-50" : ""}`}>
          {state.status === "ready" ? t("video.replace") : t("video.upload")}
          <input ref={input} type="file" accept="video/mp4,video/quicktime,video/webm" className="sr-only" disabled={busy} onChange={(e) => void upload(e.target.files?.[0])} />
        </label>
        {state.status && !busy && (
          <button type="button" className={ghostBtn} onClick={() => void remove()}>
            {t("common.delete")}
          </button>
        )}
      </div>
      <p className="text-xs text-gray-500">{t("video.hint", { mb: MAX_MB })}</p>
      {error && <p role="alert" className="text-xs text-error-500">{error}</p>}
    </div>
  );
}
