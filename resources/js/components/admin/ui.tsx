import { useTranslation } from "react-i18next";
export const inputClass =
  "h-11 w-full rounded-lg border border-gray-300 bg-transparent px-4 text-sm text-gray-800 " +
  "placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 " +
  "dark:border-gray-700 dark:bg-gray-900 dark:text-white/90";

export const labelClass = "mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400";

export const primaryBtn =
  "inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-50";

export const ghostBtn =
  "inline-flex h-10 items-center justify-center rounded-lg border border-gray-300 px-4 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-white/5";

export function FieldError({ errors, name }: { errors: Record<string, string[]>; name: string }) {
  const msg = errors[name]?.[0];
  return msg ? <p className="mt-1 text-xs text-error-500">{msg}</p> : null;
}

export function Card({ title, children, className = "" }: { title?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03] ${className}`}>
      {title && <h3 className="mb-4 text-base font-semibold text-gray-800 dark:text-white/90">{title}</h3>}
      {children}
    </div>
  );
}

const STATUS_TONE: Record<string, string> = {
  pending_payment: "bg-warning-50 text-warning-600 dark:bg-warning-500/15 dark:text-orange-400",
  paid: "bg-success-50 text-success-600 dark:bg-success-500/15 dark:text-success-500",
  processing: "bg-blue-light-50 text-blue-light-500 dark:bg-blue-light-500/15",
  shipped: "bg-brand-50 text-brand-500 dark:bg-brand-500/15",
  completed: "bg-success-50 text-success-600 dark:bg-success-500/15 dark:text-success-500",
  cancelled: "bg-error-50 text-error-600 dark:bg-error-500/15 dark:text-error-500",
  expired: "bg-gray-100 text-gray-600 dark:bg-white/5 dark:text-gray-400",
};

export function StatusPill({ status }: { status: string }) {
  const { t } = useTranslation("admin");
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_TONE[status] ?? STATUS_TONE.expired}`}>
      {t(`status.${status}`, { defaultValue: status.replace("_", " ") })}
    </span>
  );
}

export function apiError(err: unknown, fallback = "Error"): string {
  return (err as { response?: { data?: { message?: string } } })?.response?.data?.message ?? fallback;
}

export function validationErrors(err: unknown): Record<string, string[]> {
  return (err as { response?: { data?: { errors?: Record<string, string[]> } } })?.response?.data?.errors ?? {};
}

/** Unduh CSV dari endpoint admin (butuh header JWT, jadi lewat axios lalu blob). */
export async function downloadCsv(path: string, filename: string, params?: Record<string, unknown>): Promise<void> {
  const { default: api } = await import("@/lib/api");
  const res = await api.get(path, { params, responseType: "blob" });
  const url = URL.createObjectURL(res.data as Blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
