import type { Metadata } from "next";
import { Suspense } from "react";
import { ButtonLink, Card } from "@/components/ui";
import { requireActiveExpert } from "@/lib/auth";
import { stageText, todayInKorea, type Member } from "@/lib/members";
import { getProgramOptions } from "@/lib/programs-server";
import { createClient } from "@/lib/supabase/server";
import { NewSessionForm } from "./new-session-form";

export const metadata: Metadata = { title: "새 수업 설계 | MomFlow Pro" };

async function NewSession({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireActiveExpert("/app/sessions/new");
  const sp = await searchParams;
  const memberParam = typeof sp.member === "string" ? sp.member : "";
  const programParam = typeof sp.program === "string" ? sp.program : "";

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("members")
    .select("id, display_name_or_code, stage, pregnancy_week, postpartum_month")
    .eq("status", "active")
    .order("display_name_or_code")
    .limit(500);
  if (error) throw new Error("회원 목록을 불러오지 못했어요.");
  const programs = await getProgramOptions();
  const members = (data ?? []) as Pick<Member, "id" | "display_name_or_code" | "stage" | "pregnancy_week" | "postpartum_month">[];

  // 회원 미등록: 수업 설계 전에 회원 등록 안내 (PRD 6.4)
  if (members.length === 0) {
    return (
      <Card className="text-center">
        <p className="text-section">먼저 회원을 등록해 주세요</p>
        <p className="text-sub mt-1.5 text-muted">수업은 회원에게 연결해서 기록해요.</p>
        <ButtonLink href="/app/members/new" className="mt-4 w-full">회원 추가</ButtonLink>
      </Card>
    );
  }

  return (
    <NewSessionForm
      members={members.map((m) => ({ id: m.id, label: `${m.display_name_or_code} · ${stageText(m)}` }))}
      defaultMemberId={members.some((m) => m.id === memberParam) ? memberParam : ""}
      programs={programs}
      defaultProgramId={programs.some((p) => p.id === programParam) ? programParam : ""}
      today={todayInKorea()}
    />
  );
}

export default function NewSessionPage({ searchParams }: PageProps<"/app/sessions/new">) {
  return (
    <>
      <p className="text-sub font-medium text-primary-dark">수업</p>
      <h1 className="text-h1 mt-1">새 수업 설계</h1>
      <p className="text-body mt-2 text-muted">회원과 날짜를 고르면 설계 화면으로 넘어가요.</p>
      <div className="mt-7">
        <Suspense fallback={<p className="text-body text-muted">불러오는 중…</p>}>
          <NewSession searchParams={searchParams} />
        </Suspense>
      </div>
    </>
  );
}
