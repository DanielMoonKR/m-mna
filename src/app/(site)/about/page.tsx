import type { Metadata } from "next";
import { PageIntro } from "@/components/page-intro";
import { ButtonLink, Card } from "@/components/ui";
import { FEATURES, LOOP_STEPS } from "@/lib/content";

export const metadata: Metadata = { title: "MomFlow Pro 소개 | mômna" };

export default function AboutPage() {
  return (
    <>
      <PageIntro eyebrow="MomFlow Pro 소개" title="교육을 현장의 판단과 수업으로 잇는 도구">
        강의를 듣는 것에서 끝나지 않고, 회원을 이해하고 수업을 설계하고 돌아보는 과정을 반복하며
        강사의 지도 역량이 쌓이도록 돕습니다.
      </PageIntro>

      <section className="mx-auto w-full max-w-3xl px-6 py-6">
        <h2 className="text-h2">이런 분을 위해 만들었어요</h2>
        <ul className="mt-4 flex flex-col gap-3">
          {[
            "산전·산후 회원을 지도하는 필라테스·요가·PT 강사",
            "회원마다 다른 단계와 컨디션에 맞춰 수업을 준비하고 싶은 분",
            "수업 기록을 쌓아 나만의 프로그램으로 만들고 싶은 분",
          ].map((t) => (
            <li key={t}>
              <Card>
                <p className="text-body">{t}</p>
              </Card>
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto w-full max-w-3xl px-6 py-6">
        <h2 className="text-h2">해결하는 방식</h2>
        <ol className="mt-4 flex flex-col gap-2">
          {LOOP_STEPS.map((s, i) => (
            <li key={s.en} className="flex gap-3 rounded-box border border-sand bg-surface p-4">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-light text-sub font-bold text-primary-dark">
                {i + 1}
              </span>
              <div>
                <p className="text-[16px] font-bold">
                  {s.ko} <span className="text-sub font-medium text-muted">{s.en}</span>
                </p>
                <p className="text-sub mt-0.5 text-muted">{s.desc}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto w-full max-w-3xl px-6 py-6">
        <h2 className="text-h2">기능 예시</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {FEATURES.map((f) => (
            <Card key={f.title}>
              <p className="text-[16px] font-bold">{f.title}</p>
              <p className="text-sub mt-1 text-muted">{f.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="mx-auto w-full max-w-3xl px-6 py-6">
        <h2 className="text-h2">실제 사용 예시</h2>
        <Card className="mt-4">
          <p className="text-sub font-medium text-primary-dark">산후 8주 회원 · 첫 수업</p>
          <ul className="mt-2 flex flex-col gap-1.5 text-body">
            <li>· 오늘 확인할 점: 호흡 패턴, 앉았다 일어날 때 불편감</li>
            <li>· 목표: 편안한 호흡과 몸통 안정감을 경험하기</li>
            <li>· 운동 선택 이유와 대체안을 함께 기록</li>
            <li>· 수업 후 회고: 다음 시간에 유지할 것과 조정할 것 정리</li>
          </ul>
          <p className="text-caption mt-3 text-muted">예시 화면 문구이며 실제 회원 정보가 아니에요.</p>
        </Card>
      </section>

      <section className="mx-auto flex w-full max-w-3xl flex-col gap-3 px-6 pt-4 pb-14 sm:flex-row">
        <ButtonLink href="/contact?type=beta">베타 참여 신청하기</ButtonLink>
        <ButtonLink href="/contact" variant="secondary">
          궁금한 점 문의하기
        </ButtonLink>
      </section>
    </>
  );
}
