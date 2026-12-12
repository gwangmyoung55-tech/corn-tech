"use client";
import { startTransition, useActionState } from "react";
import { importExcel, type ImportResult } from "@/app/(main)/data/actions";

export function ImportForm() {
  const [res, action, pending] = useActionState<ImportResult | null, FormData>(importExcel, null);
  return (
    <form onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); startTransition(() => action(fd)); }} className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <select name="kind" className="input w-auto" required defaultValue="">
          <option value="" disabled>무엇을 올리나요?</option>
          <option value="partners">거래처</option>
          <option value="items">품목</option>
        </select>
        <input type="file" name="file" accept=".xlsx" className="input flex-1" required />
        <button className="btn-primary" disabled={pending}>{pending ? "올리는 중..." : "올리기"}</button>
      </div>
      {res && (
        <div className={`rounded p-3 text-sm ${res.ok ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
          <p className="font-medium">{res.message}</p>
          {res.errors && <ul className="mt-2 list-disc pl-5 text-xs">{res.errors.map((e, i) => <li key={i}>{e}</li>)}</ul>}
        </div>
      )}
    </form>
  );
}
