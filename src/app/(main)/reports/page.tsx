import Link from "next/link";
import { requireSession } from "@/lib/session";
import { parseReportParams, runReport, REPORT_TABS } from "@/lib/report-params";
import { SALES_BY_LABEL } from "@/lib/reports";
import { ReportView } from "@/components/ReportView";
import { PageHeader } from "@/components/Field";

/** 보고서: 자금 일보, 일계표, 월계표, 매출 분석, 간이 손익 */
export default async function Reports({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireSession("report.view");
  const p = parseReportParams(await searchParams);
  const rep = await runReport(p);
  const qs = new URLSearchParams({ tab: p.tab, date: p.date, from: p.from, to: p.to, by: p.by }).toString();

  return (
    <div className="max-w-6xl">
      <PageHeader title="보고서" desc="모든 숫자는 전표·입출금에서 바로 계산됩니다.">
        <a href={`/api/excel/report?${qs}`} className="btn-secondary">엑셀로 받기</a>
        <Link href={`/print/report?${qs}`} target="_blank" className="btn-secondary">인쇄</Link>
      </PageHeader>
      <div className="mb-3 flex flex-wrap gap-1">
        {REPORT_TABS.map((t) => (
          <Link key={t.tab} href={`?tab=${t.tab}`} className={`rounded-md px-3 py-1.5 text-sm font-medium ${t.tab === p.tab ? "bg-blue-600 text-white" : "bg-white text-slate-700 hover:bg-slate-50 border border-slate-300"}`}>{t.label}</Link>
        ))}
      </div>
      <form className="mb-3 flex flex-wrap items-center gap-2">
        <input type="hidden" name="tab" value={p.tab} />
        {p.tab === "daily" ? (
          <input type="date" name="date" defaultValue={p.date} className="input w-auto" />
        ) : (
          <>
            <input type="date" name="from" defaultValue={p.from} className="input w-auto" />
            <span className="text-slate-400">~</span>
            <input type="date" name="to" defaultValue={p.to} className="input w-auto" />
          </>
        )}
        {p.tab === "sales" && (
          <select name="by" defaultValue={p.by} className="input w-auto">
            {Object.entries(SALES_BY_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        )}
        <button className="btn-secondary">조회</button>
      </form>
      <ReportView title={rep.title} period={rep.period} tables={rep.tables} />
    </div>
  );
}
