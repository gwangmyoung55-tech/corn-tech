"use client";
export function PrintButton() {
  return (
    <div className="no-print sticky top-0 z-10 flex items-center gap-2 border-b border-slate-200 bg-white px-4 py-2 text-sm">
      <button onClick={() => window.print()} className="btn-primary">🖨️ 인쇄 / PDF 저장</button>
      <button onClick={() => window.close()} className="btn-secondary ml-auto">닫기</button>
    </div>
  );
}
