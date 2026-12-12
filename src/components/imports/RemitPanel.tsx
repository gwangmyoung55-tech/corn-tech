"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { addRemittance, deleteRemittance } from "@/app/(main)/imports/actions";
import { today } from "@/lib/calc";

type Rem = { id: number; date: string; foreignAmount: number; rate: number; krwActual: number; booked: number; memo: string | null };
const fmt = (x: number, d = 0) => x.toLocaleString("ko-KR", { maximumFractionDigits: d });

/** 송금 기록: 외화 미지급 잔액과 환차손익 */
export function RemitPanel({ importId, currency, bookRate, foreignTotal, rems }: {
  importId: number; currency: string; bookRate: number; foreignTotal: number; rems: Rem[];
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const isJPY = currency === "JPY";
  const remitted = rems.reduce((a, r) => a + r.foreignAmount, 0);
  const remain = Math.round((foreignTotal - remitted) * 100) / 100;
  const fx = rems.reduce((a, r) => a + (r.booked - r.krwActual), 0); // + 이익 / − 손실
  const [f, setF] = useState({ date: today(), amount: remain > 0 ? String(remain) : "", rate: String(isJPY ? +(bookRate * 100).toFixed(4) : bookRate), memo: "" });
  const [err, setErr] = useState<string | null>(null);

  function add() {
    const amt = Number(f.amount.replace(/,/g, "")), r = Number(f.rate.replace(/,/g, ""));
    start(async () => {
      const res = await addRemittance(importId, { date: f.date, foreignAmount: amt, rate: isJPY ? r / 100 : r, memo: f.memo || null });
      if (!res.ok) { setErr(res.error); return; }
      setErr(null); router.refresh();
    });
  }
  return (
    <div className="card p-3">
      <h3 className="mb-2 text-sm font-semibold">💴 송금 (외화 미지급)</h3>
      <div className="mb-2 grid grid-cols-2 gap-2 text-sm md:grid-cols-4">
        <div><div className="text-xs text-slate-500">인보이스 합계</div><b className="tabular-nums">{currency} {fmt(foreignTotal, 2)}</b></div>
        <div><div className="text-xs text-slate-500">송금 완료</div><b className="tabular-nums">{currency} {fmt(remitted, 2)}</b></div>
        <div><div className="text-xs text-slate-500">미송금</div><b className={`tabular-nums ${remain > 0 ? "text-red-600" : "text-green-700"}`}>{currency} {fmt(remain, 2)}</b></div>
        <div><div className="text-xs text-slate-500">환차손익 (장부 대비)</div><b className={`tabular-nums ${fx < 0 ? "text-red-600" : "text-green-700"}`}>{fx >= 0 ? "+" : ""}{fmt(fx)}원</b></div>
      </div>
      {rems.length > 0 && (
        <table className="table mb-2">
          <thead><tr><th>송금일</th><th className="num">{currency}</th><th className="num">송금 환율</th><th className="num">실제 원화</th><th className="num">장부 원화</th><th className="num">환차</th><th>메모</th><th /></tr></thead>
          <tbody>
            {rems.map((r) => (
              <tr key={r.id}>
                <td>{r.date}</td>
                <td className="num">{fmt(r.foreignAmount, 2)}</td>
                <td className="num">{isJPY ? `${fmt(r.rate * 100, 2)} /100엔` : fmt(r.rate, 4)}</td>
                <td className="num">{fmt(r.krwActual)}</td>
                <td className="num text-slate-500">{fmt(r.booked)}</td>
                <td className={`num ${r.booked - r.krwActual < 0 ? "text-red-600" : "text-green-700"}`}>{fmt(r.booked - r.krwActual)}</td>
                <td className="text-xs text-slate-500">{r.memo}</td>
                <td><button disabled={pending} onClick={() => { if (confirm("이 송금 기록을 지울까요?")) start(async () => { await deleteRemittance(r.id); router.refresh(); }); }} className="text-xs text-red-500 hover:underline">삭제</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <div className="flex flex-wrap items-end gap-2">
        <div><label className="label">송금일</label><input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} className="input" /></div>
        <div><label className="label">{currency} 금액</label><input value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} inputMode="decimal" className="input w-32 text-right" /></div>
        <div><label className="label">{isJPY ? "송금 환율 (100엔당)" : "송금 환율"}</label><input value={f.rate} onChange={(e) => setF({ ...f, rate: e.target.value })} inputMode="decimal" className="input w-32 text-right" /></div>
        <div className="flex-1"><label className="label">메모</label><input value={f.memo} onChange={(e) => setF({ ...f, memo: e.target.value })} className="input" placeholder="선금 30% 등" /></div>
        <button onClick={add} disabled={pending} className="btn-primary">송금 기록</button>
      </div>
      {err && <p className="mt-1 text-sm text-red-600">{err}</p>}
      <p className="mt-2 text-[11px] text-slate-400">거래처 잔액은 장부 환율로 정리되고, 실제 송금 환율과의 차이는 환차손익으로 따로 보여줍니다.</p>
    </div>
  );
}
