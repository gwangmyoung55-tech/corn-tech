"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavItem = { href: string; label: string; icon: string; soon?: string; mobile?: boolean };

export function Nav({ items }: { items: NavItem[] }) {
  const path = usePathname();
  const active = (h: string) => (h === "/" ? path === "/" : path.startsWith(h));
  return (
    <>
      {/* PC: 왼쪽 메뉴 */}
      <nav className="hidden w-52 shrink-0 flex-col gap-0.5 border-r border-slate-200 bg-white p-2 md:flex">
        {items.map((it) =>
          it.soon ? (
            <span key={it.href} className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-slate-400" title={`${it.soon}에 추가 예정`}>
              <span>{it.icon}</span>{it.label}
              <span className="badge ml-auto bg-slate-100 text-[10px] text-slate-400">{it.soon}</span>
            </span>
          ) : (
            <Link key={it.href} href={it.href}
              className={`flex items-center gap-2 rounded-md px-3 py-2 text-sm ${active(it.href) ? "bg-blue-50 font-semibold text-blue-700" : "text-slate-700 hover:bg-slate-50"}`}>
              <span>{it.icon}</span>{it.label}
            </Link>
          ),
        )}
      </nav>
      {/* 스마트폰: 아래 메뉴 */}
      <nav className="fixed inset-x-0 bottom-0 z-20 flex border-t border-slate-200 bg-white md:hidden">
        {items.filter((it) => it.mobile && !it.soon).map((it) => (
          <Link key={it.href} href={it.href}
            className={`flex flex-1 flex-col items-center py-2 text-[11px] ${active(it.href) ? "text-blue-700" : "text-slate-500"}`}>
            <span className="text-lg leading-none">{it.icon}</span>{it.label}
          </Link>
        ))}
      </nav>
    </>
  );
}
