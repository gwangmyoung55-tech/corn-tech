import { won } from "@/lib/format";
import type { RCol, RRow, RTable } from "@/lib/reports";

const cell = (c: RCol, v: RRow[string]) => {
  if (v == null || v === "") return "";
  if (c.pct) return `${v}%`;
  if (c.num && typeof v === "number") return v < 0 ? `-${won(-v)}` : won(v);
  return v;
};

export function ReportView({ title, period, tables }: { title: string; period: string; tables: RTable[] }) {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold">{title} <span className="text-sm font-normal text-slate-500">{period}</span></h2>
      {tables.map((t, ti) => (
        <section key={ti}>
          {t.title && <h3 className="mb-1 text-sm font-semibold text-slate-700">{t.title}</h3>}
          <div className="card overflow-x-auto">
            <table className="table">
              <thead><tr>{t.cols.map((c) => <th key={c.key} className={c.num || c.pct ? "num" : ""}>{c.label}</th>)}</tr></thead>
              <tbody>
                {t.rows.map((r, i) => (
                  <tr key={i} className={r._style === "total" ? "bg-blue-50 font-bold" : r._style === "head" ? "font-semibold" : r._style === "sub" ? "text-slate-600" : ""}>
                    {t.cols.map((c) => <td key={c.key} className={`${c.num || c.pct ? "num" : ""} ${c.num && typeof r[c.key] === "number" && (r[c.key] as number) < 0 ? "text-red-600" : ""}`}>{cell(c, r[c.key])}</td>)}
                  </tr>
                ))}
                {t.rows.length === 0 && <tr><td colSpan={t.cols.length} className="py-8 text-center text-slate-400">자료가 없습니다.</td></tr>}
                {t.total && t.rows.length > 0 && (
                  <tr className="bg-slate-50 font-semibold">{t.cols.map((c) => <td key={c.key} className={c.num || c.pct ? "num" : ""}>{cell(c, t.total![c.key])}</td>)}</tr>
                )}
              </tbody>
            </table>
          </div>
          {t.note && <p className="mt-1 text-xs text-slate-500">{t.note}</p>}
        </section>
      ))}
    </div>
  );
}
