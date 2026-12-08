import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import CrudPage, { type Option } from "@/components/admin/CrudPage";
import api from "@/lib/api";

interface Row {
  uuid: string;
  name: string;
  slug: string;
  sort_order: number;
  parent: { uuid: string; name: string } | null;
  products_count: number;
}

export default function Categories() {
  const { t } = useTranslation("admin");
  const [options, setOptions] = useState<Option[]>([]);
  const load = () => api.get("/admin/categories/options").then((r) => setOptions(r.data.data.map((c: { uuid: string; name: string }) => ({ value: c.uuid, label: c.name }))));
  useEffect(() => {
    void load();
  }, []);

  return (
    <CrudPage<Row>
      title={t("categories.title")}
      endpoint="/admin/categories"
      rowKey={(r) => r.uuid}
      searchPlaceholder={t("categories.search")}
      defaultSort="sort_order"
      defaultDir="asc"
      deleteLabel={(r) => r.name}
      onChanged={() => void load()}
      blank={{ name: "", parent_uuid: "", sort_order: 0 }}
      toForm={(r) => ({ name: r.name, parent_uuid: r.parent?.uuid ?? "", sort_order: r.sort_order, _uuid: r.uuid })}
      toBody={(f) => ({ name: f.name, parent_uuid: f.parent_uuid || null, sort_order: f.sort_order === "" ? 0 : f.sort_order })}
      columns={[
        { key: "name", header: t("common.name"), render: (r) => <span className="font-medium text-gray-800 dark:text-white/90">{r.name}</span> },
        { key: "parent", header: t("categories.parent"), render: (r) => r.parent?.name ?? "—" },
        { key: "products", header: t("categories.products"), className: "w-28", render: (r) => r.products_count },
        { key: "sort", header: t("common.order"), className: "w-24", render: (r) => r.sort_order },
      ]}
      fields={[
        { name: "name", label: t("common.name"), type: "text", required: true },
        { name: "parent_uuid", label: t("categories.parent"), type: "select", options: options },
        { name: "sort_order", label: t("common.order"), type: "number" },
      ]}
    />
  );
}
