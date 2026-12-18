import Link from "next/link";
import { HEALTH_DISCLAIMER } from "./ui";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-sand bg-ivory">
      <div className="mx-auto flex max-w-5xl flex-col gap-3 px-6 py-8">
        <p className="text-sub font-bold text-primary-dark">mômna · MomFlow Pro</p>
        <nav className="flex flex-wrap gap-x-5 gap-y-2" aria-label="하단 메뉴">
          <Link href="/terms" className="text-sub text-muted hover:text-ink">이용약관</Link>
          <Link href="/privacy" className="text-sub font-bold text-ink hover:text-primary-dark">개인정보 처리방침</Link>
          <Link href="/contact" className="text-sub text-muted hover:text-ink">문의</Link>
        </nav>
        <p className="text-caption text-muted">{HEALTH_DISCLAIMER}</p>
        <p className="text-caption text-muted">© mômna</p>
      </div>
    </footer>
  );
}
