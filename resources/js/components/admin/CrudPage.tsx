import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import FilePicker from "@/components/admin/FilePicker";
import { useTranslation } from "react-i18next";
import PageMeta from "@/components/common/PageMeta";
import PageBreadCrumb from "@/components/common/PageBreadCrumb";
import DataTable, { type Column } from "@/components/datatable/DataTable";
import { Modal } from "@/components/ui/modal";
import { apiError, FieldError, ghostBtn, inputClass, labelClass, primaryBtn, validationErrors } from "@/components/admin/ui";
import useDataTable from "@/hooks/useDataTable";
import api from "@/lib/api";
import { PencilIcon, PlusIcon, TrashBinIcon } from "@/icons";

type Form = Record<string, any>;
export interface Option {
  value: string;
  label: string;
}

export interface FieldDef {
  name: string;
  label: string;
  type: "text" | "number" | "textarea" | "select" | "checkbox" | "datetime" | "multicheck" | "file" | "custom";
  required?: boolean;
  hint?: string;
  /** Opsi statis. */
  options?: Option[];
  /** Opsi dari API (mis. wilayah). Return null = belum bisa dimuat (induk belum dipilih). */
  optionsFrom?: (form: Form) => string | null;
  /** Nama field yang dikosongkan ketika field ini berubah (select berantai). */
  resets?: string[];
  className?: string;
  /** Untuk type custom: render sendiri. */
  render?: (form: Form, set: (patch: Form) => void) => ReactNode;
  /** Sembunyikan field bila false. */
  visible?: (form: Form) => boolean;
}

interface Props<Row> {
  title: string;
  /** Endpoint list/CRUD, mis. /admin/vouchers */
  endpoint: string;
  rowKey: (row: Row) => string;
  columns: Column<Row>[];
  fields: FieldDef[];
  blank: Form;
  /** Baris -> nilai awal form (edit). Default: salin semua properti. */
  toForm?: (row: Row) => Form;
  /** Form -> body request. Default: form apa adanya (tanpa field file). */
  toBody?: (form: Form) => Form;
  /** Field bertipe file diunggah ke `${endpoint}/${uuid}/${uploadPath}` setelah simpan. */
  uploadPath?: string;
  searchPlaceholder: string;
  defaultSort?: string;
  defaultDir?: "asc" | "desc";
  params?: Record<string, unknown>;
  toolbarExtra?: ReactNode;
  modalWidth?: string;
  deleteLabel: (row: Row) => string;
  /** Dipanggil setelah simpan/hapus (mis. muat ulang opsi). */
  onChanged?: () => void;
}

function SelectField({ def, form, set }: { def: FieldDef; form: Form; set: (patch: Form) => void }) {
  const { t } = useTranslation("admin");
  const url = def.optionsFrom ? def.optionsFrom(form) : null;
  const [loaded, setLoaded] = useState<Option[]>([]);

  useEffect(() => {
    if (!def.optionsFrom) return;
    if (!url) {
      setLoaded([]);
      return;
    }
    let alive = true;
    api.get(url).then((r) => {
      if (alive) setLoaded((r.data.data as { uuid: string; name: string }[]).map((o) => ({ value: o.uuid, label: o.name })));
    });
    return () => {
      alive = false;
    };
  }, [url, def]);

  const options = def.options ?? loaded;
  return (
    <select
      className={inputClass}
      required={def.required}
      disabled={Boolean(def.optionsFrom) && !url}
      value={form[def.name] ?? ""}
      onChange={(e) => set({ [def.name]: e.target.value, ...Object.fromEntries((def.resets ?? []).map((r) => [r, ""])) })}
    >
      <option value="">{t("common.select")}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export default function CrudPage<Row extends { uuid: string }>(p: Props<Row>) {
  const { t } = useTranslation("admin");
  const table = useDataTable<Row>(p.endpoint, { defaultSort: p.defaultSort, defaultDir: p.defaultDir, params: p.params });
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [form, setForm] = useState<Form>(p.blank);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [saving, setSaving] = useState(false);

  const merge = (patch: Form) => setForm((f) => ({ ...f, ...patch }));

  const open = (row?: Row) => {
    setErrors({});
    setForm(row ? (p.toForm ? p.toForm(row) : { ...(row as Form) }) : p.blank);
    setEditing(row ? row.uuid : "new");
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    const base = p.toBody ? p.toBody(form) : { ...form };
    for (const f of p.fields) if (f.type === "file") delete base[f.name];
    for (const k of Object.keys(base)) if (k.startsWith("_")) delete base[k]; // field bantu UI, bukan data
    try {
      const res = editing === "new" ? await api.post(p.endpoint, base) : await api.put(`${p.endpoint}/${editing}`, base);
      const file = p.fields.find((f) => f.type === "file");
      if (file && p.uploadPath && form[file.name] instanceof File) {
        const fd = new FormData();
        fd.append(file.name, form[file.name]);
        await api.post(`${p.endpoint}/${res.data.uuid}/${p.uploadPath}`, fd);
      }
      setEditing(null);
      table.refresh();
      p.onChanged?.();
    } catch (err) {
      const v = validationErrors(err);
      setErrors(v);
      if (!Object.keys(v).length) alert(apiError(err, t("common.error")));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (row: Row) => {
    if (!confirm(t("common.confirmDelete", { name: p.deleteLabel(row) }))) return;
    try {
      await api.delete(`${p.endpoint}/${row.uuid}`);
      table.refresh();
      p.onChanged?.();
    } catch (err) {
      alert(apiError(err, t("common.error")));
    }
  };

  const columns: Column<Row>[] = [
    ...p.columns,
    {
      key: "actions",
      header: t("common.actions"),
      className: "w-28 text-right",
      render: (row) => (
        <div className="flex justify-end gap-2">
          <button type="button" aria-label={t("common.edit")} title={t("common.edit")} onClick={() => open(row)} className="inline-flex size-8 items-center justify-center rounded-lg text-brand-500 hover:bg-brand-50 dark:hover:bg-brand-500/15">
            <PencilIcon className="size-4" />
          </button>
          <button type="button" aria-label={t("common.delete")} title={t("common.delete")} onClick={() => remove(row)} className="inline-flex size-8 items-center justify-center rounded-lg text-error-500 hover:bg-error-50 dark:hover:bg-error-500/15">
            <TrashBinIcon className="size-4" />
          </button>
        </div>
      ),
    },
  ];

  const renderField = (f: FieldDef) => {
    if (f.visible && !f.visible(form)) return null;
    const err = <FieldError errors={errors} name={f.name} />;
    const hint = f.hint ? <p className="mt-1 text-xs text-gray-500">{f.hint}</p> : null;
    const wrap = (child: ReactNode) => (
      <div key={f.name} className={f.className}>
        {f.type !== "checkbox" && <label className={labelClass}>{f.label}</label>}
        {child}
        {hint}
        {err}
      </div>
    );

    switch (f.type) {
      case "custom":
        return wrap(f.render?.(form, merge));
      case "textarea":
        return wrap(<textarea rows={3} className={`${inputClass} !h-auto py-3`} required={f.required} value={form[f.name] ?? ""} onChange={(e) => merge({ [f.name]: e.target.value })} />);
      case "select":
        return wrap(<SelectField def={f} form={form} set={merge} />);
      case "checkbox":
        return (
          <label key={f.name} className={`flex items-center gap-3 text-sm ${f.className ?? ""}`}>
            <input type="checkbox" className="size-5" checked={Boolean(form[f.name])} onChange={(e) => merge({ [f.name]: e.target.checked })} />
            {f.label}
          </label>
        );
      case "multicheck":
        return wrap(
          <div className="max-h-44 space-y-1 overflow-y-auto rounded-lg border border-gray-300 p-3 dark:border-gray-700">
            {(f.options ?? []).map((o) => (
              <label key={o.value} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={(form[f.name] ?? []).includes(o.value)}
                  onChange={(e) => merge({ [f.name]: e.target.checked ? [...(form[f.name] ?? []), o.value] : (form[f.name] ?? []).filter((v: string) => v !== o.value) })}
                />
                {o.label}
              </label>
            ))}
          </div>,
        );
      case "file":
        return wrap(<FilePicker file={form[f.name] ?? null} currentUrl={form[`_${f.name}_url`]} onChange={(file) => merge({ [f.name]: file })} />);
      case "datetime":
        return wrap(<input type="datetime-local" className={inputClass} value={form[f.name] ?? ""} onChange={(e) => merge({ [f.name]: e.target.value })} />);
      case "number":
        return wrap(<input type="number" min={0} className={inputClass} required={f.required} value={form[f.name] ?? ""} onChange={(e) => merge({ [f.name]: e.target.value === "" ? "" : Number(e.target.value) })} />);
      default:
        return wrap(<input className={inputClass} required={f.required} value={form[f.name] ?? ""} onChange={(e) => merge({ [f.name]: e.target.value })} />);
    }
  };

  return (
    <>
      <PageMeta title={`${p.title} | Dashboard`} description={p.title} />
      <PageBreadCrumb pageTitle={p.title} />
      <DataTable<Row>
        columns={columns}
        rows={table.rows}
        rowKey={(r) => p.rowKey(r)}
        loading={table.loading}
        meta={table.meta}
        searchValue={table.searchInput}
        onSearchChange={table.setSearchInput}
        searchPlaceholder={p.searchPlaceholder}
        sortBy={table.sortBy}
        sortDir={table.sortDir}
        onSort={table.toggleSort}
        onPageChange={table.setPage}
        onPerPageChange={table.setPerPage}
        toolbar={
          <div className="flex flex-wrap gap-2">
            {p.toolbarExtra}
            <button type="button" className={primaryBtn} onClick={() => open()}>
              <PlusIcon className="size-4" /> {t("common.add")}
            </button>
          </div>
        }
      />

      <Modal isOpen={editing !== null} onClose={() => setEditing(null)} className={`${p.modalWidth ?? "max-w-[520px]"} max-h-[90vh] overflow-y-auto p-6`}>
        <form onSubmit={submit} className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
            {editing === "new" ? t("common.addTitle", { name: p.title }) : t("common.editTitle", { name: p.title })}
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">{p.fields.map((f) => (f.className ? renderField(f) : <div key={f.name} className="sm:col-span-2">{renderField(f)}</div>))}</div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" className={ghostBtn} onClick={() => setEditing(null)}>
              {t("common.cancel")}
            </button>
            <button className={primaryBtn} disabled={saving}>
              {saving ? t("common.saving") : t("common.save")}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
