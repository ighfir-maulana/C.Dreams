import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import PageMeta from "@/components/common/PageMeta";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import DataTable, { type Column } from "@/components/datatable/DataTable";
import useDataTable from "@/hooks/useDataTable";
import api from "@/lib/api";
import { PencilIcon, PlusIcon, TrashBinIcon } from "@/icons";
import type { province } from "../Province/index";

export type CityType = "kota" | "kabupaten";

export interface City {
  uuid: string;
  code: string;
  type: CityType;
  name: string;
  province?: province;
  created_at: string;
}

const typeBadge: Record<CityType, string> = {
  kota: "bg-blue-light-50 text-blue-light-500 dark:bg-blue-light-500/15 dark:text-blue-light-500",
  kabupaten: "bg-success-50 text-success-600 dark:bg-success-500/15 dark:text-success-500",
};

export default function CityList() {
  const navigate = useNavigate();
  const [provinces, setProvinces] = useState<province[]>([]);
  const [provinceFilter, setProvinceFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");

  const table = useDataTable<City>("/cities", {
    params: {
      ...(provinceFilter ? { province_uuid: provinceFilter } : {}),
      ...(typeFilter ? { type: typeFilter } : {}),
    },
  });

  useEffect(() => {
    api.get("/provinces", { params: { per_page: 100 } }).then(({ data }) => {
      setProvinces(data.data ?? data);
    });
  }, []);

  const handleDelete = async (city: City) => {
    const label = `${city.type === "kota" ? "Kota" : "Kabupaten"} ${city.name}`;
    if (!confirm(`Hapus "${label}"?`)) return;

    try {
      await api.delete(`/cities/${city.uuid}`);
      table.refresh();
    } catch (err: any) {
      alert(err.response?.data?.message ?? "Gagal menghapus data kota/kabupaten");
    }
  };

  const columns: Column<City>[] = [
    {
      key: "no",
      header: "No",
      className: "w-16",
      render: (_, i) => table.meta.from + i,
    },
    {
      key: "code",
      header: "Kode",
      sortable: true,
      className: "w-28",
      render: (c) => (
        <span className="inline-flex rounded-md bg-gray-100 px-2.5 py-1 font-mono text-xs font-semibold text-gray-700 dark:bg-white/5 dark:text-gray-300">
          {c.code}
        </span>
      ),
    },
    {
      key: "type",
      header: "Tipe",
      sortable: true,
      className: "w-32",
      render: (c) => (
        <span
          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
            typeBadge[c.type] ?? "bg-gray-100 text-gray-700 dark:bg-white/5 dark:text-gray-400"
          }`}
        >
          {c.type}
        </span>
      ),
    },
    {
      key: "name",
      header: "Nama Kota / Kabupaten",
      sortable: true,
      render: (c) => (
        <span className="font-medium text-gray-800 dark:text-white/90">
          {c.name}
        </span>
      ),
    },
    {
      key: "province",
      header: "Provinsi",
      render: (c) => c.province?.name ?? "-",
    },
    {
      key: "created_at",
      header: "Dibuat",
      sortable: true,
      render: (c) =>
        new Date(c.created_at).toLocaleDateString("id-ID", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }),
    },
    {
      key: "actions",
      header: "Aksi",
      className: "w-28 text-right",
      render: (c) => (
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => navigate(`/admin/location/city/${c.uuid}/edit`)}
            title="Edit Kota/Kabupaten"
            aria-label={`Edit ${c.name}`}
            className="inline-flex size-8 items-center justify-center rounded-lg text-brand-500 transition-colors hover:bg-brand-50 dark:hover:bg-brand-500/15"
          >
            <PencilIcon className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => handleDelete(c)}
            title="Hapus Kota/Kabupaten"
            aria-label={`Hapus ${c.name}`}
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
      <PageMeta title="Kota / Kabupaten | Dashboard" description="Manajemen data kota dan kabupaten" />
      <PageBreadCrumb pageTitle="Kota / Kabupaten" />

      <DataTable<City>
        columns={columns}
        rows={table.rows}
        rowKey={(c) => c.uuid}
        loading={table.loading}
        meta={table.meta}
        searchValue={table.searchInput}
        onSearchChange={table.setSearchInput}
        searchPlaceholder="Cari kode, nama kota/kabupaten, atau provinsi..."
        sortBy={table.sortBy}
        sortDir={table.sortDir}
        onSort={table.toggleSort}
        onPageChange={table.setPage}
        onPerPageChange={table.setPerPage}
        toolbar={
          <div className="flex flex-wrap gap-3">
            <select
              value={provinceFilter}
              onChange={(e) => setProvinceFilter(e.target.value)}
              className="h-10 rounded-lg border border-gray-300 bg-transparent px-3 text-sm text-gray-800 focus:border-brand-300 focus:outline-hidden dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"
            >
              <option value="">Semua Provinsi</option>
              {provinces.map((p) => (
                <option key={p.uuid} value={p.uuid}>
                  {p.name}
                </option>
              ))}
            </select>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="h-10 rounded-lg border border-gray-300 bg-transparent px-3 text-sm text-gray-800 focus:border-brand-300 focus:outline-hidden dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"
            >
              <option value="">Semua Tipe</option>
              <option value="kota">Kota</option>
              <option value="kabupaten">Kabupaten</option>
            </select>

            <Link
              to="/admin/location/city/create"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white hover:bg-brand-600"
            >
              <PlusIcon className="size-4" />
              Tambah Kota / Kab
            </Link>
          </div>
        }
      />
    </>
  );
}