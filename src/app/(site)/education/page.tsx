import type { Metadata } from "next";
import { PageIntro } from "@/components/page-intro";
import { ButtonLink, Card, Chip } from "@/components/ui";

export const metadata: Metadata = { title: "교육 프로그램 | mômna" };

// Sprint 1은 틀만 둔다. Sprint 4에서 DB(education_modules)의 게시된 모듈을 보여준다.
export default function EducationPage() {
  return (
    <>
      <PageIntro eyebrow="교육 프로그램" title="현장에 바로 적용하는 교육">
        짧은 학습, 핵심 질문, 적용 과제로 구성해 배운 내용을 다음 수업에서 바로 써 볼 수 있어요.
      </PageIntro>

      <section className="mx-auto w-full max-w-3xl px-6 pb-14">
        <Card>
          <div className="flex flex-wrap gap-2">
            <Chip>준비 중</Chip>
            <Chip>산후</Chip>
          </div>
          <h2 className="text-section mt-3">산후 회복기 회원 상태 확인하는 법</h2>
          <dl className="mt-3 grid gap-3 text-sub">
            <div>
              <dt className="font-bold text-ink">대상</dt>
              <dd className="text-muted">산후 회원을 지도하거나 지도할 예정인 운동 강사</dd>
            </div>
            <div>
              <dt className="font-bold text-ink">학습 목표</dt>
              <dd className="text-muted">첫 만남에서 확인할 질문과 관찰 포인트를 정리하고 수업 설계에 연결한다</dd>
            </div>
            <div>
              <dt className="font-bold text-ink">학습 방식</dt>
              <dd className="text-muted">영상 + 읽기 자료 + 적용 과제 (로그인 후 이용)</dd>
            </div>
          </dl>
          <p className="text-caption mt-4 text-muted">세부 구성은 준비가 끝나면 이곳에 안내해 드려요.</p>
        </Card>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <ButtonLink href="/contact?type=education">교육 문의하기</ButtonLink>
        </div>
      </section>
    </>
  );
}
