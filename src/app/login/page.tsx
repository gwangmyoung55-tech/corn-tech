"use client";
import { startTransition, useActionState } from "react";
import { login } from "./actions";

export default function LoginPage() {
  const [state, action, pending] = useActionState(login, null);
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <form onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); startTransition(() => action(fd)); }} className="card w-full max-w-sm space-y-4 p-6">
        <div className="text-center">
          <img src="/icon.svg" alt="" className="mx-auto mb-2 h-12 w-12" />
          <h1 className="text-lg font-bold">공구 관리 프로그램</h1>
          <p className="text-xs text-slate-500">판매 · 재고 · 수입 통합 관리</p>
        </div>
        <div>
          <label className="label" htmlFor="loginId">아이디</label>
          <input id="loginId" name="loginId" className="input" autoFocus autoComplete="username" required />
        </div>
        <div>
          <label className="label" htmlFor="password">비밀번호</label>
          <input id="password" name="password" type="password" className="input" autoComplete="current-password" required />
        </div>
        {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
        <button className="btn-primary w-full" disabled={pending}>{pending ? "확인 중..." : "로그인"}</button>
      </form>
    </main>
  );
}
