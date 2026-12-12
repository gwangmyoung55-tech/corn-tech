"use client";
import { useRouter, useSearchParams } from "next/navigation";

export function PrintToolbar({ showBalanceOption }: { showBalanceOption: boolean }) {
  const router = useRouter();
  const sp = useSearchParams();
  const toggle = (k: string, def: string) => {
    const next = new URLSearchParams(sp);
    next.set(k, (sp.get(k) ?? def) === "1" ? "0" : "1");
    router.replace(`?${next}`);
  };
  const on = (k: string, def: string) => (sp.get(k) ?? def) === "1";
  return (
    <div className="no-print sticky top-0 z-10 flex flex-wrap items-center gap-4 border-b border-slate-200 bg-white px-4 py-2 text-sm">
      <button onClick={() => window.print()} className="btn-primary">🖨️ 인쇄 / PDF 저장</button>
      <label className="flex items-center gap-1"><input type="checkbox" checked={on("copies", "1")} onChange={() => toggle("copies", "1")} /> 2장 (공급받는자용 + 보관용)</label>
      <label className="flex items-center gap-1"><input type="checkbox" checked={on("price", "1")} onChange={() => toggle("price", "1")} /> 단가·금액 인쇄</label>
      {showBalanceOption && <label className="flex items-center gap-1"><input type="checkbox" checked={on("bal", "1")} onChange={() => toggle("bal", "1")} /> 잔액 인쇄</label>}
      <span className="text-xs text-slate-400">PDF는 인쇄 창에서 대상 → &quot;PDF로 저장&quot;</span>
      <button onClick={() => window.close()} className="btn-secondary ml-auto">닫기</button>
    </div>
  );
}
