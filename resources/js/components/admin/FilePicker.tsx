import { useEffect, useId, useState } from "react";
import { useTranslation } from "react-i18next";

/** Pemilih gambar yang jelas bisa diklik: kotak bergaris putus-putus + pratinjau gambar saat ini/terpilih. */
export default function FilePicker({
  file,
  currentUrl,
  onChange,
  accept = "image/jpeg,image/png,image/webp",
}: {
  file: File | null;
  currentUrl?: string | null;
  onChange: (file: File | null) => void;
  accept?: string;
}) {
  const { t } = useTranslation("admin");
  const id = useId();
  const [preview, setPreview] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);

  useEffect(() => {
    if (!file) return setPreview(null);
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const shown = preview ?? currentUrl ?? null;

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDrag(true);
      }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDrag(false);
        const f = e.dataTransfer.files?.[0];
        if (f && accept.split(",").includes(f.type)) onChange(f);
      }}
      className={`flex items-center gap-4 rounded-xl border-2 border-dashed p-3 transition ${drag ? "border-gray-900 bg-gray-50" : "border-gray-300 hover:border-gray-500"}`}
    >
      <label htmlFor={id} className="size-20 shrink-0 cursor-pointer overflow-hidden rounded-lg bg-gray-100">
        {shown ? (
          <img src={shown} alt="" className="size-full object-cover" />
        ) : (
          <span className="flex size-full items-center justify-center text-gray-400">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <circle cx="9" cy="9" r="2" />
              <path d="m21 15-5-5L5 21" />
            </svg>
          </span>
        )}
      </label>
      <div className="min-w-0 flex-1">
        <label
          htmlFor={id}
          className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 text-sm font-medium text-gray-800 shadow-theme-xs hover:bg-gray-50"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M12 16V4m0 0-4 4m4-4 4 4M4 20h16" />
          </svg>
          {shown ? t("common.changeImage") : t("common.chooseImage")}
        </label>
        <p className="mt-1.5 truncate text-xs text-gray-500">{file ? file.name : t("common.dropImage")}</p>
        {file && (
          <button type="button" onClick={() => onChange(null)} className="mt-1 text-xs text-error-500 hover:underline">
            {t("common.cancelImage")}
          </button>
        )}
      </div>
      <input
        id={id}
        type="file"
        accept={accept}
        className="sr-only"
        onChange={(e) => {
          onChange(e.target.files?.[0] ?? null);
          e.target.value = "";
        }}
      />
    </div>
  );
}
