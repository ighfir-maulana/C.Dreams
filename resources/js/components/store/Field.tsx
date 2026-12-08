import { cn } from "@/utils";

export const inputClass =
  "h-11 w-full border border-black/30 bg-white px-3 text-sm focus:border-black focus:outline-none disabled:bg-cd-bg";

export function Field({
  label,
  error,
  children,
  className,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1 block text-xs font-semibold uppercase">{label}</span>
      {children}
      {error && <span className="mt-1 block text-xs text-cd-accent">{error}</span>}
    </label>
  );
}

export function PrimaryButton({ className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={cn(
        "min-h-12 bg-black px-8 text-xs font-semibold uppercase text-white hover:bg-cd-secondary disabled:opacity-50",
        className,
      )}
    />
  );
}

/** Ambil pesan pertama per kolom dari respons validasi Laravel (422). */
export function fieldErrors(err: unknown): Record<string, string> {
  const errors = (err as { response?: { data?: { errors?: Record<string, string[]> } } })?.response?.data?.errors;
  if (!errors) return {};
  return Object.fromEntries(Object.entries(errors).map(([k, v]) => [k, v[0]]));
}

export function apiMessage(err: unknown, fallback: string): string {
  return (err as { response?: { data?: { message?: string } } })?.response?.data?.message ?? fallback;
}
