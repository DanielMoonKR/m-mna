import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { SITE_INDEXABLE } from "@/lib/site";
import { AuthHashRedirect } from "@/components/auth-hash-redirect";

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
  themeColor: "#FAF6EE",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${pretendard.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <AuthHashRedirect />
        {children}
      </body>
    </html>
  );
}
