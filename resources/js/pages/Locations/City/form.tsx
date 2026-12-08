import { useTranslation } from "react-i18next";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router";
import PageMeta from "@/components/common/PageMeta";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import api from "@/lib/api";
import type { province } from "../Province/index";
import type { City, CityType } from "./index";

interface FormState {
  province_uuid: string;
  code: string;
  type: CityType | "";
  name: string;
}

const emptyForm: FormState = {
  province_uuid: "",
  code: "",
  type: "",
  name: "",
};

const inputClass =
  "h-11 w-full rounded-lg border border-gray-300 bg-transparent px-4 text-sm text-gray-800 " +
  "placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 " +
  "dark:border-gray-700 dark:bg-gray-900 dark:text-white/90";

const labelClass = "mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400";

export default function CityForm() {
  const { t } = useTranslation("admin");
  const { uuid } = useParams<{ uuid: string }>();
  const navigate = useNavigate();
  const isEdit = Boolean(uuid);

  const [provinces, setProvinces] = useState<province[]>([]);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get("/provinces", { params: { per_page: 100 } }).then(({ data }) => {
      setProvinces(data.data ?? data);
    });
  }, []);

  useEffect(() => {
    setErrors({});
    if (!uuid) {
      setForm(emptyForm);
      setLoading(false);
      return;
    }

    setLoading(true);
    api
      .get<City>(`/cities/${uuid}`)
      .then(({ data }) => {
        setForm({
          province_uuid: data.province?.uuid ?? "",
          code: data.code,
          type: data.type,
          name: data.name,
        });
      })
      .catch((err: any) => {
        alert(err.response?.data?.message ?? t("common.error"));
        navigate("/admin/location/city");
      })
      .finally(() => setLoading(false));
  }, [uuid, navigate]);

  const set =
    (key: keyof FormState) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setForm({ ...form, [key]: e.target.value });

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});

    try {
      if (isEdit && uuid) {
        await api.put(`/cities/${uuid}`, form);
      } else {
        await api.post("/cities", form);
      }
      navigate("/admin/location/city");
    } catch (err: any) {
      if (err.response?.status === 422) {
        setErrors(err.response.data.errors);
      } else {
        alert(err.response?.data?.message ?? t("common.error"));
      }
    } finally {
      setSaving(false);
    }
  };

  const err = (name: string) =>
    errors[name] && <p className="mt-1 text-xs text-error-500">{errors[name][0]}</p>;

  const pageTitle = isEdit ? t("cities.edit") : t("cities.add");

  return (
    <>
      <PageMeta title={`${pageTitle} | Dashboard`} description={pageTitle} />
      <PageBreadCrumb pageTitle={pageTitle} />

      <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03]">
        <h3 className="mb-5 text-lg font-semibold text-gray-800 dark:text-white/90">
          {pageTitle}
        </h3>

        {loading ? (
          <div className="py-8 text-center text-sm text-gray-500 dark:text-gray-400">
            {t("common.loading")}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="max-w-lg space-y-4">
            <div>
              <label className={labelClass}>{t("districts.province")}</label>
              <select
                className={inputClass}
                value={form.province_uuid}
                onChange={set("province_uuid")}
              >
                <option value="">{t("common.select")}</option>
                {provinces.map((p) => (
                  <option key={p.uuid} value={p.uuid}>
                    {p.code} - {p.name}
                  </option>
                ))}
              </select>
              {err("province_uuid")}
            </div>

            <div>
              <label className={labelClass}>{t("cities.code")}</label>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                className={inputClass}
                value={form.code}
                onChange={(e) =>
                  setForm({ ...form, code: e.target.value.replace(/\D/g, "") })
                }
                placeholder={t("cities.codeExample")}
                maxLength={10}
              />
              {err("code")}
            </div>

            <div>
              <label className={labelClass}>Tipe</label>
              <select
                className={inputClass}
                value={form.type}
                onChange={set("type")}
              >
                <option value="">{t("common.select")}</option>
                <option value="kota">{t("cities.kota")}</option>
                <option value="kabupaten">{t("cities.kabupaten")}</option>
              </select>
              {err("type")}
            </div>

            <div>
              <label className={labelClass}>{t("cities.name")}</label>
              <input
                type="text"
                className={inputClass}
                value={form.name}
                onChange={set("name")}
                placeholder={t("cities.nameExample")}
              />
              {err("name")}
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Link
                to="/admin/location/city"
                className="inline-flex h-11 items-center rounded-lg border border-gray-300 px-5 text-sm text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-white/[0.05]"
              >
                {t("common.cancel")}
              </Link>
              <button
                type="submit"
                disabled={saving}
                className="h-11 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60"
              >
                {saving ? t("common.saving") : t("common.save")}
              </button>
            </div>
          </form>
        )}
      </div>
    </>
  );
}