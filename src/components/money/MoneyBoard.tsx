"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { MoneyForm, type AccountOpt, type Editing, type Mode } from "./MoneyForm";
import { deleteMoney } from "@/app/(main)/money/actions";

export type MoveRow = {
  src: "payment" | "entry" | "transfer"; id: number; date: string; kind: Mode; dir: "in" | "out" | null;
  partnerId: number | null; partnerName: string | null; accountId: number | null; toAccountId: number | null;
  category: string | null; vendor: string | null; amount: number; booked: number; vat: number; fee: number; memo: string | null;
  voucherId: number | null; voucherNo: string | null; voucherType: string | null; importId: number | null; userName: string | null;
  canEdit: boolean;
};

const LABEL: Record<Mode, string> = { in: "입금", out: "출금", adjust: "잔액조정", expense: "경비", income: "기타수입", transfer: "이체" };
const COLOR: Record<Mode, string> = { in: "bg-blue-100 text-blue-800", out: "bg-red-100 text-red-700", adjust: "bg-amber-100 text-amber-800", expense: "bg-rose-100 text-rose-700", income: "bg-teal-100 text-teal-800", transfer: "bg-slate-200 text-slate-700" };
const w = (n: number) => Math.round(n).toLocaleString("ko-KR");

export function MoneyBoard(props: {
  today: string; accounts: AccountOpt[]; modes: Mode[]; expenseCats: readonly string[]; incomeCats: readonly string[]; rows: MoveRow[];
}) {
  const [editing, setEditing] = useState<Editing | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  const acc = new Map(props.accounts.map((a) => [a.id, a.name]));

  const del = (r: MoveRow) => {
    if (!confirm(`${r.date} ${LABEL[r.kind]} ${w(r.amount)}원을 지울까요?`)) return;
    start(async () => {
      const res = await deleteMoney(r.src === "entry" ? "entry" : r.src, r.id);
      if (!res.ok) alert(res.error);
      setEditing(null);
      router.refresh();
    });
  };

  const where = (r: MoveRow) => {
    if (r.kind === "transfer") return `${acc.get(r.accountId!) ?? "?"} → ${acc.get(r.toAccountId!) ?? "?"}`;
    return r.accountId ? acc.get(r.accountId) ?? "" : "";
  };
  const linked = (r: MoveRow) =>
    r.voucherId ? <Link href={`/v/${r.voucherType}/${r.voucherId}`} className="text-blue-700 hover:underline">{r.voucherNo} 동시입금</Link>
      : r.importId && r.src === "payment" ? <Link href={`/imports/${r.importId}`} className="text-blue-700 hover:underline">수입 송금</Link>
        : null;

  return (
    <div className="space-y-3">
      <MoneyForm {...props} editing={editing} onDone={() => setEditing(null)} />
      <ul className="card divide-y divide-slate-100 md:hidden">
        {props.rows.map((r) => {
          const minus = r.kind === "out" || r.kind === "expense" || (r.kind === "adjust" && r.dir === "out");
          return (
            <li key={`m-${r.src}-${r.id}`} className="flex items-center gap-2 px-3 py-2 text-sm">
              <span className={`badge ${COLOR[r.kind]}`}>{LABEL[r.kind]}</span>
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium">{r.partnerName ?? r.category ?? where(r)}</div>
                <div className="truncate text-xs text-slate-400">{r.date} · {where(r)} {r.memo}</div>
              </div>
              <div className="text-right">
                <div className={`font-semibold tabular-nums ${minus ? "text-red-600" : r.kind === "transfer" ? "" : "text-blue-700"}`}>{w(r.amount)}</div>
                {r.canEdit && (
                  <span className="flex justify-end gap-2 text-xs">
                    <button type="button" className="text-blue-700" onClick={() => { setEditing({ ...r, mode: r.kind }); window.scrollTo({ top: 0, behavior: "smooth" }); }}>수정</button>
                    <button type="button" className="text-red-600" disabled={pending} onClick={() => del(r)}>삭제</button>
                  </span>
                )}
              </div>
            </li>
          );
        })}
        {props.rows.length === 0 && <li className="py-8 text-center text-sm text-slate-400">기간 중 입출금이 없습니다.</li>}
      </ul>
      <div className="card hidden overflow-x-auto md:block">
        <table className="table">
          <thead><tr><th>날짜</th><th>구분</th><th>거래처 / 계정</th><th>계좌</th><th className="num">들어온 돈</th><th className="num">나간 돈</th><th>메모</th><th>입력</th><th></th></tr></thead>
          <tbody>
            {props.rows.map((r) => {
              const inflow = r.kind === "in" || r.kind === "income";
              const outflow = r.kind === "out" || r.kind === "expense";
              return (
                <tr key={`${r.src}-${r.id}`} className={editing?.src === r.src && editing.id === r.id ? "bg-amber-50" : ""}>
                  <td>{r.date}</td>
                  <td><span className={`badge ${COLOR[r.kind]}`}>{LABEL[r.kind]}</span></td>
                  <td className="max-w-56 truncate">
                    {r.partnerId ? <Link href={`/partners/${r.partnerId}/ledger`} className="hover:underline">{r.partnerName}</Link> : r.category}
                    {r.vendor && <span className="text-slate-400"> · {r.vendor}</span>}
                  </td>
                  <td className="text-slate-600">{where(r)}</td>
                  <td className="num text-blue-700">{inflow ? w(r.amount) : r.kind === "adjust" && r.dir === "in" ? <span className="text-amber-700">{w(r.amount)}</span> : ""}</td>
                  <td className="num text-red-600">
                    {outflow ? w(r.amount) : r.kind === "transfer" ? <span className="text-slate-600">{w(r.amount)}{r.fee ? <span className="text-xs"> (수수료 {w(r.fee)})</span> : null}</span> : r.kind === "adjust" && r.dir === "out" ? <span className="text-amber-700">{w(r.amount)}</span> : ""}
                    {r.vat ? <div className="text-[11px] text-slate-400">부가세 {w(r.vat)}</div> : null}
                    {r.booked !== r.amount && r.src === "payment" ? <div className="text-[11px] text-slate-400">장부 {w(r.booked)}</div> : null}
                  </td>
                  <td className="max-w-56 truncate text-slate-500">{linked(r)} {r.memo}</td>
                  <td className="text-xs text-slate-400">{r.userName}</td>
                  <td className="text-right">
                    {r.canEdit && (
                      <span className="flex justify-end gap-1">
                        <button type="button" className="text-xs text-blue-700 hover:underline" onClick={() => setEditing({ ...r, mode: r.kind })}>수정</button>
                        <button type="button" className="text-xs text-red-600 hover:underline" disabled={pending} onClick={() => del(r)}>삭제</button>
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
            {props.rows.length === 0 && <tr><td colSpan={9} className="py-10 text-center text-slate-400">기간 중 입출금이 없습니다.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
