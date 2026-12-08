import { useTranslation } from "react-i18next";
import CrudPage from "@/components/admin/CrudPage";

interface Row {
  uuid: string;
  code: string;
  type: "kelurahan" | "desa";
  name: string;
  full_name: string;
  district: { uuid: string; name: string };
  city: { uuid: string; name: string };
  province: { uuid: string; name: string };
}

export default function Village() {
  const { t } = useTranslation("admin");
  return (
    <CrudPage<Row>
      title={t("villages.title")}
      endpoint="/admin/villages"
      rowKey={(r) => r.uuid}
      searchPlaceholder={t("villages.search")}
      defaultSort="code"
      defaultDir="asc"
      deleteLabel={(r) => r.full_name}
      blank={{ province_uuid: "", city_uuid: "", district_uuid: "", code: "", type: "kelurahan", name: "" }}
      toForm={(r) => ({ province_uuid: r.province.uuid, city_uuid: r.city.uuid, district_uuid: r.district.uuid, code: r.code, type: r.type, name: r.name })}
      toBody={(f) => ({ district_uuid: f.district_uuid, code: f.code, type: f.type, name: f.name })}
      columns={[
        { key: "code", header: t("common.code"), className: "w-32", render: (r) => <span className="font-mono text-xs font-semibold">{r.code}</span> },
        { key: "name", header: t("villages.name"), render: (r) => <span className="font-medium text-gray-800 dark:text-white/90">{r.full_name}</span> },
        { key: "district", header: t("districts.title"), render: (r) => r.district.name },
        { key: "city", header: t("districts.city"), render: (r) => r.city.name },
      ]}
      fields={[
        { name: "province_uuid", label: t("districts.province"), type: "select", resets: ["city_uuid", "district_uuid"], optionsFrom: () => "/regions/provinces", hint: t("villages.provinceHint") },
        { name: "city_uuid", label: t("districts.city"), type: "select", resets: ["district_uuid"], optionsFrom: (f) => (f.province_uuid ? `/regions/cities?province=${f.province_uuid}` : null) },
        { name: "district_uuid", label: t("districts.title"), type: "select", required: true, optionsFrom: (f) => (f.city_uuid ? `/regions/districts?city=${f.city_uuid}` : null) },
        { name: "type", label: t("villages.type"), type: "select", required: true, className: "sm:col-span-1", options: [{ value: "kelurahan", label: t("villages.kelurahan") }, { value: "desa", label: t("villages.desa") }] },
        { name: "code", label: t("common.code"), type: "text", required: true, className: "sm:col-span-1" },
        { name: "name", label: t("villages.name"), type: "text", required: true },
      ]}
    />
  );
}
