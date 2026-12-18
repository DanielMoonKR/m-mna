import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { ButtonLink, Card, Chip, FormMessage } from "@/components/ui";
import { requireActiveExpert } from "@/lib/auth";
import { formatDate } from "@/lib/members";
import {
  ACTUAL_STATUS_LABELS,
  PLAN_FIELDS,
  REFLECTION_FIELDS,
  SESSION_STATUS_LABELS,
  type Exercise,
} from "@/lib/sessions";
import { getLatestReflection, getSessionBundle } from "@/lib/sessions-server";
import { MemberBriefing } from "../briefing";
import { DeleteSessionButton } from "./session-actions";

export const metadata: Metadata = { title: "수업 | MomFlow Pro" };

const SAVED: Record<string, string> = {
  draft: "임시저장했어요. 언제든 이어서 쓸 수 있어요.",
  scheduled: "수업 설계를 저장했어요.",
  reflection: "회고를 저장했어요. 다음 수업 설계 화면에 먼저 보여요.",
};

function Text({ label, value }: { label: string; value: string | null }) {
  if (!value) return null;
  return (
    <div>
      <h3 className="text-sub font-medium text-muted">{label}</h3>
      <p className="text-body mt-1 whitespace-pre-wrap break-words">{value}</p>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-7">
      <h2 className="text-section">{title}</h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function ExerciseItem({ e, index, completed }: { e: Exercise; index: number; completed: boolean }) {
  const caution = e.actual_status === "skipped" || e.actual_status === "modified";
  return (
    <Card className="flex flex-col gap-2">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[16px] font-bold">
          <span className="text-primary-dark">{index + 1}. </span>
          {e.exercise_name}
        </p>
        {completed && <Chip tone={caution ? "caution" : "stage"}>{ACTUAL_STATUS_LABELS[e.actual_status]}</Chip>}
      </div>
      <Text label="목적" value={e.purpose} />
      <Text label="선택 이유" value={e.selection_reason} />
      <Text label="강도·반복" value={e.dosage_note} />
      <Text label="큐잉" value={e.cueing_note} />
      <Text label="대체안" value={e.alternative_note} />
    </Card>
  );
}

async function SessionDetail({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  await requireActiveExpert(`/app/sessions/${id}`);
  const bundle = await getSessionBundle(id);
  if (!bundle) notFound();
  const { session, member, exercises, reflection } = bundle;
  const saved = (await searchParams).saved;
  const savedMessage = typeof saved === "string" ? SAVED[saved] : undefined;
  const completed = session.status === "completed";
  const previous = completed ? null : await getLatestReflection(member.id, session.id);

  const planFilled = PLAN_FIELDS.some((f) => session[f.key]);

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Chip tone="stage">{SESSION_STATUS_LABELS[session.status]}</Chip>
        {completed && !reflection && <Chip tone="caution">회고 필요</Chip>}
      </div>
      <h1 className="text-h1 mt-2">{formatDate(session.session_date)} 수업</h1>

      <div className="mt-5 flex flex-col gap-3">
        {savedMessage && <FormMessage tone="success">{savedMessage}</FormMessage>}
        <MemberBriefing member={member} previous={previous} />
      </div>

      <div className="mt-5 flex flex-col gap-2">
        {!completed && (
          <div className="grid grid-cols-2 gap-2">
            <ButtonLink href={`/app/sessions/${session.id}/edit`} variant="secondary">설계 이어서 쓰기</ButtonLink>
            <ButtonLink href={`/app/sessions/${session.id}/complete`}>수업 완료하기</ButtonLink>
          </div>
        )}
        {completed && (
          <ButtonLink href={`/app/sessions/${session.id}/reflection`} variant={reflection ? "secondary" : "primary"}>
            {reflection ? "회고 수정" : "회고 쓰기"}
          </ButtonLink>
        )}
      </div>

      <Section title="수업 설계">
        {planFilled ? (
          <Card className="flex flex-col gap-4">
            {PLAN_FIELDS.map((f) => <Text key={f.key} label={f.label} value={session[f.key]} />)}
          </Card>
        ) : (
          <Card><p className="text-body text-muted">아직 설계 내용이 없어요.</p></Card>
        )}
      </Section>

      <Section title={`운동 ${exercises.length}개`}>
        {exercises.length === 0 ? (
          <Card><p className="text-body text-muted">아직 운동이 없어요.</p></Card>
        ) : (
          <ol className="flex flex-col gap-2">
            {exercises.map((e, i) => (
              <li key={e.id}><ExerciseItem e={e} index={i} completed={completed} /></li>
            ))}
          </ol>
        )}
      </Section>

      {completed && (
        <Section title="실제 진행">
          <Card className="flex flex-col gap-2">
            <p className="text-caption text-muted">완료 {session.completed_at ? new Date(session.completed_at).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", dateStyle: "medium", timeStyle: "short" }) : ""}</p>
            {session.actual_notes ? (
              <p className="text-body whitespace-pre-wrap break-words">{session.actual_notes}</p>
            ) : (
              <p className="text-body text-muted">계획과 달라진 점을 적지 않았어요.</p>
            )}
          </Card>
        </Section>
      )}

      {completed && (
        <Section title="회고">
          {reflection ? (
            <Card className="flex flex-col gap-4">
              {REFLECTION_FIELDS.map((f) => <Text key={f.key} label={f.label} value={reflection[f.key]} />)}
            </Card>
          ) : (
            <Card>
              <p className="text-body text-muted">예상했던 반응과 실제 반응은 어떻게 달랐나요? 짧게라도 남겨 두면 다음 수업이 쉬워져요.</p>
            </Card>
          )}
        </Section>
      )}

      <section className="mt-7 flex flex-col gap-3" aria-label="수업 관리">
        {exercises.length > 0 && (
          <ButtonLink href={`/app/programs/new?fromSession=${session.id}`} variant="secondary">
            이 수업 구성을 프로그램으로 저장
          </ButtonLink>
        )}
        <DeleteSessionButton sessionId={session.id} />
      </section>
      <Link href={`/app/members/${member.id}`} className="text-sub mt-4 inline-flex min-h-11 items-center font-medium text-primary-dark">
        ← {member.display_name_or_code} 회원 상세
      </Link>
    </>
  );
}

export default function SessionPage({ params, searchParams }: PageProps<"/app/sessions/[id]">) {
  return (
    <Suspense fallback={<p className="text-body text-muted">불러오는 중…</p>}>
      <SessionDetail params={params} searchParams={searchParams} />
    </Suspense>
  );
}
