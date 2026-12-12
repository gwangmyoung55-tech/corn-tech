import "server-only";
import { today } from "./calc";
import { dailyReport, plReport, salesReport, summaryReport, type Report, type SalesBy } from "./reports";

export type ReportTab = "daily" | "day" | "month" | "sales" | "pl";
export const REPORT_TABS: { tab: ReportTab; label: string }[] = [
  { tab: "daily", label: "자금 일보" }, { tab: "day", label: "일계표" }, { tab: "month", label: "월계표" }, { tab: "sales", label: "매출 분석" }, { tab: "pl", label: "간이 손익" },
];

export type ReportParams = { tab: ReportTab; date: string; from: string; to: string; by: SalesBy };

/** 주소창 값 → 보고서 조건 (화면과 엑셀이 함께 씀) */
export function parseReportParams(sp: Record<string, string | undefined>): ReportParams {
  const td = today();
  const tab = (REPORT_TABS.some((t) => t.tab === sp.tab) ? sp.tab : "daily") as ReportTab;
  const ok = (d?: string) => (d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : undefined);
  const defFrom = tab === "month" ? td.slice(0, 5) + "01-01" : td.slice(0, 8) + "01";
  const by = (["partner", "item", "category", "rep"].includes(sp.by ?? "") ? sp.by : "partner") as SalesBy;
  return { tab, date: ok(sp.date) ?? td, from: ok(sp.from) ?? defFrom, to: ok(sp.to) ?? td, by };
}

export function runReport(p: ReportParams): Promise<Report> {
  switch (p.tab) {
    case "daily": return dailyReport(p.date);
    case "day": return summaryReport(p.from, p.to, "day");
    case "month": return summaryReport(p.from, p.to, "month");
    case "sales": return salesReport(p.from, p.to, p.by);
    case "pl": return plReport(p.from, p.to);
  }
}
