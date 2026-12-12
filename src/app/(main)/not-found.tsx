import Link from "next/link";
export default function NotFound() {
  return (
    <div className="card mx-auto mt-10 max-w-md space-y-3 p-6 text-center">
      <p className="font-semibold">찾는 자료가 없습니다</p>
      <Link href="/" className="btn-secondary">홈으로</Link>
    </div>
  );
}
