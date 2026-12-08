import { useEffect } from "react";
import type { SizeChartData } from "@/store/types";

export default function SizeChartModal({
  chart,
  onClose,
}: {
  chart: SizeChartData;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={chart.name}
    >
      <div
        className="w-full max-w-md bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-2xl font-bold uppercase">{chart.name}</h2>
          <button onClick={onClose} className="min-h-11 min-w-11 text-xs font-semibold uppercase">
            Close
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-center text-sm">
            <thead>
              <tr className="border-b border-black/20">
                {chart.columns.map((c) => (
                  <th key={c} className="px-2 py-2 text-xs font-bold uppercase">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {chart.rows.map((r, i) => (
                <tr key={i} className="border-b border-black/5">
                  {r.map((cell, j) => (
                    <td key={j} className="px-2 py-2">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-cd-gray">
          {chart.unit} {chart.note ? `· ${chart.note}` : ""}
        </p>
      </div>
    </div>
  );
}
