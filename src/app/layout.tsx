import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { SITE_INDEXABLE } from "@/lib/site";
import { AuthHashRedirect } from "@/components/auth-hash-redirect";
import { ThemeAutoSwitch } from "@/components/theme-auto-switch";
import { THEME_COLORS, THEME_INIT_SCRIPT } from "@/lib/theme";

// Pretendard (SIL Open Font License 1.1). 대체 글꼴은 globals.css의 --font-sans 참고.
const pretendard = localFont({
  src: "./fonts/PretendardVariable.woff2",
  variable: "--font-pretendard",
  weight: "45 920",
  display: "swap",
});

export const metadata: Metadata = {
  title: "MomFlow Pro | mômna",
  description: "산전·산후 운동 전문가를 위한 회원 관리, 수업 설계, 회고 도구",
  // 베타 전에는 검색엔진에 노출하지 않는다 (src/lib/site.ts)
  robots: SITE_INDEXABLE ? undefined : { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: THEME_COLORS.light,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      className={`${pretendard.variable} h-full antialiased`}
      // 인라인 스크립트가 시간에 따라 data-theme을 먼저 바꾸므로 경고를 끈다.
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col">
        {/* 키보드 사용자를 위한 본문 바로가기 (NFR-03) */}
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-box focus:bg-surface focus:px-4 focus:py-3 focus:text-sub focus:font-bold focus:text-primary-dark"
        >
          본문으로 건너뛰기
        </a>
        <AuthHashRedirect />
        <ThemeAutoSwitch />
        {children}
      </body>
    </html>
  );
}
