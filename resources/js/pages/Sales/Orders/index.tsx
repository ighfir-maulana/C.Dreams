import { useTranslation } from "react-i18next";
import { useState } from "react";
import { useNavigate } from "react-router";
import PageMeta from "@/components/common/PageMeta";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import DataTable, { type Column } from "@/components/datatable/DataTable";
import { downloadCsv, ghostBtn, inputClass, StatusPill } from "@/components/admin/ui";
import useDataTable from "@/hooks/useDataTable";
import { rupiah } from "@/store/format";

interface OrderRow {
  uuid: string;
  invoice: string;
  status: string;
  customer: string;
  email: string | null;
  grand_total: number;
  created_at: string;
}

const STATUSES = ["pending_payment", "paid", "processing", "shipped", "completed", "cancelled", "expired"];

export default function Orders() {
  const { t } = useTranslation("admin");
  const navigate = useNavigate();
  const [status, setStatus] = useState("");
  const table = useDataTable<OrderRow>("/admin/orders", { params: { status: status || undefined } });

  const columns: Column<OrderRow>[] = [
    { key: "order_number", header: t("orders.invoice"), sortable: true, render: (o) => <span className="font-mono text-xs font-semibold">{o.invoice}</span> },
    {
      key: "customer",
      header: t("orders.customer"),
      render: (o) => (
        <div>
          <p className="font-medium text-gray-800 dark:text-white/90">{o.customer}</p>
          <p className="text-xs text-gray-500">{o.email}</p>
        </div>
      ),
    },
    { key: "status", header: t("common.status"), render: (o) => <StatusPill status={o.status} /> },
    { key: "grand_total", header: t("orders.total"), sortable: true, render: (o) => rupiah(o.grand_total) },
    {
      key: "created_at",
      header: t("orders.date"),
      sortable: true,
      render: (o) => new Date(o.created_at).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }),
    },
    {
      key: "actions",
      header: "",
      className: "w-24 text-right",
      render: (o) => (
        <button type="button" className="text-sm font-medium text-brand-500 hover:underline" onClick={() => navigate(`/admin/orders/${o.uuid}`)}>
          {t("orders.view")}
        </button>
      ),
    },
  ];

  return (
    <>
      <PageMeta title={`${t("orders.title")} | Dashboard`} description={t("orders.title")} />
      <PageBreadCrumb pageTitle={t("orders.title")} />
      <DataTable<OrderRow>
        columns={columns}
        rows={table.rows}
        rowKey={(o) => o.uuid}
        loading={table.loading}
        meta={table.meta}
        searchValue={table.searchInput}
        onSearchChange={table.setSearchInput}
        searchPlaceholder="Search invoice or customer..."
        sortBy={table.sortBy}
        sortDir={table.sortDir}
        onSort={table.toggleSort}
        onPageChange={table.setPage}
        onPerPageChange={table.setPerPage}
        toolbar={
          <div className="flex flex-wrap gap-2">
          <button type="button" className={ghostBtn} onClick={() => void downloadCsv("/admin/orders/export", "pesanan.csv", { status: status || undefined, search: table.searchInput || undefined })}>{t("common.exportCsv")}</button>
          <select aria-label={t("common.status")} className={`${inputClass} !h-10 w-44`} value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">{t("orders.allStatus")}</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {t(`status.${s}`)}
              </option>
            ))}
          </select>
          </div>
        }
      />
    </>
  );
}
