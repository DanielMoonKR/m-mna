"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// 강사 앱 하단 탭. 회고는 수업 탭의 '회고 필요'에서 연다.
const TABS = [
  { href: "/app", label: "홈", match: (p: string) => p === "/app" },
  { href: "/app/members", label: "회원", match: (p: string) => p.startsWith("/app/members") },
  { href: "/app/sessions", label: "수업", match: (p: string) => p.startsWith("/app/sessions") },
] as const;

export function AppTabBar() {
  return <TabBarView pathname={usePathname()} />;
}

/** 주소를 아직 모를 때(미리 그리기) 쓰는 기본 모양 */
export function TabBarView({ pathname = "" }: { pathname?: string }) {
  if (pathname.startsWith("/app/onboarding")) return null;
  return (
    <nav aria-label="앱 메뉴" className="sticky bottom-0 z-10 border-t border-sand bg-surface">
      <ul className="mx-auto flex max-w-[480px]">
        {TABS.map((t) => {
          const active = t.match(pathname);
          return (
            <li key={t.href} className="flex-1">
              <Link
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-14 items-center justify-center text-[15px] font-bold ${active ? "text-sage-dark" : "text-muted"}`}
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
