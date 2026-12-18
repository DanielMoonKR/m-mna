import type { Metadata } from "next";
import { Suspense } from "react";
import { requireExpert } from "@/lib/auth";
import { OnboardingForm } from "./onboarding-form";

export const metadata: Metadata = { title: "프로필 설정 | MomFlow Pro" };

async function Onboarding() {
  const expert = await requireExpert("/app/onboarding");
  return (
    <OnboardingForm
      defaults={{ displayName: expert.displayName, discipline: expert.discipline, experienceBand: expert.experienceBand }}
    />
  );
}

export default function OnboardingPage() {
  return (
    <>
      <p className="text-sub font-medium text-primary-dark">1분이면 끝나요</p>
      <h1 className="text-h1 mt-1">프로필을 알려 주세요</h1>
      <p className="text-body mt-2 text-muted">수업 설계와 교육 추천에 참고할 최소한의 정보만 받아요.</p>
      <div className="mt-7">
        <Suspense fallback={<p className="text-body text-muted">불러오는 중…</p>}>
          <Onboarding />
        </Suspense>
      </div>
    </>
  );
}
