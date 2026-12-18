import Link from "next/link";
import { ButtonLink, Card, Chip } from "@/components/ui";
import { FEATURES, LOOP_STEPS } from "@/lib/content";

export default function HomePage() {
  return (
    <>
      {/* 히어로 */}
      <section className="mx-auto w-full max-w-5xl px-6 pt-10 pb-12 md:pt-16">
        <Chip>산전·산후 운동 전문가를 위한</Chip>
        <h1 className="text-h1 mt-4 md:text-[40px] md:leading-[1.3]">
          배운 지식이
          <br />
          회원 수업으로 이어지도록
        </h1>
        <p className="text-body mt-4 max-w-xl text-muted">
          MomFlow Pro는 회원 이해, 수업 설계, 회고를 하나로 연결해 강사의 판단력과 지도 체계를
          키우는 전문가 성장 도구예요.
        </p>
        <div className="mt-7 flex flex-col gap-3 sm:flex-row">
          <ButtonLink href="/contact?type=beta">전문가로 시작하기</ButtonLink>
          <ButtonLink href="/about" variant="secondary">
            MomFlow Pro 알아보기
          </ButtonLink>
        </div>
        <p className="text-caption mt-3 text-muted">
          지금은 베타 기간이라 초대받은 강사만 가입할 수 있어요.
        </p>
      </section>

      {/* 문제 공감 */}
      <section className="bg-surface">
        <div className="mx-auto w-full max-w-5xl px-6 py-12">
          <h2 className="text-h2">수업은 매번 다른데, 기록은 늘 흩어져 있나요?</h2>
          <ul className="mt-5 grid gap-3 md:grid-cols-3">
            {[
              "교육에서 배운 내용을 실제 회원에게 어떻게 적용할지 막막해요.",
              "회원마다 단계와 컨디션이 달라 수업 준비에 시간이 오래 걸려요.",
              "수업 후 느낀 점이 다음 수업으로 이어지지 않고 사라져요.",
            ].map((text) => (
              <li key={text} className="rounded-card border border-sand bg-ivory p-4 text-body">
                {text}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 7단계 루프 */}
      <section className="mx-auto w-full max-w-5xl px-6 py-12">
        <h2 className="text-h2">7단계로 이어지는 성장 루프</h2>
        <p className="text-body mt-2 text-muted">배우고, 적용하고, 돌아보며 나만의 지도 체계를 쌓아요.</p>
        <ol className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {LOOP_STEPS.map((step, i) => (
            <li key={step.en}>
              <Card className="h-full">
                <p className="text-sub font-medium text-primary-dark">
                  {i + 1}. {step.en}
                </p>
                <p className="mt-1 text-[16px] font-bold">{step.ko}</p>
                <p className="text-sub mt-1 text-muted">{step.desc}</p>
              </Card>
            </li>
          ))}
        </ol>
      </section>

      {/* 주요 기능 */}
      <section className="bg-surface">
        <div className="mx-auto w-full max-w-5xl px-6 py-12">
          <h2 className="text-h2">주요 기능</h2>
          <div className="mt-6 grid gap-3 md:grid-cols-2">
            {FEATURES.map((f) => (
              <div key={f.title} className="rounded-card border border-sand bg-ivory p-4">
                <p className="text-[16px] font-bold">{f.title}</p>
                <p className="text-sub mt-1 text-muted">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 교육 소개 */}
      <section className="mx-auto w-full max-w-5xl px-6 py-12">
        <h2 className="text-h2">교육 프로그램</h2>
        <Card className="mt-5">
          <Chip>준비 중</Chip>
          <p className="mt-3 text-[16px] font-bold">산후 회복기 회원 상태 확인하는 법</p>
          <p className="text-sub mt-1 text-muted">
            산후 회원을 처음 만났을 때 무엇을 묻고 어떻게 살펴볼지, 수업 설계로 이어가는 방법을
            다뤄요.
          </p>
          <Link href="/education" className="mt-3 inline-flex min-h-11 items-center text-sub font-bold text-primary-dark">
            교육 프로그램 보기 →
          </Link>
        </Card>
      </section>

      {/* CTA */}
      <section className="mx-auto w-full max-w-5xl px-6 pb-14">
        <div className="rounded-card bg-primary-light p-6">
          <h2 className="text-h2 text-primary-dark">베타 강사로 함께해 주세요</h2>
          <p className="text-body mt-2">
            산전·산후 회원을 지도하고 계신다면 베타 참여를 신청해 주세요. 확인 후 초대 메일을
            보내 드려요.
          </p>
          <ButtonLink href="/contact?type=beta" className="mt-5 w-full sm:w-auto">
            베타 참여 신청하기
          </ButtonLink>
        </div>
      </section>
    </>
  );
}
