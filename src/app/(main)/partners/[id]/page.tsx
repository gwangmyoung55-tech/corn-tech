import { idParam } from "@/lib/params";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq, asc } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireSession } from "@/lib/session";
import { can } from "@/lib/permissions";
import { getSettings } from "@/lib/settings";
import { PARTNER_KIND_LABELS } from "@/lib/format";
import { EnterForm } from "@/components/EnterForm";
import { Field, PageHeader } from "@/components/Field";
import { savePartner, setPartnerActive } from "../actions";

export default async function PartnerEdit({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }>;
}) {
  const s = await requireSession();
  const { id } = await params;
  const { saved } = await searchParams;
  const isNew = id === "new";
  const p = isNew ? null : (await db.select().from(schema.partners).where(eq(schema.partners.id, idParam(id))))[0];
  if (!isNew && !p) notFound();
  const editable = can(s.role, "partner.edit");
  const showBal = can(s.role, "partner.balance");
  const settings = await getSettings();
  const reps = await db.select({ id: schema.users.id, name: schema.users.name }).from(schema.users)
    .where(eq(schema.users.active, true)).orderBy(asc(schema.users.name));

  const save = savePartner.bind(null, p?.id ?? null);

  return (
    <div className="max-w-4xl">
      <PageHeader title={isNew ? "거래처 등록" : `거래처: ${p!.name}`} desc="Enter = 다음 칸, Ctrl+Enter 또는 F9 = 저장">
        {!isNew && showBal && <Link href={`/partners/${p!.id}/ledger`} className="btn-secondary">원장 보기</Link>}
        <Link href="/partners" className="btn-secondary">목록</Link>
      </PageHeader>
      {saved && <p className="mb-3 rounded bg-green-50 p-2 text-sm text-green-700">저장했습니다. 다음 거래처를 입력하세요.</p>}
      <EnterForm action={save} className="card space-y-5 p-4">
        <fieldset disabled={!editable} className="space-y-5">
          <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Field label="상호" name="name" defaultValue={p?.name} required className="col-span-2" />
            <div>
              <label className="label" htmlFor="kind">구분</label>
              <select id="kind" name="kind" defaultValue={p?.kind ?? "sales"} className="input">
                {Object.entries(PARTNER_KIND_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </select>
            </div>
            <Field label="관리코드" name="code" defaultValue={p?.code} placeholder="비우면 자동" />
            <Field label="대표자" name="ceo" defaultValue={p?.ceo} />
            <Field label="사업자번호" name="bizNo" defaultValue={p?.bizNo} placeholder="000-00-00000" inputMode="numeric" />
            <Field label="업태" name="bizType" defaultValue={p?.bizType} />
            <Field label="종목" name="bizItem" defaultValue={p?.bizItem} />
          </section>
          <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Field label="전화" name="phone" defaultValue={p?.phone} inputMode="tel" />
            <Field label="휴대폰" name="mobile" defaultValue={p?.mobile} inputMode="tel" />
            <Field label="팩스" name="fax" defaultValue={p?.fax} inputMode="tel" />
            <Field label="담당자" name="contactName" defaultValue={p?.contactName} />
            <Field label="이메일 (세금계산서·명세표)" name="email" defaultValue={p?.email} type="email" className="col-span-2" />
            <Field label="우편번호" name="zip" defaultValue={p?.zip} />
            <div />
            <Field label="주소" name="address" defaultValue={p?.address} className="col-span-2 md:col-span-4" />
          </section>
          <section className="grid grid-cols-2 gap-3 rounded-md bg-slate-50 p-3 md:grid-cols-4">
            <div>
              <label className="label" htmlFor="priceGrade">단가등급 (매출 시 적용)</label>
              <select id="priceGrade" name="priceGrade" defaultValue={p?.priceGrade ?? 1} className="input">
                {settings.priceGradeNames.map((n, i) => <option key={i} value={i + 1}>{i + 1}. {n}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="salesRepId">담당 영업사원</label>
              <select id="salesRepId" name="salesRepId" defaultValue={p?.salesRepId ?? ""} className="input">
                <option value="">없음</option>
                {reps.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </div>
            <Field label="국가" name="country" defaultValue={p?.country ?? "KR"} hint="일본 = JP" />
            <Field label="거래 통화" name="currency" defaultValue={p?.currency ?? "KRW"} hint="엔화 = JPY" />
            {showBal && (
              <>
                <Field label="외상한도 (원)" name="creditLimit" defaultValue={p?.creditLimit || ""} inputMode="decimal" hint="0 또는 비우면 제한 없음" />
                <Field label="이월잔액 (원)" name="openingBalance" defaultValue={p?.openingBalance || ""} inputMode="decimal"
                  hint="프로그램 시작 시점 잔액. 받을 돈은 그대로, 줄 돈은 앞에 - (예: -500000)" className="col-span-2 md:col-span-3" />
              </>
            )}
          </section>
          <div>
            <label className="label" htmlFor="memo">메모</label>
            <textarea id="memo" name="memo" defaultValue={p?.memo ?? ""} rows={2} className="input" />
          </div>
        </fieldset>
        {editable && (
          <div className="flex flex-wrap gap-2">
            <button className="btn-primary">저장 (F9)</button>
            {isNew && <button name="_next" value="new" className="btn-secondary">저장 후 계속 입력</button>}
          </div>
        )}
      </EnterForm>
      {!isNew && editable && (
        <form action={setPartnerActive.bind(null, p!.id, !p!.active)} className="mt-3">
          <button className={p!.active ? "btn-danger" : "btn-secondary"}>
            {p!.active ? "사용중지 (목록에서 숨김, 기록은 보존)" : "다시 사용"}
          </button>
        </form>
      )}
    </div>
  );
}
