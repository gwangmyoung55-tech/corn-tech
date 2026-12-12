import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { requireSession } from "@/lib/session";
import { audit } from "@/lib/audit";
import { PageHeader } from "@/components/Field";

async function changePassword(fd: FormData) {
  "use server";
  const s = await requireSession();
  const cur = String(fd.get("current") ?? "");
  const next = String(fd.get("next") ?? "");
  if (next.length < 6) throw new Error("새 비밀번호는 6자 이상으로 하세요.");
  if (next !== String(fd.get("confirm") ?? "")) throw new Error("새 비밀번호 확인이 맞지 않습니다.");
  const [u] = await db.select().from(schema.users).where(eq(schema.users.id, s.uid));
  if (!u || !(await bcrypt.compare(cur, u.passwordHash))) throw new Error("현재 비밀번호가 맞지 않습니다.");
  await db.update(schema.users).set({ passwordHash: await bcrypt.hash(next, 10), updatedAt: new Date() }).where(eq(schema.users.id, s.uid));
  await audit(s.uid, "password", "user", s.uid);
  redirect("/me?ok=1");
}

export default async function Me({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  const s = await requireSession();
  const { ok } = await searchParams;
  return (
    <div className="max-w-sm">
      <PageHeader title="내 정보" desc={`${s.name}님의 비밀번호 변경`} />
      {ok && <p className="mb-3 rounded bg-green-50 p-2 text-sm text-green-700">비밀번호를 바꿨습니다.</p>}
      <form action={changePassword} className="card space-y-3 p-4">
        <div><label className="label">현재 비밀번호</label><input name="current" type="password" className="input" required autoComplete="current-password" /></div>
        <div><label className="label">새 비밀번호 (6자 이상)</label><input name="next" type="password" className="input" required autoComplete="new-password" /></div>
        <div><label className="label">새 비밀번호 확인</label><input name="confirm" type="password" className="input" required autoComplete="new-password" /></div>
        <button className="btn-primary w-full">변경</button>
      </form>
    </div>
  );
}
