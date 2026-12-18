import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { ButtonLink, Card, Chip, FormMessage } from "@/components/ui";
import { requireActiveExpert } from "@/lib/auth";
import { formatDate, stageText } from "@/lib/members";
import { getMember } from "@/lib/members-server";
import { CONSENT_METHOD_LABELS, MEMBER_RETENTION_NOTICE } from "@/lib/privacy";
import { SESSION_STATUS_LABELS, type SessionStatus } from "@/lib/sessions";
import { getLatestReflection } from "@/lib/sessions-server";
import { createClient } from "@/lib/supabase/server";
import { DeleteMemberButton, MemberStatusButton } from "./member-actions";

export const metadata: Metadata = { title: "회원 상세 | MomFlow Pro" };

const SAVED_MESSAGES: Record<string, string> = {
  created: "회원을 등록했어요.",
  updated: "변경 내용을 저장했어요.",
  deactivated: "회원을 비활성으로 바꿨어요. 기본 목록에서 숨겨지고, 기록은 그대로 남아 있어요.",
  reactivated: "회원을 다시 활성으로 바꿨어요.",
  session_deleted: "수업 기록을 삭제했어요.",
};


function InfoBlock({ title, children, empty = "아직 적지 않았어요." }: { title: string; children?: ReactNode; empty?: string }) {
  return (
    <div>
      <h3 className="text-sub font-medium text-muted">{title}</h3>
      {children ? (
        <p className="text-body mt-1 whitespace-pre-wrap break-words">{children}</p>
      ) : (
        <p className="text-body mt-1 text-muted">{empty}</p>
      )}
    </div>
  );
}

async function MemberDetail({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  await requireActiveExpert(`/app/members/${id}`);
  const member = await getMember(id);
  if (!member) notFound();
  const saved = (await searchParams).saved;
  const savedMessage = typeof saved === "string" ? SAVED_MESSAGES[saved] : undefined;

  const supabase = await createClient();
  const { data: sessions, error: sessionsError } = await supabase
    .from("sessions")
    .select("id, session_date, status, goal, reflections(id)")
    .eq("member_id", member.id)
    .order("session_date", { ascending: false })
    .limit(50);

  const inactive = member.status === "inactive";
  const latest = await getLatestReflection(member.id);

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Chip>{stageText(member)}</Chip>
        {inactive && <span className="inline-flex shrink-0 whitespace-nowrap rounded-full border border-sand px-3 py-1 text-sub font-medium text-muted">비활성</span>}
      </div>
      <h1 className="text-h1 mt-2 break-words">{member.display_name_or_code}</h1>

      <div className="mt-5 flex flex-col gap-3">
        {savedMessage && <FormMessage tone="success">{savedMessage}</FormMessage>}
        {member.deletion_scheduled_on && (
          <p className="rounded-box bg-caution-light px-4 py-3 text-sub text-caution-dark" role="status">
            마지막 수업 후 1년이 지나 {formatDate(member.deletion_scheduled_on)}에 삭제될 예정이에요. 그 전에 수업을 기록하면 삭제가 취소돼요.
          </p>
        )}
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2">
        <ButtonLink href={`/app/members/${member.id}/edit`} variant="secondary">정보 수정</ButtonLink>
        {inactive ? (
          <ButtonLink href={`/app/members/${member.id}#member-status`} variant="secondary">활성으로 바꾸기</ButtonLink>
        ) : (
          <ButtonLink href={`/app/sessions/new?member=${member.id}`}>새 수업 설계</ButtonLink>
        )}
      </div>

      <section className="mt-7">
        <h2 className="text-section">프로필</h2>
        <Card className="mt-3 flex flex-col gap-4">
          <InfoBlock title="목표">{member.goals}</InfoBlock>
          <InfoBlock title="운동 경험">{member.exercise_history}</InfoBlock>
        </Card>
      </section>

      <section className="mt-7">
        <h2 className="text-section">최근 상태</h2>
        <Card className="mt-3 flex flex-col gap-4">
          <InfoBlock title="회원이 말한 불편감·컨디션">{member.member_reported_notes}</InfoBlock>
          <InfoBlock title="강사 메모">{member.coach_notes}</InfoBlock>
        </Card>
      </section>

      {latest && (
        <section className="mt-7">
          <h2 className="text-section">최근 회고</h2>
          <Card className="mt-3 flex flex-col gap-4">
            <p className="text-caption font-medium text-primary-dark">{formatDate(latest.session_date)} 수업</p>
            <InfoBlock title="다음 수업에서 확인할 것" empty="적지 않았어요.">{latest.check_next_time}</InfoBlock>
            <InfoBlock title="유지할 것" empty="적지 않았어요.">{latest.keep_next_time}</InfoBlock>
            <InfoBlock title="조정할 것" empty="적지 않았어요.">{latest.change_next_time}</InfoBlock>
          </Card>
        </section>
      )}

      <section className="mt-7">
        <h2 className="text-section">수업·회고 기록</h2>
        {sessionsError ? (
          <div className="mt-3"><FormMessage tone="error">수업 기록을 불러오지 못했어요. 새로고침해 주세요.</FormMessage></div>
        ) : !sessions || sessions.length === 0 ? (
          <Card className="mt-3"><p className="text-body text-muted">아직 수업 기록이 없어요.</p></Card>
        ) : (
          <ol className="mt-3 flex flex-col gap-2">
            {sessions.map((s) => {
              const hasReflection = Array.isArray(s.reflections) ? s.reflections.length > 0 : Boolean(s.reflections);
              const needsReflection = s.status === "completed" && !hasReflection;
              return (
                <li key={s.id}>
                  <Link href={`/app/sessions/${s.id}`} className="block rounded-card border border-sand bg-surface p-4 hover:border-primary">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-body font-bold">{formatDate(s.session_date)}</span>
                      {needsReflection ? (
                        <Chip tone="caution">회고 필요</Chip>
                      ) : (
                        <span className="text-sub font-medium text-muted">
                          {SESSION_STATUS_LABELS[s.status as SessionStatus] ?? s.status}{hasReflection ? " · 회고" : ""}
                        </span>
                      )}
                    </div>
                    {s.goal && <p className="text-sub mt-1 line-clamp-1 text-muted">목표 · {s.goal}</p>}
                  </Link>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <section className="mt-7">
        <h2 className="text-section">동의 기록</h2>
        <Card className="mt-3 flex flex-col gap-3">
          <p className="text-sub">
            <span className="font-medium">개인정보 수집·이용</span>
            <span className="text-muted"> · {formatDate(member.general_consent_date)} · {CONSENT_METHOD_LABELS[member.general_consent_method]}</span>
          </p>
          <p className="text-sub">
            <span className="font-medium">건강정보 처리</span>
            <span className="text-muted"> · {formatDate(member.health_consent_date)} · {CONSENT_METHOD_LABELS[member.health_consent_method]}</span>
          </p>
        </Card>
        <p className="text-caption mt-2 text-muted">{MEMBER_RETENTION_NOTICE}</p>
      </section>

      <section id="member-status" className="mt-7 flex flex-col gap-3" aria-label="회원 관리">
        <MemberStatusButton memberId={member.id} inactive={inactive} />
        <DeleteMemberButton memberId={member.id} />
      </section>

      <Link href="/app/members" className="text-sub mt-7 inline-flex min-h-11 items-center font-medium text-primary-dark">
        ← 회원 목록
      </Link>
    </>
  );
}

export default function MemberDetailPage({ params, searchParams }: PageProps<"/app/members/[id]">) {
  return (
    <Suspense fallback={<p className="text-body text-muted">불러오는 중…</p>}>
      <MemberDetail params={params} searchParams={searchParams} />
    </Suspense>
  );
}
