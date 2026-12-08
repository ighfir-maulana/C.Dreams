import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import PageMeta from "@/components/common/PageMeta";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import DataTable, { type Column } from "@/components/datatable/DataTable";
import { apiError, inputClass, primaryBtn } from "@/components/admin/ui";
import useDataTable from "@/hooks/useDataTable";
import api from "@/lib/api";
import { rupiah } from "@/store/format";
import { PencilIcon, PlusIcon, TrashBinIcon } from "@/icons";

interface ProductRow {
  uuid: string;
  name: string;
  price: number;
  sale_price: number | null;
  cost_price: number;
  is_active: boolean;
  total_stock: number;
  category: string | null;
  image_url: string | null;
}

export default function Products() {
  const navigate = useNavigate();
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [categories, setCategories] = useState<{ uuid: string; name: string }[]>([]);
  const table = useDataTable<ProductRow>("/admin/products", { params: { category: category || undefined, status: status || undefined } });

  useEffect(() => {
    api.get("/admin/categories/options").then((r) => setCategories(r.data.data));
  }, []);

  const remove = async (p: ProductRow) => {
    if (!confirm(`Delete product "${p.name}"? Order history is kept.`)) return;
    try {
      await api.delete(`/admin/products/${p.uuid}`);
      table.refresh();
    } catch (err) {
      alert(apiError(err));
    }
  };

  const columns: Column<ProductRow>[] = [
    {
      key: "name",
      header: "Product",
      sortable: true,
      render: (p) => (
        <div className="flex items-center gap-3">
          <div className="size-11 shrink-0 overflow-hidden rounded-lg bg-gray-100 dark:bg-white/5">
            {p.image_url && <img src={p.image_url} alt="" className="size-full object-cover" />}
          </div>
          <div>
            <p className="font-medium text-gray-800 dark:text-white/90">{p.name}</p>
            <p className="text-xs text-gray-500">{p.category}</p>
          </div>
        </div>
      ),
    },
    {
      key: "price",
      header: "Price",
      sortable: true,
      render: (p) => (
        <div>
          <p>{rupiah(p.sale_price ?? p.price)}</p>
          {p.sale_price && <p className="text-xs text-gray-400 line-through">{rupiah(p.price)}</p>}
        </div>
      ),
    },
    { key: "cost", header: "Cost", render: (p) => rupiah(p.cost_price) },
    {
      key: "stock",
      header: "Stock",
      render: (p) => <span className={p.total_stock === 0 ? "font-semibold text-error-500" : ""}>{p.total_stock}</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (p) => (
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${p.is_active ? "bg-success-50 text-success-600" : "bg-gray-100 text-gray-600"}`}>
          {p.is_active ? "Active" : "Hidden"}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      className: "w-28 text-right",
      render: (p) => (
        <div className="flex justify-end gap-2">
          <button type="button" aria-label={`Edit ${p.name}`} onClick={() => navigate(`/admin/products/${p.uuid}/edit`)} className="inline-flex size-8 items-center justify-center rounded-lg text-brand-500 hover:bg-brand-50 dark:hover:bg-brand-500/15">
            <PencilIcon className="size-4" />
          </button>
          <button type="button" aria-label={`Delete ${p.name}`} onClick={() => remove(p)} className="inline-flex size-8 items-center justify-center rounded-lg text-error-500 hover:bg-error-50 dark:hover:bg-error-500/15">
            <TrashBinIcon className="size-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageMeta title="Products | Dashboard" description="Manage products" />
      <PageBreadCrumb pageTitle="Products" />
      <DataTable<ProductRow>
        columns={columns}
        rows={table.rows}
        rowKey={(p) => p.uuid}
        loading={table.loading}
        meta={table.meta}
        searchValue={table.searchInput}
        onSearchChange={table.setSearchInput}
        searchPlaceholder="Search product..."
        sortBy={table.sortBy}
        sortDir={table.sortDir}
        onSort={table.toggleSort}
        onPageChange={table.setPage}
        onPerPageChange={table.setPerPage}
        toolbar={
          <div className="flex flex-wrap gap-2">
            <select aria-label="Category" className={`${inputClass} !h-10 w-40`} value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c.uuid} value={c.uuid}>
                  {c.name}
                </option>
              ))}
            </select>
            <select aria-label="Status" className={`${inputClass} !h-10 w-32`} value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All status</option>
              <option value="active">Active</option>
              <option value="inactive">Hidden</option>
            </select>
            <Link to="/admin/products/create" className={primaryBtn}>
              <PlusIcon className="size-4" /> Add Product
            </Link>
          </div>
        }
      />
    </>
  );
}
