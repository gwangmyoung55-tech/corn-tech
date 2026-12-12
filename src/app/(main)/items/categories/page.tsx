import Link from "next/link";
import { asc, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireSession } from "@/lib/session";
import { can } from "@/lib/permissions";
import { PageHeader } from "@/components/Field";
import { addCategory, renameCategory, deleteCategory } from "../actions";

export default async function Categories() {
  const s = await requireSession();
  const editable = can(s.role, "item.edit");
  const rows = await db
    .select({ id: schema.categories.id, name: schema.categories.name, sortOrder: schema.categories.sortOrder,
      cnt: sql<number>`(select count(*)::int from ${schema.items} where ${schema.items.categoryId} = ${schema.categories.id})` })
    .from(schema.categories).orderBy(asc(schema.categories.sortOrder), asc(schema.categories.name));
  return (
    <div className="max-w-xl">
      <PageHeader title="품목 분류 관리"><Link href="/items" className="btn-secondary">품목 목록</Link></PageHeader>
      <div className="card divide-y divide-slate-100">
        {rows.map((c) => (
          <div key={c.id} className="flex items-center gap-2 p-2">
            <form action={renameCategory.bind(null, c.id)} className="flex flex-1 gap-2">
              <input name="sortOrder" defaultValue={c.sortOrder} className="input w-16 text-right" disabled={!editable} title="정렬 순서" />
              <input name="name" defaultValue={c.name} className="input flex-1" disabled={!editable} />
              {editable && <button className="btn-secondary">저장</button>}
            </form>
            <span className="w-14 text-right text-xs text-slate-400">{c.cnt}개</span>
            {editable && c.cnt === 0 && <form action={deleteCategory.bind(null, c.id)}><button className="btn-danger">삭제</button></form>}
          </div>
        ))}
      </div>
      {editable && (
        <form action={addCategory} className="mt-3 flex gap-2">
          <input name="name" placeholder="새 분류 이름" className="input flex-1" required />
          <button className="btn-primary">추가</button>
        </form>
      )}
    </div>
  );
}
