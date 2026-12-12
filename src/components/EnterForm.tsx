"use client";
import { startTransition, useActionState, useRef } from "react";
import type { FormState } from "@/lib/action";

/**
 * 경영박사처럼 Enter 키로 다음 칸 이동.
 * - 마지막 칸이나 Ctrl+Enter / F9 에서 저장
 * - textarea 안에서는 줄바꿈 유지 (Ctrl+Enter로 저장)
 * - 저장 오류는 폼 위에 표시 (오류 시 입력값 유지: 기본 form reset 방지)
 */
export function EnterForm({ action, children, className }: {
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState(action, null);

  function onKeyDown(e: React.KeyboardEvent<HTMLFormElement>) {
    const form = ref.current;
    if (!form || pending) return;
    if (e.key === "F9" || (e.key === "Enter" && (e.ctrlKey || e.metaKey))) {
      e.preventDefault();
      form.requestSubmit();
      return;
    }
    if (e.key !== "Enter" || e.shiftKey) return;
    const t = e.target as HTMLElement;
    if (t.tagName === "TEXTAREA" || t.tagName === "BUTTON") return;
    e.preventDefault();
    const fields = Array.from(
      form.querySelectorAll<HTMLElement>("input:not([type=hidden]):not([disabled]):not([readonly]), select:not([disabled]), textarea"),
    ).filter((el) => el.offsetParent !== null);
    const next = fields[fields.indexOf(t) + 1];
    if (next) {
      next.focus();
      if (next instanceof HTMLInputElement) next.select();
    } else form.requestSubmit();
  }

  return (
    <form ref={ref} onKeyDown={onKeyDown} className={className}
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
        if (submitter?.name) fd.set(submitter.name, submitter.value);
        startTransition(() => formAction(fd));
      }}>
      {state?.error && <p className="rounded bg-red-50 p-2 text-sm font-medium text-red-700">⚠️ {state.error}</p>}
      {children}
      {pending && <p className="text-xs text-slate-400">저장 중...</p>}
    </form>
  );
}
