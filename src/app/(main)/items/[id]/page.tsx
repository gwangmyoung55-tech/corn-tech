import { idParam } from "@/lib/params";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq, asc } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireSession } from "@/lib/session";
import { can } from "@/lib/permissions";
import { getSettings } from "@/lib/settings";
import { EnterForm } from "@/components/EnterForm";
import { Field, PageHeader } from "@/components/Field";
import { FxPrice } from "@/components/FxPrice";
import { saveItem, setItemActive } from "../actions";

export default async function ItemEdit({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }>;
}) {
  const s = await requireSession();
  const { id } = await params;
  const { saved } = await searchParams;
  const isNew = id === "new";
  const it = isNew ? null : (await db.select().from(schema.items).where(eq(schema.items.id, idParam(id))))[0];
  if (!isNew && !it) notFound();
  const editable = can(s.role, "item.edit");
  const showCost = can(s.role, "cost.view");
  const settings = await getSettings();
  const cats = await db.select().from(schema.categories).orderBy(asc(schema.categories.sortOrder), asc(schema.categories.name));
  const save = saveItem.bind(null, it?.id ?? null);
  const priceKeys = ["price1", "price2", "price3", "price4", "price5"] as const;

  return (
    <div className="max-w-4xl">
      <PageHeader title={isNew ? "품목 등록" : `품목: ${it!.name} ${it!.spec ?? ""}`} desc="Enter = 다음 칸, Ctrl+Enter 또는 F9 = 저장">
        {!isNew && <Link href={`/stock/${it!.id}`} className="btn-secondary">수불부</Link>}
        <Link href="/items" className="btn-secondary">목록</Link>
      </PageHeader>
      {saved && <p className="mb-3 rounded bg-green-50 p-2 text-sm text-green-700">저장했습니다. 다음 품목을 입력하세요.</p>}
      <EnterForm action={save} className="card space-y-5 p-4">
        <fieldset disabled={!editable} className="space-y-5">
          <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Field label="품명" name="name" defaultValue={it?.name} required className="col-span-2" />
            <Field label="규격" name="spec" defaultValue={it?.spec} placeholder={'예: 1/2" 17mm'} />
            <Field label="관리코드 (품번)" name="code" defaultValue={it?.code} placeholder="비우면 자동" />
            <Field label="브랜드/제조사" name="brand" defaultValue={it?.brand} />
            <Field label="모델명" name="model" defaultValue={it?.model} />
            <div>
              <label className="label" htmlFor="categoryId">분류</label>
              <select id="categoryId" name="categoryId" defaultValue={it?.categoryId ?? ""} className="input">
                <option value="">미지정</option>
                {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <Field label="바코드" name="barcode" defaultValue={it?.barcode} inputMode="numeric" />
          </section>

          <section className="grid grid-cols-3 gap-3 rounded-md bg-slate-50 p-3 md:grid-cols-6">
            <Field label="낱개 단위" name="unit" defaultValue={it?.unit ?? "EA"} />
            <Field label="묶음 단위" name="boxUnit" defaultValue={it?.boxUnit ?? "BOX"} />
            <Field label="묶음당 낱개 수" name="boxQty" defaultValue={it?.boxQty ?? 1} inputMode="numeric" hint="예: 1BOX=10EA → 10" />
            <Field label="이월재고 (낱개)" name="openingStock" defaultValue={it?.openingStock || ""} inputMode="decimal" hint="프로그램 시작 시점 재고" />
            <Field label="안전재고" name="safetyStock" defaultValue={it?.safetyStock || ""} inputMode="decimal" hint="이보다 적으면 경고" />
            {showCost && <Field label="이월단가 (원가)" name="openingCost" defaultValue={it?.openingCost || ""} inputMode="decimal" />}
          </section>

          <section>
            <h3 className="mb-2 text-sm font-semibold text-slate-700">판매 단가 <span className="font-normal text-slate-400">— 거래처의 단가등급에 따라 자동 적용 (2단계)</span></h3>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-6">
              {showCost && <Field label="최근 입고원가" name="purchasePrice" defaultValue={it?.purchasePrice || ""} inputMode="decimal" />}
              {priceKeys.map((k, i) => (
                <Field key={k} label={`${i + 1}. ${settings.priceGradeNames[i]}`} name={k} defaultValue={it?.[k] || ""} inputMode="decimal" />
              ))}
            </div>
          </section>

          {settings.modules.import && (
            <section className="grid grid-cols-2 gap-3 rounded-md border border-purple-100 bg-purple-50/50 p-3 md:grid-cols-4">
              <h3 className="col-span-2 text-sm font-semibold text-purple-800 md:col-span-4">🚢 수입 정보</h3>
              <Field label="원산지" name="originCountry" defaultValue={it?.originCountry} hint="일본 = JP" />
              <Field label="HS코드" name="hsCode" defaultValue={it?.hsCode} placeholder="8467.29" />
              {showCost && <FxPrice currency={it?.foreignCurrency ?? settings.importCurrency} price={it?.foreignPrice ?? 0} rate={settings.defaultExchangeRate} />}
            </section>
          )}

          <section className="flex flex-wrap gap-5 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" name="serialTracked" defaultChecked={it?.serialTracked} />
              시리얼번호 관리 <span className="text-xs text-slate-400">(전동공구 등, A/S 대비)</span>
            </label>
            <label className="flex items-center gap-2"><input type="checkbox" name="taxFree" defaultChecked={it?.taxFree} /> 면세 품목</label>
          </section>
          <div>
            <label className="label" htmlFor="memo">메모</label>
            <textarea id="memo" name="memo" defaultValue={it?.memo ?? ""} rows={2} className="input" />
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
        <form action={setItemActive.bind(null, it!.id, !it!.active)} className="mt-3">
          <button className={it!.active ? "btn-danger" : "btn-secondary"}>{it!.active ? "사용중지 (단종 등, 기록은 보존)" : "다시 사용"}</button>
        </form>
      )}
    </div>
  );
}
