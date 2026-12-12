import Link from "next/link";
export default function Denied() {
  return (
    <div className="card mx-auto mt-10 max-w-md space-y-3 p-6 text-center">
      <p className="text-3xl">🔒</p>
      <p className="font-semibold">이 메뉴를 사용할 권한이 없습니다</p>
      <p className="text-sm text-slate-500">필요하면 관리자에게 권한 변경을 요청하세요.</p>
      <Link href="/" className="btn-secondary">홈으로</Link>
    </div>
  );
}
