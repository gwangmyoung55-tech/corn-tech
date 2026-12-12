import { idParam } from "@/lib/params";
import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireSession } from "@/lib/session";
import { can } from "@/lib/permissions";
import { VOUCHER_LABEL } from "@/lib/calc";
import { loadVoucherInitial } from "@/lib/voucher-load";
import { PageHeader } from "@/components/Field";
import { VoucherForm } from "@/components/voucher/VoucherForm";
import type { VoucherType } from "@/db/schema";

export default async function VoucherPage({ params, searchParams }: {
  params: Promise<{ type: string; id: string }>; searchParams: Promise<{ from?: string }>;
}) {
  const { type: t, id } = await params;
  if (!(t in VOUCHER_LABEL)) notFound();
  const type = t as VoucherType;
  const { from } = await searchParams;
  const isNew = id === "new";
  const editPerm = type === "purchase" ? "voucher.purchase" : "voucher.sale";
  // 매입 전표는 원가가 보이므로 매입 권한자만 열람. 새 전표는 입력 권한 필요
  const s = await requireSession(type === "purchase" || isNew ? editPerm : undefined);
  const canEdit = can(s.role, editPerm);

  const initial = await loadVoucherInitial({
    type, id: isNew ? undefined : idParam(id), fromId: isNew && from ? Number(from) : undefined,
    showCost: can(s.role, "cost.view"), showBalance: can(s.role, "partner.balance"),
  });
  if (!initial) notFound();
  const importLink = !isNew ? (await db.query.vouchers.findFirst({ where: eq(schema.vouchers.id, idParam(id)), columns: { importId: true } }))?.importId : null;
  const warehouses = await db.select({ id: schema.warehouses.id, name: schema.warehouses.name, isDefault: schema.warehouses.isDefault })
    .from(schema.warehouses).where(eq(schema.warehouses.active, true)).orderBy(asc(schema.warehouses.code));

  return (
    <div className="max-w-6xl">
      <PageHeader title={isNew ? `${VOUCHER_LABEL[type]} 전표 입력` : `${VOUCHER_LABEL[type]} 전표 ${initial.no}`}
        desc="거래처·품목: 한두 글자 + Enter → ↑↓ 선택 · Enter로 다음 칸 · F9 저장">
        <Link href={`/v/${type}`} className="btn-secondary">목록</Link>
      </PageHeader>
      {importLink && (
        <p className="mb-3 rounded border border-purple-200 bg-purple-50 p-2 text-sm text-purple-800">
          🚢 수입 입고로 자동 생성된 전표입니다. 수정·취소는 <Link href={`/imports/${importLink}`} className="font-semibold underline">수입 관리</Link>에서 하세요.
        </p>
      )}
      <VoucherForm key={`${id}-${from ?? ""}`} type={type} initial={initial} warehouses={warehouses}
        showCost={can(s.role, "cost.view")} showBalance={can(s.role, "partner.balance")} canEdit={canEdit && !importLink} />
    </div>
  );
}
