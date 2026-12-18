import type { ReactNode } from "react";

export function PageIntro({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-3xl px-6 pt-10 pb-6">
      {eyebrow && <p className="text-sub font-medium text-primary-dark">{eyebrow}</p>}
      <h1 className="text-h1 mt-1">{title}</h1>
      {children && <div className="text-body mt-3 text-muted">{children}</div>}
    </div>
  );
}
