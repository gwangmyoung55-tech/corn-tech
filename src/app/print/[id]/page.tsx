import { idParam } from "@/lib/params";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { and, asc, eq, isNull } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireSession } from "@/lib/session";
import { can } from "@/lib/permissions";
import { getSettings, type CompanyInfo } from "@/lib/settings";
import { balanceBefore } from "@/lib/ledger";
import { toKoreanAmount } from "@/lib/korean-number";
import { PrintToolbar } from "@/components/PrintToolbar";
import type { Partner, Voucher, VoucherLine } from "@/db/schema";

const w = (n: number) => Math.round(n).toLocaleString("ko-KR");
const q = (n: number) => n.toLocaleString("ko-KR", { maximumFractionDigits: 3 });

export default async function PrintVoucher({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ copies?: string; price?: string; bal?: string }>;
}) {
  const s = await requireSession();
  const { id } = await params;
  const sp = await searchParams;
  const v = await db.query.vouchers.findFirst({ where: and(eq(schema.vouchers.id, idParam(id)), isNull(schema.vouchers.deletedAt)) });
  if (!v) notFound();
  if (v.type === "purchase") await requireSession("voucher.purchase");
  const [lines, partner, settings, pays] = await Promise.all([
    db.select().from(schema.voucherLines).where(eq(schema.voucherLines.voucherId, v.id)).orderBy(asc(schema.voucherLines.lineNo)),
    db.query.partners.findFirst({ where: eq(schema.partners.id, v.partnerId) }),
    getSettings(),
    db.select().from(schema.payments).where(and(eq(schema.payments.voucherId, v.id), isNull(schema.payments.deletedAt))),
  ]);
  if (!partner) notFound();

  const showPrice = (sp.price ?? "1") === "1";
  const canBal = v.type !== "quote" && can(s.role, "partner.balance");
  const showBal = canBal && (sp.bal ?? "1") === "1";
  const paid = pays.reduce((a, p) => a + p.amount, 0);
  const before = showBal ? await balanceBefore(partner.id, v.date, v.id) : 0;
  const sign = v.type === "sale" ? 1 : -1; // 매입은 '줄 돈' 관점으로 표시
  const bal = { before: before * sign, today: v.totalAmount, paid, after: (before + sign * v.totalAmount - sign * paid) * sign };

  // 매입 전표는 공급자=거래처, 공급받는자=우리 회사
  const ours = settings.company;
  const supplier: Party = v.type === "purchase" ? fromPartner(partner) : ours;
  const buyer: Party = v.type === "purchase" ? ours : fromPartner(partner);
  const title = v.type === "quote" ? "견 적 서" : "거 래 명 세 표";

  const twoCopies = (sp.copies ?? "1") === "1" && lines.length <= 12 && v.type !== "quote";
  const copies = twoCopies ? ["공급받는자 보관용", "공급자 보관용"] : [v.type === "quote" ? "" : "공급받는자 보관용"];

  return (
    <div className="min-h-screen bg-slate-200 print:bg-white">
      <style>{`
        @page { size: A4; margin: 8mm; }
        @media print { .no-print { display: none !important; } body { background: white; } }
        .sheet { font-family: "Malgun Gothic", "Apple SD Gothic Neo", sans-serif; color: #111; }
        .sheet table.g { border-collapse: collapse; width: 100%; }
        .sheet .g td, .sheet .g th { border: 1px solid #333; padding: 2px 4px; font-size: 11px; }
        .sheet .g th { background: #f1f5f9; font-weight: 600; }
      `}</style>
      <Suspense><PrintToolbar showBalanceOption={canBal} /></Suspense>
      <div className="mx-auto my-4 w-[194mm] bg-white p-[4mm] shadow print:my-0 print:w-auto print:p-0 print:shadow-none">
        {copies.map((copy, ci) => (
          <div key={ci} className={`sheet ${twoCopies ? "h-[136mm] overflow-hidden" : ""} ${ci > 0 ? "mt-[6mm] border-t border-dashed border-slate-400 pt-[6mm]" : ""}`}>
            <Sheet v={v} lines={lines} title={title} copy={copy} supplier={supplier} buyer={buyer}
              showPrice={showPrice} showBal={showBal} bal={bal} bank={ours.bankAccount} compact={twoCopies} />
          </div>
        ))}
      </div>
    </div>
  );
}

type Party = Pick<CompanyInfo, "name" | "bizNo" | "ceo" | "address" | "bizType" | "bizItem" | "phone">;
const fromPartner = (p: Partner): Party => ({
  name: p.name, bizNo: p.bizNo ?? "", ceo: p.ceo ?? "", address: p.address ?? "", bizType: p.bizType ?? "", bizItem: p.bizItem ?? "", phone: p.phone || p.mobile || "",
});

function Sheet({ v, lines, title, copy, supplier, buyer, showPrice, showBal, bal, bank, compact }: {
  v: Voucher; lines: VoucherLine[]; title: string; copy: string; supplier: Party; buyer: Party;
  showPrice: boolean; showBal: boolean; bal: { before: number; today: number; paid: number; after: number }; bank: string; compact: boolean;
}) {
  const minRows = compact ? 12 : 20;
  const empty = Math.max(0, minRows - lines.length);
  const totalQty = lines.reduce((a, l) => a + l.qty, 0);
  return (
    <div>
      <div className="mb-1 flex items-end">
        <div className="w-1/3 text-[11px]">No. {v.no}</div>
        <h1 className="w-1/3 text-center text-xl font-bold tracking-widest">{title}</h1>
        <div className="w-1/3 text-right text-[11px] text-slate-600">{copy && `(${copy})`}</div>
      </div>
      <table className="g mb-1">
        <tbody>
          <tr>
            <td rowSpan={4} className="w-[46%] align-top">
              <div className="text-[11px]">{v.date.replace(/-/g, ". ")}</div>
              <div className="mt-1 text-base font-bold">{buyer.name || "(상호 미입력)"} <span className="text-sm font-normal">귀하</span></div>
              <div className="text-[10px] text-slate-600">{buyer.bizNo && `등록번호 ${buyer.bizNo}`} {buyer.phone && `· ${buyer.phone}`}</div>
              <div className="mt-1 text-[11px]">{v.type === "quote" ? "아래와 같이 견적합니다." : "아래와 같이 계산합니다."}</div>
              {showPrice && (
                <div className="mt-1 text-[12px]">
                  합계금액 <b>금 {toKoreanAmount(v.totalAmount)}원정</b> <span className="text-slate-600">(₩{w(v.totalAmount)})</span>
                </div>
              )}
            </td>
            <th rowSpan={4} className="w-5 text-center leading-tight">공<br />급<br />자</th>
            <th className="w-14">등록번호</th><td colSpan={3} className="font-semibold">{supplier.bizNo}</td>
          </tr>
          <tr><th>상호</th><td>{supplier.name}</td><th className="w-10">성명</th><td>{supplier.ceo}</td></tr>
          <tr><th>주소</th><td colSpan={3} className="text-[10px]">{supplier.address}</td></tr>
          <tr><th>업태</th><td>{supplier.bizType}</td><th>종목</th><td>{supplier.bizItem}</td></tr>
        </tbody>
      </table>
      <table className="g">
        <thead>
          <tr>
            <th className="w-6">No</th><th>품목</th><th className="w-24">규격</th><th className="w-14">수량</th>
            {showPrice && <><th className="w-16">단가</th><th className="w-20">공급가액</th><th className="w-16">세액</th></>}
            <th className="w-20">비고</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((l) => (
            <tr key={l.id}>
              <td className="text-center">{l.lineNo}</td>
              <td>{l.itemName}</td>
              <td className="text-[10px]">{l.spec}</td>
              <td className="text-right">{q(l.qty)}<span className="text-[9px] text-slate-500"> {l.unit}</span></td>
              {showPrice && <><td className="text-right">{w(l.unitPrice)}</td><td className="text-right">{w(l.supply)}</td><td className="text-right">{w(l.vat)}</td></>}
              <td className="text-[10px]">{l.memo}</td>
            </tr>
          ))}
          {Array.from({ length: empty }).map((_, i) => (
            <tr key={`e${i}`}><td>&nbsp;</td><td /><td /><td />{showPrice && <><td /><td /><td /></>}<td /></tr>
          ))}
          <tr className="font-semibold">
            <th colSpan={3}>합계</th>
            <td className="text-right">{q(totalQty)}</td>
            {showPrice && <><td /><td className="text-right">{w(v.supplyAmount)}</td><td className="text-right">{w(v.vatAmount)}</td></>}
            <td className="text-right">{showPrice && w(v.totalAmount)}</td>
          </tr>
        </tbody>
      </table>
      <table className="g mt-1">
        <tbody>
          <tr>
            {showBal && (
              <>
                <th className="w-12">전잔액</th><td className="text-right">{w(bal.before)}</td>
                <th className="w-12">금일</th><td className="text-right">{w(bal.today)}</td>
                <th className="w-12">{v.type === "sale" ? "입금" : "지급"}</th><td className="text-right">{w(bal.paid)}</td>
                <th className="w-12">잔액</th><td className="text-right font-bold">{w(bal.after)}</td>
              </>
            )}
            <th className="w-12">인수자</th><td className="w-20 text-right text-slate-400">(인)</td>
          </tr>
        </tbody>
      </table>
      <div className="mt-1 flex justify-between text-[10px] text-slate-600">
        <span>{v.memo}</span>
        <span>{bank && v.type !== "purchase" && `입금계좌: ${bank}`}</span>
      </div>
    </div>
  );
}
