"use client";
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="card mx-auto mt-10 max-w-md space-y-3 p-6 text-center">
      <p className="text-3xl">⚠️</p>
      <p className="font-semibold">처리하지 못했습니다</p>
      <p className="text-sm text-slate-600">{error.message || "입력값을 확인하고 다시 시도해 주세요."}</p>
      {error.digest && <p className="text-[11px] text-slate-400">오류 번호: {error.digest}</p>}
      <div className="flex justify-center gap-2">
        <button onClick={() => history.back()} className="btn-secondary">뒤로</button>
        <button onClick={reset} className="btn-primary">다시 시도</button>
      </div>
    </div>
  );
}
