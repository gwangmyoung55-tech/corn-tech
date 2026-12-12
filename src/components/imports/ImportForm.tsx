"use client";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, useTransition } from "react";
import { computeLanded, ALLOC_LABEL, COST_KINDS, STATUS_LABEL, type AllocT } from "@/lib/landed";
import { today } from "@/lib/calc";
import { saveImport, receiveImport, cancelReceive, deleteImport, type ImportPayload } from "@/app/(main)/imports/actions";
import { SearchPopup } from "@/components/voucher/SearchPopup";

export type ImpItem = {
  id: number; code: string; name: string; spec: string | null; brand: string | null; unit: string; boxQty: number; boxUnit: string;
  cost: number | null; foreignPrice: number | null; wholesale: number; stock: number;
};
type Status = keyof typeof STATUS_LABEL;
export type ImportInitial = {
  id: number | null; no: string | null; partnerId: number | null; status: Status; currency: string; exchangeRate: number;
  incoterms: string; orderDate: string; shipDate: string; etaDate: string; arrivalDate: string; clearDate: string; receivedDate: string | null;
  blNo: string; invoiceNo: string; declNo: string; warehouseId: number | null; memo: string; voucherNo: string | null;
  lines: { item: ImpItem; qty: number; foreignPrice: number; weight: number; memo: string | null }[];
  costs: { kind: string; amount: number; alloc: AllocT; include: boolean; vendor: string | null; date: string | null; memo: string | null }[];
};
type Line = { key: number; item: ImpItem | null; query: string; qty: string; fp: string; weight: string; memo: string };
type Cost = { key: number; kind: string; amount: string; alloc: AllocT; include: boolean; vendor: string; memo: string };

const n = (s: string) => { const x = Number(String(s).replace(/,/g, "")); return Number.isFinite(x) ? x : 0; };
const fmt = (x: number, d = 0) => x.toLocaleString("ko-KR", { maximumFractionDigits: d });
let seq = 1;
const blankLine = (): Line => ({ key: seq++, item: null, query: "", qty: "", fp: "", weight: "", memo: "" });
const blankCost = (kind = "", alloc: AllocT = "amount"): Cost => ({ key: seq++, kind, amount: "", alloc, include: kind !== "수입부가세", vendor: "", memo: "" });

export function ImportForm({ initial, partners, warehouses }: {
  initial: ImportInitial;
  partners: { id: number; name: string; currency: string }[];
  warehouses: { id: number; name: string; isDefault: boolean }[];
}) {
  const router = useRouter();
  const ref = useRef<HTMLDivElement>(null);
  const [pending, start] = useTransition();
  const [h, setH] = useState({
    partnerId: initial.partnerId ?? partners[0]?.id ?? 0, status: initial.status, currency: initial.currency,
    rateInput: String(initial.currency === "JPY" ? +(initial.exchangeRate * 100).toFixed(4) : initial.exchangeRate),
    incoterms: initial.incoterms, orderDate: initial.orderDate, shipDate: initial.shipDate, etaDate: initial.etaDate,
    arrivalDate: initial.arrivalDate, clearDate: initial.clearDate, blNo: initial.blNo, invoiceNo: initial.invoiceNo, declNo: initial.declNo,
    warehouseId: initial.warehouseId ?? warehouses.find((w) => w.isDefault)?.id ?? null, memo: initial.memo,
  });
  const [lines, setLines] = useState<Line[]>(() => [
    ...initial.lines.map((l) => ({ key: seq++, item: l.item, query: l.item.name, qty: String(l.qty), fp: String(l.foreignPrice), weight: l.weight ? String(l.weight) : "", memo: l.memo ?? "" })),
    blankLine(),
  ]);
  const [costs, setCosts] = useState<Cost[]>(() => initial.costs.length
    ? initial.costs.map((c) => ({ key: seq++, kind: c.kind, amount: String(c.amount), alloc: c.alloc, include: c.include, vendor: c.vendor ?? "", memo: c.memo ?? "" }))
    : [blankCost("해상운임", "weight"), blankCost("관세", "amount"), blankCost("통관수수료", "amount"), blankCost("내륙운송", "weight"), blankCost("수입부가세", "amount")]);
  const [popup, setPopup] = useState<null | { row: number; rows: ImpItem[] }>(null);
  const [msg, setMsg] = useState<null | { ok: boolean; text: string }>(null);
  const received = initial.status === "received";
  const isJPY = h.currency.toUpperCase() === "JPY";
  const rate = isJPY ? n(h.rateInput) / 100 : n(h.rateInput);
  const set = (patch: Partial<typeof h>) => setH((x) => ({ ...x, ...patch }));

  const valid = lines.filter((l) => l.item);
  const calc = useMemo(() => computeLanded(
    valid.map((l) => ({ qty: n(l.qty), foreignPrice: n(l.fp), weight: n(l.weight) })),
    costs.map((c) => ({ amount: n(c.amount), alloc: c.alloc, include: c.include })),
    rate,
  ), [valid, costs, rate]);
  const calcByKey = new Map(valid.map((l, i) => [l.key, calc.lines[i]]));

  const focus = (sel: string) => {
    const go = () => { const el = ref.current?.querySelector<HTMLInputElement>(sel); if (!el || el.disabled) return false; el.focus(); el.select?.(); return true; };
    if (!go()) requestAnimationFrame(() => { if (!go()) setTimeout(go, 30); });
  };
  const setLine = (i: number, p: Partial<Line>) => setLines((ls) => ls.map((l, k) => (k === i ? { ...l, ...p } : l)));
  const setCost = (i: number, p: Partial<Cost>) => setCosts((cs) => cs.map((c, k) => (k === i ? { ...c, ...p } : c)));

  async function searchItem(i: number) {
    const r = await fetch(`/api/search/items?type=purchase&q=${encodeURIComponent(lines[i].query)}`);
    const rows: ImpItem[] = await r.json();
    if (rows.length === 1) pickItem(i, rows[0]); else setPopup({ row: i, rows });
  }
  function pickItem(i: number, it: ImpItem) {
    setLines((ls) => {
      const next = ls.map((l, k) => (k === i ? { ...l, item: it, query: it.name, fp: l.fp || (it.foreignPrice ? String(it.foreignPrice) : "") } : l));
      if (i === next.length - 1) next.push(blankLine());
      return next;
    });
    setPopup(null);
    focus(`[data-row="${i}"][data-col=qty]`);
  }
  function onKey(e: React.KeyboardEvent<HTMLInputElement>, i: number, col: string) {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const l = lines[i];
    if (col === "item") {
      if (!l.query.trim() && !l.item) { focus(`[data-cost="0"]`); return; }
      if (l.item && l.query === l.item.name) focus(`[data-row="${i}"][data-col=qty]`); else searchItem(i);
    } else if (col === "qty") focus(`[data-row="${i}"][data-col=fp]`);
    else if (col === "fp") focus(`[data-row="${i}"][data-col=weight]`);
    else focus(`[data-row="${i + 1}"][data-col=item]`);
  }

  function payload(): ImportPayload | string {
    if (!h.partnerId) return "수입처를 선택하세요. (거래처 등록에서 구분을 '수입처'로)";
    if (!(rate > 0)) return "환율을 입력하세요.";
    if (!valid.length) return "품목을 1개 이상 입력하세요.";
    const bad = valid.find((l) => !(n(l.qty) > 0));
    if (bad) return `${bad.item!.name} 수량을 입력하세요.`;
    const d = (x: string) => x || null;
    return {
      id: initial.id, partnerId: h.partnerId, status: h.status, currency: h.currency.toUpperCase(), exchangeRate: rate,
      incoterms: d(h.incoterms), orderDate: h.orderDate, shipDate: d(h.shipDate), etaDate: d(h.etaDate), arrivalDate: d(h.arrivalDate), clearDate: d(h.clearDate),
      blNo: d(h.blNo), invoiceNo: d(h.invoiceNo), declNo: d(h.declNo), warehouseId: h.warehouseId, memo: d(h.memo),
      lines: valid.map((l) => ({ itemId: l.item!.id, qty: n(l.qty), foreignPrice: n(l.fp), weight: n(l.weight), memo: l.memo.trim() || null })),
      costs: costs.filter((c) => c.kind.trim() && n(c.amount)).map((c) => ({ kind: c.kind.trim(), amount: n(c.amount), alloc: c.alloc, include: c.include, vendor: c.vendor.trim() || null, date: null, memo: c.memo.trim() || null })),
    };
  }
  function save(then?: "receive") {
    const p = payload();
    if (typeof p === "string") { setMsg({ ok: false, text: p }); return; }
    let rdate = today();
    if (then === "receive") {
      const d = prompt("입고일 (YYYY-MM-DD)\n입고 처리하면 매입 전표가 만들어지고 재고가 늘며, 품목 원가가 입고원가로 바뀝니다.", today());
      if (!d) return;
      rdate = d;
    }
    start(async () => {
      const r = await saveImport(p);
      if (!r.ok) { setMsg({ ok: false, text: r.error }); return; }
      if (then === "receive") {
        const rr = await receiveImport(r.id, rdate);
        if (!rr.ok) { setMsg({ ok: false, text: rr.error }); return; }
      }
      setMsg({ ok: true, text: then === "receive" ? `${r.no} 입고 처리했습니다.` : `${r.no} 저장했습니다.` });
      if (!initial.id) router.replace(`/imports/${r.id}`);
      router.refresh();
    });
  }
  function run(fn: () => Promise<{ ok: boolean; error?: string }>, confirmText: string, after: string) {
    if (!confirm(confirmText)) return;
    start(async () => {
      const r = await fn();
      if (!r.ok) { setMsg({ ok: false, text: r.error ?? "실패" }); return; }
      router.push(after); router.refresh();
    });
  }

  const dis = pending;
  const lockLines = received || pending;
  const statusOrder: Status[] = ["ordered", "shipped", "arrived", "cleared"];

  return (
    <div ref={ref} className="space-y-3" onKeyDown={(e) => { if (e.key === "F9" && !popup) { e.preventDefault(); save(); } }}>
      {msg && <div className={`rounded p-2 text-sm font-medium ${msg.ok ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>{msg.ok ? "✓" : "⚠️"} {msg.text}</div>}
      {received && (
        <div className="rounded border border-green-200 bg-green-50 p-2 text-sm text-green-800">
          ✅ {initial.receivedDate} 입고 완료 (매입 전표 {initial.voucherNo}). 품목·수량은 잠겨 있고, <b>환율·부대비용은 수정하면 원가가 다시 계산</b>됩니다.
        </div>
      )}

      {/* 진행 상태 */}
      <div className="card flex flex-wrap items-center gap-1 p-2 text-sm">
        {[...statusOrder, "received" as Status].map((st, i) => {
          const cur = received ? 4 : statusOrder.indexOf(h.status);
          const done = i <= cur;
          return (
            <div key={st} className="flex items-center gap-1">
              {i > 0 && <span className={`h-0.5 w-4 md:w-8 ${done ? "bg-blue-500" : "bg-slate-200"}`} />}
              <button type="button" disabled={received || st === "received" || dis} onClick={() => set({ status: st })}
                className={`rounded-full px-3 py-1 text-xs font-medium ${done ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-500"} ${h.status === st && !received ? "ring-2 ring-blue-300" : ""}`}>
                {STATUS_LABEL[st]}
              </button>
            </div>
          );
        })}
        {h.status === "cancelled" && <span className="badge ml-2 bg-red-100 text-red-700">취소됨</span>}
      </div>

      {/* 머리 */}
      <div className="card grid grid-cols-2 gap-3 p-3 md:grid-cols-6">
        <div className="col-span-2">
          <label className="label">수입처</label>
          <select value={h.partnerId} disabled={lockLines} className="input"
            onChange={(e) => { const p = partners.find((x) => x.id === Number(e.target.value)); set({ partnerId: Number(e.target.value), currency: p?.currency && p.currency !== "KRW" ? p.currency : h.currency }); }}>
            {partners.length === 0 && <option value={0}>수입처 없음 — 거래처에서 구분 &apos;수입처&apos;로 등록</option>}
            {partners.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label">통화</label>
          <input value={h.currency} onChange={(e) => set({ currency: e.target.value.toUpperCase() })} disabled={dis} className="input" />
        </div>
        <div>
          <label className="label">{isJPY ? "장부 환율 (100엔당 원)" : `장부 환율 (1${h.currency}당 원)`}</label>
          <input value={h.rateInput} onChange={(e) => set({ rateInput: e.target.value })} disabled={dis} inputMode="decimal" className="input text-right tabular-nums" placeholder={isJPY ? "예: 920.5" : ""} />
          <p className="mt-0.5 text-[11px] text-slate-400">수입신고필증의 과세환율 권장</p>
        </div>
        <div>
          <label className="label">인코텀즈</label>
          <input value={h.incoterms} onChange={(e) => set({ incoterms: e.target.value.toUpperCase() })} disabled={dis} className="input" placeholder="FOB / CIF / EXW" list="incoterms" />
          <datalist id="incoterms">{["EXW", "FOB", "CFR", "CIF", "DAP", "DDP"].map((x) => <option key={x} value={x} />)}</datalist>
        </div>
        <div>
          <label className="label">입고 창고</label>
          <select value={h.warehouseId ?? ""} onChange={(e) => set({ warehouseId: Number(e.target.value) || null })} disabled={lockLines} className="input">
            {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
        </div>
        {([["orderDate", "발주일"], ["shipDate", "선적일(ETD)"], ["etaDate", "입항 예정(ETA)"], ["arrivalDate", "입항일"], ["clearDate", "통관일"]] as const).map(([k, l]) => (
          <div key={k}><label className="label">{l}</label><input type="date" value={h[k]} onChange={(e) => set({ [k]: e.target.value })} disabled={dis} className="input" /></div>
        ))}
        <div />
        <div><label className="label">인보이스 번호</label><input value={h.invoiceNo} onChange={(e) => set({ invoiceNo: e.target.value })} disabled={dis} className="input" /></div>
        <div><label className="label">B/L 번호</label><input value={h.blNo} onChange={(e) => set({ blNo: e.target.value })} disabled={dis} className="input" /></div>
        <div className="col-span-2"><label className="label">수입신고번호</label><input value={h.declNo} onChange={(e) => set({ declNo: e.target.value })} disabled={dis} className="input" /></div>
        <div className="col-span-2"><label className="label">메모</label><input value={h.memo} onChange={(e) => set({ memo: e.target.value })} disabled={dis} className="input" /></div>
      </div>

      {/* 품목 */}
      <div className="card overflow-x-auto">
        <table className="table min-w-[1000px]">
          <thead>
            <tr>
              <th className="w-8">#</th><th className="w-64">품목 (한두 글자 + Enter)</th><th className="num w-20">수량</th><th className="num w-24">{h.currency} 단가</th>
              <th className="num w-20">중량kg</th><th className="num">{h.currency} 금액</th><th className="num">원화 물품가</th><th className="num">부대비용</th>
              <th className="num">입고 단가</th><th className="num">기존 원가</th><th className="num">도매가 마진</th><th className="w-6" />
            </tr>
          </thead>
          <tbody>
            {lines.map((l, i) => {
              const c = calcByKey.get(l.key);
              const diff = c && l.item?.cost ? (c.unitCost - l.item.cost) / l.item.cost : null;
              const margin = c && l.item?.wholesale ? (l.item.wholesale - c.unitCost) / l.item.wholesale : null;
              return (
                <tr key={l.key}>
                  <td className="text-xs text-slate-400">{i + 1}</td>
                  <td>
                    <input data-row={i} data-col="item" value={l.query} disabled={lockLines} autoComplete="off" className="input" placeholder={i === lines.length - 1 ? "품목 검색" : ""}
                      onChange={(e) => setLine(i, { query: e.target.value, ...(l.item && e.target.value !== l.item.name ? { item: null } : {}) })} onKeyDown={(e) => onKey(e, i, "item")} />
                    {l.item && <div className="mt-0.5 text-[11px] text-slate-400">{l.item.spec} · {l.item.unit}{l.item.boxQty > 1 ? ` (1${l.item.boxUnit}=${l.item.boxQty})` : ""}</div>}
                  </td>
                  <td><input data-row={i} data-col="qty" value={l.qty} disabled={lockLines || !l.item} inputMode="decimal" className="input text-right" onChange={(e) => setLine(i, { qty: e.target.value })} onKeyDown={(e) => onKey(e, i, "qty")} /></td>
                  <td><input data-row={i} data-col="fp" value={l.fp} disabled={dis || !l.item} inputMode="decimal" className="input text-right" onChange={(e) => setLine(i, { fp: e.target.value })} onKeyDown={(e) => onKey(e, i, "fp")} /></td>
                  <td><input data-row={i} data-col="weight" value={l.weight} disabled={dis || !l.item} inputMode="decimal" className="input text-right" placeholder="선택" onChange={(e) => setLine(i, { weight: e.target.value })} onKeyDown={(e) => onKey(e, i, "weight")} /></td>
                  <td className="num">{c ? fmt(c.foreignAmount, 2) : ""}</td>
                  <td className="num">{c ? fmt(c.goodsKrw) : ""}</td>
                  <td className="num text-slate-500">{c ? fmt(c.allocated) : ""}</td>
                  <td className="num font-semibold text-blue-800">{c ? fmt(c.unitCost) : ""}</td>
                  <td className="num text-slate-500">{l.item?.cost ? fmt(l.item.cost) : ""}{diff !== null && Math.abs(diff) >= 0.005 && <span className={`ml-1 text-[11px] ${diff > 0 ? "text-red-600" : "text-green-600"}`}>{diff > 0 ? "▲" : "▼"}{fmt(Math.abs(diff) * 100, 1)}%</span>}</td>
                  <td className={`num ${margin !== null && margin < 0.1 ? "font-semibold text-red-600" : "text-slate-600"}`}>{margin !== null ? `${fmt(margin * 100, 1)}%` : ""}</td>
                  <td>{!lockLines && l.item && <button type="button" onClick={() => setLines((ls) => ls.filter((_, k) => k !== i))} className="text-slate-300 hover:text-red-500">✕</button>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="grid gap-3 lg:grid-cols-3">
        {/* 부대비용 */}
        <div className="card p-3 lg:col-span-2">
          <h3 className="mb-2 text-sm font-semibold">부대비용 (원화) <span className="font-normal text-slate-400">— 늦게 온 청구서도 입고 후 추가 가능</span></h3>
          <div className="space-y-1.5">
            {costs.map((c, i) => (
              <div key={c.key} className="grid grid-cols-12 items-center gap-1.5">
                <input data-cost={i} value={c.kind} onChange={(e) => setCost(i, { kind: e.target.value, ...(e.target.value === "수입부가세" ? { include: false } : {}) })} disabled={dis} list="costkinds" className="input col-span-3" placeholder="항목" />
                <input value={c.amount} onChange={(e) => setCost(i, { amount: e.target.value })} disabled={dis} inputMode="decimal" className="input col-span-3 text-right tabular-nums" placeholder="금액"
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (i === costs.length - 1) setCosts((cs) => [...cs, blankCost()]); focus(`[data-cost="${i + 1}"]`); } }} />
                <select value={c.alloc} onChange={(e) => setCost(i, { alloc: e.target.value as AllocT })} disabled={dis || !c.include} className="input col-span-2 text-xs">
                  {Object.entries(ALLOC_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
                <label className="col-span-1 flex items-center gap-1 text-xs" title="원가에 포함"><input type="checkbox" checked={c.include} onChange={(e) => setCost(i, { include: e.target.checked })} disabled={dis} />원가</label>
                <input value={c.vendor} onChange={(e) => setCost(i, { vendor: e.target.value })} disabled={dis} className="input col-span-2 text-xs" placeholder="청구처" />
                <button type="button" onClick={() => setCosts((cs) => cs.filter((_, k) => k !== i))} disabled={dis} className="col-span-1 text-slate-300 hover:text-red-500">✕</button>
              </div>
            ))}
            <datalist id="costkinds">{COST_KINDS.map((k) => <option key={k} value={k} />)}</datalist>
            <button type="button" onClick={() => setCosts((cs) => [...cs, blankCost()])} disabled={dis} className="text-xs text-blue-600 hover:underline">+ 비용 추가</button>
            <p className="text-[11px] text-slate-400">수입부가세는 나중에 공제받으므로 원가에서 제외(체크 해제)가 기본입니다. 운임은 무게 비율, 관세는 금액 비율이 일반적입니다.</p>
          </div>
        </div>

        {/* 합계 */}
        <div className="card space-y-1 p-3 text-sm">
          <R k={`${h.currency} 합계`} v={fmt(calc.foreignTotal, 2)} />
          <R k="원화 물품가" v={`${fmt(calc.goodsTotal)}원`} />
          <R k="부대비용 (원가 포함)" v={`${fmt(calc.costTotal)}원`} />
          {calc.excluded !== 0 && <R k="원가 제외 (수입부가세 등)" v={`${fmt(calc.excluded)}원`} muted />}
          <div className="flex justify-between border-t border-slate-200 pt-1 text-lg font-bold"><span>총 입고원가</span><span className="tabular-nums">{fmt(calc.landedTotal)}원</span></div>
          <R k="부대비용률" v={`${fmt(calc.costRate * 100, 1)}%`} muted />
          {isJPY && rate > 0 && <R k="적용 환율" v={`100엔 = ${fmt(rate * 100, 2)}원`} muted />}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => save()} disabled={pending} className="btn-primary">{pending ? "처리 중..." : "저장 (F9)"}</button>
        {!received && h.status !== "cancelled" && <button type="button" onClick={() => save("receive")} disabled={pending} className="btn-secondary border-green-400 text-green-700">📦 저장 + 입고 처리</button>}
        {received && <button type="button" onClick={() => run(() => cancelReceive(initial.id!), "입고를 취소할까요?\n매입 전표가 삭제되고 재고가 줄어듭니다.", `/imports/${initial.id}`)} disabled={pending} className="btn-danger">입고 취소</button>}
        {!received && initial.id && h.status !== "cancelled" && <button type="button" onClick={() => set({ status: "cancelled" })} disabled={pending} className="btn-secondary">수입 취소로 표시</button>}
        {!received && initial.id && <button type="button" onClick={() => run(() => deleteImport(initial.id!), `${initial.no} 수입 건을 삭제할까요?`, "/imports")} disabled={pending} className="btn-danger ml-auto">삭제</button>}
      </div>

      {popup && (
        <SearchPopup title="품목 선택" rows={popup.rows} onPick={(r) => pickItem(popup.row, r)} onClose={() => { const row = popup.row; setPopup(null); focus(`[data-row="${row}"][data-col=item]`); }}
          columns={[
            { label: "코드", render: (r) => <span className="text-slate-500">{r.code}</span> },
            { label: "품명", render: (r) => <b>{r.name}</b> },
            { label: "규격", render: (r) => r.spec },
            { label: "브랜드", render: (r) => r.brand },
            { label: "수입단가", className: "num", render: (r) => (r.foreignPrice ? fmt(r.foreignPrice, 2) : "") },
            { label: "현재 원가", className: "num", render: (r) => fmt(r.cost ?? 0) },
          ]} />
      )}
    </div>
  );
}

function R({ k, v, muted }: { k: string; v: string; muted?: boolean }) {
  return <div className={`flex justify-between ${muted ? "text-xs text-slate-500" : ""}`}><span>{k}</span><span className="tabular-nums">{v}</span></div>;
}
