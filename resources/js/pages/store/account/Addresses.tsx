import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { apiMessage, Field, fieldErrors, inputClass, PrimaryButton } from "@/components/store/Field";
import api from "@/lib/api";

interface Option {
  uuid: string;
  name: string;
}
interface AddressRow {
  uuid: string;
  label: string;
  recipient_name: string;
  phone: string;
  street: string;
  postal_code: string;
  is_default: boolean;
  province: Option;
  city: Option;
  district: Option;
  full_address: string;
}

const blank = {
  label: "",
  recipient_name: "",
  phone: "",
  street: "",
  postal_code: "",
  province_uuid: "",
  city_uuid: "",
  district_uuid: "",
  is_default: false,
};

export default function Addresses() {
  const { t } = useTranslation("store");
  const [rows, setRows] = useState<AddressRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [form, setForm] = useState(blank);
  const [provinces, setProvinces] = useState<Option[]>([]);
  const [cities, setCities] = useState<Option[]>([]);
  const [districts, setDistricts] = useState<Option[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    const { data } = await api.get<{ data: AddressRow[] }>("/addresses");
    setRows(data.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
    api.get<{ data: Option[] }>("/regions/provinces").then((r) => setProvinces(r.data.data));
  }, [load]);

  useEffect(() => {
    setCities([]);
    if (form.province_uuid)
      api.get<{ data: Option[] }>("/regions/cities", { params: { province: form.province_uuid } }).then((r) => setCities(r.data.data));
  }, [form.province_uuid]);

  useEffect(() => {
    setDistricts([]);
    if (form.city_uuid)
      api.get<{ data: Option[] }>("/regions/districts", { params: { city: form.city_uuid } }).then((r) => setDistricts(r.data.data));
  }, [form.city_uuid]);

  const open = (a?: AddressRow) => {
    setErrors({});
    setMessage("");
    setEditing(a ? a.uuid : "new");
    setForm(
      a
        ? {
            label: a.label, recipient_name: a.recipient_name, phone: a.phone, street: a.street,
            postal_code: a.postal_code, province_uuid: a.province.uuid, city_uuid: a.city.uuid,
            district_uuid: a.district.uuid, is_default: a.is_default,
          }
        : blank,
    );
  };

  const set = (k: keyof typeof blank) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => {
      const next = { ...f, [k]: e.target.value };
      if (k === "province_uuid") {
        next.city_uuid = "";
        next.district_uuid = "";
      }
      if (k === "city_uuid") next.district_uuid = "";
      return next;
    });

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setMessage("");
    try {
      if (editing === "new") await api.post("/addresses", form);
      else await api.put(`/addresses/${editing}`, form);
      setEditing(null);
      await load();
    } catch (err) {
      setErrors(fieldErrors(err));
      setMessage(apiMessage(err, t("auth.genericError")));
    }
  };

  const act = async (fn: () => Promise<unknown>) => {
    try {
      await fn();
      await load();
    } catch (err) {
      setMessage(apiMessage(err, t("auth.genericError")));
    }
  };

  if (editing) {
    return (
      <form onSubmit={save} className="max-w-xl space-y-4">
        <h2 className="text-lg font-bold uppercase">
          {editing === "new" ? t("address.add") : t("address.edit")}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("address.label")} error={errors.label}>
            <input className={inputClass} value={form.label} onChange={set("label")} placeholder="Rumah / Kantor" required />
          </Field>
          <Field label={t("address.recipient")} error={errors.recipient_name}>
            <input className={inputClass} value={form.recipient_name} onChange={set("recipient_name")} required />
          </Field>
          <Field label={t("account.phone")} error={errors.phone}>
            <input className={inputClass} value={form.phone} onChange={set("phone")} inputMode="tel" required />
          </Field>
          <Field label={t("address.postalCode")} error={errors.postal_code}>
            <input className={inputClass} value={form.postal_code} onChange={set("postal_code")} inputMode="numeric" required />
          </Field>
          <Field label={t("address.province")} error={errors.province_uuid}>
            <select className={inputClass} value={form.province_uuid} onChange={set("province_uuid")} required>
              <option value="">–</option>
              {provinces.map((o) => <option key={o.uuid} value={o.uuid}>{o.name}</option>)}
            </select>
          </Field>
          <Field label={t("address.city")} error={errors.city_uuid}>
            <select className={inputClass} value={form.city_uuid} onChange={set("city_uuid")} disabled={!form.province_uuid} required>
              <option value="">–</option>
              {cities.map((o) => <option key={o.uuid} value={o.uuid}>{o.name}</option>)}
            </select>
          </Field>
          <Field label={t("address.district")} error={errors.district_uuid}>
            <select className={inputClass} value={form.district_uuid} onChange={set("district_uuid")} disabled={!form.city_uuid} required>
              <option value="">–</option>
              {districts.map((o) => <option key={o.uuid} value={o.uuid}>{o.name}</option>)}
            </select>
          </Field>
        </div>
        <Field label={t("address.street")} error={errors.street}>
          <textarea className={inputClass + " h-24 py-2"} value={form.street} onChange={set("street")} required />
        </Field>
        <label className="flex min-h-11 items-center gap-2 text-xs">
          <input type="checkbox" className="h-4 w-4 accent-black" checked={form.is_default} onChange={(e) => setForm((f) => ({ ...f, is_default: e.target.checked }))} />
          {t("address.makeDefault")}
        </label>
        {message && Object.keys(errors).length === 0 && <p role="alert" className="text-xs text-cd-accent">{message}</p>}
        <div className="flex gap-3">
          <PrimaryButton type="submit">{t("account.save")}</PrimaryButton>
          <button type="button" className="min-h-12 px-6 text-xs font-semibold uppercase underline" onClick={() => setEditing(null)}>
            {t("address.cancel")}
          </button>
        </div>
      </form>
    );
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="text-lg font-bold uppercase">{t("account.addresses")}</h2>
        <PrimaryButton onClick={() => open()} className="min-h-11 px-5">{t("address.add")}</PrimaryButton>
      </div>
      {message && <p role="alert" className="mb-3 text-xs text-cd-accent">{message}</p>}
      {loading ? (
        <div className="h-24 animate-pulse bg-cd-bg" />
      ) : rows.length === 0 ? (
        <p className="py-10 text-sm text-cd-gray">{t("address.empty")}</p>
      ) : (
        <ul className="space-y-3">
          {rows.map((a) => (
            <li key={a.uuid} className="border border-black/20 p-4">
              <div className="mb-1 flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold">{a.label}</span>
                {a.is_default && <span className="bg-black px-2 py-0.5 text-[10px] font-semibold uppercase text-white">{t("address.default")}</span>}
              </div>
              <p className="text-xs">{a.recipient_name} · {a.phone}</p>
              <p className="text-xs text-cd-gray">{a.full_address}</p>
              <div className="mt-2 flex flex-wrap gap-4 text-xs">
                <button className="min-h-11 underline" onClick={() => open(a)}>{t("address.edit")}</button>
                {!a.is_default && (
                  <button className="min-h-11 underline" onClick={() => act(() => api.post(`/addresses/${a.uuid}/default`))}>{t("address.makeDefault")}</button>
                )}
                <button
                  className="min-h-11 text-cd-accent underline"
                  onClick={() => window.confirm(t("address.confirmDelete")) && act(() => api.delete(`/addresses/${a.uuid}`))}
                >
                  {t("cart.delete")}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
