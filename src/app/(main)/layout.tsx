import Link from "next/link";
import { requireSession } from "@/lib/session";
import { can, ROLE_LABELS } from "@/lib/permissions";
import { getSettings } from "@/lib/settings";
import { Nav, type NavItem } from "@/components/Nav";
import { logout } from "../login/actions";

export default async function MainLayout({ children }: { children: React.ReactNode }) {
  const s = await requireSession();
  const settings = await getSettings();

  const items: NavItem[] = [
    { href: "/", label: "홈", icon: "🏠", mobile: true },
    ...(can(s.role, "voucher.sale") ? [{ href: "/v/sale", label: "매출 전표", icon: "🧾", mobile: true }, { href: "/v/quote", label: "견적서", icon: "📝" }] : []),
    ...(can(s.role, "voucher.purchase") ? [{ href: "/v/purchase", label: "매입 전표", icon: "📥" }] : []),
    { href: "/stock", label: "재고 현황", icon: "📦", mobile: true },
    ...(can(s.role, "partner.balance") ? [{ href: "/balances", label: "미수·미지급", icon: "💳" }] : []),
    ...(settings.modules.import && can(s.role, "voucher.purchase") ? [{ href: "/imports", label: "수입 관리", icon: "🚢" }] : []),
    ...(can(s.role, "money.collect") ? [{ href: "/money", label: "입금·출금", icon: "💰", mobile: true }] : []),
    ...(can(s.role, "money.manage") ? [{ href: "/accounts", label: "계좌 관리", icon: "🏦" }] : []),
    ...(can(s.role, "report.view") ? [{ href: "/reports", label: "보고서", icon: "📊" }] : []),
    ...(settings.modules.as ? [{ href: "/as", label: "A/S 접수", icon: "🔧", soon: "추후" }] : []),
    { href: "/partners", label: "거래처", icon: "🏢", mobile: true },
    { href: "/items", label: "품목", icon: "🛠️" },
    { href: "/warehouses", label: "창고", icon: "🏬" },
    ...(can(s.role, "data.import") ? [{ href: "/data", label: "엑셀 등록", icon: "📑" }] : []),
    ...(can(s.role, "users.manage") ? [{ href: "/users", label: "사용자", icon: "👤" }] : []),
    ...(can(s.role, "settings.edit") ? [{ href: "/settings", label: "환경설정", icon: "⚙️" }] : []),
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-10 flex h-12 items-center gap-3 bg-blue-800 px-4 text-white">
        <Link href="/" className="flex items-center gap-2 font-bold">
          <img src="/icon.svg" alt="" className="h-6 w-6" />
          <span className="truncate">{settings.company.name || "공구 관리 프로그램"}</span>
        </Link>
        <div className="ml-auto flex items-center gap-3 text-sm">
          <Link href="/me" className="hover:underline">{s.name} <span className="hidden text-blue-200 sm:inline">({ROLE_LABELS[s.role]})</span></Link>
          <form action={logout}><button className="rounded bg-blue-700 px-2 py-1 text-xs hover:bg-blue-600">로그아웃</button></form>
        </div>
      </header>
      <div className="flex flex-1">
        <Nav items={items} />
        <main className="min-w-0 flex-1 p-3 pb-20 md:p-5 md:pb-5">{children}</main>
      </div>
    </div>
  );
}
