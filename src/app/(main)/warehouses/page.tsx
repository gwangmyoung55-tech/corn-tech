import { asc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, schema } from "@/db";
import { requireSession } from "@/lib/session";
import { can } from "@/lib/permissions";
import { audit } from "@/lib/audit";
import { PageHeader } from "@/components/Field";

async function addWarehouse(fd: FormData) {
  "use server";
  const s = await requireSession("warehouse.edit");
  const code = String(fd.get("code") ?? "").trim();
  const name = String(fd.get("name") ?? "").trim();
  if (!code || !name) throw new Error("코드와 이름을 입력하세요.");
  await db.insert(schema.warehouses).values({ code, name, memo: String(fd.get("memo") ?? "") || null });
  await audit(s.uid, "create", "warehouse", null, { code, name });
  revalidatePath("/warehouses");
}

async function updateWarehouse(id: number, fd: FormData) {
  "use server";
  const s = await requireSession("warehouse.edit");
  const name = String(fd.get("name") ?? "").trim();
  const isDefault = fd.get("isDefault") === "on";
  const active = fd.get("active") === "on";
  if (isDefault) await db.update(schema.warehouses).set({ isDefault: false });
  await db.update(schema.warehouses).set({ name, isDefault, active, memo: String(fd.get("memo") ?? "") || null }).where(eq(schema.warehouses.id, id));
  await audit(s.uid, "update", "warehouse", id, { name, isDefault, active });
  revalidatePath("/warehouses");
}

export default async function Warehouses() {
  const s = await requireSession();
  const editable = can(s.role, "warehouse.edit");
  const rows = await db.select().from(schema.warehouses).orderBy(asc(schema.warehouses.code));
  return (
    <div className="max-w-3xl">
      <PageHeader title="창고" desc="본사 창고, 외부 창고, 배송 차량 등. 기본 창고는 전표 입력 시 자동 선택됩니다." />
      <div className="card divide-y divide-slate-100">
        {rows.map((w) => (
          <form key={w.id} action={updateWarehouse.bind(null, w.id)} className="flex flex-wrap items-center gap-2 p-2">
            <span className="w-14 text-sm text-slate-500">{w.code}</span>
            <input name="name" defaultValue={w.name} className="input w-40" disabled={!editable} />
            <input name="memo" defaultValue={w.memo ?? ""} placeholder="메모(주소 등)" className="input flex-1" disabled={!editable} />
            <label className="flex items-center gap-1 text-xs"><input type="checkbox" name="isDefault" defaultChecked={w.isDefault} disabled={!editable} />기본</label>
            <label className="flex items-center gap-1 text-xs"><input type="checkbox" name="active" defaultChecked={w.active} disabled={!editable} />사용</label>
            {editable && <button className="btn-secondary">저장</button>}
          </form>
        ))}
      </div>
      {editable && (
        <form action={addWarehouse} className="card mt-3 flex flex-wrap gap-2 p-2">
          <input name="code" placeholder="코드 (W02)" className="input w-24" required />
          <input name="name" placeholder="창고 이름" className="input w-40" required />
          <input name="memo" placeholder="메모" className="input flex-1" />
          <button className="btn-primary">추가</button>
        </form>
      )}
    </div>
  );
}
