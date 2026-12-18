import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { FormMessage } from "@/components/ui";
import { requireActiveExpert } from "@/lib/auth";
import { exerciseToDraft, PLAN_FIELDS } from "@/lib/sessions";
import { getExerciseNames, getLatestReflection, getSessionBundle } from "@/lib/sessions-server";
import { savePlan } from "../../actions";
import { MemberBriefing } from "../../briefing";
import { PlanForm } from "../../plan-form";

export const metadata: Metadata = { title: "수업 설계 | MomFlow Pro" };

async function EditPlan({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  await requireActiveExpert(`/app/sessions/${id}/edit`);
  const bundle = await getSessionBundle(id);
  if (!bundle) notFound();
  const { session, member, exercises } = bundle;
  if (session.status === "completed") redirect(`/app/sessions/${id}`);
  const isNew = (await searchParams).new === "1";

  const [previous, suggestions] = await Promise.all([
    getLatestReflection(member.id, session.id),
    getExerciseNames(),
  ]);

  const defaults: Record<string, string> = { sessionDate: session.session_date };
  for (const f of PLAN_FIELDS) defaults[f.key] = session[f.key] ?? "";

  return (
    <>
      {isNew && (
        <div className="mb-4">
          <FormMessage tone="success">
            수업을 만들었어요. {exercises.length > 0 ? `지난 수업 운동 ${exercises.length}개를 불러왔어요. ` : ""}임시저장하면 언제든 이어서 쓸 수 있어요.
          </FormMessage>
        </div>
      )}
      <MemberBriefing member={member} previous={previous} />
      <div className="mt-7">
        <PlanForm
          action={savePlan.bind(null, session.id)}
          defaults={defaults}
          exercises={exercises.map(exerciseToDraft)}
          suggestions={suggestions}
          cancelHref={`/app/sessions/${session.id}`}
        />
      </div>
    </>
  );
}

export default function EditPlanPage({ params, searchParams }: PageProps<"/app/sessions/[id]/edit">) {
  return (
    <>
      <p className="text-sub font-medium text-primary-dark">수업 설계</p>
      <h1 className="text-h1 mt-1 mb-5">오늘 수업 준비</h1>
      <Suspense fallback={<p className="text-body text-muted">불러오는 중…</p>}>
        <EditPlan params={params} searchParams={searchParams} />
      </Suspense>
    </>
  );
}
