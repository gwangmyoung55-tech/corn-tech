import bcrypt from "bcryptjs";
import { asc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireSession } from "@/lib/session";
import { ROLE_LABELS } from "@/lib/permissions";
import { audit } from "@/lib/audit";
import { PageHeader } from "@/components/Field";
import type { Role } from "@/db/schema";

const roleZ = z.enum(["admin", "accounting", "sales", "warehouse"]);

async function addUser(fd: FormData) {
  "use server";
  const s = await requireSession("users.manage");
  const loginId = String(fd.get("loginId") ?? "").trim();
  const name = String(fd.get("name") ?? "").trim();
  const pw = String(fd.get("password") ?? "");
  if (!loginId || !name || pw.length < 4) throw new Error("아이디, 이름, 비밀번호(4자 이상)를 입력하세요.");
  const [u] = await db.insert(schema.users).values({
    loginId, name, role: roleZ.parse(fd.get("role")), phone: String(fd.get("phone") ?? "") || null,
    passwordHash: await bcrypt.hash(pw, 10),
  }).returning({ id: schema.users.id });
  await audit(s.uid, "create", "user", u.id, { loginId, name });
  revalidatePath("/users");
}

async function updateUser(id: number, fd: FormData) {
  "use server";
  const s = await requireSession("users.manage");
  const role = roleZ.parse(fd.get("role"));
  const active = fd.get("active") === "on";
  if (id === s.uid && (role !== "admin" || !active)) throw new Error("본인의 관리자 권한은 해제할 수 없습니다.");
  const pw = String(fd.get("password") ?? "");
  await db.update(schema.users).set({
    name: String(fd.get("name") ?? "").trim(), role, active, updatedAt: new Date(),
    ...(pw ? { passwordHash: await bcrypt.hash(pw, 10) } : {}),
  }).where(eq(schema.users.id, id));
  await audit(s.uid, "update", "user", id, { role, active, passwordReset: !!pw });
  revalidatePath("/users");
}

export default async function Users() {
  await requireSession("users.manage");
  const rows = await db.select().from(schema.users).orderBy(asc(schema.users.id));
  const RoleSelect = ({ v }: { v: Role }) => (
    <select name="role" defaultValue={v} className="input w-32">
      {Object.entries(ROLE_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
    </select>
  );
  return (
    <div className="max-w-4xl">
      <PageHeader title="사용자 관리" desc="직원마다 계정을 만드세요. 비밀번호 칸은 바꿀 때만 입력합니다." />
      <div className="card mb-4 p-3 text-xs text-slate-600">
        <b>권한 안내</b> · 관리자: 전체 · 경리: 원가·잔액 포함 대부분(사용자·설정 제외) · 영업: 거래처·잔액 보기/등록, 원가는 못 봄 · 창고: 품목·창고만, 원가·잔액 못 봄
      </div>
      <div className="card divide-y divide-slate-100">
        {rows.map((u) => (
          <form key={u.id} action={updateUser.bind(null, u.id)} className="flex flex-wrap items-center gap-2 p-2">
            <span className="w-24 text-sm text-slate-500">{u.loginId}</span>
            <input name="name" defaultValue={u.name} className="input w-28" />
            <RoleSelect v={u.role} />
            <input name="password" type="password" placeholder="새 비밀번호" className="input w-36" autoComplete="new-password" />
            <label className="flex items-center gap-1 text-xs"><input type="checkbox" name="active" defaultChecked={u.active} />사용</label>
            <button className="btn-secondary">저장</button>
          </form>
        ))}
      </div>
      <form action={addUser} className="card mt-3 flex flex-wrap gap-2 p-2">
        <input name="loginId" placeholder="아이디" className="input w-28" required />
        <input name="name" placeholder="이름" className="input w-28" required />
        <RoleSelect v="sales" />
        <input name="phone" placeholder="휴대폰" className="input w-32" />
        <input name="password" type="password" placeholder="비밀번호" className="input w-32" required autoComplete="new-password" />
        <button className="btn-primary">추가</button>
      </form>
    </div>
  );
}
