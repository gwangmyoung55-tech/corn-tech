import { db, schema } from "@/db";

export async function audit(
  userId: number | null,
  action: string,
  entity: string,
  entityId: number | null,
  detail?: unknown,
) {
  await db.insert(schema.auditLogs).values({ userId, action, entity, entityId, detail: detail ?? null });
}
