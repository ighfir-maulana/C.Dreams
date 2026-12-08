import { useTranslation } from "react-i18next";
import CrudPage from "@/components/admin/CrudPage";
import { rupiah } from "@/store/format";

interface Row {
  uuid: string;
  code: string;
  description: string | null;
  type: "percent" | "fixed";
  value: number;
  min_subtotal: number;
  max_discount: number | null;
  quota: number | null;
  used_count: number;
  starts_at: string | null;
  ends_at: string | null;
  is_active: boolean;
}

const blank = { code: "", description: "", type: "percent", value: 10, min_subtotal: 0, max_discount: "", quota: "", starts_at: "", ends_at: "", is_active: true };

export default function Vouchers() {
  const { t } = useTranslation("admin");
  const nul = (v: unknown) => (v === "" || v === undefined ? null : v);

  return (
    <CrudPage<Row>
      title={t("vouchers.title")}
      endpoint="/admin/vouchers"
      rowKey={(r) => r.uuid}
      searchPlaceholder={t("vouchers.search")}
      defaultSort="id"
      deleteLabel={(r) => r.code}
      blank={blank}
      toForm={(r) => ({ ...r, description: r.description ?? "", max_discount: r.max_discount ?? "", quota: r.quota ?? "", starts_at: r.starts_at ?? "", ends_at: r.ends_at ?? "" })}
      toBody={(f) => ({ ...f, description: nul(f.description), max_discount: nul(f.max_discount), quota: nul(f.quota), starts_at: nul(f.starts_at), ends_at: nul(f.ends_at), min_subtotal: f.min_subtotal === "" ? 0 : f.min_subtotal })}
      columns={[
        { key: "code", header: t("vouchers.code"), render: (r) => <span className="font-mono text-xs font-semibold">{r.code}</span> },
        { key: "value", header: t("vouchers.discount"), render: (r) => (r.type === "percent" ? `${r.value}%` : rupiah(r.value)) },
        { key: "min", header: t("vouchers.minSpend"), render: (r) => rupiah(r.min_subtotal) },
        { key: "usage", header: t("vouchers.usage"), render: (r) => `${r.used_count}/${r.quota ?? "∞"}` },
        {
          key: "status",
          header: t("common.status"),
          render: (r) => (
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${r.is_active ? "bg-success-50 text-success-600" : "bg-gray-100 text-gray-600"}`}>
              {r.is_active ? t("common.active") : t("common.inactive")}
            </span>
          ),
        },
      ]}
      fields={[
        { name: "code", label: t("vouchers.code"), type: "text", required: true, className: "sm:col-span-1" },
        { name: "type", label: t("vouchers.type"), type: "select", required: true, className: "sm:col-span-1", options: [{ value: "percent", label: t("vouchers.percent") }, { value: "fixed", label: t("vouchers.fixed") }] },
        { name: "description", label: t("common.description"), type: "text" },
        { name: "value", label: t("vouchers.value"), type: "number", required: true, className: "sm:col-span-1" },
        { name: "min_subtotal", label: t("vouchers.minSpend"), type: "number", className: "sm:col-span-1" },
        { name: "max_discount", label: t("vouchers.maxDiscount"), type: "number", className: "sm:col-span-1", visible: (f) => f.type === "percent" },
        { name: "quota", label: t("vouchers.quota"), type: "number", hint: t("vouchers.quotaHint"), className: "sm:col-span-1" },
        { name: "starts_at", label: t("vouchers.startsAt"), type: "datetime", className: "sm:col-span-1" },
        { name: "ends_at", label: t("vouchers.endsAt"), type: "datetime", className: "sm:col-span-1" },
        { name: "is_active", label: t("common.active"), type: "checkbox" },
      ]}
    />
  );
}
