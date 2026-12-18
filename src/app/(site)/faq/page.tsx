import type { Metadata } from "next";
import { PageIntro } from "@/components/page-intro";
import { ButtonLink } from "@/components/ui";
import { FAQS } from "@/lib/content";

export const metadata: Metadata = { title: "FAQ | mômna" };

export default function FaqPage() {
  return (
    <>
      <PageIntro eyebrow="FAQ" title="자주 묻는 질문" />
      <section className="mx-auto w-full max-w-3xl px-6 pb-6">
        <ul className="flex flex-col gap-3">
          {FAQS.map((item) => (
            <li key={item.q}>
              <details className="group rounded-card border border-sand bg-surface">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-[16px] font-bold">
                  {item.q}
                  <span className="text-muted transition-transform group-open:rotate-45" aria-hidden>
                    +
                  </span>
                </summary>
                <p className="px-4 pb-4 text-body text-muted">{item.a}</p>
              </details>
            </li>
          ))}
        </ul>
      </section>
      <section className="mx-auto w-full max-w-3xl px-6 pt-4 pb-14">
        <p className="text-body text-muted">찾는 답이 없나요?</p>
        <ButtonLink href="/contact" className="mt-3">
          문의하기
        </ButtonLink>
      </section>
    </>
  );
}
