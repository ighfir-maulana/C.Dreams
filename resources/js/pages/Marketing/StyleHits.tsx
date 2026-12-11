import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import CrudPage, { type Option } from "@/components/admin/CrudPage";
import VideoField from "@/components/admin/VideoField";
import api from "@/lib/api";

interface Row {
  uuid: string;
  title: string;
  description: string | null;
  cover_url: string | null;
  collection: { uuid: string; name: string } | null;
  products: { uuid: string; name: string }[];
  is_active: boolean;
  video_status: "pending" | "processing" | "ready" | "failed" | null;
  video_error: string | null;
  video_url: string | null;
}

export default function StyleHits() {
  const { t } = useTranslation("admin");
  const [collections, setCollections] = useState<Option[]>([]);
  const [products, setProducts] = useState<Option[]>([]);
  useEffect(() => {
    api.get("/admin/collections/options").then((r) => {
      setCollections(r.data.collections.map((c: { uuid: string; name: string }) => ({ value: c.uuid, label: c.name })));
      setProducts(r.data.products.map((p: { uuid: string; name: string }) => ({ value: p.uuid, label: p.name })));
    });
  }, []);

  return (
    <CrudPage<Row>
      title={t("styleHits.title")}
      endpoint="/admin/style-hints"
      rowKey={(r) => r.uuid}
      searchPlaceholder={t("styleHits.search")}
      defaultSort="id"
      uploadPath="cover"
      deleteLabel={(r) => r.title}
      blank={{ title: "", description: "", collection_uuid: "", product_uuids: [], is_active: true, cover: null }}
      toForm={(r) => ({ title: r.title, description: r.description ?? "", collection_uuid: r.collection?.uuid ?? "", product_uuids: r.products.map((p) => p.uuid), is_active: r.is_active, cover: null, _cover_url: r.cover_url, _uuid: r.uuid, _video: { status: r.video_status, error: r.video_error, video_url: r.video_url } })}
      toBody={(f) => ({ title: f.title, description: f.description || null, collection_uuid: f.collection_uuid || null, product_uuids: f.product_uuids, is_active: f.is_active })}
      columns={[
        {
          key: "title",
          header: t("styleHits.name"),
          render: (r) => (
            <div className="flex items-center gap-3">
              <div className="h-10 w-14 shrink-0 overflow-hidden rounded bg-gray-100 dark:bg-white/5">{r.cover_url && <img src={r.cover_url} alt="" className="size-full object-cover" />}</div>
              <span className="font-medium text-gray-800 dark:text-white/90">{r.title}</span>
            </div>
          ),
        },
        { key: "collection", header: t("collections.title"), render: (r) => r.collection?.name ?? "—" },
        { key: "items", header: t("styleHits.items"), render: (r) => r.products.map((p) => p.name).join(", ") || "—" },
        { key: "video", header: t("video.label"), className: "w-32", render: (r) => (r.video_status ? t(`video.status.${r.video_status}`) : "—") },
        { key: "status", header: t("common.status"), className: "w-28", render: (r) => (r.is_active ? t("common.active") : t("common.inactive")) },
      ]}
      fields={[
        { name: "title", label: t("styleHits.name"), type: "text", required: true },
        { name: "description", label: t("common.description"), type: "textarea" },
        { name: "collection_uuid", label: t("collections.title"), type: "select", options: collections },
        { name: "product_uuids", label: t("styleHits.items"), type: "multicheck", options: products, hint: t("styleHits.itemsHint") },
        { name: "cover", label: t("common.cover"), type: "file", hint: t("common.imageHint") },
        { name: "video", label: t("video.label"), type: "custom", render: (f) => <VideoField key={f._uuid ?? "new"} uuid={f._uuid ?? null} initial={f._video} /> },
        { name: "is_active", label: t("common.active"), type: "checkbox" },
      ]}
    />
  );
}
