import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminNav, AdminNavView } from "@/components/admin-nav";

export const metadata: Metadata = { title: "관리자 | MomFlow Pro", robots: { index: false, follow: false } };

// 관리자 화면 틀. 권한 확인은 각 화면(requireAdmin)과 DB RLS에서 한다.
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="mx-auto flex w-full max-w-[720px] flex-1 flex-col">
      <header className="flex h-16 items-center justify-between px-6">
        <Link href="/admin" className="flex items-baseline gap-2">
          <span className="text-section text-primary-dark">MomFlow Pro</span>
          <span className="text-sub font-medium text-muted">관리자</span>
        </Link>
        <Link href="/app" className="inline-flex min-h-11 items-center px-2 text-sub font-medium text-muted hover:text-ink">
          강사 앱으로
        </Link>
      </header>
      <Suspense fallback={<AdminNavView />}>
        <AdminNav />
      </Suspense>
      <main id="main" tabIndex={-1} className="flex flex-1 flex-col px-6 pt-6 pb-10">{children}</main>
    </div>
  );
}
