import Link from "next/link";
import { signOut } from "@/app/(auth)/actions";
import { Suspense } from "react";
import { AppTabBar, TabBarView } from "@/components/app-tab-bar";
import { HEALTH_DISCLAIMER } from "@/components/ui";

// 강사 앱 공통 틀. 로그인 확인은 각 화면(requireExpert)과 proxy, DB RLS에서 한다.
export default function AppLayout({ children }: LayoutProps<"/app">) {
  return (
    <div className="mx-auto flex w-full max-w-[480px] flex-1 flex-col">
      <header className="flex h-16 items-center justify-between px-6">
        <Link href="/app" className="flex items-baseline gap-2">
          <span className="text-section text-primary-dark">MomFlow Pro</span>
        </Link>
        <form action={signOut}>
          <button type="submit" className="inline-flex min-h-11 items-center px-2 text-sub font-medium text-muted hover:text-ink">
            로그아웃
          </button>
        </form>
      </header>
      <Suspense fallback={<TabBarView />}>
        <AppTabBar />
      </Suspense>
      <main id="main" tabIndex={-1} className="flex flex-1 flex-col px-6 pt-6 pb-8">{children}</main>
      <p className="text-caption px-6 pb-6 text-muted">{HEALTH_DISCLAIMER}</p>
    </div>
  );
}
