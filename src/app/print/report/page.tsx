import { requireSession } from "@/lib/session";
import { getSettings } from "@/lib/settings";
import { parseReportParams, runReport } from "@/lib/report-params";
import { ReportView } from "@/components/ReportView";
import { PrintButton } from "@/components/PrintButton";

/** 보고서 인쇄 (A4 가로) */
export default async function PrintReport({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireSession("report.view");
  const rep = await runReport(parseReportParams(await searchParams));
  const settings = await getSettings();
  return (
    <div className="min-h-screen bg-white">
      <style>{`
        @page { size: A4 landscape; margin: 10mm; }
        @media print { .no-print { display: none !important; } .card { box-shadow: none; } body { background: white; } }
      `}</style>
      <PrintButton />
      <div className="p-6">
        <p className="mb-1 text-xs text-slate-500">{settings.company.name}</p>
        <ReportView title={rep.title} period={rep.period} tables={rep.tables} />
      </div>
    </div>
  );
}
