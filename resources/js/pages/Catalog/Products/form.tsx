import { useTranslation } from "react-i18next";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router";
import PageMeta from "@/components/common/PageMeta";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import { apiError, Card, FieldError, ghostBtn, inputClass, labelClass, primaryBtn, validationErrors } from "@/components/admin/ui";
import api from "@/lib/api";

interface Variant {
  uuid?: string;
  sku?: string;
  size: string;
  color_code: string;
  color_name: string;
  color_hex: string;
  stock: number;
  price_override: number | null;
  is_active: boolean;
}

interface ImageRow {
  uuid: string;
  url: string;
  is_primary: boolean;
}

interface ProductForm {
  name: string;
  category_uuid: string;
  size_chart_slug: string;
  description: string;
  details: { key: string; value: string }[];
  price: number;
  sale_price: number | null;
  cost_price: number;
  is_active: boolean;
  is_featured: boolean;
  is_new: boolean;
  variants: Variant[];
}

const HEX = /^#[0-9A-F]{6}$/i;

const blankVariant = (): Variant => ({ size: "", color_code: "", color_name: "", color_hex: "#000000", stock: 0, price_override: null, is_active: true });

const blank: ProductForm = {
  name: "", category_uuid: "", size_chart_slug: "", description: "", details: [],
  price: 0, sale_price: null, cost_price: 0, is_active: true, is_featured: false, is_new: false, variants: [blankVariant()],
};

export default function ProductFormPage() {
  const { t } = useTranslation("admin");
  const { uuid: routeUuid } = useParams<{ uuid: string }>();
  const navigate = useNavigate();
  const [uuid, setUuid] = useState(routeUuid);
  const [form, setForm] = useState<ProductForm>(blank);
  const [images, setImages] = useState<ImageRow[]>([]);
  const [options, setOptions] = useState<{ categories: { uuid: string; name: string }[]; size_charts: { slug: string; name: string }[] }>({ categories: [], size_charts: [] });
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(Boolean(routeUuid));
  const [notice, setNotice] = useState("");

  useEffect(() => {
    api.get("/admin/products/options").then((r) => setOptions(r.data));
  }, []);

  useEffect(() => {
    if (!routeUuid) return;
    api
      .get(`/admin/products/${routeUuid}`)
      .then(({ data }) => {
        const p = data.data;
        setForm({
          ...blank,
          ...p,
          size_chart_slug: p.size_chart_slug ?? "",
          description: p.description ?? "",
          details: Object.entries(p.details ?? {}).map(([key, value]) => ({ key, value: String(value) })),
          variants: p.variants.length ? p.variants : [blankVariant()],
        });
        setImages(p.images);
      })
      .catch((e) => {
        alert(apiError(e, t("common.error")));
        navigate("/admin/products");
      })
      .finally(() => setLoading(false));
  }, [routeUuid, navigate]);

  const set = <K extends keyof ProductForm>(k: K, v: ProductForm[K]) => setForm((f) => ({ ...f, [k]: v }));
  const setVariant = (i: number, patch: Partial<Variant>) => set("variants", form.variants.map((v, idx) => (idx === i ? { ...v, ...patch } : v)));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setNotice("");
    const body = {
      ...form,
      size_chart_slug: form.size_chart_slug || null,
      sale_price: form.sale_price || null,
      details: Object.fromEntries(form.details.filter((d) => d.key.trim()).map((d) => [d.key.trim(), d.value])),
      variants: form.variants.map((v) => ({ ...v, price_override: v.price_override || null })),
    };
    try {
      if (uuid) {
        const { data } = await api.put(`/admin/products/${uuid}`, body);
        setForm((f) => ({ ...f, variants: data.data.variants }));
        setNotice(t("pf.saved"));
      } else {
        const { data } = await api.post("/admin/products", body);
        setUuid(data.data.uuid);
        setForm((f) => ({ ...f, variants: data.data.variants }));
        setNotice(t("pf.created"));
        navigate(`/admin/products/${data.data.uuid}/edit`, { replace: true });
      }
    } catch (err) {
      setErrors(validationErrors(err));
      setNotice(apiError(err, t("pf.checkForm")));
    } finally {
      setSaving(false);
    }
  };

  const upload = async (files: FileList | null) => {
    if (!files?.length || !uuid) return;
    const fd = new FormData();
    Array.from(files).forEach((f) => fd.append("images[]", f));
    try {
      const { data } = await api.post(`/admin/products/${uuid}/images`, fd);
      setImages(data.data.images);
    } catch (err) {
      alert(apiError(err, t("pf.uploadFailed")));
    }
  };

  const imageAction = async (fn: () => Promise<{ data: { data: { images: ImageRow[] } } }>) => {
    try {
      setImages((await fn()).data.data.images);
    } catch (err) {
      alert(apiError(err, t("common.error")));
    }
  };

  if (loading) return <div className="h-40 animate-pulse rounded-2xl bg-gray-100 dark:bg-white/5" />;

  const title = routeUuid ? t("pf.edit") : t("products.add");

  return (
    <>
      <PageMeta title={`${title} | Dashboard`} description={title} />
      <PageBreadCrumb pageTitle={title} />

      <form onSubmit={submit} className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-6">
          <Card title={t("pf.general")}>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className={labelClass}>{t("common.name")}</label>
                <input className={inputClass} value={form.name} onChange={(e) => set("name", e.target.value)} required />
                <FieldError errors={errors} name="name" />
              </div>
              <div>
                <label className={labelClass}>{t("products.category")}</label>
                <select className={inputClass} value={form.category_uuid} onChange={(e) => set("category_uuid", e.target.value)} required>
                  <option value="">{t("common.select")}</option>
                  {options.categories.map((c) => (
                    <option key={c.uuid} value={c.uuid}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <FieldError errors={errors} name="category_uuid" />
              </div>
              <div>
                <label className={labelClass}>{t("pf.sizeChart")}</label>
                <select className={inputClass} value={form.size_chart_slug} onChange={(e) => set("size_chart_slug", e.target.value)}>
                  <option value="">{t("pf.none")}</option>
                  {options.size_charts.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>{t("common.description")}</label>
                <textarea rows={4} className={`${inputClass} !h-auto py-3`} value={form.description} onChange={(e) => set("description", e.target.value)} />
              </div>
            </div>
          </Card>

          <Card title={t("pf.details")}>
            <div className="space-y-2">
              {form.details.map((d, i) => (
                <div key={i} className="flex gap-2">
                  <input className={inputClass} placeholder={t("pf.detailLabel")} value={d.key} onChange={(e) => set("details", form.details.map((x, n) => (n === i ? { ...x, key: e.target.value } : x)))} />
                  <input className={inputClass} placeholder={t("vouchers.value")} value={d.value} onChange={(e) => set("details", form.details.map((x, n) => (n === i ? { ...x, value: e.target.value } : x)))} />
                  <button type="button" className={ghostBtn} aria-label={t("pf.removeDetail")} onClick={() => set("details", form.details.filter((_, n) => n !== i))}>
                    ✕
                  </button>
                </div>
              ))}
              <button type="button" className={ghostBtn} onClick={() => set("details", [...form.details, { key: "", value: "" }])}>
                + {t("pf.addDetail")}
              </button>
            </div>
          </Card>

          <Card title={t("pf.variants")}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <thead>
                  <tr className="text-left text-xs text-gray-500">
                    <th className="pb-2 pr-2">{t("pf.size")}</th>
                    <th className="pb-2 pr-2" title={t("pf.colourCodeHint")}>{t("pf.colourCode")} <span className="cursor-help text-gray-400">ⓘ</span></th>
                    <th className="pb-2 pr-2">{t("pf.colourName")}</th>
                    <th className="pb-2 pr-2">{t("pf.colourHex")}</th>
                    <th className="pb-2 pr-2">{t("products.stock")}</th>
                    <th className="pb-2 pr-2">{t("common.active")}</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {form.variants.map((v, i) => (
                    <tr key={v.uuid ?? `new-${i}`} className="align-top">
                      <td className="pr-2 pb-2"><input aria-label={t("pf.size")} className={`${inputClass} !h-10 w-20`} value={v.size} onChange={(e) => setVariant(i, { size: e.target.value })} /></td>
                      <td className="pr-2 pb-2"><input aria-label={t("pf.colourCode")} placeholder="01" maxLength={10} className={`${inputClass} !h-10 w-16`} value={v.color_code} onChange={(e) => setVariant(i, { color_code: e.target.value })} /></td>
                      <td className="pr-2 pb-2"><input aria-label={t("pf.colourName")} className={`${inputClass} !h-10`} value={v.color_name} onChange={(e) => setVariant(i, { color_name: e.target.value })} /></td>
                      <td className="pr-2 pb-2">
                        <div className="flex items-center gap-1.5">
                          <input aria-label={t("pf.colourPicker")} type="color" className="h-10 w-10 shrink-0 cursor-pointer rounded border border-gray-300" value={HEX.test(v.color_hex) ? v.color_hex : "#000000"} onChange={(e) => setVariant(i, { color_hex: e.target.value.toUpperCase() })} />
                          <input
                            aria-label="Hex"
                            placeholder="#DADADA"
                            maxLength={7}
                            spellCheck={false}
                            className={`${inputClass} !h-10 w-24 font-mono uppercase ${v.color_hex && !HEX.test(v.color_hex) ? "!border-error-500" : ""}`}
                            value={v.color_hex}
                            onChange={(e) => {
                              const raw = e.target.value.replace(/[^0-9a-fA-F]/g, "").slice(0, 6).toUpperCase();
                              setVariant(i, { color_hex: raw ? `#${raw}` : "" });
                            }}
                          />
                        </div>
                      </td>
                      <td className="pr-2 pb-2"><input aria-label={t("products.stock")} type="number" min={0} className={`${inputClass} !h-10 w-24`} value={v.stock} onChange={(e) => setVariant(i, { stock: Number(e.target.value) })} /></td>
                      <td className="pr-2 pb-2"><input aria-label={t("common.active")} type="checkbox" className="size-5" checked={v.is_active} onChange={(e) => setVariant(i, { is_active: e.target.checked })} /></td>
                      <td className="pb-2">
                        <button type="button" aria-label={t("pf.removeVariant")} className="h-10 px-2 text-error-500" onClick={() => set("variants", form.variants.filter((_, n) => n !== i))}>✕</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-xs text-gray-500">{t("pf.colourCodeHint")}</p>
            <FieldError errors={errors} name="variants" />
            <button type="button" className={`${ghostBtn} mt-2`} onClick={() => set("variants", [...form.variants, { ...blankVariant(), color_code: form.variants.at(-1)?.color_code ?? "", color_name: form.variants.at(-1)?.color_name ?? "", color_hex: form.variants.at(-1)?.color_hex ?? "#000000" }])}>
              + {t("pf.addVariant")}
            </button>
            <p className="mt-2 text-xs text-gray-500">{t("pf.variantNote")}</p>
          </Card>
        </div>

        <div className="min-w-0 space-y-6">
          <Card title={t("pf.pricing")}>
            <div className="space-y-4">
              <div>
                <label className={labelClass}>{t("products.price")}</label>
                <input type="number" min={0} className={inputClass} value={form.price} onChange={(e) => set("price", Number(e.target.value))} required />
                <FieldError errors={errors} name="price" />
              </div>
              <div>
                <label className={labelClass}>{t("pf.salePrice")}</label>
                <input type="number" min={0} className={inputClass} value={form.sale_price ?? ""} onChange={(e) => set("sale_price", e.target.value ? Number(e.target.value) : null)} />
                <FieldError errors={errors} name="sale_price" />
              </div>
              <div>
                <label className={labelClass}>{t("pf.costPrice")}</label>
                <input type="number" min={0} className={inputClass} value={form.cost_price} onChange={(e) => set("cost_price", Number(e.target.value))} required />
                <FieldError errors={errors} name="cost_price" />
              </div>
            </div>
          </Card>

          <Card title={t("pf.visibility")}>
            <div className="space-y-3 text-sm">
              {([["is_active", t("pf.visActive")], ["is_featured", t("pf.visFeatured")], ["is_new", t("pf.visNew")]] as const).map(([k, label]) => (
                <label key={k} className="flex items-center gap-3">
                  <input type="checkbox" className="size-5" checked={form[k]} onChange={(e) => set(k, e.target.checked)} />
                  {label}
                </label>
              ))}
            </div>
          </Card>

          <Card title={t("pf.images")}>
            {!uuid ? (
              <p className="text-sm text-gray-500">{t("pf.saveFirst")}</p>
            ) : (
              <>
                <div className="grid grid-cols-3 gap-3">
                  {images.map((img) => (
                    <div key={img.uuid} className={`relative overflow-hidden rounded-lg border ${img.is_primary ? "border-brand-500" : "border-gray-200"}`}>
                      <img src={img.url} alt="" className="aspect-square w-full object-cover" />
                      <div className="flex justify-between bg-white/90 px-1 py-1 text-[11px] dark:bg-gray-900/90">
                        {img.is_primary ? (
                          <span className="font-semibold text-brand-500">{t("pf.primary")}</span>
                        ) : (
                          <button type="button" className="underline" onClick={() => imageAction(() => api.post(`/admin/products/${uuid}/images/${img.uuid}/primary`))}>{t("pf.setPrimary")}</button>
                        )}
                        <button type="button" className="text-error-500" onClick={() => confirm(t("pf.deleteImage")) && imageAction(() => api.delete(`/admin/products/${uuid}/images/${img.uuid}`))}>{t("common.delete")}</button>
                      </div>
                    </div>
                  ))}
                </div>
                <label className={`${ghostBtn} mt-3 cursor-pointer`}>
                  {t("pf.upload")}
                  <input type="file" multiple accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => { void upload(e.target.files); e.target.value = ""; }} />
                </label>
                <p className="mt-2 text-xs text-gray-500">{t("pf.uploadHint")}</p>
              </>
            )}
          </Card>

          <div className="flex items-center gap-3">
            <button className={primaryBtn} disabled={saving}>{saving ? t("common.saving") : t("pf.save")}</button>
            <Link to="/admin/products" className={ghostBtn}>{t("pf.back")}</Link>
            {notice && <span role="status" className="text-sm text-gray-600 dark:text-gray-400">{notice}</span>}
          </div>
        </div>
      </form>
    </>
  );
}
