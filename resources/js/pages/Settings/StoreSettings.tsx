import { useEffect, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import PageMeta from "@/components/common/PageMeta";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import { apiError, Card, FieldError, inputClass, labelClass, primaryBtn, validationErrors } from "@/components/admin/ui";
import api from "@/lib/api";

const KEYS = ["shipping_flat_cost", "free_shipping_min", "order_expiry_hours", "invoice_prefix"] as const;
type Key = (typeof KEYS)[number];

export default function StoreSettings() {
  const { t } = useTranslation("admin");
  const [form, setForm] = useState<Record<Key, string>>({ shipping_flat_cost: "", free_shipping_min: "", order_expiry_hours: "", invoice_prefix: "" });
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    api.get("/admin/settings").then((r) => setForm(r.data.data));
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setNotice("");
    try {
      const { data } = await api.put("/admin/settings", form);
      setForm(data.data);
      setNotice(t("settings.saved"));
    } catch (err) {
      setErrors(validationErrors(err));
      setNotice(apiError(err, t("common.error")));
    } finally {
      setSaving(false);
    }
  };

  const num: { key: Key; label: string; hint: string }[] = [
    { key: "shipping_flat_cost", label: t("settings.shippingFlat"), hint: t("settings.shippingFlatHint") },
    { key: "free_shipping_min", label: t("settings.freeShippingMin"), hint: t("settings.freeShippingMinHint") },
    { key: "order_expiry_hours", label: t("settings.expiryHours"), hint: t("settings.expiryHoursHint") },
  ];

  return (
    <>
      <PageMeta title={`${t("settings.title")} | Dashboard`} description={t("settings.title")} />
      <PageBreadCrumb pageTitle={t("settings.title")} />
      <form onSubmit={submit} className="max-w-xl">
        <Card title={t("settings.checkoutGroup")}>
          <div className="space-y-4">
            {num.map((f) => (
              <div key={f.key}>
                <label className={labelClass}>{f.label}</label>
                <input type="number" min={0} className={inputClass} value={form[f.key]} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} required />
                <p className="mt-1 text-xs text-gray-500">{f.hint}</p>
                <FieldError errors={errors} name={f.key} />
              </div>
            ))}
            <div>
              <label className={labelClass}>{t("settings.invoicePrefix")}</label>
              <input className={inputClass} value={form.invoice_prefix} onChange={(e) => setForm({ ...form, invoice_prefix: e.target.value })} required />
              <p className="mt-1 text-xs text-gray-500">{t("settings.invoicePrefixHint", { example: `${form.invoice_prefix.toUpperCase() || "INV"}-261208-00001` })}</p>
              <FieldError errors={errors} name="invoice_prefix" />
            </div>
          </div>
        </Card>
        <div className="mt-4 flex items-center gap-3">
          <button className={primaryBtn} disabled={saving}>
            {saving ? t("common.saving") : t("common.save")}
          </button>
          {notice && (
            <span role="status" className="text-sm text-gray-600 dark:text-gray-400">
              {notice}
            </span>
          )}
        </div>
      </form>
    </>
  );
}
