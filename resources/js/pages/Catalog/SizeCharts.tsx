import { useTranslation } from "react-i18next";
import CrudPage from "@/components/admin/CrudPage";
import { ghostBtn, inputClass } from "@/components/admin/ui";

interface Row {
  uuid: string;
  slug: string;
  name: string;
  unit: string;
  columns: string[];
  rows: (string | number)[][];
  note: string | null;
  products_count: number;
}

function Matrix({ form, set }: { form: Record<string, any>; set: (p: Record<string, any>) => void }) {
  const { t } = useTranslation("admin");
  const columns: string[] = form.columns;
  const rows: (string | number)[][] = form.rows;

  const setCol = (i: number, v: string) => set({ columns: columns.map((c, n) => (n === i ? v : c)) });
  const setCell = (r: number, c: number, v: string) => set({ rows: rows.map((row, ri) => (ri === r ? row.map((cell, ci) => (ci === c ? v : cell)) : row)) });
  const addCol = () => set({ columns: [...columns, ""], rows: rows.map((r) => [...r, ""]) });
  const delCol = (i: number) => columns.length > 2 && set({ columns: columns.filter((_, n) => n !== i), rows: rows.map((r) => r.filter((_, n) => n !== i)) });
  const addRow = () => set({ rows: [...rows, columns.map(() => "")] });
  const delRow = (i: number) => rows.length > 1 && set({ rows: rows.filter((_, n) => n !== i) });

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr>
            {columns.map((c, i) => (
              <th key={i} className="pb-1 pr-1 font-normal">
                <div className="flex gap-1">
                  <input aria-label={t("sizeCharts.column")} className={`${inputClass} !h-9 min-w-20 !px-2 font-semibold`} value={c} onChange={(e) => setCol(i, e.target.value)} required />
                  <button type="button" aria-label={t("sizeCharts.removeColumn")} className="px-1 text-error-500" onClick={() => delCol(i)}>✕</button>
                </div>
              </th>
            ))}
            <th />
          </tr>
        </thead>
        <tbody>
          {rows.map((row, r) => (
            <tr key={r}>
              {row.map((cell, c) => (
                <td key={c} className="pb-1 pr-1">
                  <input aria-label={`${r + 1}/${c + 1}`} className={`${inputClass} !h-9 min-w-20 !px-2`} value={cell} onChange={(e) => setCell(r, c, e.target.value)} />
                </td>
              ))}
              <td className="pb-1">
                <button type="button" aria-label={t("sizeCharts.removeRow")} className="px-1 text-error-500" onClick={() => delRow(r)}>✕</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-2 flex gap-2">
        <button type="button" className={ghostBtn} onClick={addRow}>{t("sizeCharts.addRow")}</button>
        <button type="button" className={ghostBtn} onClick={addCol}>{t("sizeCharts.addColumn")}</button>
      </div>
    </div>
  );
}

export default function SizeCharts() {
  const { t } = useTranslation("admin");
  return (
    <CrudPage<Row>
      title={t("sizeCharts.title")}
      endpoint="/admin/size-charts"
      rowKey={(r) => r.uuid}
      searchPlaceholder={t("sizeCharts.search")}
      defaultSort="name"
      defaultDir="asc"
      modalWidth="max-w-[760px]"
      deleteLabel={(r) => r.name}
      blank={{ name: "", unit: "cm", columns: ["Size", ""], rows: [["", ""]], note: "" }}
      toForm={(r) => ({ name: r.name, unit: r.unit, columns: [...r.columns], rows: r.rows.map((x) => [...x]), note: r.note ?? "" })}
      toBody={(f) => ({ name: f.name, unit: f.unit, columns: f.columns, rows: f.rows, note: f.note || null })}
      columns={[
        { key: "name", header: t("common.name"), render: (r) => <span className="font-medium text-gray-800 dark:text-white/90">{r.name}</span> },
        { key: "unit", header: t("sizeCharts.unit"), className: "w-24", render: (r) => r.unit },
        { key: "size", header: t("sizeCharts.table"), render: (r) => `${r.rows.length} × ${r.columns.length}` },
        { key: "products", header: t("categories.products"), className: "w-28", render: (r) => r.products_count },
      ]}
      fields={[
        { name: "name", label: t("common.name"), type: "text", required: true, className: "sm:col-span-1" },
        { name: "unit", label: t("sizeCharts.unit"), type: "text", required: true, className: "sm:col-span-1" },
        { name: "matrix", label: t("sizeCharts.table"), type: "custom", render: (f, set) => <Matrix form={f} set={set} />, hint: t("sizeCharts.tableHint") },
        { name: "note", label: t("sizeCharts.note"), type: "textarea" },
      ]}
    />
  );
}
