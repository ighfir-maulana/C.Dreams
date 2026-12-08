import { useTranslation } from "react-i18next";
import CrudPage from "@/components/admin/CrudPage";

interface Row {
  uuid: string;
  code: string;
  name: string;
  city: { uuid: string; name: string };
  province: { uuid: string; name: string };
}

export default function District() {
  const { t } = useTranslation("admin");
  return (
    <CrudPage<Row>
      title={t("districts.title")}
      endpoint="/admin/districts"
      rowKey={(r) => r.uuid}
      searchPlaceholder={t("districts.search")}
      defaultSort="code"
      defaultDir="asc"
      deleteLabel={(r) => r.name}
      blank={{ province_uuid: "", city_uuid: "", code: "", name: "" }}
      toForm={(r) => ({ province_uuid: r.province.uuid, city_uuid: r.city.uuid, code: r.code, name: r.name })}
      toBody={(f) => ({ city_uuid: f.city_uuid, code: f.code, name: f.name })}
      columns={[
        { key: "code", header: t("common.code"), className: "w-28", render: (r) => <span className="font-mono text-xs font-semibold">{r.code}</span> },
        { key: "name", header: t("districts.name"), render: (r) => <span className="font-medium text-gray-800 dark:text-white/90">{r.name}</span> },
        { key: "city", header: t("districts.city"), render: (r) => r.city.name },
        { key: "province", header: t("districts.province"), render: (r) => r.province.name },
      ]}
      fields={[
        { name: "province_uuid", label: t("districts.province"), type: "select", required: true, resets: ["city_uuid"], optionsFrom: () => "/regions/provinces" },
        { name: "city_uuid", label: t("districts.city"), type: "select", required: true, optionsFrom: (f) => (f.province_uuid ? `/regions/cities?province=${f.province_uuid}` : null) },
        { name: "code", label: t("common.code"), type: "text", required: true, className: "sm:col-span-1" },
        { name: "name", label: t("districts.name"), type: "text", required: true, className: "sm:col-span-1" },
      ]}
    />
  );
}
