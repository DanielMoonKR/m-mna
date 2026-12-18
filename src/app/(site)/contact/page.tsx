import type { Metadata } from "next";
import { Suspense } from "react";
import { PageIntro } from "@/components/page-intro";
import { INQUIRY_TYPES } from "@/lib/site";
import { ContactForm } from "./contact-form";

export const metadata: Metadata = { title: "문의 | mômna" };

async function ContactFormWithType({ searchParams }: { searchParams: PageProps<"/contact">["searchParams"] }) {
  const { type } = await searchParams;
  const defaultType = INQUIRY_TYPES.some((t) => t.value === type) ? (type as string) : undefined;
  return <ContactForm defaultType={defaultType} />;
}

export default function ContactPage({ searchParams }: PageProps<"/contact">) {
  return (
    <>
      <PageIntro eyebrow="문의" title="무엇이든 물어봐 주세요">
        베타 참여, 교육, 서비스 이용에 대해 남겨 주시면 이메일로 답변드릴게요.
      </PageIntro>
      <section className="mx-auto w-full max-w-xl px-6 pb-14">
        <Suspense fallback={<ContactForm />}>
          <ContactFormWithType searchParams={searchParams} />
        </Suspense>
      </section>
    </>
  );
}
