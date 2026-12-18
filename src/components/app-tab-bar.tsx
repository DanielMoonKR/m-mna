"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// 강사 앱 상단 탭(로고 아래, 스크롤해도 위에 고정). 회고는 수업 탭의 '회고 필요'에서 연다.
const TABS = [
  { href: "/app", label: "홈", match: (p: string) => p === "/app" },
  { href: "/app/members", label: "회원", match: (p: string) => p.startsWith("/app/members") },
  { href: "/app/sessions", label: "수업", match: (p: string) => p.startsWith("/app/sessions") },
  { href: "/app/programs", label: "프로그램", match: (p: string) => p.startsWith("/app/programs") },
  { href: "/app/education", label: "교육", match: (p: string) => p.startsWith("/app/education") },
] as const;

export function AppTabBar() {
  return <TabBarView pathname={usePathname()} />;
}

/** 주소를 아직 모를 때(미리 그리기) 쓰는 기본 모양 */
export function TabBarView({ pathname = "" }: { pathname?: string }) {
  if (pathname.startsWith("/app/onboarding")) return null;
  return (
    <nav aria-label="앱 메뉴" className="sticky top-0 z-10 border-b border-sand bg-ivory">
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
