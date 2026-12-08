import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import PageMeta from "@/components/common/PageMeta";
import api from "@/lib/api";
import { rupiah } from "@/store/format";
import { formatDateTime } from "@/store/orders";

interface VoucherRow {
  code: string;
  description: string | null;
  type: "percent" | "fixed";
  value: number;
  min_subtotal: number;
  max_discount: number | null;
  ends_at: string | null;
}

export default function Vouchers() {
  const { t, i18n } = useTranslation("store");
  const [rows, setRows] = useState<VoucherRow[] | null>(null);
  const [copied, setCopied] = useState("");

  useEffect(() => {
    api.get<{ data: VoucherRow[] }>("/vouchers/public").then((r) => setRows(r.data.data));
  }, []);

  return (
    <>
      <PageMeta title="Voucher | C.Dreams" description="Vouchers" />
      <div className="mx-auto max-w-[900px] px-4 py-8 md:px-8 md:py-12">
        <h1 className="mb-6 border-b border-black/20 pb-4 text-2xl font-bold uppercase">{t("voucher.title")}</h1>
        {rows === null ? (
          <div className="h-32 animate-pulse bg-cd-bg" />
        ) : rows.length === 0 ? (
          <p className="text-sm text-cd-gray">{t("voucher.empty")}</p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2">
            {rows.map((v) => (
              <li key={v.code} className="flex flex-col justify-between border border-black p-5">
                <div>
                  <p className="text-3xl font-bold">{v.type === "percent" ? `${v.value}%` : rupiah(v.value)}</p>
                  <p className="mt-1 text-sm">{v.description}</p>
                  <ul className="mt-3 space-y-1 text-xs text-cd-gray">
                    <li>{t("voucher.min", { amount: rupiah(v.min_subtotal) })}</li>
                    {v.max_discount && <li>{t("voucher.max", { amount: rupiah(v.max_discount) })}</li>}
                    {v.ends_at && <li>{t("voucher.until", { date: formatDateTime(v.ends_at, i18n.language) })}</li>}
                  </ul>
                </div>
                <div className="mt-4 flex items-center justify-between gap-3 border-t border-dashed border-black/40 pt-3">
                  <span className="font-mono text-sm font-bold">{v.code}</span>
                  <button
                    className="min-h-11 text-xs font-semibold uppercase underline"
                    onClick={() => {
                      void navigator.clipboard?.writeText(v.code);
                      setCopied(v.code);
                    }}
                  >
                    {copied === v.code ? t("order.copied") : t("voucher.copy")}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
