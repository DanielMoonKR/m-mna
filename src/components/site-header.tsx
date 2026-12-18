"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { SITE_NAV } from "@/lib/site";

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-20 border-b border-sand bg-ivory">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-6">
        <Link href="/" className="flex items-baseline gap-2" onClick={() => setOpen(false)}>
          <span className="text-section text-primary-dark">mômna</span>
          <span className="text-sub font-medium text-muted">MomFlow Pro</span>
        </Link>

        <nav className="hidden items-center gap-6 md:flex" aria-label="주요 메뉴">
          {SITE_NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`text-sub font-medium ${pathname === item.href ? "text-primary-dark" : "text-muted hover:text-ink"}`}
            >
              {item.label}
            </Link>
          ))}
          <Link
            href="/login"
            className="inline-flex min-h-11 items-center rounded-button border border-sand bg-surface px-4 text-sub font-bold text-ink"
          >
            강사 로그인
          </Link>
        </nav>

        <button
          type="button"
          className="flex size-11 items-center justify-center rounded-box md:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? "메뉴 닫기" : "메뉴 열기"}
          onClick={() => setOpen((v) => !v)}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </div>

      {open && (
        <nav id="mobile-menu" className="border-t border-sand bg-ivory px-6 pb-4 md:hidden" aria-label="주요 메뉴">
          <ul className="flex flex-col">
            {SITE_NAV.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={`flex min-h-12 items-center text-body ${pathname === item.href ? "font-bold text-primary-dark" : "text-ink"}`}
                >
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/login" onClick={() => setOpen(false)} className="flex min-h-12 items-center text-body font-bold text-primary-dark">
                강사 로그인
              </Link>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
