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

const blankVariant = (): Variant => ({ size: "", color_code: "", color_name: "", color_hex: "#000000", stock: 0, price_override: null, is_active: true });

const blank: ProductForm = {
  name: "", category_uuid: "", size_chart_slug: "", description: "", details: [],
  price: 0, sale_price: null, cost_price: 0, is_active: true, is_featured: false, is_new: false, variants: [blankVariant()],
};

export default function ProductFormPage() {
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
        alert(apiError(e));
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
        setNotice("Saved.");
      } else {
        const { data } = await api.post("/admin/products", body);
        setUuid(data.data.uuid);
        setForm((f) => ({ ...f, variants: data.data.variants }));
        setNotice("Product created. You can now upload images.");
        navigate(`/admin/products/${data.data.uuid}/edit`, { replace: true });
      }
    } catch (err) {
      setErrors(validationErrors(err));
      setNotice(apiError(err, "Please check the form."));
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
      alert(apiError(err, "Upload failed (jpg/png/webp, max 2 MB each)."));
    }
  };

  const imageAction = async (fn: () => Promise<{ data: { data: { images: ImageRow[] } } }>) => {
    try {
      setImages((await fn()).data.data.images);
    } catch (err) {
      alert(apiError(err));
    }
  };

  if (loading) return <div className="h-40 animate-pulse rounded-2xl bg-gray-100 dark:bg-white/5" />;

  const title = routeUuid ? "Edit Product" : "Add Product";

  return (
    <>
      <PageMeta title={`${title} | Dashboard`} description={title} />
      <PageBreadCrumb pageTitle={title} />

      <form onSubmit={submit} className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <Card title="General">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className={labelClass}>Name</label>
                <input className={inputClass} value={form.name} onChange={(e) => set("name", e.target.value)} required />
                <FieldError errors={errors} name="name" />
              </div>
              <div>
                <label className={labelClass}>Category</label>
                <select className={inputClass} value={form.category_uuid} onChange={(e) => set("category_uuid", e.target.value)} required>
                  <option value="">Select…</option>
                  {options.categories.map((c) => (
                    <option key={c.uuid} value={c.uuid}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <FieldError errors={errors} name="category_uuid" />
              </div>
              <div>
                <label className={labelClass}>Size chart</label>
                <select className={inputClass} value={form.size_chart_slug} onChange={(e) => set("size_chart_slug", e.target.value)}>
                  <option value="">None</option>
                  {options.size_charts.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>Description</label>
                <textarea rows={4} className={`${inputClass} !h-auto py-3`} value={form.description} onChange={(e) => set("description", e.target.value)} />
              </div>
            </div>
          </Card>

          <Card title="Details (shown on product page)">
            <div className="space-y-2">
              {form.details.map((d, i) => (
                <div key={i} className="flex gap-2">
                  <input className={inputClass} placeholder="Label (e.g. Material)" value={d.key} onChange={(e) => set("details", form.details.map((x, n) => (n === i ? { ...x, key: e.target.value } : x)))} />
                  <input className={inputClass} placeholder="Value" value={d.value} onChange={(e) => set("details", form.details.map((x, n) => (n === i ? { ...x, value: e.target.value } : x)))} />
                  <button type="button" className={ghostBtn} aria-label="Remove detail" onClick={() => set("details", form.details.filter((_, n) => n !== i))}>
                    ✕
                  </button>
                </div>
              ))}
              <button type="button" className={ghostBtn} onClick={() => set("details", [...form.details, { key: "", value: "" }])}>
                + Add detail
              </button>
            </div>
          </Card>

          <Card title="Variants (size × colour × stock)">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <thead>
                  <tr className="text-left text-xs text-gray-500">
                    <th className="pb-2 pr-2">Size</th>
                    <th className="pb-2 pr-2">Code</th>
                    <th className="pb-2 pr-2">Colour name</th>
                    <th className="pb-2 pr-2">Hex</th>
                    <th className="pb-2 pr-2">Stock</th>
                    <th className="pb-2 pr-2">Active</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {form.variants.map((v, i) => (
                    <tr key={v.uuid ?? `new-${i}`} className="align-top">
                      <td className="pr-2 pb-2"><input aria-label="Size" className={`${inputClass} !h-10 w-20`} value={v.size} onChange={(e) => setVariant(i, { size: e.target.value })} /></td>
                      <td className="pr-2 pb-2"><input aria-label="Colour code" className={`${inputClass} !h-10 w-16`} value={v.color_code} onChange={(e) => setVariant(i, { color_code: e.target.value })} /></td>
                      <td className="pr-2 pb-2"><input aria-label="Colour name" className={`${inputClass} !h-10`} value={v.color_name} onChange={(e) => setVariant(i, { color_name: e.target.value })} /></td>
                      <td className="pr-2 pb-2"><input aria-label="Colour hex" type="color" className="h-10 w-12 rounded border border-gray-300" value={v.color_hex || "#000000"} onChange={(e) => setVariant(i, { color_hex: e.target.value })} /></td>
                      <td className="pr-2 pb-2"><input aria-label="Stock" type="number" min={0} className={`${inputClass} !h-10 w-24`} value={v.stock} onChange={(e) => setVariant(i, { stock: Number(e.target.value) })} /></td>
                      <td className="pr-2 pb-2"><input aria-label="Active" type="checkbox" className="size-5" checked={v.is_active} onChange={(e) => setVariant(i, { is_active: e.target.checked })} /></td>
                      <td className="pb-2">
                        <button type="button" aria-label="Remove variant" className="h-10 px-2 text-error-500" onClick={() => set("variants", form.variants.filter((_, n) => n !== i))}>✕</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <FieldError errors={errors} name="variants" />
            <button type="button" className={`${ghostBtn} mt-2`} onClick={() => set("variants", [...form.variants, { ...blankVariant(), color_code: form.variants.at(-1)?.color_code ?? "", color_name: form.variants.at(-1)?.color_name ?? "", color_hex: form.variants.at(-1)?.color_hex ?? "#000000" }])}>
              + Add variant
            </button>
            <p className="mt-2 text-xs text-gray-500">Variants removed here are deleted, or hidden if they already appear in a cart or order. SKU is generated automatically.</p>
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Pricing (Rp)">
            <div className="space-y-4">
              <div>
                <label className={labelClass}>Selling price</label>
                <input type="number" min={0} className={inputClass} value={form.price} onChange={(e) => set("price", Number(e.target.value))} required />
                <FieldError errors={errors} name="price" />
              </div>
              <div>
                <label className={labelClass}>Sale price (optional)</label>
                <input type="number" min={0} className={inputClass} value={form.sale_price ?? ""} onChange={(e) => set("sale_price", e.target.value ? Number(e.target.value) : null)} />
                <FieldError errors={errors} name="sale_price" />
              </div>
              <div>
                <label className={labelClass}>Cost price (for profit report)</label>
                <input type="number" min={0} className={inputClass} value={form.cost_price} onChange={(e) => set("cost_price", Number(e.target.value))} required />
                <FieldError errors={errors} name="cost_price" />
              </div>
            </div>
          </Card>

          <Card title="Visibility">
            <div className="space-y-3 text-sm">
              {([["is_active", "Active (visible in shop)"], ["is_featured", "Featured on home"], ["is_new", "Mark as new"]] as const).map(([k, label]) => (
                <label key={k} className="flex items-center gap-3">
                  <input type="checkbox" className="size-5" checked={form[k]} onChange={(e) => set(k, e.target.checked)} />
                  {label}
                </label>
              ))}
            </div>
          </Card>

          <Card title="Images">
            {!uuid ? (
              <p className="text-sm text-gray-500">Save the product first, then upload images.</p>
            ) : (
              <>
                <div className="grid grid-cols-3 gap-3">
                  {images.map((img) => (
                    <div key={img.uuid} className={`relative overflow-hidden rounded-lg border ${img.is_primary ? "border-brand-500" : "border-gray-200"}`}>
                      <img src={img.url} alt="" className="aspect-square w-full object-cover" />
                      <div className="flex justify-between bg-white/90 px-1 py-1 text-[11px] dark:bg-gray-900/90">
                        {img.is_primary ? (
                          <span className="font-semibold text-brand-500">Primary</span>
                        ) : (
                          <button type="button" className="underline" onClick={() => imageAction(() => api.post(`/admin/products/${uuid}/images/${img.uuid}/primary`))}>Set primary</button>
                        )}
                        <button type="button" className="text-error-500" onClick={() => confirm("Delete image?") && imageAction(() => api.delete(`/admin/products/${uuid}/images/${img.uuid}`))}>Delete</button>
                      </div>
                    </div>
                  ))}
                </div>
                <label className={`${ghostBtn} mt-3 cursor-pointer`}>
                  Upload images
                  <input type="file" multiple accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => { void upload(e.target.files); e.target.value = ""; }} />
                </label>
                <p className="mt-2 text-xs text-gray-500">jpg, png or webp, max 2 MB each.</p>
              </>
            )}
          </Card>

          <div className="flex items-center gap-3">
            <button className={primaryBtn} disabled={saving}>{saving ? "Saving…" : "Save product"}</button>
            <Link to="/admin/products" className={ghostBtn}>Back</Link>
            {notice && <span role="status" className="text-sm text-gray-600 dark:text-gray-400">{notice}</span>}
          </div>
        </div>
      </form>
    </>
  );
}
