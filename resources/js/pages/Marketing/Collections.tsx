import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import CrudPage, { type Option } from "@/components/admin/CrudPage";
import api from "@/lib/api";

interface Row {
  uuid: string;
  name: string;
  slug: string;
  description: string | null;
  cover_url: string | null;
  featured_product: { uuid: string; name: string } | null;
  sort_order: number;
  is_active: boolean;
  style_hints_count: number;
}

export default function Collections() {
  const { t } = useTranslation("admin");
  const [products, setProducts] = useState<Option[]>([]);
  useEffect(() => {
    api.get("/admin/collections/options").then((r) => setProducts(r.data.products.map((p: { uuid: string; name: string }) => ({ value: p.uuid, label: p.name }))));
  }, []);

  return (
    <CrudPage<Row>
      title={t("collections.title")}
      endpoint="/admin/collections"
      rowKey={(r) => r.uuid}
      searchPlaceholder={t("collections.search")}
      defaultSort="sort_order"
      defaultDir="asc"
      uploadPath="cover"
      deleteLabel={(r) => r.name}
      blank={{ name: "", description: "", featured_product_uuid: "", sort_order: 0, is_active: true, cover: null }}
      toForm={(r) => ({ name: r.name, description: r.description ?? "", featured_product_uuid: r.featured_product?.uuid ?? "", sort_order: r.sort_order, is_active: r.is_active, cover: null, _cover_url: r.cover_url })}
      toBody={(f) => ({ name: f.name, description: f.description || null, featured_product_uuid: f.featured_product_uuid || null, sort_order: f.sort_order === "" ? 0 : f.sort_order, is_active: f.is_active })}
      columns={[
        {
          key: "name",
          header: t("common.name"),
          render: (r) => (
            <div className="flex items-center gap-3">
              <div className="h-10 w-14 shrink-0 overflow-hidden rounded bg-gray-100 dark:bg-white/5">{r.cover_url && <img src={r.cover_url} alt="" className="size-full object-cover" />}</div>
              <span className="font-medium text-gray-800 dark:text-white/90">{r.name}</span>
            </div>
          ),
        },
        { key: "featured", header: t("collections.featured"), render: (r) => r.featured_product?.name ?? "—" },
        { key: "hints", header: t("styleHits.title"), className: "w-28", render: (r) => r.style_hints_count },
        { key: "status", header: t("common.status"), className: "w-28", render: (r) => (r.is_active ? t("common.active") : t("common.inactive")) },
      ]}
      fields={[
        { name: "name", label: t("common.name"), type: "text", required: true },
        { name: "description", label: t("common.description"), type: "textarea" },
        { name: "featured_product_uuid", label: t("collections.featured"), type: "select", options: products },
        { name: "cover", label: t("common.cover"), type: "file", hint: t("common.imageHint") },
        { name: "sort_order", label: t("common.order"), type: "number", className: "sm:col-span-1" },
        { name: "is_active", label: t("common.active"), type: "checkbox", className: "sm:col-span-1 self-end pb-3" },
      ]}
    />
  );
}
