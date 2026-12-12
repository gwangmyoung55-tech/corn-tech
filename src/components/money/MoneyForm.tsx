"use client";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { SearchPopup } from "@/components/voucher/SearchPopup";
import { savePayment, saveEntry, saveTransfer, type MoneyResult } from "@/app/(main)/money/actions";

export type Mode = "in" | "out" | "adjust" | "expense" | "income" | "transfer";
export type AccountOpt = { id: number; kind: "cash" | "bank" | "card" | "bill"; name: string; isDefault: boolean; balance: number | null };
export type Editing = {
  src: "payment" | "entry" | "transfer"; id: number; mode: Mode; date: string; dir: "in" | "out" | null;
  partnerId: number | null; partnerName: string | null; accountId: number | null; toAccountId: number | null;
  category: string | null; vendor: string | null; amount: number; vat: number; fee: number; memo: string | null;
};
type PartnerRow = { id: number; code: string; name: string; phone: string | null; balance: number | null };

const MODE_LABEL: Record<Mode, string> = { in: "입금 (수금)", out: "출금 (지급)", adjust: "할인·잔액조정", expense: "경비", income: "기타수입", transfer: "계좌 이체" };
const KIND_LABEL = { cash: "현금", bank: "통장", card: "카드", bill: "어음" } as const;
const fmt = (n: number) => (n ? Math.round(n).toLocaleString("ko-KR") : "");
const parse = (s: string) => Number(s.replace(/[^\d.-]/g, "")) || 0;
const balText = (b: number) => (b >= 0 ? `받을 돈 ${Math.round(b).toLocaleString("ko-KR")}원` : `줄 돈 ${Math.round(-b).toLocaleString("ko-KR")}원`);

export function MoneyForm({ today, accounts, modes, expenseCats, incomeCats, editing, onDone }: {
  today: string; accounts: AccountOpt[]; modes: Mode[]; expenseCats: readonly string[]; incomeCats: readonly string[];
  editing: Editing | null; onDone: () => void;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);
  const [mode, setMode] = useState<Mode>(modes[0]);
  const [id, setId] = useState<number | null>(null);
  const [date, setDate] = useState(today);
  const [partner, setPartner] = useState<{ id: number; name: string; balance: number | null } | null>(null);
  const [pq, setPq] = useState("");
  const [popup, setPopup] = useState<PartnerRow[] | null>(null);
  const [adjDir, setAdjDir] = useState<"in" | "out">("in");
  const defAcc = useCallback((k: AccountOpt["kind"]) => (accounts.find((a) => a.kind === k && a.isDefault) ?? accounts.find((a) => a.kind === k) ?? accounts[0])?.id ?? 0, [accounts]);
  const [accountId, setAccountId] = useState<number>(defAcc("cash"));
  const [toAccountId, setToAccountId] = useState<number>(defAcc("bank"));
  const [category, setCategory] = useState("");
  const [vendor, setVendor] = useState("");
  const [amount, setAmount] = useState("");
  const [vat, setVat] = useState("");
  const [fee, setFee] = useState("");
  const [memo, setMemo] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const focus = (sel: string) => {
    const go = () => (formRef.current?.querySelector(sel) as HTMLElement | null)?.focus();
    go(); requestAnimationFrame(go);
  };

  const reset = useCallback((m: Mode, keepDate = true) => {
    setId(null); setPartner(null); setPq(""); setCategory(""); setVendor(""); setAmount(""); setVat(""); setFee(""); setMemo("");
    if (!keepDate) setDate(today);
    setAccountId(m === "out" || m === "expense" || m === "transfer" ? defAcc("bank") : defAcc("cash"));
    setToAccountId(defAcc("bank"));
  }, [defAcc, today]);

  // 목록에서 '수정' 누르면 채우기
  useEffect(() => {
    if (!editing) return;
    setMode(editing.mode); setId(editing.id); setDate(editing.date);
    setPartner(editing.partnerId ? { id: editing.partnerId, name: editing.partnerName ?? "", balance: null } : null);
    setPq(editing.partnerName ?? "");
    if (editing.mode === "adjust") setAdjDir(editing.dir ?? "in");
    if (editing.accountId) setAccountId(editing.accountId);
    if (editing.toAccountId) setToAccountId(editing.toAccountId);
    setCategory(editing.category ?? ""); setVendor(editing.vendor ?? "");
    setAmount(fmt(editing.amount)); setVat(fmt(editing.vat)); setFee(fmt(editing.fee)); setMemo(editing.memo ?? "");
    setMsg(null);
    focus("[data-f=amount]");
  }, [editing]);

  const changeMode = (m: Mode) => { setMode(m); reset(m); setMsg(null); focus(m === "expense" || m === "income" ? "[data-f=category]" : m === "transfer" ? "[data-f=account]" : "[data-f=partner]"); };

  const searchPartner = async () => {
    const r = await fetch(`/api/search/partners?q=${encodeURIComponent(pq)}`);
    const rows: PartnerRow[] = await r.json();
    if (rows.length === 1) pickPartner(rows[0]);
    else setPopup(rows);
  };
  const pickPartner = (p: PartnerRow) => {
    setPopup(null); setPartner({ id: p.id, name: p.name, balance: p.balance }); setPq(p.name);
    focus(mode === "adjust" ? "[data-f=amount]" : "[data-f=account]");
  };

  const save = () => {
    setMsg(null);
    const amt = parse(amount);
    start(async () => {
      let r: MoneyResult;
      if (mode === "in" || mode === "out" || mode === "adjust") {
        if (!partner) { setMsg({ ok: false, text: "거래처를 선택하세요." }); focus("[data-f=partner]"); return; }
        r = await savePayment({ id, date, partnerId: partner.id, direction: mode === "adjust" ? adjDir : mode, adjust: mode === "adjust", accountId: mode === "adjust" ? null : accountId, amount: amt, memo: memo || null });
      } else if (mode === "transfer") {
        r = await saveTransfer({ id, date, fromAccountId: accountId, toAccountId, amount: amt, fee: parse(fee), memo: memo || null });
      } else {
        r = await saveEntry({ id, date, kind: mode, category, accountId, amount: amt, vat: parse(vat), vendor: vendor || null, importId: null, memo: memo || null });
      }
      if (!r.ok) { setMsg({ ok: false, text: r.error }); return; }
      setMsg({ ok: true, text: `${MODE_LABEL[mode]} ${amt.toLocaleString("ko-KR")}원 ${id ? "수정" : "저장"}했습니다.` });
      reset(mode); onDone(); router.refresh();
      focus(mode === "expense" || mode === "income" ? "[data-f=category]" : mode === "transfer" ? "[data-f=amount]" : "[data-f=partner]");
    });
  };

  // Enter → 다음 칸, F9 → 저장
  const onKeyDown = (e: React.KeyboardEvent<HTMLFormElement>) => {
    if (e.key === "F9") { e.preventDefault(); save(); return; }
    if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
    const t = e.target as HTMLElement;
    if (t.tagName === "BUTTON" || t.tagName === "TEXTAREA") return;
    e.preventDefault();
    if (t.dataset.f === "partner" && (!partner || partner.name !== pq)) { searchPartner(); return; }
    const els = Array.from(formRef.current!.querySelectorAll<HTMLElement>("[data-f]")).filter((x) => !(x as HTMLInputElement).disabled);
    const i = els.indexOf(t);
    if (i === els.length - 1 || t.dataset.f === "memo") save();
    else els[i + 1]?.focus();
  };

  const isPay = mode === "in" || mode === "out" || mode === "adjust";
  const isEntry = mode === "expense" || mode === "income";
  const accOpt = (a: AccountOpt) => <option key={a.id} value={a.id}>[{KIND_LABEL[a.kind]}] {a.name}{a.balance != null && ` · ${Math.round(a.balance).toLocaleString("ko-KR")}원`}</option>;
  const amt = parse(amount);
  const after = partner?.balance != null && amt ? partner.balance + ((mode === "out" || (mode === "adjust" && adjDir === "out")) ? amt : -amt) : null;

  return (
    <div className="card p-3">
      <div className="mb-3 flex flex-wrap gap-1">
        {modes.map((m) => (
          <button key={m} type="button" onClick={() => changeMode(m)} disabled={!!id && m !== mode}
            className={`rounded-md px-3 py-1.5 text-sm font-medium ${m === mode ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"} disabled:opacity-40`}>
            {MODE_LABEL[m]}
          </button>
        ))}
        {id && <span className="ml-auto self-center rounded bg-amber-100 px-2 py-1 text-xs text-amber-800">수정 중 #{id}</span>}
      </div>
      <form ref={formRef} onKeyDown={onKeyDown} onSubmit={(e) => { e.preventDefault(); save(); }} className="grid grid-cols-2 gap-2 md:grid-cols-6">
        <div className="col-span-1">
          <label className="label">날짜</label>
          <input data-f="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input" />
        </div>
        {isPay && (
          <div className="col-span-1 md:col-span-2">
            <label className="label">거래처 <span className="text-slate-400">(글자 입력 후 Enter)</span></label>
            <input data-f="partner" value={pq} onChange={(e) => setPq(e.target.value)} placeholder="상호·코드·전화" className="input" autoComplete="off" />
            {partner?.balance != null && (
              <p className="mt-0.5 text-[11px] text-slate-500">현재 {balText(partner.balance)}{after != null && <> → 처리 후 <b>{balText(after)}</b></>}</p>
            )}
          </div>
        )}
        {mode === "adjust" && (
          <div className="col-span-2 md:col-span-2">
            <label className="label">조정 내용</label>
            <select data-f="adjdir" value={adjDir} onChange={(e) => setAdjDir(e.target.value as "in" | "out")} className="input">
              <option value="in">받을 돈 줄이기 (매출 할인·끝전 정리·대손)</option>
              <option value="out">줄 돈 줄이기 (매입 할인·끝전 정리)</option>
            </select>
            <p className="mt-0.5 text-[11px] text-slate-400">돈이 실제로 오가지 않고 거래처 잔액만 바뀝니다. 늘리려면 금액을 −로 입력하세요.</p>
          </div>
        )}
        {isEntry && (
          <>
            <div className="col-span-1">
              <label className="label">계정과목</label>
              <input data-f="category" list={`cats-${mode}`} value={category} onChange={(e) => setCategory(e.target.value)} className="input" placeholder="예: 운반비" autoComplete="off" />
              <datalist id={`cats-${mode}`}>{(mode === "expense" ? expenseCats : incomeCats).map((c) => <option key={c} value={c} />)}</datalist>
            </div>
            <div className="col-span-1">
              <label className="label">상대방</label>
              <input data-f="vendor" value={vendor} onChange={(e) => setVendor(e.target.value)} className="input" placeholder="예: OO화물" />
            </div>
          </>
        )}
        {mode !== "adjust" && (
          <div className="col-span-2 md:col-span-2">
            <label className="label">{mode === "transfer" ? "보내는 계좌" : mode === "in" || mode === "income" ? "받은 곳" : "나간 곳"}</label>
            <select data-f="account" value={accountId} onChange={(e) => setAccountId(Number(e.target.value))} className="input">{accounts.map(accOpt)}</select>
          </div>
        )}
        {mode === "transfer" && (
          <div className="col-span-2 md:col-span-2">
            <label className="label">받는 계좌</label>
            <select data-f="to" value={toAccountId} onChange={(e) => setToAccountId(Number(e.target.value))} className="input">{accounts.map(accOpt)}</select>
          </div>
        )}
        <div className="col-span-1">
          <label className="label">금액{isEntry && " (부가세 포함)"}</label>
          <input data-f="amount" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} onBlur={() => setAmount(fmt(parse(amount)))} className="input text-right tabular-nums font-semibold" />
        </div>
        {isEntry && (
          <div className="col-span-1">
            <label className="label">그중 부가세 <button type="button" tabIndex={-1} className="text-blue-600 underline" onClick={() => setVat(fmt(Math.round(parse(amount) / 11)))}>1/11</button></label>
            <input data-f="vat" inputMode="numeric" value={vat} onChange={(e) => setVat(e.target.value)} onBlur={() => setVat(fmt(parse(vat)))} className="input text-right tabular-nums" placeholder="세금계산서 받은 경우" />
          </div>
        )}
        {mode === "transfer" && (
          <div className="col-span-1">
            <label className="label">수수료</label>
            <input data-f="fee" inputMode="numeric" value={fee} onChange={(e) => setFee(e.target.value)} onBlur={() => setFee(fmt(parse(fee)))} className="input text-right tabular-nums" placeholder="카드 수수료 등" />
          </div>
        )}
        <div className="col-span-2 md:col-span-3">
          <label className="label">메모</label>
          <input data-f="memo" value={memo} onChange={(e) => setMemo(e.target.value)} className="input" />
        </div>
        <div className="col-span-2 flex items-end gap-2 md:col-span-3">
          <button className="btn-primary" disabled={pending}>{pending ? "저장 중…" : `${id ? "수정" : "저장"} (F9)`}</button>
          {id && <button type="button" className="btn-secondary" onClick={() => { reset(mode); onDone(); setMsg(null); }}>취소</button>}
          {msg && <span className={`text-sm ${msg.ok ? "text-green-700" : "text-red-600"}`}>{msg.text}</span>}
        </div>
      </form>
      {popup && (
        <SearchPopup title="거래처 선택" rows={popup} onPick={pickPartner} onClose={() => { setPopup(null); focus("[data-f=partner]"); }}
          columns={[
            { label: "코드", render: (r) => r.code },
            { label: "상호", render: (r) => r.name },
            { label: "전화", render: (r) => r.phone },
            { label: "잔액", className: "num", render: (r) => (r.balance == null ? "" : balText(r.balance)) },
          ]} />
      )}
    </div>
  );
}
