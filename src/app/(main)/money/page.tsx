import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireSession } from "@/lib/session";
import { can } from "@/lib/permissions";
import { today } from "@/lib/calc";
import { won } from "@/lib/format";
import { accountBalances, moneyMoves, moveEffects, EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "@/lib/money";
import { PageHeader } from "@/components/Field";
import { MoneyBoard, type MoveRow } from "@/components/money/MoneyBoard";
import type { Mode } from "@/components/money/MoneyForm";

/** 입금·출금: 거래처 수금/지급, 잔액조정, 경비, 기타수입, 계좌 이체 */
export default async function MoneyPage({ searchParams }: { searchParams: Promise<{ from?: string; to?: string; kind?: string }> }) {
  const s = await requireSession("money.collect");
  const manage = can(s.role, "money.manage");
  const sp = await searchParams;
  const td = today();
  const from = sp.from || td.slice(0, 8) + "01";
  const to = sp.to || td;
  const kind = sp.kind ?? "";

  const accounts = await db.select().from(schema.accounts).where(eq(schema.accounts.active, true)).orderBy(asc(schema.accounts.kind), asc(schema.accounts.id));
  const bal = await accountBalances();
  const moves = await moneyMoves(from, to, manage ? {} : { userId: s.uid, partnerOnly: true });
  const rows: MoveRow[] = moves
    .filter((m) => !kind || m.kind === kind)
    .map((m) => ({ ...m, kind: m.kind as Mode, canEdit: !m.voucherId && !(m.importId && m.src === "payment") && (manage || m.kind === "in") }));

  // 기간 합계: 실제 계좌로 들어오고 나간 돈 (이체는 수수료만 나간 돈)
  let tin = 0, tout = 0;
  for (const m of moves) {
    if (m.kind === "transfer") { tout += m.fee; continue; }
    for (const [, v] of moveEffects(m)) v > 0 ? (tin += v) : (tout -= v);
  }
  const modes: Mode[] = manage ? ["in", "out", "adjust", "expense", "income", "transfer"] : ["in"];

  return (
    <div className="max-w-6xl">
      <PageHeader title="입금·출금" desc="Enter 로 다음 칸, F9 저장. 전표에서 함께 입력한 입금·수입 송금은 해당 화면에서 고칩니다.">
        {manage && <Link href="/accounts" className="btn-secondary">계좌 관리</Link>}
        {can(s.role, "report.view") && <Link href="/reports?tab=daily" className="btn-secondary">자금 일보</Link>}
      </PageHeader>

      {manage && (
        <div className="mb-3 grid grid-cols-2 gap-2 md:grid-cols-4">
          {accounts.map((a) => (
            <div key={a.id} className="card px-3 py-2">
              <div className="truncate text-xs text-slate-500">{a.name}</div>
              <div className={`text-lg font-bold tabular-nums ${(bal.get(a.id) ?? 0) < 0 ? "text-red-600" : ""}`}>{won(bal.get(a.id) ?? 0)}<span className="text-xs font-normal text-slate-400">원</span></div>
            </div>
          ))}
        </div>
      )}

      <form className="mb-3 flex flex-wrap items-center gap-2">
        <input type="date" name="from" defaultValue={from} className="input w-auto" />
        <span className="text-slate-400">~</span>
        <input type="date" name="to" defaultValue={to} className="input w-auto" />
        {manage && (
          <select name="kind" defaultValue={kind} className="input w-auto">
            <option value="">전체</option>
            <option value="in">입금</option><option value="out">출금</option><option value="adjust">잔액조정</option>
            <option value="expense">경비</option><option value="income">기타수입</option><option value="transfer">이체</option>
          </select>
        )}
        <button className="btn-secondary">조회</button>
        {manage && <span className="ml-auto text-sm text-slate-600">기간 중 들어온 돈 <b className="text-blue-700">{won(tin)}</b> · 나간 돈 <b className="text-red-600">{won(tout)}</b></span>}
      </form>

      <MoneyBoard today={td} modes={modes} expenseCats={EXPENSE_CATEGORIES} incomeCats={INCOME_CATEGORIES} rows={rows}
        accounts={accounts.map((a) => ({ id: a.id, kind: a.kind, name: a.name, isDefault: a.isDefault, balance: manage ? bal.get(a.id) ?? 0 : null }))} />
    </div>
  );
}
