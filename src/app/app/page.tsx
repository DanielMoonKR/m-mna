import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Card, Chip, FormMessage } from "@/components/ui";
import { requireExpert } from "@/lib/auth";

export const metadata: Metadata = { title: "홈 | MomFlow Pro" };

async function Dashboard() {
  const expert = await requireExpert("/app");
  if (expert.status !== "active") {
    return (
      <FormMessage tone="error">
        계정이 비활성 상태예요. 운영자에게 문의해 주세요.
      </FormMessage>
    );
  }
  if (!expert.onboarded) redirect("/app/onboarding");

  return (
    <>
      <p className="text-sub font-medium text-muted">{expert.discipline} · 경력 {expert.experienceBand}</p>
      <h1 className="text-h1 mt-1">{expert.displayName}님, 반가워요</h1>

      <section className="mt-7 grid grid-cols-3 gap-2" aria-label="요약">
        {[
          ["오늘 수업", "0"],
          ["회원", "0"],
          ["회고 필요", "0"],
        ].map(([label, value]) => (
          <Card key={label} className="text-center">
            <p className="text-h1">{value}</p>
            <p className="text-sub font-medium text-muted">{label}</p>
          </Card>
        ))}
      </section>

      <section className="mt-7">
        <h2 className="text-section">다음 업데이트에서 열려요</h2>
        <Card className="mt-3">
          <div className="flex flex-wrap gap-2">
            <Chip>회원 관리</Chip>
            <Chip>수업 설계</Chip>
            <Chip>회고</Chip>
            <Chip>교육</Chip>
          </div>
          <p className="text-sub mt-3 text-muted">
            지금은 가입과 로그인까지 준비됐어요. 회원 등록 기능이 곧 추가돼요.
          </p>
        </Card>
      </section>
    </>
  );
}

export default function AppHomePage() {
  return (
    <Suspense fallback={<p className="text-body text-muted">불러오는 중…</p>}>
      <Dashboard />
    </Suspense>
  );
}
