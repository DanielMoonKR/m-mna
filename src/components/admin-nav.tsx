"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/admin", label: "요약", match: (p: string) => p === "/admin" },
  { href: "/admin/education", label: "교육", match: (p: string) => p.startsWith("/admin/education") },
  { href: "/admin/experts", label: "전문가", match: (p: string) => p.startsWith("/admin/experts") },
  { href: "/admin/inquiries", label: "문의", match: (p: string) => p.startsWith("/admin/inquiries") },
] as const;

export function AdminNav() {
  return <AdminNavView pathname={usePathname()} />;
}

export function AdminNavView({ pathname = "" }: { pathname?: string }) {
  return (
    <nav aria-label="관리자 메뉴" className="sticky top-0 z-10 border-b border-sand bg-ivory">
      <ul className="flex px-6">
        {TABS.map((t) => {
          const active = t.match(pathname);
          return (
            <li key={t.href} className="flex-1">
              <Link
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={`-mb-px flex min-h-12 items-center justify-center border-b-2 text-[15px] font-bold ${active ? "border-primary-dark text-primary-dark" : "border-transparent text-muted hover:text-ink"}`}
              >
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
