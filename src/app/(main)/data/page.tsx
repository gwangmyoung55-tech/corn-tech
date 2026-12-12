import { requireSession } from "@/lib/session";
import { PageHeader } from "@/components/Field";
import { ImportForm } from "@/components/ImportForm";

export default async function DataPage() {
  await requireSession("data.import");
  return (
    <div className="max-w-3xl space-y-4">
      <PageHeader title="엑셀 일괄 등록" desc="기존 자료(엑셀)를 한 번에 옮기거나, 전체 목록을 엑셀로 내려받습니다." />
      <section className="card p-4">
        <h2 className="mb-2 font-semibold">① 양식 내려받기</h2>
        <p className="mb-3 text-sm text-slate-600">양식의 첫 줄(머리글)은 지우지 마세요. 머리글에 마우스를 올리면 입력 방법이 나옵니다. 예시 줄은 지우고 입력하세요.</p>
        <div className="flex flex-wrap gap-2">
          <a href="/api/excel?kind=partners&mode=template" className="btn-secondary">📄 거래처 양식</a>
          <a href="/api/excel?kind=items&mode=template" className="btn-secondary">📄 품목 양식</a>
        </div>
      </section>
      <section className="card p-4">
        <h2 className="mb-2 font-semibold">② 채운 파일 올리기</h2>
        <ul className="mb-3 list-disc pl-5 text-xs text-slate-500">
          <li>관리코드가 이미 있으면 <b>수정</b>, 없으면 <b>새로 등록</b>합니다. 관리코드를 비우면 자동으로 매깁니다.</li>
          <li>수정할 때 <b>빈 칸은 기존 값을 그대로</b> 둡니다. (바꿀 칸만 채워서 올려도 됩니다)</li>
          <li>한 줄이라도 오류가 있으면 아무것도 저장하지 않고 오류 위치를 알려드립니다.</li>
          <li>품목의 분류가 없으면 자동으로 만듭니다.</li>
        </ul>
        <ImportForm />
      </section>
      <section className="card p-4">
        <h2 className="mb-2 font-semibold">③ 전체 목록 엑셀로 받기</h2>
        <div className="flex flex-wrap gap-2">
          <a href="/api/excel?kind=partners&mode=export" className="btn-secondary">⬇ 거래처 전체</a>
          <a href="/api/excel?kind=items&mode=export" className="btn-secondary">⬇ 품목 전체</a>
        </div>
      </section>
    </div>
  );
}
