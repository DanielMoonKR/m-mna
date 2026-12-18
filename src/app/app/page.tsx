import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import { ButtonLink, Card, Chip, FormMessage } from "@/components/ui";
import { requireExpert } from "@/lib/auth";
import { stageText, type Member } from "@/lib/members";
import { getContinueLearning } from "@/lib/education-server";
import { getSessionOverview } from "@/lib/session-list";
import { SessionRow } from "./sessions/session-row";
import { createClient } from "@/lib/supabase/server";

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

  const supabase = await createClient();
  const [memberCount, overview, recent, learning] = await Promise.all([
    supabase.from("members").select("id", { count: "exact", head: true }).eq("status", "active"),
    getSessionOverview(),
    supabase
      .from("members")
      .select("id, display_name_or_code, stage, pregnancy_week, postpartum_month")
      .eq("status", "active")
      .order("updated_at", { ascending: false })
      .limit(3),
    getContinueLearning().catch(() => null),
  ]);
  const recentMembers = (recent.data ?? []) as Pick<Member, "id" | "display_name_or_code" | "stage" | "pregnancy_week" | "postpartum_month">[];
  const loadFailed = Boolean(memberCount.error || overview.error || recent.error);
  const today = overview.error ? [] : overview.today;
  const needsReflection = overview.error ? [] : overview.needsReflection;

  return (
    <>
      <p className="text-sub font-medium text-muted">{expert.discipline} · 경력 {expert.experienceBand}</p>
      <h1 className="text-h1 mt-1">{expert.displayName}님, 반가워요</h1>
      {expert.role === "admin" && (
        <Link href="/admin" className="text-sub mt-2 inline-flex min-h-11 items-center font-medium text-primary-dark">
          관리자 화면 열기 →
        </Link>
      )}

      <section className="mt-7 grid grid-cols-3 gap-2" aria-label="요약">
        {([
          ["오늘 수업", today.length, false],
          ["회원", memberCount.count ?? 0, false],
          ["회고 필요", needsReflection.length, needsReflection.length > 0],
        ] as const).map(([label, value, caution]) => (
          <Card key={label} className={`text-center ${caution ? "border-caution-light bg-caution-light" : ""}`}>
            <p className={`text-h1 ${caution ? "text-caution-dark" : ""}`}>{value}</p>
            <p className="text-sub font-medium text-muted">{label}</p>
          </Card>
        ))}
      </section>

      {loadFailed && (
        <div className="mt-4">
          <FormMessage tone="error">일부 정보를 불러오지 못했어요. 새로고침해 주세요.</FormMessage>
        </div>
      )}

      <section className="mt-7">
        <div className="flex items-center justify-between">
          <h2 className="text-section">오늘 수업</h2>
          <Link href="/app/sessions" className="inline-flex min-h-11 items-center text-sub font-medium text-primary-dark">전체 보기</Link>
        </div>
        {today.length === 0 ? (
          <Card className="mt-3 text-center">
            <p className="text-body text-muted">오늘 예정된 수업이 없어요.</p>
          </Card>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {today.map((s) => <li key={s.id}><SessionRow s={s} /></li>)}
          </ul>
        )}
        <ButtonLink href="/app/sessions/new" className="mt-3 w-full">+ 새 수업 설계</ButtonLink>
      </section>

      {needsReflection.length > 0 && (
        <section className="mt-7">
          <h2 className="text-section">회고 필요</h2>
          <ul className="mt-3 flex flex-col gap-2">
            {needsReflection.slice(0, 3).map((s) => (
              <li key={s.id}><SessionRow s={s} href={`/app/sessions/${s.id}/reflection`} /></li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-7">
        <div className="flex items-center justify-between">
          <h2 className="text-section">최근 회원</h2>
          <Link href="/app/members" className="inline-flex min-h-11 items-center text-sub font-medium text-primary-dark">전체 보기</Link>
        </div>
        {recentMembers.length === 0 ? (
          <Card className="mt-3 text-center">
            <p className="text-body text-muted">첫 회원을 등록하고 수업 준비를 시작해 보세요.</p>
          </Card>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {recentMembers.map((m) => (
              <li key={m.id}>
                <Link href={`/app/members/${m.id}`} className="flex min-h-14 items-center justify-between gap-3 rounded-card border border-sand bg-surface px-4 hover:border-primary">
                  <span className="truncate text-[16px] font-bold">{m.display_name_or_code}</span>
                  <Chip>{stageText(m)}</Chip>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <ButtonLink href="/app/members/new" variant="secondary" className="mt-3 w-full">+ 회원 추가</ButtonLink>
      </section>

      <section className="mt-7">
        <div className="flex items-center justify-between">
          <h2 className="text-section">교육 이어보기</h2>
          <Link href="/app/education" className="inline-flex min-h-11 items-center text-sub font-medium text-primary-dark">전체 보기</Link>
        </div>
        {learning ? (
          <Link href={`/app/education/${learning.content.module_id}/${learning.content.id}`} className="mt-3 block rounded-card border border-sand bg-surface p-4 hover:border-primary">
            <p className="text-caption font-medium text-muted">{learning.moduleTitle}</p>
            <p className="text-[16px] font-bold">{learning.content.title}</p>
          </Link>
        ) : (
          <Card className="mt-3">
            <p className="text-body text-muted">교육을 시작하면 이어볼 곳이 여기에 보여요.</p>
          </Card>
        )}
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
