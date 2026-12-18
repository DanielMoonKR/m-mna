import type { Metadata } from "next";
import { PageIntro } from "@/components/page-intro";
import { Card } from "@/components/ui";

export const metadata: Metadata = { title: "개인정보 처리방침 | mômna" };

// 정식 문구는 전문가 확인 후 Sprint 6에 게시한다 (docs/MEMORY.md 출시 전 필수 작업).
export default function Page() {
  return (
    <>
      <PageIntro title="개인정보 처리방침" />
      <section className="mx-auto w-full max-w-3xl px-6 pb-14">
        <Card>
          <p className="text-body">정식 개인정보 처리방침은 베타 공개 전에 이곳에 게시해요.</p>
          <p className="text-sub mt-2 text-muted">궁금한 점은 문의하기로 남겨 주세요.</p>
        </Card>
      </section>
    </>
  );
}
