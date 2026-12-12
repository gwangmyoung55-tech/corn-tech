import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireSession } from "@/lib/session";
import { audit } from "@/lib/audit";
import { getSettings, saveSettings, type AppSettings } from "@/lib/settings";
import { toNum } from "@/lib/format";
import { Field, PageHeader } from "@/components/Field";

async function save(fd: FormData) {
  "use server";
  const s = await requireSession("settings.edit");
  const cur = await getSettings();
  const str = (k: string) => String(fd.get(k) ?? "").trim();
  const next: AppSettings = {
    ...cur,
    company: {
      name: str("c_name"), bizNo: str("c_bizNo"), ceo: str("c_ceo"), bizType: str("c_bizType"), bizItem: str("c_bizItem"),
      address: str("c_address"), phone: str("c_phone"), fax: str("c_fax"), email: str("c_email"), bankAccount: str("c_bank"),
    },
    priceGradeNames: [1, 2, 3, 4, 5].map((i, idx) => str(`g${i}`) || cur.priceGradeNames[idx]),
    modules: { import: fd.get("m_import") === "on", as: fd.get("m_as") === "on", barcode: fd.get("m_barcode") === "on" },
    importCurrency: (str("importCurrency") || "JPY").toUpperCase(),
    defaultExchangeRate: toNum(fd.get("defaultExchangeRate")) || cur.defaultExchangeRate,
  };
  await saveSettings(next);
  await audit(s.uid, "update", "settings", null, next);
  revalidatePath("/", "layout");
  redirect("/settings?ok=1");
}

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  await requireSession("settings.edit");
  const { ok } = await searchParams;
  const st = await getSettings();
  const c = st.company;
  return (
    <div className="max-w-4xl">
      <PageHeader title="환경설정" />
      {ok && <p className="mb-3 rounded bg-green-50 p-2 text-sm text-green-700">저장했습니다.</p>}
      <form action={save} className="space-y-4">
        <section className="card p-4">
          <h2 className="mb-3 font-semibold">회사 정보 <span className="text-xs font-normal text-slate-400">(거래명세표·세금계산서 공급자 정보)</span></h2>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Field label="상호" name="c_name" defaultValue={c.name} className="col-span-2" />
            <Field label="사업자번호" name="c_bizNo" defaultValue={c.bizNo} />
            <Field label="대표자" name="c_ceo" defaultValue={c.ceo} />
            <Field label="업태" name="c_bizType" defaultValue={c.bizType} />
            <Field label="종목" name="c_bizItem" defaultValue={c.bizItem} />
            <Field label="전화" name="c_phone" defaultValue={c.phone} />
            <Field label="팩스" name="c_fax" defaultValue={c.fax} />
            <Field label="주소" name="c_address" defaultValue={c.address} className="col-span-2 md:col-span-3" />
            <Field label="이메일" name="c_email" defaultValue={c.email} />
            <Field label="입금 계좌 (명세표 하단 인쇄)" name="c_bank" defaultValue={c.bankAccount} className="col-span-2 md:col-span-4" placeholder="예: OO은행 000-0000-0000 예금주 OOO" />
          </div>
        </section>

        <section className="card p-4">
          <h2 className="mb-1 font-semibold">단가등급 이름</h2>
          <p className="mb-3 text-xs text-slate-500">품목마다 5가지 판매단가를 둘 수 있고, 거래처마다 어느 등급을 쓸지 정합니다.</p>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
            {st.priceGradeNames.map((n, i) => <Field key={i} label={`등급 ${i + 1}`} name={`g${i + 1}`} defaultValue={n} />)}
          </div>
        </section>

        <section className="card p-4">
          <h2 className="mb-3 font-semibold">수입 설정</h2>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Field label="주 수입 통화" name="importCurrency" defaultValue={st.importCurrency} hint="일본 엔화 = JPY" />
            <Field label="기본 환율 (1엔당 원)" name="defaultExchangeRate" defaultValue={st.defaultExchangeRate} inputMode="decimal" hint="참고용. 수입 건마다 실제 환율을 따로 입력" />
          </div>
        </section>

        <section className="card p-4">
          <h2 className="mb-3 font-semibold">기능 켜기/끄기</h2>
          <div className="space-y-2 text-sm">
            <label className="flex items-center gap-2"><input type="checkbox" name="m_import" defaultChecked={st.modules.import} /> 🚢 수입 관리</label>
            <label className="flex items-center gap-2"><input type="checkbox" name="m_barcode" defaultChecked={st.modules.barcode} /> 🏷️ 바코드 (5단계)</label>
            <label className="flex items-center gap-2"><input type="checkbox" name="m_as" defaultChecked={st.modules.as} /> 🔧 A/S 수리 접수 <span className="text-xs text-slate-400">(추후 개발, 켜면 메뉴에 표시)</span></label>
          </div>
        </section>
        <button className="btn-primary">설정 저장</button>
      </form>
    </div>
  );
}
