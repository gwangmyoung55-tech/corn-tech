"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useRef, useState, useTransition } from "react";
import { lineAmounts, sumLines, totalQty, VOUCHER_LABEL, VAT_LABEL, PAY_METHOD_LABEL, today, type VatModeT } from "@/lib/calc";
import { saveVoucher, deleteVoucher, type VoucherPayload } from "@/app/(main)/v/actions";
import { SearchPopup } from "./SearchPopup";

export type PartnerOpt = {
  id: number; code: string; name: string; ceo: string | null; phone: string | null;
  priceGrade: number; balance: number | null; creditLimit: number | null;
};
export type ItemOpt = {
  id: number; code: string; name: string; spec: string | null; brand: string | null; unit: string;
  boxUnit: string; boxQty: number; taxFree: boolean; stock: number; price: number; priceSource?: string; cost: number | null;
};
type Line = { key: number; item: ItemOpt | null; query: string; box: string; ea: string; price: string; memo: string };
type VType = "sale" | "purchase" | "quote";
type PayMethod = keyof typeof PAY_METHOD_LABEL;

export type VoucherInitial = {
  id: number | null; no: string | null; date: string; partner: PartnerOpt | null; warehouseId: number | null;
  vatMode: VatModeT; memo: string; sourceId: number | null;
  lines: { item: ItemOpt; qty: number; unitPrice: number; memo: string | null }[];
  payment: { amount: number; method: PayMethod } | null;
  prevBalance: number | null; // 이 전표를 뺀 거래처 잔액 (수정 시)
};

const n = (s: string) => { const x = Number(String(s).replace(/,/g, "")); return Number.isFinite(x) ? x : 0; };
const fmt = (x: number) => Math.round(x).toLocaleString("ko-KR");
let keySeq = 1;
const blank = (): Line => ({ key: keySeq++, item: null, query: "", box: "", ea: "", price: "", memo: "" });

function splitQty(qty: number, boxQty: number) {
  if (boxQty > 1 && qty > 0 && qty % boxQty === 0) return { box: String(qty / boxQty), ea: "" };
  return { box: "", ea: String(qty) };
}

export function VoucherForm({ type, initial, warehouses, showCost, showBalance, canEdit }: {
  type: VType; initial: VoucherInitial;
  warehouses: { id: number; name: string; isDefault: boolean }[];
  showCost: boolean; showBalance: boolean; canEdit: boolean;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLDivElement>(null);
  const [pending, start] = useTransition();
  const [date, setDate] = useState(initial.date);
  const [partner, setPartner] = useState<PartnerOpt | null>(initial.partner);
  const [partnerQuery, setPartnerQuery] = useState(initial.partner?.name ?? "");
  const [warehouseId, setWarehouseId] = useState<number | null>(initial.warehouseId ?? warehouses.find((w) => w.isDefault)?.id ?? warehouses[0]?.id ?? null);
  const [vatMode, setVatMode] = useState<VatModeT>(initial.vatMode);
  const [memo, setMemo] = useState(initial.memo);
  const [lines, setLines] = useState<Line[]>(() => {
    const ls = initial.lines.map((l) => ({ key: keySeq++, item: l.item, query: l.item.name, ...splitQty(l.qty, l.item.boxQty), price: String(l.unitPrice), memo: l.memo ?? "" }));
    return [...ls, blank()];
  });
  const [payAmount, setPayAmount] = useState(initial.payment ? String(initial.payment.amount) : "");
  const [payMethod, setPayMethod] = useState<PayMethod>(initial.payment?.method ?? "cash");
  const [prevBalance, setPrevBalance] = useState<number | null>(initial.prevBalance ?? initial.partner?.balance ?? null);
  const [popup, setPopup] = useState<null | { kind: "partner"; rows: PartnerOpt[] } | { kind: "item"; row: number; rows: ItemOpt[] }>(null);
  const [msg, setMsg] = useState<null | { ok: boolean; text: string; id?: number }>(null);

  const isEdit = initial.id !== null;
  const label = VOUCHER_LABEL[type];

  /* ── 포커스 이동 ── */
  const focus = useCallback((sel: string) => {
    const go = () => {
      const el = formRef.current?.querySelector<HTMLInputElement>(sel);
      if (!el || el.disabled) return false;
      el.focus();
      el.select?.();
      return true;
    };
    // 이미 입력 가능한 칸이면 즉시 이동 (빠른 타자·바코드 스캐너 대비), 아니면 화면 갱신 후 이동
    if (!go()) requestAnimationFrame(() => { if (!go()) setTimeout(go, 30); });
  }, []);
  const focusCell = (row: number, col: string) => focus(`[data-row="${row}"][data-col="${col}"]`);

  /* ── 계산 ── */
  const computed = useMemo(() => lines.map((l) => {
    if (!l.item) return null;
    const q = totalQty(n(l.box), n(l.ea), l.item.boxQty);
    const a = lineAmounts(q, n(l.price), vatMode, l.item.taxFree);
    return { qty: q, ...a };
  }), [lines, vatMode]);
  const totals = sumLines(computed.filter((c): c is NonNullable<typeof c> => !!c));
  const paid = type === "quote" ? 0 : n(payAmount);
  const afterBalance = prevBalance === null ? null
    : type === "sale" ? prevBalance + totals.total - paid
    : type === "purchase" ? prevBalance - totals.total + paid : prevBalance;
  const profit = showCost && type !== "purchase"
    ? lines.reduce((s, l, i) => s + (l.item && computed[i] ? computed[i]!.supply - (l.item.cost ?? 0) * computed[i]!.qty : 0), 0) : null;

  /* ── 거래처 검색 ── */
  async function searchPartner() {
    const r = await fetch(`/api/search/partners?type=${type}&q=${encodeURIComponent(partnerQuery)}`);
    const rows: PartnerOpt[] = await r.json();
    if (rows.length === 1) pickPartner(rows[0]);
    else setPopup({ kind: "partner", rows });
  }
  function pickPartner(p: PartnerOpt) {
    setPartner(p);
    setPartnerQuery(p.name);
    setPrevBalance(isEdit && initial.partner?.id === p.id ? initial.prevBalance : p.balance);
    setPopup(null);
    focusCell(lines.findIndex((l) => !l.item) === -1 ? 0 : lines.findIndex((l) => !l.item), "item");
  }

  /* ── 품목 검색 ── */
  async function searchItem(row: number) {
    const q = lines[row].query;
    const r = await fetch(`/api/search/items?type=${type}&partnerId=${partner?.id ?? ""}&warehouseId=${warehouseId ?? ""}&q=${encodeURIComponent(q)}`);
    const rows: ItemOpt[] = await r.json();
    if (rows.length === 1) pickItem(row, rows[0]);
    else setPopup({ kind: "item", row, rows });
  }
  function pickItem(row: number, it: ItemOpt) {
    setLines((ls) => {
      const next = ls.map((l, i) => (i === row ? { ...l, item: it, query: it.name, price: String(it.price || ""), box: "", ea: l.ea || (it.boxQty > 1 ? "" : "1") } : l));
      if (row === next.length - 1) next.push(blank());
      return next;
    });
    setPopup(null);
    focusCell(row, it.boxQty > 1 ? "box" : "ea");
  }
  const setLine = (row: number, patch: Partial<Line>) => setLines((ls) => ls.map((l, i) => (i === row ? { ...l, ...patch } : l)));
  const removeLine = (row: number) => setLines((ls) => (ls.length === 1 ? [blank()] : ls.filter((_, i) => i !== row)));

  /* ── 키보드 ── */
  function onCellKey(e: React.KeyboardEvent<HTMLInputElement>, row: number, col: string) {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const l = lines[row];
    if (col === "item") {
      if (!l.query.trim() && !l.item) { focus(type === "quote" ? "[data-save]" : "[data-col=pay]"); return; }
      if (l.item && l.query === l.item.name) { focusCell(row, l.item.boxQty > 1 ? "box" : "ea"); return; }
      searchItem(row);
    } else if (col === "box") focusCell(row, "ea");
    else if (col === "ea") focusCell(row, "price");
    else if (col === "price") focusCell(row + 1, "item");
  }

  /* ── 저장 ── */
  function payload(): VoucherPayload | string {
    if (!partner) return "거래처를 선택하세요.";
    const ls = lines.filter((l) => l.item);
    if (!ls.length) return "품목을 1개 이상 입력하세요.";
    for (const [i, l] of ls.entries()) {
      if (totalQty(n(l.box), n(l.ea), l.item!.boxQty) === 0) return `${i + 1}번째 줄(${l.item!.name}) 수량을 입력하세요.`;
    }
    return {
      id: initial.id, type, date, partnerId: partner.id, warehouseId, vatMode, memo: memo.trim() || null, sourceId: initial.sourceId,
      lines: ls.map((l) => ({ itemId: l.item!.id, qty: totalQty(n(l.box), n(l.ea), l.item!.boxQty), unitPrice: n(l.price), memo: l.memo.trim() || null })),
      payment: type === "quote" || !paid ? null : { amount: paid, method: payMethod },
    };
  }

  function save(after: "new" | "print" | "list") {
    const p = payload();
    if (typeof p === "string") { setMsg({ ok: false, text: p }); return; }
    if (type === "sale" && partner?.creditLimit && afterBalance !== null && afterBalance > partner.creditLimit) {
      if (!confirm(`외상한도(${fmt(partner.creditLimit)}원)를 넘습니다. 저장 후 잔액 ${fmt(afterBalance)}원.\n그래도 저장할까요?`)) return;
    }
    const below = showCost && type !== "purchase" ? lines.filter((l) => l.item && l.item.cost && n(l.price) > 0 && n(l.price) < l.item.cost) : [];
    if (below.length && !confirm(`원가보다 싸게 파는 품목이 있습니다:\n${below.map((l) => `· ${l.item!.name}`).join("\n")}\n그래도 저장할까요?`)) return;

    start(async () => {
      const r = await saveVoucher(p);
      if (!r.ok) { setMsg({ ok: false, text: r.error }); return; }
      if (after === "print") window.open(`/print/${r.id}`, "_blank");
      if (isEdit || after === "list") { router.push(`/v/${type}`); router.refresh(); return; }
      // 새 전표: 날짜·창고 유지하고 비우기 (연속 입력)
      setMsg({ ok: true, text: `${r.no} 저장했습니다.`, id: r.id });
      setPartner(null); setPartnerQuery(""); setPrevBalance(null); setMemo(""); setPayAmount("");
      setLines([blank()]);
      focus("[data-col=partner]");
    });
  }

  function remove() {
    if (!initial.id || !confirm(`${initial.no} 전표를 삭제할까요?\n재고와 잔액에서 빠지며, 삭제 기록은 남습니다.`)) return;
    start(async () => {
      const r = await deleteVoucher(initial.id!);
      if (!r.ok) { setMsg({ ok: false, text: r.error }); return; }
      router.push(`/v/${type}`); router.refresh();
    });
  }

  function onRootKey(e: React.KeyboardEvent) {
    if (popup) return;
    if (e.key === "F9") { e.preventDefault(); save(isEdit ? "list" : "new"); }
    if (e.key === "F10") { e.preventDefault(); save("print"); }
  }

  const balanceText = (b: number | null) => b === null ? "-" : b >= 0 ? `받을 돈 ${fmt(b)}원` : `줄 돈 ${fmt(-b)}원`;
  const disabled = !canEdit || pending;

  return (
    <div ref={formRef} onKeyDown={onRootKey} className="space-y-3">
      {msg && (
        <div className={`flex items-center gap-3 rounded p-2 text-sm ${msg.ok ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
          <span className="font-medium">{msg.ok ? "✓" : "⚠️"} {msg.text}</span>
          {msg.id && <a href={`/print/${msg.id}`} target="_blank" className="underline">인쇄</a>}
          {msg.id && <Link href={`/v/${type}/${msg.id}`} className="underline">열기</Link>}
          <button onClick={() => setMsg(null)} className="ml-auto opacity-60">✕</button>
        </div>
      )}

      {/* 머리: 날짜·거래처 */}
      <div className="card grid grid-cols-2 gap-3 p-3 md:grid-cols-6">
        <div>
          <label className="label">날짜</label>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} disabled={disabled} className="input"
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); focus("[data-col=partner]"); } }} />
        </div>
        <div className="col-span-2 md:col-span-2">
          <label className="label">거래처 <span className="font-normal text-slate-400">— 한두 글자 + Enter</span></label>
          <input data-col="partner" value={partnerQuery} disabled={disabled} autoFocus={!isEdit} className={`input ${partner ? "font-semibold text-blue-800" : ""}`}
            placeholder="상호·전화·코드" autoComplete="off"
            onChange={(e) => { setPartnerQuery(e.target.value); if (partner && e.target.value !== partner.name) setPartner(null); }}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (partner && partnerQuery === partner.name) focusCell(0, "item"); else searchPartner(); } }} />
        </div>
        <div>
          <label className="label">창고</label>
          <select value={warehouseId ?? ""} onChange={(e) => setWarehouseId(Number(e.target.value) || null)} disabled={disabled || type === "quote"} className="input">
            {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label">부가세</label>
          <select value={vatMode} onChange={(e) => setVatMode(e.target.value as VatModeT)} disabled={disabled} className="input">
            {Object.entries(VAT_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div className="col-span-2 rounded-md bg-slate-50 p-2 text-xs md:col-span-1">
          {partner ? (
            <>
              <div className="text-slate-500">{partner.code} · {partner.ceo ?? ""} {partner.phone ?? ""}</div>
              {showBalance && type !== "quote" && <div className="mt-0.5">전잔액: <b className={prevBalance !== null && prevBalance < 0 ? "text-red-600" : ""}>{balanceText(prevBalance)}</b></div>}
              {showBalance && !!partner.creditLimit && <div className="text-slate-500">외상한도 {fmt(partner.creditLimit)}원</div>}
            </>
          ) : <span className="text-slate-400">거래처를 고르면 잔액이 보입니다</span>}
        </div>
      </div>

      {/* 품목 줄 */}
      <div className="card overflow-hidden">
        <div className="hidden grid-cols-[2rem_minmax(0,3fr)_minmax(0,1.3fr)_4.5rem_4.5rem_5rem_6.5rem_7rem_minmax(0,1.2fr)_2rem] gap-1 border-b border-slate-200 bg-slate-50 px-2 py-1.5 text-xs font-semibold text-slate-600 md:grid">
          <span>#</span><span>품목 (한두 글자 + Enter)</span><span>규격</span><span className="text-right">묶음</span><span className="text-right">낱개</span>
          <span className="text-right">총수량</span><span className="text-right">단가</span><span className="text-right">금액</span><span>비고</span><span />
        </div>
        {lines.map((l, i) => {
          const c = computed[i];
          const belowCost = showCost && type !== "purchase" && l.item?.cost && n(l.price) > 0 && n(l.price) < l.item.cost;
          const short = type === "sale" && l.item && c && c.qty > l.item.stock;
          return (
            <div key={l.key} className="grid grid-cols-6 items-center gap-1 border-b border-slate-100 px-2 py-1.5 md:grid-cols-[2rem_minmax(0,3fr)_minmax(0,1.3fr)_4.5rem_4.5rem_5rem_6.5rem_7rem_minmax(0,1.2fr)_2rem] md:py-1">
              <span className="hidden text-xs text-slate-400 md:block">{i + 1}</span>
              <div className="col-span-5 md:col-span-1">
                <input data-row={i} data-col="item" value={l.query} disabled={disabled} autoComplete="off" placeholder={i === lines.length - 1 ? "품목 검색" : ""}
                  className={`input ${l.item ? "font-medium" : ""}`}
                  onChange={(e) => setLine(i, { query: e.target.value, ...(l.item && e.target.value !== l.item.name ? { item: null } : {}) })}
                  onKeyDown={(e) => onCellKey(e, i, "item")} />
                {l.item && (
                  <div className="mt-0.5 flex gap-2 text-[11px] text-slate-400">
                    <span className={short ? "font-semibold text-red-600" : ""}>재고 {fmt(l.item.stock)}{l.item.unit}</span>
                    {l.item.priceSource && <span>· {l.item.priceSource}</span>}
                    {showCost && l.item.cost !== null && <span className={belowCost ? "font-semibold text-red-600" : ""}>· 원가 {fmt(l.item.cost)}</span>}
                  </div>
                )}
              </div>
              <button type="button" onClick={() => removeLine(i)} disabled={disabled} className="text-right text-slate-300 hover:text-red-500 md:hidden" title="줄 삭제">✕</button>
              <span className="col-span-6 truncate text-xs text-slate-600 md:col-span-1 md:text-sm">{l.item?.spec}{l.item && <span className="text-slate-400 md:hidden"> · {l.item.unit}</span>}</span>
              <div className="col-span-2 md:col-span-1">
                <input data-row={i} data-col="box" value={l.box} disabled={disabled || !l.item || l.item.boxQty <= 1} inputMode="decimal"
                  title={l.item && l.item.boxQty > 1 ? `1${l.item.boxUnit} = ${l.item.boxQty}${l.item.unit}` : "묶음 단위 없음"}
                  placeholder={l.item && l.item.boxQty > 1 ? l.item.boxUnit : "-"} className="input text-right tabular-nums"
                  onChange={(e) => setLine(i, { box: e.target.value })} onKeyDown={(e) => onCellKey(e, i, "box")} />
              </div>
              <div className="col-span-2 md:col-span-1">
                <input data-row={i} data-col="ea" value={l.ea} disabled={disabled || !l.item} inputMode="decimal" placeholder={l.item?.unit ?? ""}
                  className="input text-right tabular-nums" onChange={(e) => setLine(i, { ea: e.target.value })} onKeyDown={(e) => onCellKey(e, i, "ea")} />
              </div>
              <span className={`col-span-2 text-right text-sm tabular-nums md:col-span-1 ${c && c.qty < 0 ? "text-red-600" : ""}`}>{c ? `${fmt(c.qty)}` : ""}</span>
              <div className="col-span-3 md:col-span-1">
                <input data-row={i} data-col="price" value={l.price} disabled={disabled || !l.item} inputMode="decimal" placeholder="단가"
                  className={`input text-right tabular-nums ${belowCost ? "border-red-400 bg-red-50" : ""}`}
                  onChange={(e) => setLine(i, { price: e.target.value })} onKeyDown={(e) => onCellKey(e, i, "price")} />
              </div>
              <span className="col-span-3 text-right text-sm font-medium tabular-nums md:col-span-1">{c ? fmt(c.supply + c.vat) : ""}</span>
              <input value={l.memo} disabled={disabled || !l.item} placeholder="비고" className="input col-span-6 md:col-span-1"
                onChange={(e) => setLine(i, { memo: e.target.value })} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); focusCell(i + 1, "item"); } }} />
              <button type="button" onClick={() => removeLine(i)} disabled={disabled} className="hidden text-slate-300 hover:text-red-500 md:block" title="줄 삭제">✕</button>
            </div>
          );
        })}
        <p className="px-2 py-1.5 text-[11px] text-slate-400">반품은 수량을 음수(-)로 · 빈 품목 칸에서 Enter = 입금/저장으로 이동 · F9 저장 · F10 저장+인쇄</p>
      </div>

      {/* 합계·입금 */}
      <div className="grid gap-3 md:grid-cols-3">
        <div className="card p-3">
          <label className="label">메모</label>
          <textarea value={memo} onChange={(e) => setMemo(e.target.value)} disabled={disabled} rows={3} className="input" placeholder="배송지, 특이사항 등" />
        </div>
        <div className="card space-y-1 p-3 text-sm">
          <Row k="공급가액" v={fmt(totals.supply)} />
          <Row k="부가세" v={fmt(totals.vat)} />
          <Row k="합계" v={`${fmt(totals.total)}원`} big />
          {profit !== null && <Row k="예상 이익" v={`${fmt(profit)}원 (${totals.supply ? ((profit / totals.supply) * 100).toFixed(1) : 0}%)`} muted />}
        </div>
        {type !== "quote" ? (
          <div className="card space-y-2 p-3 text-sm">
            <div className="flex gap-2">
              <div className="flex-1">
                <label className="label">{type === "sale" ? "이번에 받은 돈 (입금)" : "이번에 준 돈 (지급)"}</label>
                <input data-col="pay" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} disabled={disabled} inputMode="decimal"
                  className="input text-right tabular-nums" placeholder="외상이면 비움"
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); focus("[data-save]"); } }} />
              </div>
              <div className="w-24">
                <label className="label">방법</label>
                <select value={payMethod} onChange={(e) => setPayMethod(e.target.value as PayMethod)} disabled={disabled} className="input">
                  {Object.entries(PAY_METHOD_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </div>
            </div>
            <button type="button" onClick={() => setPayAmount(String(totals.total))} disabled={disabled} className="text-xs text-blue-600 hover:underline">전액 {type === "sale" ? "입금" : "지급"}</button>
            {showBalance && afterBalance !== null && (
              <div className={`rounded bg-slate-50 p-2 ${partner?.creditLimit && type === "sale" && afterBalance > partner.creditLimit ? "text-red-600" : ""}`}>
                저장 후 잔액: <b>{balanceText(afterBalance)}</b>
              </div>
            )}
          </div>
        ) : <div />}
      </div>

      {canEdit && (
        <div className="flex flex-wrap gap-2">
          <button data-save type="button" onClick={() => save(isEdit ? "list" : "new")} disabled={pending} className="btn-primary">
            {pending ? "저장 중..." : isEdit ? "수정 저장 (F9)" : "저장 후 새 전표 (F9)"}
          </button>
          <button type="button" onClick={() => save("print")} disabled={pending} className="btn-secondary">저장 + 인쇄 (F10)</button>
          {isEdit && <a href={`/print/${initial.id}`} target="_blank" className="btn-secondary">인쇄만</a>}
          {isEdit && type === "quote" && <Link href={`/v/sale/new?from=${initial.id}`} className="btn-secondary">→ 매출 전표로 전환</Link>}
          {isEdit && <button type="button" onClick={remove} disabled={pending} className="btn-danger ml-auto">삭제</button>}
        </div>
      )}

      {popup?.kind === "partner" && (
        <SearchPopup title="거래처 선택" rows={popup.rows} onPick={pickPartner} onClose={() => { setPopup(null); focus("[data-col=partner]"); }}
          columns={[
            { label: "코드", render: (r) => <span className="text-slate-500">{r.code}</span> },
            { label: "상호", render: (r) => <b>{r.name}</b> },
            { label: "대표자", render: (r) => r.ceo },
            { label: "전화", render: (r) => r.phone },
            ...(showBalance ? [{ label: "잔액", className: "num", render: (r: PartnerOpt) => fmt(r.balance ?? 0) }] : []),
          ]} />
      )}
      {popup?.kind === "item" && (
        <SearchPopup title={`품목 선택 — "${lines[popup.row]?.query ?? ""}"`} rows={popup.rows} onPick={(r) => pickItem(popup.row, r)}
          onClose={() => { const row = popup.row; setPopup(null); focusCell(row, "item"); }}
          columns={[
            { label: "코드", render: (r) => <span className="text-slate-500">{r.code}</span> },
            { label: "품명", render: (r) => <b>{r.name}</b> },
            { label: "규격", render: (r) => r.spec },
            { label: "브랜드", render: (r) => <span className="text-slate-500">{r.brand}</span> },
            { label: "재고", className: "num", render: (r) => <span className={r.stock <= 0 ? "text-red-600" : ""}>{fmt(r.stock)}</span> },
            { label: "단가", className: "num", render: (r) => fmt(r.price) },
          ]} />
      )}
    </div>
  );
}

function Row({ k, v, big, muted }: { k: string; v: string; big?: boolean; muted?: boolean }) {
  return (
    <div className={`flex justify-between ${big ? "border-t border-slate-200 pt-1 text-lg font-bold" : ""} ${muted ? "text-xs text-slate-500" : ""}`}>
      <span>{k}</span><span className="tabular-nums">{v}</span>
    </div>
  );
}

export { today };
