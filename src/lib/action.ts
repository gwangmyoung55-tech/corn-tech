import { unstable_rethrow } from "next/navigation";

export type FormState = { error?: string } | null;

/** 서버 동작의 오류를 화면에 보여줄 수 있는 형태로 바꿈 (redirect 등은 그대로 통과) */
export async function safe(fn: () => Promise<void>): Promise<FormState> {
  try {
    await fn();
    return null;
  } catch (e) {
    unstable_rethrow(e);
    return { error: e instanceof Error ? e.message : String(e) };
  }
}
