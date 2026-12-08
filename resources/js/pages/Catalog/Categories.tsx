import { useEffect, useState, type FormEvent } from "react";
import PageMeta from "@/components/common/PageMeta";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import DataTable, { type Column } from "@/components/datatable/DataTable";
import { Modal } from "@/components/ui/modal";
import { apiError, FieldError, ghostBtn, inputClass, labelClass, primaryBtn, validationErrors } from "@/components/admin/ui";
import useDataTable from "@/hooks/useDataTable";
import api from "@/lib/api";
import { PencilIcon, PlusIcon, TrashBinIcon } from "@/icons";

interface CategoryRow {
  uuid: string;
  name: string;
  slug: string;
  sort_order: number;
  parent: { uuid: string; name: string } | null;
  products_count: number;
}

const blank = { name: "", parent_uuid: "", sort_order: 0 };

export default function Categories() {
  const table = useDataTable<CategoryRow>("/admin/categories", { defaultSort: "sort_order", defaultDir: "asc" });
  const [options, setOptions] = useState<{ uuid: string; name: string }[]>([]);
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [form, setForm] = useState(blank);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [saving, setSaving] = useState(false);

  const loadOptions = () => api.get("/admin/categories/options").then((r) => setOptions(r.data.data));
  useEffect(() => {
    void loadOptions();
  }, []);

  const open = (c?: CategoryRow) => {
    setErrors({});
    setForm(c ? { name: c.name, parent_uuid: c.parent?.uuid ?? "", sort_order: c.sort_order } : blank);
    setEditing(c ? c.uuid : "new");
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    const body = { ...form, parent_uuid: form.parent_uuid || null };
    try {
      if (editing === "new") await api.post("/admin/categories", body);
      else await api.put(`/admin/categories/${editing}`, body);
      setEditing(null);
      table.refresh();
      void loadOptions();
    } catch (err) {
      setErrors(validationErrors(err));
      if (!Object.keys(validationErrors(err)).length) alert(apiError(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (c: CategoryRow) => {
    if (!confirm(`Delete category "${c.name}"?`)) return;
    try {
      await api.delete(`/admin/categories/${c.uuid}`);
      table.refresh();
      void loadOptions();
    } catch (err) {
      alert(apiError(err));
    }
  };

  const columns: Column<CategoryRow>[] = [
    { key: "no", header: "No", className: "w-16", render: (_, i) => table.meta.from + i },
    { key: "name", header: "Name", render: (c) => <span className="font-medium text-gray-800 dark:text-white/90">{c.name}</span> },
    { key: "parent", header: "Parent", render: (c) => c.parent?.name ?? "—" },
    { key: "products", header: "Products", className: "w-28", render: (c) => c.products_count },
    { key: "sort", header: "Order", className: "w-24", render: (c) => c.sort_order },
    {
      key: "actions",
      header: "Actions",
      className: "w-28 text-right",
      render: (c) => (
        <div className="flex justify-end gap-2">
          <button type="button" aria-label={`Edit ${c.name}`} onClick={() => open(c)} className="inline-flex size-8 items-center justify-center rounded-lg text-brand-500 hover:bg-brand-50 dark:hover:bg-brand-500/15">
            <PencilIcon className="size-4" />
          </button>
          <button type="button" aria-label={`Delete ${c.name}`} onClick={() => remove(c)} className="inline-flex size-8 items-center justify-center rounded-lg text-error-500 hover:bg-error-50 dark:hover:bg-error-500/15">
            <TrashBinIcon className="size-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageMeta title="Categories | Dashboard" description="Manage product categories" />
      <PageBreadCrumb pageTitle="Categories" />
      <DataTable<CategoryRow>
        columns={columns}
        rows={table.rows}
        rowKey={(c) => c.uuid}
        loading={table.loading}
        meta={table.meta}
        searchValue={table.searchInput}
        onSearchChange={table.setSearchInput}
        searchPlaceholder="Search category..."
        sortBy={table.sortBy}
        sortDir={table.sortDir}
        onSort={table.toggleSort}
        onPageChange={table.setPage}
        onPerPageChange={table.setPerPage}
        toolbar={
          <button type="button" className={primaryBtn} onClick={() => open()}>
            <PlusIcon className="size-4" /> Add Category
          </button>
        }
      />

      <Modal isOpen={editing !== null} onClose={() => setEditing(null)} className="max-w-[480px] p-6">
        <form onSubmit={submit} className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">{editing === "new" ? "Add Category" : "Edit Category"}</h3>
          <div>
            <label className={labelClass}>Name</label>
            <input className={inputClass} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            <FieldError errors={errors} name="name" />
          </div>
          <div>
            <label className={labelClass}>Parent category</label>
            <select className={inputClass} value={form.parent_uuid} onChange={(e) => setForm({ ...form, parent_uuid: e.target.value })}>
              <option value="">— none —</option>
              {options.filter((o) => o.uuid !== editing).map((o) => (
                <option key={o.uuid} value={o.uuid}>
                  {o.name}
                </option>
              ))}
            </select>
            <FieldError errors={errors} name="parent_uuid" />
          </div>
          <div>
            <label className={labelClass}>Sort order</label>
            <input type="number" min={0} className={inputClass} value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })} />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" className={ghostBtn} onClick={() => setEditing(null)}>
              Cancel
            </button>
            <button className={primaryBtn} disabled={saving}>
              {saving ? "Saving…" : "Save"}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
