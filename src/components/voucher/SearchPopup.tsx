"use client";
import { useEffect, useRef, useState } from "react";

/**
 * 검색 결과 팝업. ↑↓ 로 고르고 Enter 로 선택, Esc 로 닫기.
 * 검색어가 맞는 결과가 딱 1개면 팝업 없이 바로 선택 (호출하는 쪽에서 처리)
 */
export function SearchPopup<T extends { id: number }>({ title, rows, columns, onPick, onClose }: {
  title: string;
  rows: T[];
  columns: { label: string; render: (r: T) => React.ReactNode; className?: string }[];
  onPick: (r: T) => void;
  onClose: () => void;
}) {
  const [sel, setSel] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(rows.length - 1, s + 1)); }
      else if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); }
      else if (e.key === "PageDown") { e.preventDefault(); setSel((s) => Math.min(rows.length - 1, s + 10)); }
      else if (e.key === "PageUp") { e.preventDefault(); setSel((s) => Math.max(0, s - 10)); }
      else if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); if (rows[sel]) onPick(rows[sel]); }
      else if (e.key === "Escape") { e.preventDefault(); onClose(); }
    };
    window.addEventListener("keydown", h, true);
    return () => window.removeEventListener("keydown", h, true);
  }, [rows, sel, onPick, onClose]);

  useEffect(() => {
    listRef.current?.querySelector(`[data-i="${sel}"]`)?.scrollIntoView({ block: "nearest" });
  }, [sel]);

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/30 p-2 pt-16 md:pt-24" onMouseDown={onClose}>
      <div className="card flex max-h-[70vh] w-full max-w-3xl flex-col overflow-hidden" onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex items-center border-b border-slate-200 px-3 py-2 text-sm">
          <b>{title}</b>
          <span className="ml-2 text-xs text-slate-400">{rows.length}건 · ↑↓ 이동 · Enter 선택 · Esc 닫기</span>
          <button type="button" onClick={onClose} className="ml-auto text-slate-400 hover:text-slate-700">✕</button>
        </div>
        <div ref={listRef} className="overflow-auto">
          {rows.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-400">검색 결과가 없습니다.</p>
          ) : (
            <table className="table">
              <thead><tr>{columns.map((c) => <th key={c.label} className={c.className}>{c.label}</th>)}</tr></thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={r.id} data-i={i} onMouseEnter={() => setSel(i)} onClick={() => onPick(r)}
                    className={`cursor-pointer ${i === sel ? "!bg-blue-100" : ""}`}>
                    {columns.map((c) => <td key={c.label} className={c.className}>{c.render(r)}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
