import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router";
import PageMeta from "@/components/common/PageMeta";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import DataTable, { type Column } from "@/components/datatable/DataTable";
import useDataTable from "@/hooks/useDataTable";
import api from "@/lib/api";
import { PencilIcon, PlusIcon, TrashBinIcon } from "@/icons";

export interface province {
  uuid: string;
  code: string;
  name: string;
  created_at: string;
}

export default function provinceList() {
  const { t } = useTranslation("admin");
  const navigate = useNavigate();
  const table = useDataTable<province>("/provinces");

  const handleDelete = async (province: province) => {
    if (!confirm(t("common.confirmDelete", { name: province.name }))) return;

    try {
      await api.delete(`/provinces/${province.uuid}`);
      table.refresh();
    } catch (err: any) {
      alert(err.response?.data?.message ?? t("common.error"));
    }
  };

  const columns: Column<province>[] = [
    {
      key: "no",
      header: "No",
      className: "w-16",
      render: (_, i) => table.meta.from + i,
    },
    {
      key: "code",
      header: t("common.code"),
      sortable: true,
      className: "w-32",
      render: (p) => (
        <span className="inline-flex rounded-md bg-gray-100 px-2.5 py-1 font-mono text-xs font-semibold text-gray-700 dark:bg-white/5 dark:text-gray-300">
          {p.code}
        </span>
      ),
    },
    {
      key: "name",
      header: t("provinces.name"),
      sortable: true,
      render: (p) => (
        <span className="font-medium text-gray-800 dark:text-white/90">
          {p.name}
        </span>
      ),
    },
    {
      key: "created_at",
      header: t("common.created"),
      sortable: true,
      render: (p) =>
        new Date(p.created_at).toLocaleDateString("id-ID", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }),
    },
    {
      key: "actions",
      header: t("common.actions"),
      className: "w-28 text-right",
      render: (p) => (
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => navigate(`/admin/location/province/${p.uuid}/edit`)}
            title={t("common.edit")}
            aria-label={`${t("common.edit")} ${p.name}`}
            className="inline-flex size-8 items-center justify-center rounded-lg text-brand-500 transition-colors hover:bg-brand-50 dark:hover:bg-brand-500/15"
          >
            <PencilIcon className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => handleDelete(p)}
            title={t("common.delete")}
            aria-label={`${t("common.delete")} ${p.name}`}
            className="inline-flex size-8 items-center justify-center rounded-lg text-error-500 transition-colors hover:bg-error-50 dark:hover:bg-error-500/15"
          >
            <TrashBinIcon className="size-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageMeta title={`${t("provinces.title")} | Dashboard`} description={t("provinces.title")} />
      <PageBreadCrumb pageTitle={t("provinces.title")} />

      <DataTable<province>
        columns={columns}
        rows={table.rows}
        rowKey={(p) => p.uuid}
        loading={table.loading}
        meta={table.meta}
        searchValue={table.searchInput}
        onSearchChange={table.setSearchInput}
        searchPlaceholder={t("provinces.search")}
        sortBy={table.sortBy}
        sortDir={table.sortDir}
        onSort={table.toggleSort}
        onPageChange={table.setPage}
        onPerPageChange={table.setPerPage}
        toolbar={
          <Link
            to="/admin/location/province/create"
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white hover:bg-brand-600"
          >
            <PlusIcon className="size-4" />
            {t("provinces.add")}
          </Link>
        }
      />
    </>
  );
}