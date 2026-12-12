import ExcelJS from "exceljs";
import { getSession } from "@/lib/session";
import { can } from "@/lib/permissions";
import { parseReportParams, runReport } from "@/lib/report-params";

/** GET /api/excel/report?tab=&date=&from=&to=&by=  → 보고서 엑셀 (화면과 같은 표) */
export async function GET(req: Request) {
  const s = await getSession();
  if (!s) return new Response("로그인이 필요합니다.", { status: 401 });
  if (!can(s.role, "report.view")) return new Response("권한이 없습니다.", { status: 403 });
  const sp = Object.fromEntries(new URL(req.url).searchParams);
  const rep = await runReport(parseReportParams(sp));

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(rep.title.slice(0, 30).replace(/[\\/?*[\]:]/g, " "));
  ws.addRow([`${rep.title}  (${rep.period})`]).font = { bold: true, size: 14 };
  const widths: number[] = [];
  for (const t of rep.tables) {
    ws.addRow([]);
    if (t.title) ws.addRow([t.title]).font = { bold: true };
    const head = ws.addRow(t.cols.map((c) => c.label));
    head.font = { bold: true };
    head.eachCell((c) => { c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE2E8F0" } }; c.border = { bottom: { style: "thin" } }; });
    const put = (r: Record<string, unknown>, bold: boolean) => {
      const row = ws.addRow(t.cols.map((c) => {
        const v = r[c.key];
        return v == null ? null : c.pct && typeof v === "number" ? v / 100 : v;
      }));
      if (bold) row.font = { bold: true };
      t.cols.forEach((c, i) => {
        const cell = row.getCell(i + 1);
        if (c.num) cell.numFmt = "#,##0;[Red]-#,##0";
        if (c.pct) cell.numFmt = "0.0%";
      });
    };
    for (const r of t.rows) put(r, r._style === "total" || r._style === "head");
    if (t.total && t.rows.length) put(t.total, true);
    if (t.note) ws.addRow([t.note]).font = { italic: true, color: { argb: "FF64748B" }, size: 9 };
    t.cols.forEach((c, i) => {
      const longest = Math.max(c.label.length * 2, ...t.rows.map((r) => String(r[c.key] ?? "").length * (c.num ? 1.2 : 1.6)));
      widths[i] = Math.min(50, Math.max(widths[i] ?? 8, longest + 2));
    });
  }
  widths.forEach((w, i) => { ws.getColumn(i + 1).width = w; });

  const buf = await wb.xlsx.writeBuffer();
  const name = `${rep.title}_${rep.period.replace(/ ~ /, "_")}.xlsx`;
  return new Response(new Uint8Array(buf as ArrayBuffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(name)}`,
    },
  });
}
