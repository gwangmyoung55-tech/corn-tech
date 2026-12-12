import Link from "next/link";
import { asc } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireSession } from "@/lib/session";
import { won } from "@/lib/format";
import { accountBalances, ACCOUNT_KIND_LABEL } from "@/lib/money";
import { PageHeader } from "@/components/Field";
import { saveAccount } from "../money/actions";

const KINDS = ["cash", "bank", "card", "bill"] as const;

/** 계좌 관리: 현금 시재, 통장, 카드사 미수(카드 매출), 받을 어음 */
export default async function Accounts() {
  await requireSession("money.manage");
  const rows = await db.select().from(schema.accounts).orderBy(asc(schema.accounts.kind), asc(schema.accounts.id));
  const bal = await accountBalances();
  const total = rows.filter((a) => a.active).reduce((s, a) => s + (bal.get(a.id) ?? 0), 0);

  return (
    <div className="max-w-5xl">
      <PageHeader title="계좌 관리" desc="현금·통장·카드·어음별로 돈이 어디에 얼마 있는지 관리합니다. '기본'은 같은 종류에서 자동 선택되는 계좌입니다.">
        <Link href="/money" className="btn-secondary">입금·출금</Link>
      </PageHeader>
      <div className="card mb-3 px-4 py-3 text-sm">사용 중인 계좌 잔고 합계 <b className="ml-2 text-lg">{won(total)}원</b></div>
      <div className="card divide-y divide-slate-100">
        {rows.map((a) => (
          <form key={a.id} action={saveAccount.bind(null, a.id)} className={`flex flex-wrap items-center gap-2 p-2 ${a.active ? "" : "opacity-50"}`}>
            <select name="kind" defaultValue={a.kind} className="input w-20">{KINDS.map((k) => <option key={k} value={k}>{ACCOUNT_KIND_LABEL[k]}</option>)}</select>
            <input name="name" defaultValue={a.name} className="input w-44" />
            <input name="bankName" defaultValue={a.bankName ?? ""} placeholder="은행/카드사" className="input w-28" />
            <input name="accountNo" defaultValue={a.accountNo ?? ""} placeholder="계좌번호" className="input w-36" />
            <label className="text-xs text-slate-500">시작잔고<input name="openingBalance" defaultValue={a.openingBalance} inputMode="numeric" className="input ml-1 inline w-28 text-right" /></label>
            <label className="flex items-center gap-1 text-xs"><input type="checkbox" name="isDefault" defaultChecked={a.isDefault} />기본</label>
            <label className="flex items-center gap-1 text-xs"><input type="checkbox" name="active" defaultChecked={a.active} />사용</label>
            <span className={`ml-auto w-32 text-right font-semibold tabular-nums ${(bal.get(a.id) ?? 0) < 0 ? "text-red-600" : ""}`}>{won(bal.get(a.id) ?? 0)}원</span>
            <button className="btn-secondary">저장</button>
          </form>
        ))}
      </div>
      <form action={saveAccount.bind(null, null)} className="card mt-3 flex flex-wrap items-center gap-2 p-2">
        <select name="kind" defaultValue="bank" className="input w-20">{KINDS.map((k) => <option key={k} value={k}>{ACCOUNT_KIND_LABEL[k]}</option>)}</select>
        <input name="name" placeholder="이름 (예: 기업은행 운영자금)" className="input w-56" required />
        <input name="bankName" placeholder="은행/카드사" className="input w-28" />
        <input name="accountNo" placeholder="계좌번호" className="input w-36" />
        <input name="openingBalance" placeholder="시작잔고" inputMode="numeric" className="input w-28 text-right" />
        <label className="flex items-center gap-1 text-xs"><input type="checkbox" name="isDefault" />기본</label>
        <button className="btn-primary">계좌 추가</button>
      </form>
      <p className="mt-2 text-xs text-slate-500">
        카드 매출은 &lsquo;카드&rsquo; 계좌에 쌓였다가, 카드사 입금일에 [입금·출금 → 계좌 이체]로 통장으로 옮기면서 수수료를 적으면 됩니다.
        받을 어음도 같은 방식으로 만기일에 통장으로 이체합니다.
      </p>
    </div>
  );
}
